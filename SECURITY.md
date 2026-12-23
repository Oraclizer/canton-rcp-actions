# Security policy

## Current status

Canton RCP Actions is unaudited, pre-release work. No deployed instance, fork,
operator or downstream integration is covered by this policy.

| Version | Security support |
| --- | --- |
| `main` and the latest tagged version | Reports accepted for evaluation |
| Earlier versions, forks and modified copies | Unsupported |
| Deployments | Unsupported |

This table describes how reports are handled. It is not a warranty or a
statement that the reference implementation is secure.

## Report a vulnerability privately

Use **Report a vulnerability** on the **Security** tab of this repository, or
email `jay@oraclizer.io` with the subject `CANTON RCP ACTIONS SECURITY`.

Do not include secrets, personal data, production credentials or unrelated
private infrastructure details. Do not put exploit details in an issue or a
pull request, and give the maintainer reasonable time to fix a problem before
you publish it.

## What to include

- the commit, template and choice;
- a minimal reproduction, best as a failing Daml Script test;
- the expected and observed results;
- known preconditions and impact;
- any embargo needs.

## Scope

Security-sensitive surfaces include:

- who can apply or reverse an action, and under whose authority;
- holdings that move or unlock without a command that allows it;
- a restraint in force that an ordinary transfer can bypass;
- replay of a command or of a case identifier;
- what a receipt, an effect or a marked holding discloses, and to whom.

## Handling

The maintainer evaluates each report and may ask for more information. There is
no guaranteed acknowledgement, remediation, disclosure or release timeline.
There is no bug bounty or financial reward program.

An accepted report may be coordinated through a draft GitHub security advisory.
Credit may be offered in the advisory or the changelog when it is requested and
appropriate.

Design questions, defects that are not sensitive and documentation errors
belong in the issue tracker.

## Legal

This policy does not create a support contract or make a representation about
security, fitness for a purpose, legal compliance or production readiness. See
[LICENSE](LICENSE) and [DISCLAIMER.md](DISCLAIMER.md).
