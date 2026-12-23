# Disclaimer

## What this repository establishes

CI runs the tests listed in [docs/conformance.md](docs/conformance.md) against
the reference registry on every change, with the pinned SDK version. A passing
run shows what those tests check, for this registry.

## What this repository does not establish

- **No standard yet.** The specification is a draft proposal. Package names,
  metadata keys and rules can change before it is final.
- **No endorsement.** Canton and Daml are trademarks of Digital Asset
  (Switzerland) GmbH. Digital Asset is not affiliated with this repository and
  has not sponsored or endorsed it, and neither has the Canton Foundation.
- **No audit.** Nothing here has had an independent security audit, and the
  reference registry has not been run on a production network.
- **No proof of the code.** The machine-checked results are about models of the
  transitions and of the actions. The Daml code itself is tested and not
  formally verified.
- **No legal effect.** Recording an action does not make the order behind it
  lawful, and nothing here is legal, regulatory, financial or investment
  advice.

Anyone who uses this repository is responsible for their own review, testing,
security assessment, deployment decisions and compliance obligations.

[LICENSE](LICENSE) is the controlling legal text, and this summary does not
replace it.
