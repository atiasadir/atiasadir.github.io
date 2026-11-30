---
layout: post
title: "Same version, new content: why Argo CD skipped our Helm changes"
description: "Why republishing a Helm chart under the same version causes silent drift in Argo CD, and the semver trick that makes every build unique without breaking ranges."
tags: [argo-cd, helm, gitops, semver, oci]
series: "Argo CD at scale"
series_part: 1
image: /assets/images/social/argo-cd-immutable-helm-chart-versions.png
---

_This decision was made in January 2026._

For a while, some of our infrastructure changes simply didn't land. A pipeline built a chart, pushed it to the registry and reported success. Argo CD showed every application as Synced and Healthy. And the cluster kept running the old configuration.

Nothing was broken in the usual sense. No errors, no failed syncs. That's what made it dangerous: it was silent drift, and we only noticed when someone went looking for a setting that should have changed and hadn't.

This post covers why it happened, the options we looked at, and the rule we adopted: every build gets its own chart version, with a small semver trick that keeps test builds out of production.

## The setup

Our platform runs many Kubernetes clusters, all managed by Argo CD with an app-of-apps pattern. Infrastructure components are packaged as Helm charts and stored in an OCI registry. Each Argo CD Application points at a chart and a `targetRevision`, usually a semver range, so new releases roll out without editing every Application:

```yaml
spec:
  source:
    repoURL: registry.example.com/charts
    chart: my-component
    targetRevision: ">=1.0.0-0 <2.0.0-0"
```

Changes move through rings, from dev to staging to production.

## The problem

Chart content could change without the chart version changing. Cluster-specific values were generated into the chart at build time, so when a cluster was onboarded or a setting changed, the pipeline rebuilt the chart and pushed it again under the same version tag.

From the registry's point of view, that's a new artifact: same tag, new digest. From Argo CD's point of view, nothing happened. The repo-server caches rendered manifests, and for a Helm chart the version string is the revision it keys on. Same version string, cache hit, no diff, no sync.

The fix wasn't to fight the cache. A hard refresh would have worked once, but the real bug was in our contract: we treated the chart version as a label, while Argo CD (and every human reading a diff) treats it as an identity.

## Options we considered

1. **Hard-refresh after every push.** It works, but it hides the problem. Two different artifacts still share one name, so the version doesn't tell you what's actually running, and rollbacks become guesswork.
2. **Pin by digest.** Precise, but it gives up semver ranges, and every release needs an edit to every Application that uses the chart.
3. **Make the version unique per build.** Every build gets a new version, so every change is a new revision. Ranges keep working.

We went with the third option.

## The decision: a chart version identifies content

The rules are short:

- Any change to chart content produces a new chart version.
- Republishing different content under an existing version isn't allowed.
- The version identifies the content. It isn't a best-effort label.

In practice, the pipeline appends the build number to the base version for official builds:

```
1.4.2-official-20260118.1
```

That's valid semver: base `1.4.2`, prerelease `official-20260118.1`. Ranges need the `-0` suffix, because most semver implementations otherwise ignore prerelease versions.

## The trick: keeping test builds invisible

This is the part I like most. We also build charts from pull requests and private branches and push them to staging so people can test. Those builds must never win a range resolution: not in production, and not in staging unless someone asks for them.

Underscores and arbitrary strings aren't valid semver, so Helm rejects them. The answer was to put the real version inside the prerelease part and give the build a base version of `0`:

```
0-1.4.2-pr-20260118.3
```

Semver parses that as base version `0` with prerelease `1.4.2-pr-20260118.3`. Every real chart starts at `0.1.0` or higher, so a version with base `0` sorts below all of them:

```
1.4.2-official-20260118.1   # picked by the range
1.4.1-official-20260115.4
0.0.1
0-1.4.2-pr-20260118.3       # never picked by a range
```

![Semver ordering: official builds win, test builds never match a range](/assets/img/posts/semver-ordering.svg)

To test one of these builds, you pin `targetRevision` to the exact version. Nothing else picks it up by accident. And because the build type is in the string, anyone looking at a running Application can tell at a glance whether it's an official build or someone's experiment.

A quick check of how Helm treats each format:

```bash
helm package . --version "1.4.2-official-20260118.1"   # valid
helm package . --version "0-1.4.2-pr-20260118.3"       # valid
helm package . --version "1.4.2_pr_20260118.3"         # rejected
```

## The migration gotcha

Semver ranks a release above its own prereleases: `1.1.1` beats `1.1.1-official-BUILD`. So if a cluster runs `1.1.1` and the pipeline starts publishing `1.1.1-official-BUILD`, Argo CD will never move to it.

The fix is a one-time bump of the base version before the first immutable build. `1.1.2-official-BUILD` sorts above `1.1.1`, and from then on every build moves forward. We bumped every infrastructure chart before switching the pipeline over, then watched the first syncs in staging before letting it reach production.

## Trade-offs

- **Version churn.** Every build creates a version. Registries fill up, so you need a retention policy.
- **CI discipline.** The rule only holds if the pipeline enforces it. One manual `helm push` with a reused version brings the problem straight back. Registry-side tag immutability is a good backstop where you can turn it on.
- **Longer version strings.** They're less pretty, but they tell you exactly which build is running, and that's worth a lot during an incident.

## Takeaways

- If a tool caches by version, the version must change whenever the content does. Treat versions as identities.
- Add `-0` to semver ranges if you publish prerelease versions.
- A `0-` base version is a valid-semver way to publish builds that exist but never win a range.
- Bump the base version once before switching to prerelease-style build versions, or your fleet will stay where it is.

Next in the series: what happens on a brand-new cluster, when no chart has values for it yet.
