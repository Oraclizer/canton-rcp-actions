# rcp-actions-registry

A reference registry on Token Standard V2 that applies the six actions of the
draft and their three reversals. It signs all of its contracts.

[The reference registry](../../docs/reference-registry.md) maps its templates
and modules and lists the choices that it makes where the draft leaves room.
The entry point for reading the code is
[`Registry.daml`](daml/RcpActions/Registry.daml).

The registry has one-step transfers and no allocations, no settlement, and no
burns by owners. It has not been run on a production network and has had no
independent security audit.
