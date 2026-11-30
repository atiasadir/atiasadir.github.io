---
layout: post
title: "Late-binding Helm values: resolving cluster config at sync time with an Argo CD plugin"
description: "How a Config Management Plugin sidecar lets one values template serve every cluster, so adding a cluster is a ConfigMap change instead of a chart rebuild."
tags: [argo-cd, helm, gitops, cmp, configmap]
series: "Argo CD at scale"
series_part: 3
image: /assets/images/social/argo-cd-late-binding-values-cmp.png
---

_This decision was made in February 2026._

In the [previous post]({{ '/2026/12/07/argo-cd-day-1-cluster-values/' | relative_url }}), we gave new clusters a way to get their infrastructure on day one: cluster setup writes a ConfigMap describing the cluster, and each component falls back to it when its generated values are missing. It worked, but it was a fallback. Values were still baked into charts at build time, one file per cluster, and the chart still had to be rebuilt whenever the inventory changed.

This post is about the next step: moving value resolution from build time to sync time, so a chart doesn't need to know which clusters exist.

## Build-time binding and its costs

With build-time binding, the values a cluster receives are fixed the moment the chart is packaged. That has a few side effects that get worse as the fleet grows:

- **Files multiply.** Every chart carries a values file per environment, region and cluster. Add a cluster and every chart needs a new file, a new build and a new release.
- **Reviews get noisy.** One logical change becomes a diff across dozens of near-identical files.
- **Two sources of truth.** Generated files say one thing; `--set` flags in pipelines say another.
- **Coupling to release timing.** What a cluster runs depends on when each component was last built, not on what the cluster actually is.

What we wanted was simple to state: the cluster's own description (the ConfigMap) plus the chart from the registry should be enough to render the right manifests, regardless of when the chart was built.

## Late binding with a Config Management Plugin

Argo CD has an extension point for exactly this: a [Config Management Plugin](https://argo-cd.readthedocs.io/en/stable/operator-manual/config-management-plugins/) (CMP). Instead of letting the repo-server run Helm directly, you tell it to run your command, which must print Kubernetes manifests.

Our plugin runs as a sidecar on the repo-server and does four things on every sync:

1. Reads the cluster-info ConfigMap, mounted into the sidecar as a volume.
2. Renders a values template from the chart with that data.
3. Runs `helm template` with the base values plus the rendered values.
4. Prints the result as a JSON stream for Argo CD to apply.

The Argo CD docs recommend the sidecar style over registering plugins in `argocd-cm`, and it suited us: the plugin is isolated, has its own image and can change without restarting the repo-server.

![Late binding with a Config Management Plugin sidecar](/assets/img/posts/cmp-late-binding.svg)

## The contract: one values template per chart

The heart of the design is a convention. Each chart ships a values template that uses Go template syntax and names exactly what the component needs from the cluster:

{% raw %}
```yaml
# values/cluster-values.tmpl.yaml
image:
  registry: "{{ .REGISTRY }}"
clusterName: "{{ .CLUSTER_NAME }}"
environment: "{{ .ENVIRONMENT }}"
```
{% endraw %}

That file is the contract between the component and the platform. It's explicit: a reviewer can see exactly which cluster facts a component depends on. And it's one file instead of one per cluster. The long-term goal is a chart with a static base values file and a single template, with no per-cluster files at all.

We kept the existing layering (global, environment, region, cluster) so behavior didn't change during migration. Later files override earlier ones, missing files are skipped, and a rendered template wins over a static file with the same name.

## The plugin spec

A trimmed, generic version of the plugin configuration looks like this:

```yaml
apiVersion: argoproj.io/v1alpha1
kind: ConfigManagementPlugin
metadata:
  name: cluster-values
spec:
  version: v1.0
  generate:
    command: [sh, -c]
    args:
      - |
        render-values --data /var/run/cluster-info --templates ./values --out /tmp/values
        helm template "$ARGOCD_APP_NAME" . \
          -f values/helm-values.yaml \
          -f /tmp/values/cluster-values.yaml \
          | yq eval-all -o=json '.'
```

`render-values` is a small tool that fills in the template from the mounted ConfigMap. The sidecar image is built on the same base image as the repo-server, plus that tool and a pinned `yq`, so it doesn't add a new base image to scan.

## The catch: Argo CD doesn't watch your ConfigMap

Late binding moves the source of truth into a ConfigMap, and Argo CD has no idea when that ConfigMap changes. Kubernetes updates the mounted volume within a minute or two, but the plugin only runs during a sync or refresh. Until something triggers one, Argo CD keeps serving manifests rendered from the old data.

We closed that gap at the two places where the ConfigMap can change:

1. **After cluster setup updates the ConfigMap**, it asks Argo CD for a hard refresh of the app-of-apps.
2. **When the app-of-apps itself is deployed**, every child Application is re-rendered anyway.

Because Argo CD only applies diffs, a refresh with no real change is a no-op for running pods.

## Migration: one component at a time

We didn't want a big-bang switch. Each component opts in with a flag in the app-of-apps, which points that Application at the plugin instead of plain Helm:

1. **Phase 0:** generated per-cluster values only. Plugin not used.
2. **Phase 1:** the chart ships both the generated files and the template. The flag sends it through the plugin.
3. **Phase 2:** the chart ships only the template. The plugin is required.

Phase 1 is the safety net. If the plugin misbehaves, turning the flag off sends the component back to plain Helm with its generated values, and nothing else changes. To check a component before flipping it, we compared the manifests Argo CD produced through the plugin with the ones produced the old way.

## Risks we accepted

- **The plugin is on the critical path.** If the sidecar crashes, Argo CD can't render the apps that use it. The Phase 1 fallback limits the blast radius during migration, but at the end state you need to run the sidecar like the production dependency it is.
- **Slow renders.** Plugins have an execution timeout. Large charts may need it raised.
- **Managed Argo CD.** If you plan to move to a managed Argo CD offering, check whether it lets you run custom plugin sidecars.
- **Testing without a cluster.** We render templates in unit tests against a mock ConfigMap, so pull requests are validated without a live cluster.

The sidecar only needs read access to the one ConfigMap it renders from. Keep it that way.

## Takeaways

- Build-time values tie what a cluster runs to when each chart was built. Late binding ties it to what the cluster is.
- A CMP sidecar is a supported, low-ceremony way to add a render step to Argo CD.
- Make the values template the explicit contract between a component and the platform.
- If your source of truth lives outside Git, you own the refresh trigger.
- Migrate behind a per-component flag and keep the old path working until the new one has earned trust.

Next in the series: what happens when components depend on each other, and wave ordering alone isn't enough.
