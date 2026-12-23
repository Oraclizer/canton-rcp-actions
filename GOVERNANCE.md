# Governance

## Who decides

Canton RCP Actions has one maintainer, Jinwook Kim
([@jay-oraclizer](https://github.com/jay-oraclizer)), who has the final say on
scope, review, merges, releases, security coordination and compatibility.

Decisions are made against the criteria below, and a decision that turns down a
change names the criterion it failed. If you believe a criterion was
misapplied, say so on the issue or the pull request, and the reasoning is
revisited there.

## Decision principles

Changes are evaluated for:

- agreement with the specification, requirement by requirement;
- one reading of every requirement, with the choices that the specification
  leaves to a registry listed in
  [docs/reference-registry.md](docs/reference-registry.md);
- a test for the accepted case and for each rejection;
- no change to the token standard packages that this code builds on;
- exact, pinned versions of the Daml SDK, the token standard packages and the
  actions of the workflows;
- clear public documentation.

## Merge policy

Changes enter `main` through pull requests with a passing `required` check.
Changes by the maintainer are merged with a merge commit and keep their
verified signatures. Contributions from outside are squashed into one commit
that GitHub signs. Repository rules block direct and forced pushes to `main`.

## Version policy

A version needs a CHANGELOG entry and passing checks on the tagged commit, and
the maintainer decides when to release it. Its tag is signed, and repository
rules block moving or deleting a version tag. Before the tag is made, a run of
the Release workflow by hand checks that the tag, the changelog, the citation
and the packages agree. The tag then opens a draft release with the packages,
their digests and their ids, which the maintainer publishes.

## Security decisions

Vulnerability reports follow [SECURITY.md](SECURITY.md). The maintainer may
withhold details while a fix is coordinated. Bounty, safe-harbor and
service-level terms are not part of this repository.

## Amendments

Governance changes go through a pull request like any other change.
