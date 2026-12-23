#!/bin/sh
# Copyright (c) 2026 Oraclizer Labs, Inc.
# SPDX-License-Identifier: Apache-2.0
#
# Runs tests of the conformance suite on a Canton sandbox. `dpm test` runs them
# on a ledger in memory. Here a participant node vets the packages, every
# submission goes through the Ledger API, and a synchronizer orders it.
#
# Runs the selection below, or with --all the whole suite, which takes about 20
# minutes. The last line says how many tests passed and failed. Ends with a
# non-zero status if a test fails.
#
# Needs `dpm` on the PATH and a JDK. Takes the package of the suite from the
# output directory of scripts/build-and-test.sh, or from where `dpm build --all`
# puts it. The sandbox listens on localhost, on the six ports from 6865 on, or
# from CANTON_PORT on if that is set.
#
# Usage: scripts/test-on-canton.sh [--all] [output directory]

set -eu

# One test from each module of the suite.
selection="
  Authorization:test_commandIdIsUsedOnce
  Custody:test_releaseReturnsTheHoldingsToTheHolder
  Fields:test_commandIsRejectedAtItsDeadline
  Freezes:test_exampleOfSection7
  Instructions:test_registryCompletesAPendingInstruction
  OrdinaryOperations:test_walletsOfTheFirstVersionSeeMarkedHoldingsAsLocked
  Overrides:test_custodyCanBeOverridden
  Receipts:test_receiptReachesThePartiesConcerned
  Restrictions:test_restrictOnSendingBarsTransfersFromTheAccount
  Transitions:test_everyCommandInEveryStateFollowsTheTable
"

whole_suite=no
if [ "${1:-}" = --all ]; then
  whole_suite=yes
  shift
fi

repo_root=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd)
package_dir="${repo_root}/daml/rcp-actions-conformance"
version=$(sed -n 's/^version: *//p' "${package_dir}/daml.yaml")
dar="${1:-${package_dir}/.daml/dist}/rcp-actions-conformance-${version}.dar"
case "$dar" in
  /*) ;;
  *) dar="${PWD}/${dar}" ;;
esac
if [ ! -f "$dar" ]; then
  echo "build the packages first: there is no ${dar}" >&2
  exit 1
fi

# dpm takes the version of the SDK from the daml.yaml of this directory.
cd "$package_dir"

echo "== start the sandbox"
work_dir=$(mktemp -d "${TMPDIR:-/tmp}/rcp-canton.XXXXXX")
port=${CANTON_PORT:-6865}
dpm sandbox --no-tty --static-time --dar "$dar" \
  --ledger-api-port "$port" --admin-api-port "$((port + 1))" \
  --sequencer-public-port "$((port + 2))" --sequencer-admin-port "$((port + 3))" \
  --mediator-admin-port "$((port + 4))" --json-api-port "$((port + 5))" \
  --canton-port-file "${work_dir}/ports.json" --log-file-name "${work_dir}/canton.log" \
  > "${work_dir}/sandbox.out" 2>&1 &
sandbox=$!
# Canton is a child process of dpm. To stop dpm alone would leave it running, and
# to stop it ends both.
trap 'pkill -P "$sandbox" || kill "$sandbox" 2>/dev/null || true; wait "$sandbox" || true; rm -rf "$work_dir"' EXIT
trap 'exit 1' HUP INT TERM

waited=0
until [ -s "${work_dir}/ports.json" ]; do
  if [ "$waited" -ge 180 ] || ! kill -0 "$sandbox" 2>/dev/null; then
    head -n 10 "${work_dir}/sandbox.out" >&2
    echo "the sandbox did not start" >&2
    exit 1
  fi
  sleep 1
  waited=$((waited + 1))
done

# One run of the script runner takes all tests. Every run gives its parties the
# same names, so on one ledger a second run would find them taken.
set -- --all
if [ "$whole_suite" = no ]; then
  set --
  for test in $selection; do
    set -- "$@" --script-name "RcpActions.Conformance.${test}"
  done
fi

echo "== run the tests, which report when the last one is done"
status=0
dpm script --dar "$dar" --static-time --ledger-host localhost --ledger-port "$port" "$@" \
  > "${work_dir}/test.log" 2>&1 || status=$?
cat "${work_dir}/test.log"

passed=$(grep -c ' SUCCESS$' "${work_dir}/test.log" || true)
failed=$(grep -c ' FAILURE ' "${work_dir}/test.log" || true)
if [ "$status" -eq 0 ] && { [ "$failed" -ne 0 ] || [ "$passed" -eq 0 ]; }; then
  status=1
fi
echo "== ${passed} tests passed on Canton, ${failed} failed"
exit "$status"
