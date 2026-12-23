# Changelog

Changes that a registry, a wallet or an integrator can observe. Versions follow
[Semantic Versioning](https://semver.org/). Before 1.0.0 every version may
change package names, metadata keys and rules, because the proposal that this
code implements is a draft. A version with a suffix such as `-draft.1` is a
pre-release.

## [Unreleased]

## [0.1.0-draft.1] - 2026-12-23

A pre-release of the interface package of the draft proposal, a reference
registry and the conformance suite.

### Added

- The interface package `splice-api-token-regulatory-v1` with the
  `RegulatoryActionFactory`, `RegulatoryInstruction`, `RegulatoryEffect` and
  `RegulatoryReceiptLog` interfaces and their types.
- A reference registry on Token Standard V2 that supports the six actions
  (FREEZE, SEIZE, CONFISCATE, LIQUIDATE, RESTRICT, RECOVER) and the three
  reversals (UNFREEZE, RELEASE, UNRESTRICT), for one account or for a whole
  instrument.
- Effect contracts for every freeze, restriction and custody in force, marked
  holdings with a lock of Token Standard V2, and custody accounts whose owner
  is still the holder. The holdings can be read through the CIP-0056 interface
  too, where marked ones read as locked.
- Freezes for an amount that can exceed the balance, with the part that is
  still outstanding restrained from later receipts in the order of the
  commands.
- Overrides, by which a command of one case takes holdings that another case
  restrains and the receipt records it.
- Pending instructions for commands that come without the contracts they need,
  which the registry completes or rejects and an actor can withdraw.
- Signed records of the gaps between the hashes of the command and case
  identifiers that were used, so that the ledger rejects a reused one.
- A conformance suite of 146 Daml Script tests, with the list of requirements
  and tests in `docs/conformance.md`. After every command the suite checks each
  field of the receipt and of the effect, who receives them, and the holdings
  that the transaction created and archived.
- Guides for implementing the interfaces, for reading enforcement, and for
  testing another registry with the suite.
- `daml/package-ids.lock` with the ids of the packages, which the build
  compares, and `dpm build --all` at the root of the repository, which builds
  the three packages.
- `scripts/test-on-canton.sh`, which runs tests of the suite on a Canton
  sandbox. CI runs one from each module there.
- Releases that carry the three DARs, their SHA-256 digests and their package
  ids.

[Unreleased]:
https://github.com/Oraclizer/canton-rcp-actions/compare/v0.1.0-draft.1...HEAD
[0.1.0-draft.1]:
https://github.com/Oraclizer/canton-rcp-actions/releases/tag/v0.1.0-draft.1
