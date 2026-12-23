# rcp-actions-conformance

Daml Script tests of the rules of the draft, run against the reference
registry. [Requirements and tests](../../docs/conformance.md) maps the
requirements to the tests and says how to test another registry.

| Module | Tests |
| --- | --- |
| `Transitions` | Cases and the transition table |
| `Fields` | The fields of a command |
| `Authorization` | Actors, authorities, and identifiers |
| `Freezes`, `Restrictions`, `Custody`, `Overrides` | What each effect restrains, and what moves holdings |
| `Instructions` | Commands that await the registry |
| `Receipts` | Receipts, events, and what observers can read |
| `OrdinaryOperations` | Transfers and the registry's own upkeep |

`Harness` submits every command and checks what holds after each of them.
`Scenario` sets up the parties and the accounts, and `Violation` lists the
reasons for a rejection. `RegistryUnderTest` is the only module that knows the
templates of the registry.
