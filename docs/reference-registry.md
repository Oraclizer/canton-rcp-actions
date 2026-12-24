# The reference registry

How [`rcp-actions-registry`](../daml/rcp-actions-registry) applies the actions
of the draft on Token Standard V2. The registry signs all of its contracts.
[Requirements and tests](conformance.md) says what the draft requires, and this
page says how this registry meets it and what it chose where the draft leaves
room.

## Contracts

| Template | Role |
| --- | --- |
| `RegistryHolding` | A holding, with the marks of the effects that restrain it. It implements the holding interfaces of both versions of the token standard |
| `RegistryEffect` | A FREEZE, a RESTRICT, or a SEIZE in force. Only its observers see it |
| `Guard` | What a transfer reads in place of the effects: which effects are in force on an account or on an instrument, what they still have to restrain, and what they bar |
| `TokenRules` | Transfers by owners, and the registry's own choices to open accounts and to issue, mark, and merge holdings |
| `EnforcementRules` | The factory for actions and reversals, the registry's policy, and the receipt log |
| `PendingInstruction` | A command that awaits the registry. Its actors sign it as well |
| `UnusedIds` | Records of unused identifiers, which make the ledger reject an identifier that is used twice |

A command runs through `EnforcementRules`. It checks the command against
`CommandRules` and the policy, has `Handlers` change the holdings and the
guards, and creates the effect and the receipt. What a freeze restrains is
decided in one module, `Restraint`. The header of
[`Registry.daml`](../daml/rcp-actions-registry/daml/RcpActions/Registry.daml)
maps the modules.

## An identifier is used once

Contract keys in Daml are not unique, and a contract cannot show that an
identifier is missing from a list unless it carries the whole list. The
registry therefore records the gaps between the hashes of the identifiers that
were used. A command brings the gap that its identifier falls into and replaces
it with the gaps on either side. The hash of a used identifier lies in no gap,
so a second use fails on the ledger.

Each record has a constant size. Two commands conflict only if their
identifiers fall into the same gap, and a new registry starts with sixteen gaps
for each kind of identifier. A hash does not keep an identifier secret from
someone who can guess it.

## What a transfer reads

A transfer or a mint reads no effect. It reads one guard for each account and
instrument that it touches, and fails without them, so no transfer gets around
an effect by leaving a guard out. A guard states the `commandId` of each effect
in force, the outstanding part of a freeze, and what a restriction bars. It
says nothing about the authority, the order, the case, or what the account
holds.

The guard of a custody account also counts what the custody has gained and
names the account from which its holdings were taken. No transfer or mint
credits a custody account.

## Commands that need the registry

The ledger cannot see whether an account holds more than a command names. The
registry therefore has to be among the actors of a command that creates or
enlarges the outstanding part of a freeze, that continues a freeze with an
outstanding part, or that ends a freeze without an amount. An authority leaves
such a command to the registry as a pending instruction.

## What runs off the ledger

This package has no services. A registry in use looks up the contracts that a
transfer or a command needs and discloses them, marks holdings that a freeze
restrains, recreates effects whose view trails, and reports an instrument as
paused through the token metadata API while an effect on the whole of it is in
force.

## Choices where the draft leaves room

Another conforming registry may decide these points differently. The rows of
[Requirements and tests](conformance.md) with the basis **Registry** are the
tests of these choices.

- **Notice.** The registry accepts from every actor the statement that its order
  forbids notice, and the receipt records it with the actors and the authority.
  A registry in use can accept it from some actors only. The receipt then does
  not reach the holder or the provider of its account, also where they saw an
  effect that the command overrides.
- **Keys of the registry.** The choice context keys of the registry start with
  `registry.example/`. A registry in use puts its own DNS name there, as the
  token standard recommends.
- **Policy.** `EnforcementRules` states the policy, where the actors can read
  it. An actor is accepted for a list of actions, with their reversals, and for
  the authorities whose orders it may bring. An agent that brings the order of
  an authority leaves `authority.party` out. To change the policy, the registry
  creates a new contract and archives the old one, because the ledger does not
  tell which of two such contracts is in force.
- **Overrides.** An authority can override its own effects of another case,
  those of an authority that it supersedes, and those for which
  `overrideGrants` names the two authorities. This does not decide which order
  prevails: the overridden effect stays in force with the amount that its order
  set, and the receipt names it.
- **Time.** A command is accepted from its `requestedAt` on, until
  `timeTolerance` has passed and before its `executeBefore`. No choice of the
  registry reads the ledger time, so an externally signed command can be
  prepared well before it is submitted. An actor whose clock runs ahead of the
  ledger states a time a little earlier, since a time in the future is
  rejected.
- **Input holdings.** A command that moves an amount takes its input holdings
  in the order given and returns the rest to the account. A command that
  continues a freeze can name unmarked holdings that turn out to be due to an
  earlier freeze. They stay in the account and are marked for that one.
- **Credits under a freeze without an amount.** Credits change no contract that
  they share, so they conflict with nothing, and no contract that a sender
  reads says how much such a freeze has marked. A credit that reaches the
  ledger after the registry has prepared the command that ends the freeze stays
  in the account without that restraint, and the registry takes its mark off.
  Where an order must not miss such a credit, a RESTRICT on receiving that is
  applied first keeps it out.
- **Parts left outstanding.** The registry is expected to name the holdings of
  the account that are free. If it leaves one out, nothing leaves the account
  until the registry has marked that holding, and the receipt states less than
  the freeze restrains.
- **Custody.** The id of a custody account is always
  `cip-<nr>/custody/<commandId>`, never one that was designated in advance. A
  custody that overrides have emptied accepts only its RELEASE, which closes
  it. The view of a custody that gets holdings back from another case states as
  `restrained` what was left before, until the registry recreates the effect
  with `EnforcementRules_RefreshEffect`.
- **Locks for other purposes.** The registry issues none without a deadline,
  because it has no choice that would end one. A lock whose deadline has passed
  does not count as another lock. No contract of this registry holds a holding
  under a lock, so no command has to end one.
- **Transfers.** The owner of the sending account is always among the actors of
  a transfer, and the provider of an account cannot start one alone. A transfer
  reads no ledger time: it stays valid until its `executeBefore`, unless a
  holding that it names is used before, or the guard of one of its accounts or
  of the instrument is replaced. A guard is replaced when an effect begins or
  ends and, while a freeze has an outstanding part, with every credit to the
  account.
- **Events without command keys.** Marking holdings after a freeze and
  crediting an account under a freeze are not commands, so their events carry
  none of the command keys.
- **Receipts of reversals.** The receipt of an UNRESTRICT states the
  restriction that ended.
- **Pending instructions.** A command whose choice context is empty is left to
  the registry, and one that brings any contract in the context is meant to be
  applied at once. The submitting actors sign the pending instruction, so that
  their authority is still present when the registry completes it. An
  instruction has no deadline of its own beside the `executeBefore` of its
  command.
- **Conflicts.** Two commands on the same account cannot be combined in one
  transaction.
- **Merging.** The registry can merge holdings of an account that carry the
  same marks, so that the command that ends an effect does not have to name
  every small credit.
- **Results.** The result of a command gives its receipt and its own effect.
  The new contract of an effect that the command overrode is found by the
  `commandId` of that effect.
