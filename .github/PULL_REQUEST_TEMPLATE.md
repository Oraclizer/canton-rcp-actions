## What changes and why

Describe the problem, who it affects, and why this is the smallest complete
change.

## Effect

- [ ] I named the requirement of the specification that this change implements
      or tests.
- [ ] The interface package is unchanged, or this pull request says which
      definition changes and why.
- [ ] CHANGELOG.md has a line for any change that a registry or a wallet can
      observe.

## Verification

- [ ] `./scripts/build-and-test.sh dist`
- [ ] `node .github/scripts/verify-conformance.mjs dist`
- [ ] `./scripts/test-on-canton.sh dist`
- [ ] `node .github/scripts/verify-repository-health.mjs`
- [ ] A test for the accepted case and one for each rejection

## Security and provenance

- [ ] This change contains no credentials, personal data or third-party
      confidential material.
- [ ] I am responsible for every line of this change, whatever tools I used.
- [ ] I have the right to submit this change, as described in CONTRIBUTING.md.
