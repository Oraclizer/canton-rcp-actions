# splice-api-token-regulatory-v1

The interface package that the draft proposes: `RegulatoryActionFactory`,
`RegulatoryInstruction`, `RegulatoryEffect`, `RegulatoryReceiptLog`, and their
types, in one module. Its source is the interface section of the draft. Once
the draft is public, CI compares the two.

The package is not part of Splice, and while the proposal is a draft a release
of this repository can change it. Upload it only to a participant node that you
can discard.

- To implement the interfaces in a registry, start with [Implement the
  interfaces](../../docs/implementing.md).
- To read effects and receipts from a wallet, a venue, or an audit tool, start
  with [Read enforcement](../../docs/reading-enforcement.md).
