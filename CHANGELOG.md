# Changelog

Changes that a registry, a wallet or an integrator can observe. Versions follow
[Semantic Versioning](https://semver.org/). Before 1.0.0 every version may
change package names, metadata keys and rules, because the proposal that this
code implements is a draft. A version with a suffix such as `-draft.1` is a
pre-release.

## [Unreleased]

The packages follow a revision of the draft proposal, which is not public yet.
[Requirements and tests](docs/conformance.md) states what it requires now. The
packages have version 0.2.0 and new ids.

### Added

- `requestedAt` in both kinds of command, the time that the actors state. A
  registry rejects a time that is in the future, older than the tolerance it
  documents, or before the effects that the command names took force.
- `RegulatoryInstruction_Withdraw`, by which each actor takes back a command
  that awaits the registry, through the interface.
- A frozen case can also end in a LIQUIDATE or a RECOVER, which move what the
  freeze restrains.
- A policy for overrides in the reference registry. It accepts one by the
  authority that ordered the effect, by an authority above it, and where
  `overrideGrants` names the two authorities.
- `instrumentIds` in the view of the factory, the instruments that it covers.
- A guide to [enforcement across networks](docs/other-networks.md).
- A workflow that is started by hand and runs the whole suite on a Canton
  sandbox.

### Changed

- `appliedAt` in a receipt and `since` in an effect give the time that was
  stated for the command, or for the completion of a pending instruction. No
  choice of the reference registry reads the ledger time, so an externally
  signed command is not tied to the time of its preparation.
- The receipt of a RELEASE states the quantity that it returned.
- The receipt of a command that ends an effect also reaches the observers of
  that effect.
- The lock of a marked holding has the `context` `Restrained under CIP-tbd`, in
  place of `cip-tbd/restrained`, because wallets show it. `tbd` stands for the
  number that the proposal does not have yet.
- The metadata key of a command whose order forbids notice is
  `cip-tbd/reg-withhold-notice`, which the draft now defines, in place of
  `registry.example/withhold-notice`. Another value than `true` is rejected.
- `PendingInstruction_Complete` takes the time of the completion.
- The draft now requires these rules, which the reference registry already
  applied:
  - `provenance` is an algorithm prefix and a hex digest;
  - a mint counts as a delivery to the account;
  - no CONFISCATE, LIQUIDATE, or RECOVER credits a custody account, and only a
    CONFISCATE credits the burn account;
  - a command takes its input holdings in the order in which it names them;
  - nothing but a RELEASE closes a custody that overrides have emptied;
  - only a SEIZE opens an account under `cip-tbd/custody/`;
  - the receipt of an UNRESTRICT states the restriction that it lifts, and that
    of the RELEASE of an empty custody the account of the holder.
- LIQUIDATE is described as a forced conversion, typically a sale, as in
  ERC-8319, and no longer as a forced sale or delivery.
- An empty `caseId` is rejected.
- The token standard packages come from the commit of the Splice release 0.8.3.
  The files are the same as before.

### Removed

- `requestedAt` from `RegulatoryInstructionView`, because the command states
  it.
- `PendingInstruction_Withdraw`, which the choice of the interface replaces.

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
