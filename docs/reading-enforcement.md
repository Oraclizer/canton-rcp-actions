# Read enforcement

What a wallet, a venue, a lender, or an audit tool can learn from the ledger
without knowing the templates of the registry.

| Reader | Question | Where the answer is |
| --- | --- | --- |
| A wallet that knows only CIP-0056 | Can this holding be spent? | The `lock` of the holding. Every seized holding is locked, and so is a frozen holding once the registry has marked it |
| A wallet that knows Token Standard V2 | Does the holder still own a seized holding? | The `account` of the holding. Its `owner` is the holder, and its `provider` is the custodian |
| A venue or a lender | Is this lock a freeze or a custody, under whose order, and for how much? | The effect contract, if it is disclosed to you |
| An auditor or an authority | What was applied, when, and by whom? | The receipt. It reaches the actors, the authority's party, and the parties that the command names in `observers` |
| An indexer of the registry or of an account party | Which holding changes belong to which command? | The event log, under the keys `cip-tbd/reg-command-id`, `cip-tbd/reg-action`, and `cip-tbd/reg-case-id` |

Until the draft has a number, this code writes `cip-tbd/` where the draft
writes `cip-<nr>/`.

## A marked holding

A holding that a freeze or a custody restrains carries a lock that never
expires, whose `context` is `cip-tbd/restrained`, and the metadata key
`cip-tbd/reg-effects`. The value of the key lists the `commandId` of each
effect that restrains the holding, separated by commas. The lock says that the
holding is restrained and nothing about the case.

A freeze restrains a holding from the moment it is applied, whether or not the
holding is marked yet. A transfer of such a holding fails.

## An effect that is disclosed to you

```daml
result <- exercise effectCid RegulatoryEffect_PublicFetch with actors = [venue]
let effect = result.effectView
assertMsg "the registry of the instrument did not sign this effect"
  (effect.instrumentId == instrumentId && instrumentId.admin `elem` result.signatories)
```

`effect.action` is `RA_Freeze`, `RA_Restrict`, or `RA_Seize`.
`effect.authority` names the authority and the reference of its order, and
`effect.caseId` the case. For a freeze with an amount and for a custody,
`effect.restrained` is the quantity that the effect restrains. It can trail
later transfers until the registry recreates the effect, which keeps its
`commandId` and gets a new contract id.

## Receipts

A receipt reaches its observers as the argument of the choice
`RegulatoryReceiptLog_Record`. It states the command and what it did: the
action or the reversal, the case, the authority, the actors, the accounts
debited and credited, the effects of other cases that it overrode, and the
time.

- Consider only receipts that the `admin` of the instrument recorded.
- A party that only receives a receipt relies on the registry for the list of
  actors. The confirmation of an authority's party is seen by the parties that
  see the command itself.
- A receipt is an event. A participant that prunes its history loses it, so
  keep the receipts that you need.

## What withheld notice covers

When an order forbids notice, the registry leaves the owner and the provider of
the subject account out of the receipt and of the effect. A custodian and the
parties of a destination still receive the receipt.

The token standard reports every change of a holding to the parties of its
account. A command that marks or moves holdings therefore still shows the
holder an event, with the name of the action and the identifiers of the command
and the case. A freeze that names no input holdings, or a restriction, changes
no holding and causes no such event.
