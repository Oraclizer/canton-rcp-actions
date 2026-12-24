# Enforcement across networks

What a service that carries enforcement between Canton and another network can
rely on, and how the terms on both sides correspond. The draft fixes the Canton
end and leaves the transport open, and this repository contains no such
service.

## The Canton end

| The service needs to | It uses |
| --- | --- |
| Learn that an action was applied | The receipt. A command names the service in `observers`, or the registry adds it |
| Read a restraint that is in force | The effect, as an observer or by explicit disclosure |
| Carry out an order that another network recorded | `RegulatoryActionFactory_Apply`, or `RegulatoryActionFactory_Reverse` for a reversal, as an actor that the registry accepts. A command that comes without the contracts it needs awaits the registry as a pending instruction |
| Refer to the foreign record | `provenance`, which commits to it, and metadata keys that start with `cip-<nr>/xd-`, which the draft reserves for references to other networks |
| Have a message applied once | A `commandId` that is derived from the foreign record. A registry that declares `IdUniqueness_Enforced` rejects a second use on the ledger |

## One frozen quantity for an account

Some networks record one frozen quantity for each account, as the Ethereum
token interface [ERC-7943](https://eips.ethereum.org/EIPS/eip-7943) does. The
quantity that corresponds to it here is the sum of the `amount`s of the FREEZE
effects on the account, whatever part of it they restrain at the moment. A
FREEZE whose `amount` is `None` counts as more than any balance. Holdings in
custody are not part of the sum, because they are in an account of their own.

An override does not lower the sum. The overridden FREEZE keeps its `amount`
and restrains again the part it lost, from what the account holds or receives.

## A command that continues a case

Where another network lets no other action continue the case of a freeze or a
restriction, a continuing command corresponds there to two steps: the reversal
of that effect, and the action in a case of its own. A SEIZE or a disposition
that continues a FREEZE moves there the quantity that its receipt states as
`restrained`.

## Fewer effects at a time

Several cases can hold effects on the same subject here. Where another network
admits fewer, the service reports the rejection back and does not reorder the
actions, because their order decides what each of them restrains.

## What stays with the service

The draft leaves out how a service proves to another network that a command was
applied, how parties and accounts are bound to identities elsewhere, and
identifiers for failures of the transport. The service also has to deal with a
message that arrives twice, with one side that has acted while the other has
not, and with different finality on each side.
