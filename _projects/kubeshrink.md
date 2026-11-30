---
title: KubeShrink
order: 1
summary: Find out why your Kubernetes cluster won't shrink. A read-only, evidence-first explanation of what keeps each node and why team bin-packing is low.
stack: Go, Kubernetes, Prometheus, Helm
status: Early proof of concept (v0.1, unreleased)
repo: https://github.com/atiasadir/kubeshrink
---

## The problem

A team lowers replicas for the weekend, say from 3 to 1, but the bill and the node-hours stay flat. The reason is usually spread across several controllers that each act correctly on their own: replica floors (HPA, KEDA, scheduled downscalers), placement policy (affinity, taints, topology spread, PodDisruptionBudgets) and the node autoscaler (Cluster Autoscaler or Karpenter). Each reports its own piece, if at all. Nobody joins them into one answer.

## The design

- **Levels** are what you ask about: `explain cluster`, `explain team`, `explain node`.
- **Layers** are where a cause sits: `replicas`, `requests`, `policy`, `nodes`.
- **Every statement is a finding** with evidence, severity, confidence, competing explanations and unknowns. A node with no blocker is "no blocker found", never "removable".
- **Deterministic rules only.** No model calls; no data leaves your machine.
- **Read-only by construction.** Only `list` calls, never Secrets or ConfigMaps, explicit `--context` for live clusters.

It runs offline on a `kubectl` export, live, as a `kubectl shrink` plugin, or in-cluster exporting Prometheus metrics.

## Links

- Source: [github.com/atiasadir/kubeshrink](https://github.com/atiasadir/kubeshrink) (Apache 2.0)
- Design: [docs/DESIGN.md](https://github.com/atiasadir/kubeshrink/blob/main/docs/DESIGN.md)
