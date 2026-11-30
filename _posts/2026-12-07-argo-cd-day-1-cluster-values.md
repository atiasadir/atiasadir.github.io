---
layout: post
title: "The Day-1 problem: deploying to a cluster your Helm charts have never seen"
description: "How a cluster-info ConfigMap and a one-word Helm default let new clusters get their infrastructure on day one, without rebuilding every chart."
tags: [argo-cd, helm, gitops, kubernetes]
series: "Argo CD at scale"
series_part: 2
image: /assets/images/social/argo-cd-day-1-cluster-values.png
---

_This decision was made in January 2026._

Provisioning a new cluster should be boring. You create it, Argo CD connects, the infrastructure components roll out, done. On our platform, that last step had a catch: the components didn't know anything about the new cluster yet.

## How values reached a cluster

Each infrastructure component needed a few cluster-specific settings: which registry to pull from, the cluster name, which features were on, where to send telemetry. We generated those values per cluster at build time, one values file per cluster, and packaged them into each chart:

```
values/
  helm-values.yaml
  helm-staging-values.yaml
  helm-staging-region1-cluster1-values.yaml
  helm-staging-region2-cluster2-values.yaml
  ...
```

That works once a cluster is in the generator's inventory and every chart has been rebuilt since. On Day 1, it doesn't. The charts already in the registry were built before the cluster existed, so they carry no values for it. To deploy anything, you first have to rebuild and republish every component. Cluster provisioning was tied to the release cycle of every infrastructure chart.

There was a second, quieter problem. Values came from three places: generated values files, `--set` flags buried in pipeline templates, and `helm.parameters` on Argo CD Applications. The last two override the first, so the generated file could say one thing while the cluster ran another. Answering "what value does this cluster actually get?" meant reading pipelines.

## Let the cluster describe itself

The cluster already knows the facts we needed. So the first step was to have cluster setup write them into a ConfigMap during provisioning:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: cluster-info
  namespace: argocd
data:
  CLUSTER_NAME: "staging-cluster-1"
  REGISTRY: "registry.example.com"
  ENVIRONMENT: "staging"
```

That change carried no risk: more information on the cluster, nothing consuming it yet. Next, our app-of-apps chart reads the ConfigMap and passes its contents to each child Application as a `clusterInfo` value.

One subtlety is worth calling out. The app-of-apps reads the ConfigMap with Helm's `lookup` function:

{% raw %}
```yaml
{{- $info := (lookup "v1" "ConfigMap" "argocd" "cluster-info").data | default dict }}
```
{% endraw %}

`lookup` only returns data when Helm talks to a live cluster, as in `helm install` or `helm upgrade`. Under `helm template`, which is how Argo CD renders charts, it returns an empty map. It works when the app-of-apps release is installed by a pipeline with `helm upgrade`, not rendered by Argo CD. Try the same pattern inside an Argo CD-managed chart and you get empty values and no error.

## Getting the value into each component

With the data available, the question was how each component should consume it. We looked at three options.

**Option A: a fallback in each component.** Each chart adds a `default` to the fields it needs:

{% raw %}
```yaml
# Before: only works when a generated values file exists
image: "{{ .Values.image.registry }}/{{ .Values.image.name }}:{{ .Values.image.tag }}"

# After: works on Day 1 and every day after
image: "{{ .Values.image.registry | default .Values.clusterInfo.REGISTRY }}/{{ .Values.image.name }}:{{ .Values.image.tag }}"
```
{% endraw %}

If generated values exist, they win. If not, the component falls back to what the cluster told us.

**Option B: a central mapping.** Leave the components alone and teach the values generator to map cluster info into each component's parameters. No component changes, but one central template now has to know every component's schema, and it drifts each time a component adds a value. Our mapping was already large and growing.

**Option C: a shared library chart.** Put helper functions in a versioned library chart that every component depends on. Reusable, but it means a new repository and a new dependency in every chart to wrap what is essentially one `default`.

We chose **Option A**. Each component owns the mapping for its own values. There's no central adapter that has to understand everyone's schema, and nothing to drift. The cost was a one-time, small PR per component, most of them a handful of `default`s.

We proved it on one low-risk component in staging first, then rolled the pattern out component by component.

## Why we kept the generated values (for now)

Generated values and the ConfigMap change at different speeds. Generated values ship with every chart build, so a new field shows up the moment a component releases. The ConfigMap only changes when cluster setup runs, and nothing guaranteed it would rerun when we added a field.

So the generated files stayed the source of truth for existing clusters, and the ConfigMap became a Day-1 fallback. That's a deliberate halfway point. The long-term goal was a ConfigMap that is the single source of truth, which needs a reliable way to keep it current, and then deleting the per-cluster files entirely.

While we were touching every component anyway, we also started moving the hidden `--set` flags into the generated values files, so there's one auditable place to look.

## Trade-offs

- **Two sources during the transition.** Generated values and the ConfigMap can disagree. The rule (generated wins, ConfigMap is the fallback) keeps behavior predictable, but people have to know the rule.
- **Per-component work.** Option A needs a change in every chart. Each change is small, but it's still coordination across teams.
- **ConfigMap freshness.** The fallback is only as current as the last cluster setup run.

## Takeaways

- If your charts carry per-cluster values, ask what happens for a cluster that didn't exist at build time.
- Let the cluster describe itself. A ConfigMap written at provisioning is a simple, inspectable source of cluster facts.
- Helm `lookup` doesn't work under `helm template`, so it won't work inside Argo CD's own rendering.
- Prefer a local `default` in each component over a central mapping that has to know everyone's schema.

This was a stepping stone. In the next post, I'll show how we moved value resolution to sync time with an Argo CD Config Management Plugin, so adding a cluster stops touching charts at all.
