# Trust boundaries

Who has to be trusted for what in the reference registry, what the ledger
enforces, and what stays outside it.

## Parties

| Party | What it does | What limits it |
| --- | --- | --- |
| Registry | Administers the instrument, signs every holding, effect, and receipt log, accepts actors, and completes or rejects pending instructions. [Some commands](reference-registry.md#commands-that-need-the-registry) need it among their actors | The rules of its own templates: the transition table, the checks on each command, and the single use of identifiers |
| Actor | Applies or reverses an action through the factory, and can withdraw a command that awaits the registry | The registry accepts it for that action and instrument, or the command is rejected. A command that ends an effect also needs actors that the registry accepts for the action of that effect |
| Authority | The court, regulator, or other body whose order a command executes. Every command names it. When it has a party on the ledger and the command names that party, the party is one of the actors and confirms the transaction | The registry lists the party of each authority that acts on the ledger, and a command can name no other party as the authority's. The ledger records who ordered an action. It does not decide whether the order is lawful |
| Holder | Owns holdings and moves them under the token standard | Cannot move a restrained holding, and cannot send or receive against a restriction. In this registry the holder is an observer of its holdings and not a signatory, so no command needs the holder's confirmation. The holder's participant node still has a say: see "Participants" below. Unless the order forbids notice, the holder receives the receipt. The event log shows the holder every change of its holdings either way ([what withheld notice covers](reading-enforcement.md#what-withheld-notice-covers)) |
| Custodian | Is the provider of a custody account. The holder cannot be its own custodian | Custody holdings stay locked. They move only by a RELEASE, a CONFISCATE, a LIQUIDATE, or a RECOVER of their own case, or by a command that overrides the custody |
| Observer | Receives the receipts of the commands it is named in and reads the effects in force | Sees only what it is an observer of, or what is disclosed to it |

## What the ledger enforces

- **One transaction for each command.** The holding changes, the effects that
  are created, recreated or archived, the receipt and the event log entries of
  a command happen together, or the command fails and changes nothing.
- **One use of each identifier.** A command identifier is used once, and a
  case identifier starts one case. The registry keeps signed records of the
  gaps between the hashes of the identifiers that were used. A command names
  the gap that its identifier falls into, and an identifier that was used
  before falls into no gap, so the command fails on the ledger. A hash does
  not keep an identifier secret from someone who can guess it.
- **The transition table.** A command that the table does not list for the
  current state of its case is rejected. A closed case accepts no command.
- **Restraints on ordinary operations.** A transfer cannot consume a holding
  that a freeze or a custody restrains, cannot leave or reach an account
  against a restriction, and cannot move an instrument that is frozen as a
  whole.
- **Accepted actors.** A command from an actor that the registry does not
  accept for that action and instrument is rejected. An authority party that
  a command names has to be one of its actors and the party that the registry
  lists for that authority.
- **Accepted overrides.** A command that takes holdings which an effect of
  another authority restrains is rejected unless the registry's policy lets the
  one authority override the other.

## Participants

Canton accepts a transaction only if every participant node that is informed
about it has vetted the packages it uses. A party is informed when a contract
that it signs is used, and when one that it observes is created or archived.

- A holder is an observer of its holdings, and so is the provider of its
  account. If the participant of either withdraws its vetting of the registry's
  packages, a command that moves those holdings (SEIZE, CONFISCATE, LIQUIDATE,
  RECOVER) is not accepted. The holdings cannot leave the account either,
  because every transfer needs the same packages.
- A FREEZE or a RESTRICT that names no holdings, withholds notice, and ends no
  effect that they observe informs neither of them, so it is applied whatever
  their participants do. With notice, both are informed and the same condition
  applies.
- Every observer of an effect is informed when the effect ends or is
  recreated, as it is when another command overrides it. An observer whose
  participant has withdrawn its vetting therefore blocks the reversal, so
  observers are parties whose participants the registry can rely on.

A registry that has to move holdings against a holder who does not cooperate
keeps these parties on participants that it can rely on. The conformance suite
runs on one participant and does not test these cases.

## What stays outside

- **Lawfulness.** A conforming registry can execute an unlawful order as
  faithfully as a lawful one. The receipt makes the order and the actors
  auditable and validates neither.
- **The registry itself.** Holders trust the registry and the actors it accepts
  with the actions it supports. Nothing on the ledger stops a registry from
  applying an action that no order requires.
- **Identity and eligibility.** Who a party is, and whether it may hold an
  instrument, is decided elsewhere.
- **Off-ledger interfaces.** This repository has no HTTP service. The token
  metadata API, through which a registry reports an instrument as paused, and
  any service that hands an actor the contracts a command needs are not
  implemented here.
- **Other networks.** Carrying an action to or from another network, and
  proving there that a command was applied, is outside this code. [Enforcement
  across networks](other-networks.md) says how the terms correspond.

## Limits of this implementation

The reference registry has not been run on a production network and has had no
independent security audit. A registry that moves real assets needs its own
review of authorization, key management, privacy, and the cost of each
transaction.
