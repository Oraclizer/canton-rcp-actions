# Implement the interfaces

For a registry that issues holdings on Token Standard V2 and wants to apply the
actions of the draft. The [reference registry](reference-registry.md) shows one
way to do it.

## What you implement

| Interface | Contract | Purpose |
| --- | --- | --- |
| `RegulatoryActionFactory` | One that the registry signs | Applies an action and reverses an effect. Its view lists the actions that you support and the instruments that it covers, and says how you keep identifiers unique |
| `RegulatoryReceiptLog` | One that the registry signs | Shows the receipt of each applied command to its observers |
| `RegulatoryEffect` | One for each freeze, restriction, or custody in force | States what is restrained, in which case, and under whose order |
| `RegulatoryInstruction` | One for each command that awaits the registry | Lets actors leave a command to you when they cannot supply the contracts it needs, and take it back until you have decided on it |

In the reference registry these are `EnforcementRules` (the factory and the
receipt log), `RegistryEffect`, and `PendingInstruction`.

## What you decide

- **Actions.** A registry can support any subset of the six, each with its
  reversal. FREEZE and RESTRICT need no custody accounts and no destinations. If
  your instruments support different actions, give each such group a factory
  whose view names its instruments.
- **Actors.** Which parties may bring a command, for which actions, and with
  the orders of which authorities. A command that ends an effect should come
  from actors that you accept for the action of that effect too. Make the
  actors observers of the factory, so that they can bring a command without
  asking you for anything first.
- **Overrides.** Which authorities may take holdings that an effect of another
  authority restrains. This does not decide which order prevails: the other
  effect stays in force with the quantity that its order set, and the receipt
  names it.
- **Time.** How old the time that a command states can be when it reaches you.
  Leave room for external signing: CIP-0056 aims at 24 hours. Check that time
  and the deadline by assertions on the ledger time. A choice that reads the
  ledger time ties an externally signed command to the time of its
  preparation. A command that names an effect states no time before the `since`
  of that effect, which for a completed instruction is the time of its
  completion.
- **Identifiers.** Whether the ledger rejects a command identifier or a case
  identifier that is used twice (`IdUniqueness_Enforced`) or your own checks
  off the ledger do (`IdUniqueness_Policy`).
- **What a sender reads.** A transfer into a restrained account must not show
  its sender the effect. The reference registry has transfers read a guard
  contract that states the command identifier of each effect, the outstanding
  part of a freeze, and what a restriction bars.
- **Credits under a freeze without an amount.** If each credit changes what a
  transfer reads, credits conflict with each other and with the command that
  ends the freeze. If it does not, a credit that lands after you have prepared
  that command is not among its inputs. The reference registry takes the second
  way.
- **Notice.** From which actors you accept that an order forbids notice to the
  holder. Reject the command of any other actor that says so, and do not apply
  it with notice. How a command says so is fixed: the metadata key
  `cip-<nr>/reg-withhold-notice` with the value `true`. Until the proposal has a
  number, this code writes `cip-tbd/` in place of `cip-<nr>/`.
- **Holdings under a contract of yours.** An allocation or a pending transfer
  holds its holding under a lock and names it. A command that moves such a
  holding ends that contract, or takes the holding out of it, in the same
  transaction. Give your templates the means to do so, or reject the command.
- **Custody accounts.** One for each SEIZE, or accounts that you designate in
  advance for an owner and a custodian. No ordinary operation opens or credits
  an account whose id starts with `cip-<nr>/custody/`.

## What stays fixed

- **The interface package.** While the proposal is a draft, a release of this
  repository can change it. Once the proposal is final, a new typed field is a
  new package, `splice-api-token-regulatory-v2`. Applications find your
  implementation by the id of the package, so take the DAR of a release and do
  not build your own from the text: a comment that is left out changes the id.
- **The legal effect of each name.** A registry does not record an operation as
  a RELEASE unless the holdings return to the holder, or as a SEIZE if the
  holder's title ends.
- **One transaction for a command.** The holding changes, the effect, the
  receipt, and the events of a command happen together or not at all.
- **A command that comes without contracts.** An actor that you accept can
  leave out the input holdings and the choice context. You do not reject its
  command for that: you apply it, or you keep it as a pending instruction.
- **Complete records.** What executes an order with the effect of an action that
  your factory lists goes through a command, and not through another choice of
  your templates. Otherwise the absence of a receipt says nothing.
- **The case.** Every command belongs to a case, and a command that the
  transition table does not list for the state of its case is rejected.

## What you run off the ledger

The interfaces say nothing about services, and a registry needs some:

- a way to hand actors the factory, the contracts that a command needs, and the
  current contract of an effect, as CIP-0056 registries hand out the context of
  a transfer;
- upkeep that marks holdings that a freeze restrains without a mark, and
  recreates an effect whose view trails;
- the token metadata API of CIP-0112, which reports an instrument as paused
  while an effect on the whole instrument is in force, and which lists
  `splice-api-token-regulatory-v1` among the `supportedApis` of each instrument
  that a factory covers, so that a wallet can tell.

The reference registry has none of them. Its tests call the choices that such
services would call.

## What you build against

The interface package depends on two packages of the token standard, and the
reference registry on five. This repository pins them by commit and SHA-256
digest. They are the files that Splice 0.8.3 publishes under `daml/dars`:

| Package | Version | Package ID |
| --- | --- | --- |
| `splice-api-token-metadata-v1` | 1.0.0 | `4ded6b668cb3b64f7a88a30874cd41c75829f5e064b3fbbadf41ec7e8363354f` |
| `splice-api-token-holding-v1` | 1.0.0 | `718a0f77e505a8de22f188bd4c87fe74101274e9d4cb1bfac7d09aec7158d35b` |
| `splice-api-token-holding-v2` | 1.0.0 | `4b7ecfc366d79ccc5ed07c80f26fe489cf2dfd43ce2856c06a78e6a048db7032` |
| `splice-api-token-transfer-instruction-v2` | 1.0.0 | `29317e3b7b165d2bbf16721bcca0ec4869e53eddb2738bddf790d61af28e0099` |
| `splice-api-token-transfer-events-v2` | 1.0.0 | `5c1097a9bad0af4bcfe6d3fb0fe55112d3d11f18eae57ddfb14c20836fee226c` |

The interface package and the registry target Daml-LF 2.1, as the token
standard packages do, and build with the Daml SDK 3.5.2. Build the interface
package in place, as the [README](../README.md#getting-started) describes, which
gives it the id in [`daml/package-ids.lock`](../daml/package-ids.lock), and
depend on its DAR under `.daml/dist`.

## Check your registry

Run the conformance suite against it, as [Requirements and
tests](conformance.md#testing-another-registry) describes. The rows of that
page with the basis **Draft** are what the proposal requires, recommends, or
allows, in the words of each row. The rows with the basis **Registry** are
choices of the reference registry, and yours can differ.
