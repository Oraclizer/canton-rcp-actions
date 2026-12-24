# Where the six actions come from

## A study of what regulators require

The six actions come from the Regulatory Compliance Protocol (RCP), which began
as a study by Jinwook Kim and Jonghun Hong: [A Regulatory Compliance Protocol
for Asset Interoperability Between Traditional and Decentralized Finance in
Tokenized Capital Markets](https://arxiv.org/abs/2603.29278).

The study compiles 31 compliance requirements from guidance on tokenized assets
by 15 regulators and international bodies: the World Bank, ISDA (an industry
association), IOSCO, the IMF, the FSB, FATF, the BIS, the SFC and the HKMA
(Hong Kong), the EU and ESMA, the FCA (United Kingdom), MAS (Singapore), FINMA
(Switzerland), and FINRA (United States). It groups them under five principles:
traceability, privacy, enforceability, finality, and tokenizability.

## The standard on Ethereum

[ERC-8319: Regulatory Compliance
Protocol](https://eips.ethereum.org/EIPS/eip-8319), an ERC in Draft status,
lists the 31 requirements with their sources. Under the principle of
enforceability it defines a closed set of six regulatory actions, each with a
legal effect. The table is the one in ERC-8319.

| Action | Description | Reversibility | Ownership | Finality |
| --- | --- | --- | --- | --- |
| FREEZE | Temporary transaction halt | Reversible | Retained | Provisional |
| SEIZE | Custody transfer to authority | Conditional | Retained | Interim custodial |
| CONFISCATE | Permanent ownership transfer | Irreversible | Transferred | Final |
| LIQUIDATE | Forced conversion for debt | Irreversible | Terminated | Final |
| RESTRICT | Conditional trading limitations | Configurable | Retained | Conditional |
| RECOVER | Return to rightful owner | One-time | Restored | Restorative |

The requirements are taken from the authorities. The six actions and their
attributes are RCP's own synthesis of those sources: as ERC-8319 says, no
regulator publishes a closed list of enforcement actions with these attributes,
and RCP proposes one so that the distinction can be cited.

ERC-8319 defines what the actions mean and defines no interface. A standard
that adopts the vocabulary represents each action as its own operation, so that
a seizure into custody is never recorded as a confiscation.

## What the Canton proposal adds

The draft proposal that this repository implements is an interface for these
actions on Canton Network Token Standard V2:

- one Daml interface through which the parties that a registry accepts apply
  the six actions and their three reversals (UNFREEZE, RELEASE, UNRESTRICT);
- an effect contract for every freeze, restriction, or custody in force;
- a typed receipt for every applied command, which names the action, the
  authority, and the order.

The proposal restates every definition, so it does not depend on ERC-8319, and
an action has the same legal effect on both networks. RESTRICT covers fewer
limits here: it bars sending, receiving, or both, and leaves others, such as a
trading limit, to a later version.

RCP neither grants nor judges regulatory authority. The order behind an action
comes from a legal process outside the ledger. The ledger records which action
was applied, under whose order, and by whom.
