---
title: "Why I built KubeShrink: the cluster that wouldn't shrink"
description: Replicas went down, the node count didn't. Why that happens, and a read-only tool that explains it with evidence.
tags: [kubernetes, autoscaling, karpenter, finops]
image: /assets/images/social/why-i-built-kubeshrink.png
date: 2026-11-30
---

A team lowers its replicas for the weekend, from 3 to 1. Monday the bill arrives, and the node-hours are flat. Pods request a third of what the nodes offer, yet the nodes stay.

## Nobody is wrong, so nobody has the answer

The reason is rarely one setting. It is spread across controllers that each act correctly on their own:

- **Replicas.** An HPA `minReplicas`, a KEDA `minReplicaCount`, paused scaling, or a downscaler that disagrees with an HPA floor.
- **Policy.** Required anti-affinity, taints, topology spread, a PodDisruptionBudget with no room, a `do-not-disrupt` annotation, local storage.
- **Nodes.** Cluster Autoscaler thresholds, or a Karpenter NodePool that only consolidates empty nodes.

Each tool reports its own piece. What you want is one sentence that joins them: *this node is still here because pod X has nowhere else to go, and pod Y exists only because two autoscalers both insist on 2 replicas.*

## What KubeShrink does

[KubeShrink](https://github.com/atiasadir/kubeshrink) reads your Kubernetes objects, read-only, and explains what keeps each node, which team holds how much idle capacity, and which settings keep the pods around.

```sh
kubeshrink explain cluster -f examples/team-bin-packing
kubeshrink explain team checkout -f examples/team-bin-packing
kubeshrink explain node general-a -f examples/team-bin-packing
```

On the synthetic example in the repo:

```text
4 node(s) run; by requests alone their pods would fit on 2. Pods request 31% of allocatable CPU
and 19% of memory. Verdicts: 4 blocked, 0 possibly blocked, 0 with no blocker found.
```

It then lists what keeps the nodes, the workloads held at a replica floor, and the namespaces ranked by the idle capacity they hold.

## Design choices

- **Every statement is a finding with evidence**, a confidence level, competing explanations and unknowns.
- **Absence of evidence is not proof.** A node with no blocker is "no blocker found", never "removable".
- **Read-only by construction.** Only `list` calls, never Secrets or ConfigMaps. Works offline on a `kubectl` export.
- **Deterministic rules first.** No model calls; an AI layer comes only once the rules prove worth building on.
- **Honest about prior art.** Cluster Autoscaler and Karpenter already explain part of this; KubeShrink quotes their events and joins them with replica-layer causes.

## Try it

It is an early proof of concept (v0.1). Requires Go 1.26+:

```sh
git clone https://github.com/atiasadir/kubeshrink && cd kubeshrink
make build && ./bin/kubeshrink explain cluster -f examples/team-bin-packing
```

Feedback and contributions are welcome.
