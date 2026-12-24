# Requirements and tests

What the draft proposal requires of a registry, and the tests that cover it.
Section numbers refer to the draft "Regulatory Compliance Protocol Actions", a
proposal for the Standards Track of the [Canton Improvement
Proposals](https://github.com/canton-foundation/cips) that has not been
submitted yet, so its text is not public. Until it is, the rows of this page
are the public statement of its requirements. Where this page says "the CIP",
it means that draft. Until the draft has a number, the code writes `cip-tbd/`
where the draft writes `cip-<nr>/`.

The tests are Daml Scripts under
[`daml/rcp-actions-conformance`](../daml/rcp-actions-conformance), and
`./scripts/build-and-test.sh` runs all of them against the reference registry
in [`daml/rcp-actions-registry`](../daml/rcp-actions-registry). CI also checks
that this page and the sources name the same tests
(`.github/scripts/verify-conformance.mjs`).

## Terms

The terms that this page and the code use:

| Term | Meaning |
| --- | --- |
| Registry | The party that administers an instrument, its `instrumentId.admin` |
| Authority | The court, regulator, or other body whose order a command executes |
| Actor | A party that submits a command. The registry decides which actors it accepts |
| Subject | What a command acts on: the holdings of one instrument in one account, or the instrument as a whole |
| Case | A chain of commands under one `caseId`: an action, the actions that continue it, and the reversal that ends it |
| Effect | A freeze, a restriction, or a custody in force. Each is one contract |
| Receipt | The typed record of one applied command |
| Mark | The metadata key and the lock that a frozen or seized holding carries |
| Outstanding part | The part of the amount of a freeze that no marked holding covers. What the account receives later fills it |
| Override | A command of one case takes holdings that an effect of another case restrains, and names that effect |
| Disposition | A CONFISCATE, a LIQUIDATE, or a RECOVER: an action that moves holdings for good |
| Custody account | The account that a SEIZE moves holdings into. Its owner is the holder, and its provider is the custodian |
| Guard | The contract of the reference registry that a transfer reads in place of the effects |

## How to read the tables

The column **Basis** says where a row comes from:

- **Draft**: the draft says so. Words such as MUST are those of the draft.
- **Registry**: the reference registry chose so where the draft leaves room, or
  it is a property of this registry. Another conforming registry can differ,
  and then its tests differ. [The reference
  registry](reference-registry.md#choices-where-the-draft-leaves-room) has the
  reasons.
- **Token standard**: CIP-0056 or CIP-0112 asks for it.
- **Ledger**: it holds for every registry, because the ledger sees to it. The
  test shows it, and no registry can fail it.

A row says "Not covered" if no test checks it, and why.

Tests of a rejection name the violation that they expect (`Violation.daml`) and
check that the rejection gives this reason, so that none of them passes because
a submission failed for something else. Where the ledger itself rejects the
submission, the reason is the ledger's: a contract that is not active any more,
a contract that the parties do not see, or a missing controller.

**Every command** in the tables stands for the checks that `applyWith` in
`Harness.daml` makes after each command that succeeds in any test:

- the command has exactly one receipt, which the registry recorded and which is
  the one that the factory returned;
- each field of the receipt is that of the command or, for a reversal, that of
  the effect it ends; `source`, `destination`, and `restrained` agree with what
  the transaction did, and `appliedAt` is the time that was stated for it;
- the receipt reaches the actors, the authority's party, the command's
  `observers`, the parties of the accounts involved, and the observers of each
  effect that the command ends or overrides, without the holder and the provider
  of its account if the order forbids notice;
- the effect that the command created states the command field by field and as
  `restrained` what the holdings of its account show, and exactly the parties
  that received the receipt see it;
- the effect that the command ends is gone, and each overridden effect is
  recreated as it was, for the same observers, with its new `restrained`;
- every holding in `inputHoldingCids` is archived;
- the events report every holding that the transaction created or archived,
  also one that it both created and archived, exactly once, under its account,
  to the parties of that account; their transfer legs name the instrument and
  add up to the change of each account, and both sides of each leg are
  reported;
- each event carries the three keys of section 8 and a reason, and no other key
  under the prefix of the CIP;
- each holding lists exactly effects that are in force on its account, at most
  one of them a FREEZE with an amount, and a marked holding has the lock that
  section 7 describes;
- every holding in the custody account of a SEIZE in force is marked.

The same checks of events and marks follow every transfer, every mint, and
every marking or merge, and that of a recreated effect follows whenever the
registry recreates one on its own.

## Section 2: Actions and their legal effect

| Requirement | Basis | Tests |
| --- | --- | --- |
| MUST NOT use the name of an action or reversal for an operation that differs from the table in reversibility, ownership, or finality | Draft | `test_dispositionMovesHoldingsToAnotherHolderForGood`, `test_moveBetweenAccountsOfOneOwnerIsNoDisposition`, `test_dispositionFromCustodyCreditsAnotherHolder`, `test_seizeMovesHoldingsIntoCustodyOfTheHoldersOwn`, `test_releaseReturnsTheHoldingsToTheHolder`, `test_everyCommandInEveryStateFollowsTheTable` |
| MUST represent each supported action as its own command | Draft | Every command (receipt and events name the action applied) |

## Section 3: Package

| Requirement | Basis | Tests |
| --- | --- | --- |
| The interface package builds for Daml-LF 2.1 with `--explicit-serializable=yes` against the token standard packages | Draft | The build of `daml/splice-api-token-regulatory-v1` |
| A new typed field ships as a new version of the interface package, and a template MAY implement both | Draft | Not covered: a rule for later versions |
| Registries implement the build of the interface package that is published with the final text | Draft | Not covered: a rule for the final text. [`daml/package-ids.lock`](../daml/package-ids.lock) has the ids of the builds so far, and CI compares them |

## Section 4: Commands

| Requirement | Basis | Tests |
| --- | --- | --- |
| MUST NOT apply two commands with the same `commandId`, actions and reversals together; a command that was rejected or withdrawn leaves its id free | Draft | `test_commandIdIsUsedOnce`, `test_everyUsedIdStaysUsed`, `test_registryRejectsAPendingInstruction`, `test_actorWithdrawsAPendingInstruction` |
| `commandId` has from 1 to 200 characters and no comma | Draft | `test_commandIdHasAtMost200CharactersAndNoComma` |
| `instrumentId.admin` MUST be the registry | Draft | `test_instrumentIsOneOfTheRegistry` |
| The account in scope MUST be a regular account; instrument scope for FREEZE and RESTRICT only | Draft | `test_scopeIsARegularAccountOrForTwoActionsTheInstrument` |
| `amount` as each action and state of the case requires | Draft | `test_amountSuitsTheCommand`, `test_dispositionFromCustodyStatesNoAmount` |
| `custodian`, `destination`, and `restriction` for the actions they belong to and for no other; a restriction bars something | Draft | `test_fieldsAreNamedForTheActionsTheyBelongTo` |
| The custodian MUST NOT be the owner of the subject account | Draft | `test_holderIsNotItsOwnCustodian` |
| The destination MUST be a regular account, MUST NOT belong to the owner of the subject account, and MUST NOT be a custody account; only a CONFISCATE MAY name the burn account instead | Draft | `test_moveBetweenAccountsOfOneOwnerIsNoDisposition`, `test_dispositionFromCustodyCreditsAnotherHolder`, `test_custodyAccountReceivesNothingElse`, `test_confiscateToTheBurnAccountCancelsHoldings` |
| `caseId` has from 1 to 200 characters | Draft | `test_caseIdHasFrom1To200Characters` |
| `overrides` belongs to commands that move holdings | Draft | `test_overrideOfAnUnaffectedEffectIsRejected` |
| The receipt states the `provenance` of the command | Draft | Every command; `test_receiptAndEffectStateTheCommand`, `test_receiptOfAReversalStatesWhatTheReversalNames` |
| `provenance` MUST be an algorithm prefix and a hex digest | Draft | `test_provenanceIsAPrefixedHexDigest` |
| MUST reject a command whose `requestedAt` is in the future, older than the tolerance that the registry documents, or before the `since` of an effect that the command names | Draft | `test_commandStatesATimeWithinTheTolerance`, `test_commandIsNotBeforeTheEffectsThatItNames`, `test_invalidCommandDoesNotBecomePending` |
| The tolerance SHOULD leave room for external signing | Draft | Not covered: the registry chooses it. In the reference registry it is a field of the policy |
| The ledger, and not the times that commands state, tells which of them came first | Draft | `test_outstandingPartsFollowTheLedgerAndNotTheStatedTimes` |
| A registry that completes a pending instruction states the time of completion, not before the `requestedAt` of the command, and checks it likewise | Draft | `test_completionStatesItsOwnTime` |
| The receipt states as `appliedAt` that time or, for a command applied at once, `requestedAt` | Draft | Every command |
| MUST reject a command at its `executeBefore` or after it | Draft | `test_commandIsRejectedAtItsDeadline`, `test_completionIsSubjectToTheRulesForCommands` |
| SHOULD check these times by assertions on the ledger time, and not read it | Draft | Not covered: a test does not see how a choice checks a time. No choice of the reference registry reads the ledger time |
| The effect and the receipt of a command carry its `meta` | Draft | Every command |
| The reversal MUST be the one paired with the action of the effect | Draft | `test_everyCommandInEveryStateFollowsTheTable` |
| MUST archive every holding in `inputHoldingCids`, so that a command conflicts with any other use of them | Draft | Every command; `test_commandConflictsWithAnotherUseOfItsInputs` |
| The input holdings are holdings that the command acts on (section 9) | Draft | `test_freezeNamesHoldingsOfItsSubjectOnly`, `test_continuingCommandTakesEverythingTheEffectRestrains`, `test_unfreezeNamesExactlyTheMarkedHoldings` |
| A command that moves an amount takes its input holdings in the order given and fails unless they cover it | Draft | `test_inputHoldingsAreTakenInTheOrderNamed`, `test_inputsHaveToCoverTheAmount` |
| The rest returns to the account and keeps the lock of its input holding, if any, unless the contract that the lock served no longer holds it | Draft | `test_dispositionMovesHoldingsToAnotherHolderForGood`, `test_commandThatMovesHoldingsPrevailsOverAnotherLock`. The exception is not covered: no contract of the reference registry holds a holding under a lock |
| A command that changes no holding takes no input holdings | Draft | `test_commandsThatChangeNoHoldingTakeNoInputs` |
| A command and its consequences happen in one transaction | Draft | Every command (all of them are read from the command's own transaction) |
| A command that fails changes nothing | Ledger | `test_failedCommandChangesNothing` |
| `commandId` and `caseId` MUST NOT encode facts of the case or personal data | Draft | Not covered: a duty of whoever chooses the ids, which the ledger cannot judge |
| MUST reject a command whose fields break any other rule of the section | Draft | The tests that the rows above name. The rule that this row excepts is the one in the row before it |

## Section 5: Authorization and authority

| Requirement | Basis | Tests |
| --- | --- | --- |
| MUST reject a command unless the registry accepts every one of its actors for the action or the reversal and for the instrument | Draft | `test_registryDecidesWhichActorsItAccepts`, `test_acceptanceIsPerAction`, `test_instrumentIsOneOfTheRegistry` |
| A command has at least one actor | Ledger | `test_commandNeedsAnActor` |
| MAY reject a command for the observers or the custodian that it names | Draft | Not covered: the reference registry makes no use of this |
| MUST NOT reject a command of an actor that it accepts because it comes with neither input holdings nor a choice context: the command is applied, or it becomes a pending instruction that the actors can see | Draft | `test_everyCommandCanBeLeftToTheRegistry`, `test_registryCompletesAPendingInstruction` |
| SHOULD make such actors observers of its factory | Draft | `test_acceptedActorsSeeTheFactory` |
| Actors MUST only use a factory that the admin of the instrument has signed | Draft | Not covered: a duty of actors |
| A command that breaks a rule which needs no holdings does not become pending | Registry | `test_invalidCommandDoesNotBecomePending` |
| MAY supply the actors with what lets a command apply at once | Draft | Every command by an authority runs on contracts that are disclosed to it |
| An actor cannot get around a check by leaving out a contract that the registry supplies | Registry | `test_commandNeedsEveryContractThatTheRegistrySupplies` |
| Completing an instruction applies the command under the rules and the policy then in force, and records its receipt under the instruction's `commandId`, with the submitting actors and the registry as its actors | Draft | `test_registryCompletesAPendingInstruction`, `test_reversalCanBeLeftToTheRegistry`, `test_completionIsSubjectToTheRulesForCommands`, `test_instructionIsCompletedUnderThePolicyThenInForce` |
| The authority of the submitting actors serves the command that they signed and nothing else | Registry | `test_instructionIsCompletedUnderTheRulesOfItsRegistry` |
| Rejecting an instruction archives it | Draft | `test_registryRejectsAPendingInstruction` |
| SHOULD let each actor that submitted a pending instruction, and nobody else, withdraw it with `RegulatoryInstruction_Withdraw`, which archives it | Draft | `test_actorWithdrawsAPendingInstruction` |
| SHOULD complete an instruction against the current contract of each effect it names, those it overrides among them | Draft | `test_instructionIsCompletedAgainstTheCurrentEffect`, `test_overridesOfAnInstructionAreTheCurrentEffects`, `test_continuingInstructionOverridesTheCurrentEffects` |
| If `authority.party` is set, it MUST be among the actors | Draft | `test_authorityPartyIsAnActor` |
| MUST reject an `authority.party` other than the one that the registry has on record for that authority | Draft | `test_agentDoesNotPassForTheAuthority` |
| SHOULD accept a reversal, or a command that continues a case, only under the authority that ordered the effect or one that supersedes it | Draft | `test_effectEndsUnderItsAuthorityOrOneAboveIt`, `test_actorBringsOrdersOfItsAuthoritiesOnly` |
| SHOULD accept it only from actors that it accepts for the action of that effect | Draft | `test_endingAnEffectNeedsAcceptanceForItsAction` |
| SHOULD accept an override only where its documented policy lets the command's authority override the effect's | Draft | `test_overrideIsAcceptedWhereThePolicyAllowsIt`, `test_invalidCommandDoesNotBecomePending`, `test_instructionIsCompletedUnderThePolicyThenInForce` |
| Actions take effect without the authority of the owner or the provider | Draft | `test_registryDecidesWhichActorsItAccepts`; no command that the suite applies has the holder among its actors |
| `IdUniqueness_Enforced`: a reused `commandId`, or a reused `caseId` of a new case, fails on the ledger | Draft | `test_commandIdIsUsedOnce`, `test_caseIdStartsOneCase`, `test_everyUsedIdStaysUsed`. The tests read what the factory declares and expect nothing under `IdUniqueness_Policy` |
| An actor cannot pass a used id off as unused, whatever record it brings | Registry | `test_usedIdIsRejectedWithAnyRecord` |
| The record of ids does not make commands on unrelated accounts conflict | Registry | `test_unrelatedCommandsDoNotConflict` |
| The registry documents which parties it accepts | Draft | Not covered: publication is off the ledger. The reference registry keeps its policy on the `EnforcementRules` contract |
| SHOULD supply the current contract of an effect by its `commandId`, and supplies disclosed contracts by means it documents | Draft | Not covered as a service: it is off the ledger. `RegistryUnderTest.daml` plays its part in the tests |

## Section 6: Cases and transitions

A case moves through these states. A command that the table does not list for
the current state is rejected, and a closed case accepts no command.

| From | Command | To |
| --- | --- | --- |
| None | FREEZE | Frozen |
| None | RESTRICT | Restricted |
| None | SEIZE | Custody |
| None | CONFISCATE, LIQUIDATE, RECOVER | Closed |
| Frozen | UNFREEZE | Closed |
| Frozen | SEIZE | Custody |
| Frozen | CONFISCATE, LIQUIDATE, RECOVER | Closed |
| Restricted | UNRESTRICT | Closed |
| Restricted | FREEZE | Frozen |
| Restricted | CONFISCATE | Closed |
| Custody | RELEASE | Closed |
| Custody | CONFISCATE, LIQUIDATE, RECOVER | Closed |

| Requirement | Basis | Tests |
| --- | --- | --- |
| MUST reject a new case under a `caseId` that was already started | Draft | `test_caseIdStartsOneCase` |
| A continuing command and a reversal belong to the case of the effect they name | Draft | `test_continuingCommandBelongsToTheCaseOfTheEffect`, `test_receiptOfAReversalNamesTheCommandItEnds` |
| A continuing command MUST name the instrument and the scope of the effect it continues | Draft | `test_continuingCommandNamesTheInstrumentOfTheEffect`, `test_continuingCommandBelongsToTheCaseOfTheEffect` |
| Every transition of the table is applied, and any other MUST be rejected | Draft | `test_everyCommandInEveryStateFollowsTheTable` tries, for one account, all six actions in each of the five states and the three reversals in the four states that have an effect to name: of these 42 combinations, the 18 transitions of the table are applied, and the 24 others are rejected |
| An instrument-scope RESTRICT continues only into an instrument-scope FREEZE, which ends only by its UNFREEZE | Draft | `test_instrumentRestrictionContinuesIntoAnInstrumentFreeze`, `test_continuingCommandBelongsToTheCaseOfTheEffect` |
| A command that continues an effect ends it, a RESTRICT included | Draft | Every command; `test_confiscationEndsTheRestrictionThatItContinues`, `test_freezeReplacesTheRestrictionThatItContinues` |
| A closed case accepts no command | Draft | `test_everyCommandInEveryStateFollowsTheTable` (the effect that a command would have to name is gone), `test_caseIdStartsOneCase` |
| MUST reject a command that continues a FREEZE or a custody unless its input holdings are all that the effect restrains | Draft | `test_continuingCommandTakesEverythingTheEffectRestrains`, `test_continuedFreezeTakesWhatItRestrainsWithoutAMark`, `test_continuingAFreezeWithoutAnAmountTakesLockedHoldingsToo` |
| The registry MUST be among the actors, directly or by completing a pending instruction, of a command that continues a FREEZE with an outstanding part, or that ends a FREEZE without an amount of which the registry keeps no quantity, its UNFREEZE included | Draft | `test_onlyTheRegistryVouchesForUnmarkedHoldings`, `test_onlyTheRegistryVouchesForTheEndOfAFreezeWithoutAnAmount`, `test_reversalCanBeLeftToTheRegistry` |
| Where credits do not conflict with such a command or with an UNFREEZE, a holding that reaches the account after the registry has prepared the command counts as received after it | Draft | `test_markOfAnEndedFreezeRestrainsNothing` |
| A command that continues a FREEZE moves what that FREEZE restrains and not what an earlier one is due | Draft | `test_continuingALaterFreezeLeavesTheEarlierItsPart` |
| MUST reject a command that continues a FREEZE or a custody that restrains no holding | Draft | `test_freezeWithoutHoldingsContinuesIntoNoSeizure`, `test_emptiedCustodyIsClosedByItsRelease` |
| When a continuing command ends a FREEZE that restrains less than its amount, the rest is no longer restrained, and a new FREEZE applied beforehand keeps it frozen | Draft | `test_seizureEndsTheOutstandingPartOfItsFreeze` |
| An order that adds nothing to an earlier freeze MAY be applied with the quantity it is to hold once that freeze ends; until then its outstanding part restrains later receipts | Draft | `test_exampleOfSection7` |
| Different cases MAY hold effects on the same subject, and orders share a reference across cases | Draft | `test_oneOrderRunsThroughSeveralCases`, `test_amountsOfFreezesAddUp`, `test_restrictionsOfDifferentCasesAddUp` |
| MUST NOT move a holding that a FREEZE or SEIZE of another case restrains unless `overrides` lists it | Draft | `test_overriddenFreezeKeepsItsAmount`, `test_freezeWithoutAnAmountCanBeOverridden`, `test_unmarkedHoldingsUnderAFreezeNeedTheOverride`, `test_custodyCanBeOverridden`, `test_severalEffectsCanBeOverriddenTogether` |
| `overrides` lists the effects of other cases that restrain what the command moves, and nothing else; an effect that restrains only what returns to the account is not overridden | Draft | `test_overrideOfAnUnaffectedEffectIsRejected`, `test_effectThatRestrainsTheRestIsNotOverridden`, `test_forgedEffectCannotBeOverridden`, `test_freezeOfFrozenHoldingsOverridesNothing` |
| MAY tell the actors of a rejected command the `commandId` of an effect that they do not know of | Draft | Not covered: it is off the ledger |
| Of a holding that an effect restrains in part, the unrestrained part moves first | Draft | `test_commandTakesTheFreePartOfAHoldingFirst` |
| Overridden effects are recreated with their `amount` and their new `restrained`, and the receipt names them | Draft | Every command; `test_overriddenFreezeKeepsItsAmount`, `test_custodyCanBeOverridden`, `test_severalEffectsCanBeOverriddenTogether` |
| An overridden FREEZE restrains the part it lost again | Draft | `test_overriddenFreezeKeepsItsAmount` (from other holdings and later receipts), `test_overriddenFreezeRegainsFromTheOtherInputs` (in the same transaction) |
| RESTRICT effects and instrument-scope effects bar no command | Draft | `test_restrictionsBarNoCommand` |
| Informative: how typical orders run as commands. A designation of a holder is a FREEZE without an amount for each account and instrument that it reaches. An order that is raised is a further FREEZE in a second case under the same reference. Taking everything in an account whose balance the authority cannot see is a FREEZE without an amount and a SEIZE that continues it. A forfeiture of part of a custody is a CONFISCATE in a new case that overrides the custody, followed by the RELEASE. A higher court lifts a freeze by an UNFREEZE under its own authority, where the policy of the registry recognizes it | Draft | `test_oneOrderRunsThroughSeveralCases`, `test_continuingAFreezeWithoutAnAmountTakesLockedHoldingsToo`, `test_custodyCanBeOverridden`, `test_effectEndsUnderItsAuthorityOrOneAboveIt`. Two further examples of the draft are not covered, because the reference registry offers no redemption: a fund position that is redeemed after a LIQUIDATE, and a bond that is redeemed after the UNFREEZE of its account |

## Section 7: Effects

| Requirement | Basis | Tests |
| --- | --- | --- |
| FREEZE, RESTRICT, and SEIZE each create one effect, signed by the registry, which is active exactly while the restraint is in force | Draft | Every command; `test_everyCommandInEveryStateFollowsTheTable`, `test_effectIsReadableOnDisclosure` |
| Consumers MUST only consider effects that the admin of the instrument has signed | Draft | Not covered: a duty of consumers. [Read enforcement](reading-enforcement.md) shows the check |
| MUST enforce every effect, marked or not | Draft | `test_freezeWithoutAnAmountRestrainsEveryHolding`, `test_nothingLeavesAnAccountWhileAPartIsOutstanding`, `test_holdingWithAnotherLockIsRestrainedWithoutAMark` |
| An owner cannot get around an effect with the contracts that it submits | Draft | `test_ownerCannotLeaveOutOrReplaceTheStateOfAnAccount`, `test_nothingIsOpenedTwice` |
| Metadata key and lock of a marked holding; both go when the list becomes empty | Draft | Every command; `test_freezeWithAnAmountRestrainsThatAmountAndNoMore`, `test_seizeMovesHoldingsIntoCustodyOfTheHoldersOwn` |
| The mark of an effect that has ended restrains nothing, and the registry removes it | Draft | `test_markOfAnEndedFreezeRestrainsNothing` |
| MUST NOT recreate a holding with another lock in order to mark it; marks it once that lock ends | Draft | `test_holdingWithAnotherLockIsRestrainedWithoutAMark`, `test_onlyRestrainedHoldingsAreMarked` |
| MUST reject a FREEZE or UNFREEZE that names a holding with another lock | Draft | `test_holdingWithAnotherLockIsRestrainedWithoutAMark` |
| Commands that move holdings are not subject to that rule | Draft | `test_commandThatMovesHoldingsPrevailsOverAnotherLock`, `test_restOfALockedHoldingIsRestrainedWithoutAMark` |
| FREEZE of an account: MUST reject a transfer that consumes a holding it restrains, even in part | Draft | `test_freezeWithAnAmountRestrainsThatAmountAndNoMore`, `test_freezeWithoutAnAmountRestrainsEveryHolding`, `test_nothingLeavesAnAccountWhileAPartIsOutstanding` |
| It also bars a merge or a split of a restrained holding by the owner or the provider | Draft | `test_holdingsWithTheSameMarksAreMerged` (the owner can neither merge nor split by a transfer to its own account, and cannot use the choice of the registry; no test tries the provider) |
| With `amount = None`, restrains every holding, later receipts included | Draft | `test_freezeWithoutAnAmountRestrainsEveryHolding` |
| SHOULD mark the holdings that a FREEZE restrains | Draft | `test_freezeWithoutAnAmountRestrainsEveryHolding`, `test_mintUnderAFreezeArrivesMarked`, `test_onlyRestrainedHoldingsAreMarked` |
| With `amount = Some q`, restrains holdings totaling `q`, splitting a holding if needed | Draft | `test_freezeWithAnAmountRestrainsThatAmountAndNoMore`, `test_freezeLargerThanTheBalanceRestrainsLaterReceipts` |
| A FREEZE prefers holdings that carry no other lock | Draft | `test_freezePrefersHoldingsWithoutAnotherLock` |
| A command that creates or enlarges an outstanding part is applied by the registry or completed as a pending instruction | Draft | `test_onlyTheRegistryLeavesAPartOutstanding`, `test_overriddenFreezeKeepsItsAmount` |
| The amounts of several FREEZE effects add up, and a holding counts toward one of them | Draft | `test_amountsOfFreezesAddUp`, `test_freezeWithoutAnAmountOverlapsAnyOther`, `test_continuingALaterFreezeLeavesTheEarlierItsPart`, `test_amountsAddUpThroughoutALongHistory` |
| Outstanding parts take what is received, released, or left after an override, in the order of the FREEZE commands | Draft | `test_outstandingPartsAreServedInTheOrderOfTheCommands`, `test_freezeLargerThanTheBalanceRestrainsLaterReceipts`, `test_overriddenFreezeKeepsItsAmount`, `test_continuingALaterFreezeLeavesTheEarlierItsPart`, `test_amountsAddUpThroughoutALongHistory` |
| The view states as `restrained` what the holdings with the mark of the effect cover, and trails until the registry recreates the effect | Draft | `test_exampleOfSection7`, `test_receiptAndEffectStateTheCommand` |
| Informative: an example with two freezes of one account, A of 100 and then B of 50, which gives what each of them covers and leaves outstanding as the account receives holdings and as A is lifted | Draft | `test_exampleOfSection7` |
| A FREEZE with an amount counts a holding that carries another lock in its outstanding part until that lock ends. Until the registry has marked what is due, it treats every holding without the mark of a FREEZE with an amount as restrained up to the outstanding part | Draft | `test_holdingWithAnotherLockIsRestrainedWithoutAMark`, `test_restOfALockedHoldingIsRestrainedWithoutAMark`, `test_nothingLeavesAnAccountWhileAPartIsOutstanding` |
| Receiving under a FREEZE: the increase is restrained up to the outstanding part, and SHOULD arrive marked | Draft | `test_freezeLargerThanTheBalanceRestrainsLaterReceipts`, `test_mintUnderAFreezeArrivesMarked`, `test_releaseIntoAFrozenAccountArrivesMarked` |
| Holdings that only replace holdings of the account, as in a split, a merge, a marking, or the change of a transfer, are not received and keep the restraints of those they replace | Draft | `test_changeOfATransferIsNoReceipt`, `test_holdingsWithTheSameMarksAreMerged`, `test_overriddenFreezeKeepsItsAmount` |
| RESTRICT of an account: MUST reject transfers from it or to it, a transfer from the account to itself included, and changes no holding | Draft | `test_restrictOnSendingBarsTransfersFromTheAccount`, `test_restrictOnReceivingBarsTransfersToTheAccount`, `test_restrictionsOfDifferentCasesAddUp` |
| A mint counts as a delivery, so what bars receiving bars a mint to the account as well | Draft | `test_restrictOnReceivingBarsTransfersToTheAccount`, `test_instrumentFreezeBarsEveryTransfer` |
| SEIZE: owner, provider, and id of the custody account; the holdings are marked; the view states `amount` and `restrained` | Draft | Every command; `test_seizeMovesHoldingsIntoCustodyOfTheHoldersOwn`, `test_seizeOfAFrozenAmountStatesWhatItMoved`, `test_accountWithAProvider` |
| A holding that carried another lock keeps it through custody, and a RELEASE returns the holding with it, unless it has ended | Draft | `test_releasePutsTheOtherLockBack`, `test_otherLockLastsThroughASecondCustody`, `test_continuingAFreezeWithoutAnAmountTakesLockedHoldingsToo` |
| Custody holdings move only under their own case or an override | Draft | `test_seizeMovesHoldingsIntoCustodyOfTheHoldersOwn`, `test_custodyCanBeOverridden`, `test_releaseWaitsForAFreezeOfTheCustodyAccount` |
| Account ids under `cip-<nr>/custody/` are reserved for custody accounts, which no ordinary operation opens or credits | Draft | `test_custodyAccountReceivesNothingElse`, `test_custodyAccountIsNotOpenedByHand` |
| When a command of another case returns holdings to a custody account, the view of that custody trails as that of a FREEZE with an amount does | Draft | `test_holdingsReturnToTheCustodyTheyWereTakenFrom` |
| A FREEZE of another case does not follow holdings into custody | Draft | `test_freezeWithoutAnAmountCanBeOverridden` |
| CONFISCATE, LIQUIDATE, RECOVER: move the amount, or everything that the effect restrains, to the destination | Draft | Every command; `test_dispositionMovesHoldingsToAnotherHolderForGood`, `test_dispositionFromCustodyClosesTheCase` |
| A CONFISCATE MAY credit the burn account | Draft | `test_confiscateToTheBurnAccountCancelsHoldings` |
| Moved holdings arrive unmarked and without any lock they carried, unless a FREEZE restrains them on arrival | Draft | `test_dispositionMovesHoldingsToAnotherHolderForGood`, `test_dispositionEndsTheOtherLock`, `test_dispositionIntoAFrozenAccountArrivesMarked` |
| UNFREEZE names exactly the holdings that carry the mark of its effect and takes the effect off them; what it releases serves outstanding parts | Draft | `test_unfreezeNamesExactlyTheMarkedHoldings`, `test_exampleOfSection7` |
| RELEASE returns the custody holdings to the account recorded in the effect, which receives them like any others | Draft | `test_releaseReturnsTheHoldingsToTheHolder`, `test_releaseReturnsToTheAccountThatTheEffectRecords`, `test_releaseIntoAFrozenAccountArrivesMarked`, `test_holdingsReturnToTheCustodyTheyWereTakenFrom` |
| If that account is a custody account, the lists of the holdings name again the SEIZE they were taken from. Past every SEIZE that has ended, they go on to the account it took them from | Draft | `test_holdingsReturnToTheCustodyTheyWereTakenFrom`, `test_returnedHoldingsPassThroughACustodyThatHasEnded`, `test_returnedHoldingsPassThroughSeveralCustodiesThatHaveEnded` |
| A RELEASE of a custody that overrides have emptied moves nothing and closes the case | Draft | `test_emptiedCustodyIsClosedByItsRelease` |
| A reversal overrides nothing: MUST NOT apply a RELEASE while an effect of another case restrains the custody holdings | Draft | `test_releaseWaitsForAFreezeOfTheCustodyAccount` |
| Each reversal archives its effect | Draft | Every command |
| Instrument scope: MUST reject every transfer that the effect bars, for every account, and changes no holding | Draft | `test_instrumentFreezeBarsEveryTransfer`, `test_instrumentRestrictionBarsSendingOrReceiving`, `test_effectsReachOneInstrumentOnly` |
| MUST NOT disclose an effect to a party only because it credits the account | Draft | `test_senderToAFrozenAccountSeesNoEffect`, `test_senderIsGivenNoEffectToRead` |
| The contract that such a party reads instead states only each effect's `commandId`, its outstanding part, and what it bars | Draft | `test_senderIsShownNothingOfTheOrder`, `test_senderIsNotShownWhatAFrozenAccountHolds` |
| MUST reject allocations, settlements, and burns that an effect bars, and never bars an operation that only releases holdings from such a commitment and returns them to their account | Draft | Not covered: the reference registry offers neither allocations, settlements, nor burns by owners |
| While an instrument-scope effect is in force, MUST report `paused: true` in the token metadata API, with a reason that SHOULD be human-readable and MUST NOT contain personal data or anything that the registry does not mean to publish | Draft | Not covered: the API is off the ledger |
| A command that moves a holding that a contract of the registry holds under its lock ends that contract, or takes the holding out of it, in the same transaction; a registry that cannot do so MUST reject the command, and one that supports SEIZE or a disposition SHOULD have the means | Draft | Not covered: no contract of the reference registry holds a holding under a lock |
| A lock that serves a contract that the registry does not sign does not stop a SEIZE or a disposition | Draft | `test_commandThatMovesHoldingsPrevailsOverAnotherLock`, `test_dispositionEndsTheOtherLock` |
| Where the registry recreates a holding and keeps its lock, the lock ends when it would have | Draft | `test_releasePutsTheOtherLockBack`, `test_otherLockLastsThroughASecondCustody` |
| Marking and unmarking change nothing else of a holding, and a move keeps the metadata that a transfer keeps | Draft | Not covered: a holding of the reference registry has no metadata besides its mark |
| MAY use a custody account id that was designated in advance | Draft | Not covered: the reference registry always uses `cip-<nr>/custody/<commandId>` |
| SHOULD defer recreating an effect while a pending instruction names it; SHOULD use the narrowest scope | Draft | Not covered: operating practice of the registry and of the actors |

## Section 8: Receipts and the event log

| Requirement | Basis | Tests |
| --- | --- | --- |
| MUST record one receipt for every applied command, in its transaction | Draft | Every command |
| Contents of the receipt (section 9) | Draft | Every command; `test_receiptAndEffectStateTheCommand`, `test_receiptOfAReversalNamesTheCommandItEnds`, `test_receiptOfAReversalStatesWhatTheReversalNames`, `test_effectAndReceiptsStateWhatARestrictionBars` |
| The receipt of an UNRESTRICT states the restriction that it lifts. That of a RELEASE states the custody account as `source` and, as `destination`, the account credited or, if the custody is empty, the account in scope | Draft | Every command; `test_effectAndReceiptsStateWhatARestrictionBars`, `test_emptiedCustodyIsClosedByItsRelease` |
| The observers of the receipt MUST include the actors, the authority's party, and the command's `observers`, and SHOULD include the parties of each account it names | Draft | Every command; `test_receiptReachesThePartiesConcerned`, `test_accountWithAProvider` |
| They SHOULD include the observers of each effect that the command ends or overrides | Draft | Every command; `test_endOfAnEffectIsReportedToThoseWhoSawIt`, `test_overrideIsReportedToThoseWhoSawTheOverriddenEffect` |
| If the order forbids notice, which a command says with the key `cip-<nr>/reg-withhold-notice`, the owner and the provider of the subject account, and of the account of each effect that the command overrides, are left out unless they have another part in the command, as a custodian or a party of the destination has | Draft | Every command; `test_noticeToTheHolderCanBeWithheld`, `test_withheldNoticeReachesTheCustodianAndTheDestination`, `test_noticeIsWithheldWhateverTheCommand` |
| MUST reject a command that gives that key another value than `true` | Draft | `test_otherValueOfTheNoticeKeyIsRejected` |
| MUST reject a command with that key from an actor from which the registry does not accept it, and not apply it with notice | Draft | Not covered: the reference registry accepts it from every actor whose command it accepts, so it has none to reject |
| MAY record a receipt again in a later transaction for parties it left out | Draft | `test_receiptCanBeRecordedAgainForAPartyLeftOut` |
| Recording a receipt SHOULD have no other effect | Draft | `test_receiptCanBeRecordedAgainForAPartyLeftOut` |
| Effects have the observers of the receipt, also when they are recreated | Draft | Every command; `test_receiptReachesThePartiesConcerned`, `test_overriddenEffectKeepsItsObservers` |
| An effect can be read by a party to whom it is disclosed | Draft | `test_effectIsReadableOnDisclosure` |
| MUST report every holding change in the event log with the three keys; the reason SHOULD be set | Draft | Every command |
| Marking without moving is reported with no transfer legs | Draft | `test_eventsTellMarkingFromMoving` |
| Other `cip-<nr>/reg-` keys SHOULD NOT be written | Draft | Every command |
| Only the registry records receipts and events on its logs | Registry | `test_logsTakeRecordsOfTheRegistryOnly` |
| Consumers MUST only consider receipts recorded by the admin of the instrument | Draft | Not covered: a duty of consumers |

## Sections 10 and 11: Use across domains, conformance

| Requirement | Basis | Tests |
| --- | --- | --- |
| `cip-<nr>/xd-` metadata on a command reaches its effect and its receipt | Draft | Every command; `test_receiptAndEffectStateTheCommand` |
| A registry MAY support a subset of the actions, each with its reversal | Draft | `test_unsupportedActionIsRejected` |
| A registry whose instruments support different actions exposes one factory for each such group of instruments, which the view of the factory names | Draft | `test_factoryNamesTheInstrumentsThatItCovers`, `test_instrumentIsOneOfTheRegistry` (a factory rejects a command on an instrument that it does not cover) |
| The factory can be read, with the actions it supports | Draft | `test_factoryIsReadableOnDisclosure`, `test_unsupportedActionIsRejected` |
| SHOULD list `splice-api-token-regulatory-v1`, with the minor version of the package, in the `supportedApis` of each instrument that a factory covers | Draft | Not covered: the token metadata API is off the ledger |
| MUST apply as a command every operation that executes an order with the legal effect of an action that the factory lists; SHOULD apply a bar that rests on a monitoring or review status as a FREEZE or a RESTRICT, whose `authority` is the body that decided on the bar | Draft | Not covered: a duty of the registry, which the ledger cannot judge |

## Security considerations

| Requirement | Basis | Tests |
| --- | --- | --- |
| 1: a receipt records the order and the actors, and does not establish that the order is lawful | Draft | Not covered: no test can check it |
| 3: a command needs no confirmation by the owner, where the owner is no signatory of its holdings | Registry | Every command (the registry is the only signatory of holdings). The participants of the owner and of the provider of the account still have to vet the registry's package: if one of them withdraws the vetting, a command that moves the holdings is not accepted. Not covered: the suite does not test several participants |
| 4: SHOULD NOT show a pending instruction to the parties of the subject | Draft | `test_holderDoesNotSeeAPendingInstruction` |
| 4: SHOULD apply a FREEZE without an amount with no input holdings and mark the holdings afterwards | Draft | `test_freezeWithoutAnAmountRestrainsEveryHolding` |
| 5: SHOULD keep what crediting operations read free of case details and of what the account holds | Draft | `test_senderIsShownNothingOfTheOrder`, `test_senderIsNotShownWhatAFrozenAccountHolds`, `test_senderIsGivenNoEffectToRead` |
| 5: a registry chooses whether credits under a FREEZE without an amount conflict. In the reference registry they conflict neither with each other nor with a command that ends the FREEZE after them | Registry | `test_creditsUnderAFreezeWithoutAnAmountDoNotConflict`, `test_markOfAnEndedFreezeRestrainsNothing` |
| 5: SHOULD document how long a crediting transaction prepared against that state remains valid | Draft | Documented under [The reference registry](reference-registry.md#choices-where-the-draft-leaves-room), "Transfers" |
| 7: a custodian cannot spend custody holdings | Draft | `test_seizeMovesHoldingsIntoCustodyOfTheHoldersOwn` |
| 8: withheld notice does not hide a change of holdings, which the token standard reports to the parties of the account | Token standard | `test_noticeToTheHolderCanBeWithheld` |
| 2, 5, 6, 7: publishing the policy, key protection, watching small credits, deriving ids from orders, keeping an action to what the order names | Draft | Not covered: operating practice |

## Backwards compatibility

| Requirement | Basis | Tests |
| --- | --- | --- |
| Where an asset implements the CIP-0056 interfaces as well, wallets that know only CIP-0056 see marked holdings, in place or in custody, as locked | Draft | `test_walletsOfTheFirstVersionSeeMarkedHoldingsAsLocked` |
| Transfers and transfer instructions through the first version of the interfaces (CIP-0112, section 5.1) | Token standard | Not covered: the reference registry offers transfers through the second version only |

## Ordinary operations

These tests check the transfers of the reference registry against the token
standard, and what keeps its guards and marks sound.

| Requirement | Basis | Tests |
| --- | --- | --- |
| A transfer completes in one step, on the authority of the owner of the sending account | Registry | `test_transferIsCompletedInOneStep`, `test_transferNeedsTheOwnerOfTheSendingAccount` |
| A transfer states an amount that its input holdings cover, and it keeps its time bounds | Token standard | `test_transferStatesWhatItMoves`, `test_transferKeepsItsTimeBounds` |
| The provider of an account sees its holdings, and that of the sending account sees a transfer | Token standard | `test_providerSeesHoldingsAndTransfersOfItsAccounts` |
| The transfer factory can be read by a party to whom it is disclosed | Token standard | `test_transferFactoryIsReadableOnDisclosure` |
| An account and an instrument have one guard each | Registry | `test_nothingIsOpenedTwice` |
| Locks outside the CIP have a deadline, which is absolute, and are not placed where a FREEZE needs room for its mark | Registry | `test_locksAreIssuedWhereTheyCanBeKept` |
| Only restrained holdings without another lock are marked | Registry | `test_onlyRestrainedHoldingsAreMarked` |
| Holdings can be merged if they carry the same marks | Registry | `test_holdingsWithTheSameMarksAreMerged` |

## Testing another registry

The suite is written against the reference registry, and it can be turned to
another one. Two things have to change:

- **One module.** `RegistryUnderTest.daml` is the only module that knows the
  templates, the keys, and the messages of the registry. Replace what its
  functions do and keep their names and types. They set up a registry with a
  policy, open accounts, issue holdings, supply what a transfer or a command
  needs, complete and reject pending instructions, mark and merge holdings,
  recreate an effect, tell which contracts of a transaction are holdings, and
  give the words of each rejection. The words for rejections by the ledger itself are those that `dpm
  test` and a Canton participant report. The other modules read one field of
  its `Registry`, the party `admin`.
- **The dependencies.** In `daml/rcp-actions-conformance/daml.yaml`, name the
  DAR of the other registry in place of `rcp-actions-registry`.
  `build-and-test.sh` then reports that the package id of the suite is not the
  one in `daml/package-ids.lock`, which is expected.

The tests also take a registry of a certain shape for granted. One that differs
needs an adapter in `RegistryUnderTest.daml` or its own version of the tests:

- the owner of an account transfers in one step, without the receiver;
- the registry opens accounts and issues holdings on its own authority, so it
  is the only signatory of a holding;
- a command by an actor other than the registry can be applied at once, on
  contracts that are disclosed to the actor;
- a custody account has the id `cip-<nr>/custody/<commandId>`, and not one that
  was designated in advance;
- tests list the holdings of an account one by one, so a registry that splits
  or merges holdings otherwise shows other lists with the same totals.

A row with the basis **Registry** tests a choice of the reference registry, and
another conforming registry can fail its tests. If a test stands in a row of
each kind, a failure can come from either. A factory that declares
`IdUniqueness_Policy` passes the tests of used ids, since there is nothing to
see on the ledger.

## Limits of the suite

The tests run on the in-memory ledger of `dpm test`, and CI runs one from each
module on a Canton sandbox with one participant as well
(`scripts/test-on-canton.sh`). Another workflow, which is started by hand, takes
[the whole suite](https://github.com/Oraclizer/canton-rcp-actions/actions/workflows/canton.yml)
there. The tests show which transactions the rules admit and what the parties
see. They do not show how the registry behaves with several participants, under
contention, when a participant does not respond, or when one withdraws the
vetting of the registry's package.
