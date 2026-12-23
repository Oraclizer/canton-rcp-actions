# Contributing

On this page "the specification" means the requirements listed in
[docs/conformance.md](docs/conformance.md). They come from the draft proposal
that this repository implements.

The contributions that help most:

- **A requirement that no test catches.** A rule that a registry could break
  while every test still passes.
- **A disagreement between the code and the specification.** A command that the
  reference registry accepts although a requirement forbids it, or rejects
  although the requirements allow it.
- **A rule with two readings.** Two registries could both conform and behave
  differently.
- **A case from a real registry.** A freeze, a seizure or a recovery that the
  interfaces cannot express.
- **Documentation that was wrong or unclear on first read.**

## Who can contribute

Anyone can contribute. Contributions are accepted under the license of this
repository, the Apache License 2.0. If you are not a maintainer, add a
`Signed-off-by` line to every commit of your pull request (`git commit -s`).
With that line you certify the [Developer Certificate of
Origin](https://developercertificate.org/): you have the right to submit the
change under that license.

## What is out of scope

- changes to the interface package that the specification does not call for,
  which belong in the discussion of the specification first;
- integrations written for a single registry or institution;
- changes that mix unrelated topics in one pull request;
- material you do not have the right to submit.

## Issues first

Open an issue before you change an interface, a rule of the reference registry
or the toolchain, so that the approach is agreed before you spend the time.
Typo fixes, broken links and tests that do not change behavior can go straight
to a pull request.

Suspected vulnerabilities follow [SECURITY.md](SECURITY.md) and never go in an
issue.

New readers can start with [docs/conformance.md](docs/conformance.md), which
lists the requirements with their tests and the ones that no test covers.

## Development checks

These are the commands that CI runs. You need
[`dpm`](https://docs.canton.network/sdks-tools/cli-tools/dpm) on your `PATH`
with the Daml SDK 3.5.2 (`dpm install 3.5.2`), a JDK 17 or later, `curl`,
`sha256sum` or `shasum`, `shellcheck`, and Node.js 20 or later. The build
script downloads the token standard packages it builds against at a pinned
commit and checks their SHA-256 digests. A hosted run takes about five minutes.

```sh
# Links, pictures and required files
node .github/scripts/verify-repository-health.mjs

# The documents, the packages and the tests agree
node .github/scripts/verify-conformance.mjs

# The shell scripts
shellcheck scripts/*.sh

# Fetch the pinned token standard packages, build the three packages, compare
# their ids with daml/package-ids.lock and run the conformance suite
./scripts/build-and-test.sh dist

# Every test passed, and the tests use every template and choice of the registry
node .github/scripts/verify-conformance.mjs dist

# One test from each module on a Canton sandbox
./scripts/test-on-canton.sh dist
```

If you change a package on purpose, `build-and-test.sh` prints the lines that
`daml/package-ids.lock` needs. Put them there in the same pull request. The
lines of a released version stay as they are: after a release, give the
packages a new version.

## Commit and branch conventions

Write commit subjects in the imperative mood, in English, under 72 characters,
and say in the body what was wrong and how the change is tested. For example:

```text
Reject an UNFREEZE that names a holding under another lock

The registry recreated a holding that carried a settlement lock when an
UNFREEZE named it, which restarted the relative deadline of that lock.
Reject the command, and test the rejection and the unmarked path.
```

- English only, including comments and test names.
- The maintainer signs every commit. `main` accepts only verified signatures,
  and GitHub signs the commit of a squashed contribution.
- One logical change per pull request.
- Branch names describe the change, for example
  `fix/unfreeze-under-another-lock`.
- You are responsible for every line that you submit, whatever tools you used.

## Pull request requirements

A pull request should:

- explain the problem and name the requirement of the specification it touches;
- include a test for the accepted case and one for each rejection;
- update `docs/conformance.md` when a requirement gains or loses a test;
- add a CHANGELOG line for a change that a registry or a wallet can observe;
- contain no unrelated changes;
- pass the `required` check.

Pull requests from the maintainer are merged with a merge commit, so the
commits that were tested keep their hashes and signatures on `main`. Pull
requests from outside are squashed into one commit.

The maintainer is not obliged to accept a contribution or to respond within a
set time. Security-sensitive changes may need extra review before they land,
because of the risk they carry.

## Rights

By submitting a change, you confirm that you have the right to submit it and
that it contains no third-party confidential or restricted material. Copied or
adapted code needs a license that is compatible with Apache-2.0 and a note of
its source in NOTICE.

Meaningful contributions are credited through Git history, the changelog or a
security advisory, as appropriate.
