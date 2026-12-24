<div align="center">
  <picture>
    <source media="(max-width: 505px), (min-width: 768px) and (max-width: 801px)" srcset="docs/assets/canton-rcp-actions-banner-mobile.svg">
    <source media="(max-width: 1121px)" srcset="docs/assets/canton-rcp-actions-banner-medium.svg">
    <img src="docs/assets/canton-rcp-actions-banner.svg" alt="Canton RCP Actions, the reference implementation of a CIP draft: six regulatory actions on Canton Network Token Standard V2" width="860">
  </picture>

  <p><strong>Freeze, seize, confiscate, liquidate, restrict, and recover as six typed commands on Canton Network Token Standard V2, so that the ledger shows which legal act a registry applied, and under whose order.</strong></p>

  [![CI](https://github.com/Oraclizer/canton-rcp-actions/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Oraclizer/canton-rcp-actions/actions/workflows/ci.yml)
  [![Paper](https://img.shields.io/badge/arXiv-2603.29278-b31b1b.svg)](https://arxiv.org/abs/2603.29278)
  [![Daml](https://img.shields.io/badge/daml-3.5.2-1f6feb.svg)](daml/rcp-actions-registry/daml.yaml)
  [![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)

  [Why](#why-typed-actions) |
  [Packages](#packages) |
  [How it works](#how-an-order-reaches-a-holding) |
  [Getting started](#getting-started) |
  [Conformance](#conformance) |
  [Assurance](#assurance) |
  [Status](#status-of-the-proposal)
</div>

> **Unaudited draft. Not for production.** This is the Daml reference
> implementation and conformance suite of a draft Canton Improvement Proposal
> (CIP). The draft has not been submitted, and its text is not public yet.
> [Requirements and tests](docs/conformance.md) states what it requires.
> Package names, metadata keys, and rules can change before the proposal is
> final.

## Why typed actions

A registry on Canton can already freeze, move, or cancel a holding with its own
templates. What the ledger then shows is a change of holdings with a free-text
reason. A wallet, a venue, a custodian, or an auditor cannot tell custody
pending a decision from a final confiscation unless it integrates with that
registry.

The Regulatory Compliance Protocol (RCP) gives each of six actions one legal
effect: whether it can be reversed, and who owns the holdings afterwards.

| Action | Legal effect |
| --- | --- |
| FREEZE | A temporary hold. Holdings stay where they are, and their owner cannot move them. UNFREEZE lifts it. |
| SEIZE | Custody pending a decision. Holdings move to a custody account that the holder still owns. RELEASE returns them. |
| CONFISCATE | Forfeiture. Holdings move for good to the account that the order names, and the holder's title ends. |
| LIQUIDATE | A forced conversion, typically a sale, to satisfy a debt or default. It cannot be undone. |
| RESTRICT | A bar on sending, receiving, or both. UNRESTRICT lifts it. |
| RECOVER | Holdings that another holder has go back to their rightful owner. It cannot be undone. |

RCP began as a [study](https://arxiv.org/abs/2603.29278), by the maintainer of
this repository and a co-author, of the guidance on tokenized assets of 15
bodies: regulators, international organizations, and the industry association
ISDA. [ERC-8319](https://eips.ethereum.org/EIPS/eip-8319), an ERC in Draft
status that the maintainer wrote with two co-authors, defines the six actions
for Ethereum. The set of six is RCP's own synthesis of that guidance, since no
regulator publishes such a list. An action means the same on both networks.
[Where the actions come from](docs/rcp.md) has the sources.

## What the reference registry does

- **Title stays visible in a seizure.** Seized holdings sit in a custody
  account that the holder still owns. A wallet can read that account through
  the V2 holding interface, and through the CIP-0056 interface the holdings
  read as locked.
- **Orders can overlap.** Freezes from different authorities add up. A command
  that takes what another order restrains names the effect of that order, and
  its receipt records which order took effect.
- **A freeze can exceed the balance.** What the account receives later is
  restrained until the amount is reached.
- **The case stays private.** Whoever pays into a frozen account is shown the
  identifier of each effect in force, what a freeze still has to restrain, and
  what a restriction bars. The authority, the order, the case, and the balance
  stay hidden. The holder does not see a command that still awaits the
  registry.
- **Notice can be withheld.** If the order forbids notice, the holder gets no
  receipt. A command that marks or moves holdings still shows the holder an
  event with the name of the action, because the token standard reports every
  change of a holding.
- **A reused identifier fails on the ledger.** Daml contract keys are not
  unique, so the registry signs records of the gaps between used identifiers,
  and a used one fits no gap.

Two conditions come with this design. [Trust
boundaries](docs/trust-boundaries.md) has the details.

- **Participant nodes have a say in a move.** SEIZE, CONFISCATE, LIQUIDATE, and
  RECOVER are accepted only while the participants of the holder and of the
  provider of its account keep the registry's packages vetted. If one of them
  withdraws the vetting, the holdings cannot leave the account either. A FREEZE
  or a RESTRICT does not depend on it if it names no holdings, gives no notice,
  and ends no effect that they observe.
- **The registry is trusted.** Nothing on the ledger stops a registry from
  applying an action that no order requires. The receipt names the order and
  the actors, so that others can check them.

## Packages

| Path | Contents | Start with |
| --- | --- | --- |
| [`daml/splice-api-token-regulatory-v1`](daml/splice-api-token-regulatory-v1) | The interface package that the proposal defines: `RegulatoryActionFactory`, `RegulatoryInstruction`, `RegulatoryEffect`, and `RegulatoryReceiptLog`, with their types | [`V1.daml`](daml/splice-api-token-regulatory-v1/daml/Splice/Api/Token/Regulatory/V1.daml), the interface section of the draft. Once the draft is public, CI compares the two |
| [`daml/rcp-actions-registry`](daml/rcp-actions-registry) | A reference registry with all six actions and their three reversals | [The reference registry](docs/reference-registry.md), which maps its modules |
| [`daml/rcp-actions-conformance`](daml/rcp-actions-conformance) | The conformance suite, as Daml Script tests | [Requirements and tests](docs/conformance.md) |
| [`scripts`](scripts) | Fetching the pinned token standard packages, building, and testing | [Getting started](#getting-started) |
| [`docs`](docs) | Guides, requirements, trust boundaries, and where the actions come from | [Guides](#guides) |

The interface package carries the name that the proposal gives it. It is not
part of Splice, and the name joins the namespace of the token standard only if
the proposal is accepted.

What the reference registry implements of the token standard:

| Token standard interface | Reference registry |
| --- | --- |
| `HoldingV2`, `TransferEventsV2` | Implemented |
| `HoldingV1` | Implemented, so that a wallet that knows only CIP-0056 can read holdings |
| `TransferInstructionV2` | `TransferFactory` only. A transfer completes in one step |
| `AllocationV2`, `AllocationInstructionV2`, `AllocationRequestV2` | Not implemented |
| Token metadata API | Not implemented. It is a service off the ledger |

### Versions

While the proposal is a draft, the three packages carry the version of the
[release](https://github.com/Oraclizer/canton-rcp-actions/releases), and any
release can change them. Once the proposal is final, the
interface package is not changed in place: a new typed field ships as
`splice-api-token-regulatory-v2`, and a template can implement both versions.

Upload these packages only to a participant node that you can discard. A
participant keeps what it was given under a package name and checks every later
version against it, so a draft that was uploaded can block the final package.

## How an order reaches a holding

<div align="center">
  <picture>
    <source media="(max-width: 505px)" srcset="docs/assets/action-path-mobile.svg">
    <source media="(max-width: 1121px)" srcset="docs/assets/action-path-medium.svg">
    <img src="docs/assets/action-path.svg" alt="Structure of the reference registry: an actor sends a command to the action factory and gets the result or a pending instruction; the registry keeps effect contracts, records receipts and marks or moves holdings; the holder sees marked holdings in a Token Standard V2 wallet and gets the receipt unless the order forbids notice; observers receive the receipt and read the effects in force" width="900">
  </picture>
</div>

1. An actor that the registry accepts sends one command: the action, the
   instrument, one account or the whole instrument, the authority with its
   order, and the case. A case is the chain of commands from one action to its
   reversal or to a final transfer.
2. The registry checks the actor, the fields, and the state of the case. An
   actor that cannot see the contracts a command needs leaves it as a pending
   instruction, which the registry completes or rejects and the actor can
   withdraw. A registry hands out those contracts off the ledger, and this
   repository contains no such service.
3. One transaction locks the holdings in place or moves them, creates the
   effect contract of a freeze, a restriction, or a custody, and records a
   typed receipt for the observers of the command.
4. A reversal ends the effect that it names. A confiscation, a liquidation, and
   a recovery close their case for good.

<details>
<summary>A command and its receipt</summary>

A court seizes 60.0 of the bonds in Alice's account. The identifiers state no
facts of the case, because a payer can read the one of the command and the
holder can read both:

```daml
exerciseCmd factoryCid RegulatoryActionFactory_Apply with
  actors = [court]
  command = ActionCommand with
    commandId = "c-7f3a9c"
    action = RA_Seize
    instrumentId = bond
    scope = Scope_Account aliceAccount
    amount = Some 60.0
    custodian = Some custodian
    destination = None
    restriction = None
    caseId = "k-51d0e2"
    continues = None
    overrides = []
    authority = Authority with
      party = Some court
      id = "court.example"
      reference = "Order 118"
    provenance = None
    observers = [auditor]
    requestedAt = now
    executeBefore = None
    meta = emptyMetadata
  inputHoldingCids = aliceHoldingCids
  extraArgs = suppliedByTheRegistry
```

The holdings move to a custody account whose owner is still Alice. The receipt
reaches Alice, the custodian, the court, and the auditor:

| Field of the receipt | Value |
| --- | --- |
| `kind` | `RCK_Action RA_Seize` |
| `amount` | `Some 60.0` |
| `source` | Alice's account |
| `destination` | The custody account: owner Alice, provider the custodian |
| `authority` | `court.example`, with the reference `Order 118` and the court's party |
| `actors` | The court |
| `caseId` | `k-51d0e2` |

</details>

## Getting started

You need:

- [`dpm`](https://docs.canton.network/sdks-tools/cli-tools/dpm) on your `PATH`,
  with the Daml SDK 3.5.2 (`dpm install 3.5.2`);
- a JDK, version 17 or later, which the test runner needs;
- `curl`, and `sha256sum` or `shasum`.

The scripts are POSIX shell. They run on Linux, and on Windows under WSL.

```sh
git clone https://github.com/Oraclizer/canton-rcp-actions.git
cd canton-rcp-actions
./scripts/build-and-test.sh
```

The script fetches the token standard packages from
[canton-network/splice](https://github.com/canton-network/splice) at a pinned
commit, checks their SHA-256 digests, builds the three packages in a temporary
directory, and runs the suite. A run takes about three minutes on a laptop.

To keep the built packages, build them in place. Each package then has its DAR
under `.daml/dist`:

```sh
./scripts/fetch-token-standard.sh
dpm build --all
```

With the packages in place, `./scripts/test-on-canton.sh` runs one test from
each module on a Canton sandbox. That takes about three minutes.

### Guides

- [Implement the interfaces](docs/implementing.md) in your own registry.
- [Read enforcement](docs/reading-enforcement.md) from a wallet, a venue, or an
  audit tool.
- [Test another registry](docs/conformance.md#testing-another-registry) with
  this suite.
- [The reference registry](docs/reference-registry.md): its contracts and its
  choices.
- [Trust boundaries](docs/trust-boundaries.md): who has to be trusted for what.
- [Enforcement across networks](docs/other-networks.md): how the terms
  correspond where an asset is also on another network.

## Conformance

The suite has 158 tests. CI builds the packages and runs all of them on every
change, and it runs ten of them, one from each module, on a Canton sandbox too.
[Another workflow](https://github.com/Oraclizer/canton-rcp-actions/actions/workflows/canton.yml),
which is started by hand, runs the whole suite there. The sandbox has one
participant node: the suite does not test several participants, contention, or a
participant that withdraws its vetting.

- One test tries the six actions in each of the five states of a case, and the
  three reversals in the four states that have an effect to name. Of these 42
  pairs, the 18 transitions of the
  [table](docs/conformance.md#section-6-cases-and-transitions) are applied and
  the other 24 are rejected.
- After every command that succeeds, in any test, the suite compares the
  receipt and the effect with the command field by field, and checks who
  receives them, the events, and the lock on every holding. A test of a
  rejection checks the reason.
- One test runs a pseudo-random history of 80 steps and checks the rules after
  each.
- The suite reaches the registry through one module, `RegistryUnderTest.daml`.
  To [test another registry](docs/conformance.md#testing-another-registry),
  replace that module and name the package of that registry as the dependency.
  A registry of another shape also needs its own version of some tests. So far
  the suite has run against the reference registry only.

[Requirements and tests](docs/conformance.md) maps the requirements of the
draft to the tests, names those that no test covers, and marks the rows that
are choices of the reference registry. Allocations, settlement, burns by
owners, and the token metadata API are outside the reference registry and the
suite.

## Assurance

Both Isabelle/HOL developments below are the work of the maintainer of this
repository.

- **Transitions.** Twelve of the eighteen transitions correspond to a model
  [mechanized in
  Isabelle/HOL](https://github.com/Oraclizer/formal-verification/blob/main/Cross_Domain_State_Preservation/Regulatory_Instance.thy)
  ([arXiv:2604.03844](https://arxiv.org/abs/2604.03844)). Nine are the same.
  The other three are the reversals, which return the asset to its unrestrained
  state in the model and close the case here. Two properties are proved of the
  model: a confiscated case accepts no command, and confiscation can be reached
  from every state that is not closed.
- **Meaning of the actions.** A second development in Isabelle/HOL
  ([arXiv:2608.29134](https://arxiv.org/abs/2608.29134), with its sources in
  [Oraclizer/erc-trust](https://github.com/Oraclizer/erc-trust)) defines how
  the six actions and their reversals execute on an Ethereum token model,
  LIQUIDATE and RECOVER included.
- **Pinned inputs and outputs.** The SDK is fixed by version and digest, and
  the token standard packages by commit and SHA-256 digest.
  [`daml/package-ids.lock`](daml/package-ids.lock) has the ids of the three
  packages, and CI compares them with what it builds. A release carries the
  DARs with their digests and ids.

The proofs are about models. Overlapping cases, overrides, and the transitions
of LIQUIDATE and RECOVER are outside the first one. The Daml code is tested and
not formally verified, and nothing here has had an independent security audit.
The [disclaimer](DISCLAIMER.md) says what the repository does and does not
establish.

## Status of the proposal

"Regulatory Compliance Protocol Actions" is a draft for the Standards Track of
the [Canton Improvement Proposals](https://github.com/canton-foundation/cips).
It has not been submitted yet. Once it is, this section will link its pull
request and its discussion.

The proposal, ERC-8319, the study, and the papers on the two Isabelle/HOL
developments have the same lead author, Jinwook Kim, who maintains this
repository. Oraclizer Labs, Inc. holds the copyright of the code.

## Contributing, support, and security

See [Contributing](CONTRIBUTING.md), [Support](SUPPORT.md),
[Governance](GOVERNANCE.md), and the [security policy](SECURITY.md), which says
how to report a vulnerability privately. To cite the repository, use
[CITATION.cff](CITATION.cff).

## License

[Apache License 2.0](LICENSE). The token standard packages that the scripts
download are part of Splice and stay under their own Apache-2.0 license.

Canton and Daml are trademarks of Digital Asset (Switzerland) GmbH. Digital
Asset is not affiliated with this repository and has not sponsored or endorsed
it, and neither has the Canton Foundation.
