# Read enforcement

What a wallet, a venue, a lender, or an audit tool can learn from the ledger
without knowing the templates of the registry.

| Reader | Question | Where the answer is |
| --- | --- | --- |
| A wallet that knows only CIP-0056 | Can this holding be spent? | The `lock` of the holding. Every seized holding is locked, and so is a frozen holding once the registry has marked it |
| A wallet that knows Token Standard V2 | Does the holder still own a seized holding? | The `account` of the holding. Its `owner` is the holder, and its `provider` is the custodian |
| A wallet or a venue | Does this instrument have regulatory actions? | The token metadata API, where the `supportedApis` of the instrument list `splice-api-token-regulatory-v1` |
| A venue or a lender | Is this lock a freeze or a custody, under whose order, and for how much? | The effect contract, if it is disclosed to you |
| An auditor or an authority | What was applied, when, and by whom? | The receipt. It reaches the actors, the authority's party, and the parties that the command names in `observers` |
| An indexer of the registry or of an account party | Which holding changes belong to which command? | The event log, under the keys `cip-tbd/reg-command-id`, `cip-tbd/reg-action`, and `cip-tbd/reg-case-id` |

Until the draft has a number, this code writes `tbd` where the draft writes
`<nr>`: `cip-tbd/` in a key or an account id, and `CIP-tbd` in the text of a
lock.

## A marked holding

A holding that a freeze or a custody restrains carries a lock that never
expires, whose `context` is `Restrained under CIP-tbd`, and the metadata key
`cip-tbd/reg-effects`. The value of the key lists the `commandId` of each
effect that restrains the holding, separated by commas. The lock says that the
holding is restrained and nothing about the case. Show its text to the user, and
recognize the mark by the key.

A freeze restrains a holding from the moment it is applied, whether or not the
holding is marked yet. A transfer of such a holding fails.

## An effect that you see

Consider only effects that the `admin` of the instrument has signed. Any party
can create a contract whose view names another registry. If you find an effect
by an interface query, its created event lists the signatories. If one is
disclosed to you, the ledger returns them:

```daml
result <- exercise effectCid RegulatoryEffect_PublicFetch with actors = [venue]
let effect = result.effectView
assertMsg "the registry of the instrument did not sign this effect"
  (effect.instrumentId == instrumentId && instrumentId.admin `elem` result.signatories)
```

`effect.action` is `RA_Freeze`, `RA_Restrict`, or `RA_Seize`.
`effect.authority` names the authority and the reference of its order, and
`effect.caseId` the case. `effect.since` is the time that was stated for the
command. The effect is in force from the ledger time of that command, which can
be later.

For a freeze with an amount and for a custody, `effect.restrained` is the
quantity that the marked holdings cover. A freeze can restrain more, up to
`effect.amount`, in holdings that are not marked yet. The quantity can trail
later transfers until the registry recreates the effect, which keeps its
`commandId` and gets a new contract id. The contract that was disclosed to you
is then gone, and the registry supplies the current one by the `commandId`.

## Receipts

A receipt reaches its observers as the argument of the choice
`RegulatoryReceiptLog_Record`. It states the command and what it did: the
action or the reversal, the case, the authority, the actors, the accounts
debited and credited, the effects of other cases that it overrode, and the
time. For a RELEASE, and for a command that continues a freeze or a custody,
`restrained` is the quantity that it moved. `appliedAt` is the time that was
stated for the command, and not the ledger time of its transaction. It is
earlier by no more than the tolerance that the registry documents. If you need
the ledger time, take it from the transaction.

- Consider only receipts that the `admin` of the instrument recorded.
- A party that only receives a receipt relies on the registry for the list of
  actors. The confirmation of an authority's party is seen by the parties that
  see the command itself.
- A receipt is an event. A participant that prunes its history loses it, so
  keep the receipts that you need.

## What withheld notice covers

A command says that its order forbids notice with the metadata key
`cip-tbd/reg-withhold-notice`. The registry then leaves the owner and the
provider of the subject account out of the receipt and of the effect, unless
they have another part in the command. A custodian and the parties of a
destination still receive the receipt.

The token standard reports every change of a holding to the parties of its
account. A command that marks or moves holdings therefore still shows the
holder an event, with the name of the action and the identifiers of the command
and the case. A freeze that names no input holdings, or a restriction, changes
no holding and causes no such event. The rejection of a transfer can still show
the holder that something restrains the account.
