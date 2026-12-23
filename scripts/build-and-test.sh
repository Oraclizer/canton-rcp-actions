#!/bin/sh
# Copyright (c) 2026 Oraclizer Labs, Inc.
# SPDX-License-Identifier: Apache-2.0
#
# Builds the three Daml packages from a clean copy of their sources, compares
# their ids with daml/package-ids.lock and runs the conformance suite. The last
# line says how many tests passed and failed. Ends with a non-zero status if a
# step, a test, or that comparison fails.
#
# Needs `dpm` on the PATH, with the SDK version that the daml.yaml files name.
# The copy is made in a temporary directory (under TMPDIR if it is set) and
# removed at the end, so the working tree stays free of build products.
#
# A directory given as argument receives the packages, their ids
# (package-ids.txt), the log of the suite (test.log) and the record of what the
# tests used (coverage.bin).
#
# Usage: scripts/build-and-test.sh [output directory]

set -eu

packages="splice-api-token-regulatory-v1 rcp-actions-registry rcp-actions-conformance"

output_dir=${1:-}
repo_root=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd)
work_dir=$(mktemp -d "${TMPDIR:-/tmp}/rcp-actions.XXXXXX")
trap 'rm -rf "$work_dir"' EXIT
trap 'exit 1' HUP INT TERM

mkdir -p "${work_dir}/scripts" "${work_dir}/output"
cp "${repo_root}/scripts/fetch-token-standard.sh" "${work_dir}/scripts/"
cp "${repo_root}/multi-package.yaml" "${work_dir}/"
for package in $packages; do
  mkdir -p "${work_dir}/daml/${package}"
  cp "${repo_root}/daml/${package}/daml.yaml" "${work_dir}/daml/${package}/"
  cp -R "${repo_root}/daml/${package}/daml" "${work_dir}/daml/${package}/"
done

echo "== token standard packages"
sh "${work_dir}/scripts/fetch-token-standard.sh"

echo "== build"
(cd "$work_dir" && dpm build --all)
cp "$work_dir"/daml/*/.daml/dist/*.dar "${work_dir}/output/"

# A difference is reported at once and does not keep the tests from running.
echo "== package ids"
ids_agree=yes
sh "${repo_root}/scripts/check-package-ids.sh" "${work_dir}/output" \
  > "${work_dir}/output/package-ids.txt" 2> "${work_dir}/complaint" || ids_agree=no
cat "${work_dir}/output/package-ids.txt" "${work_dir}/complaint"

echo "== conformance suite"
# The status of `dpm test` goes through a file, because a pipe has that of tee.
(
  cd "${work_dir}/daml/rcp-actions-conformance"
  status=0
  dpm test --all --show-coverage --save-coverage "${work_dir}/output/coverage.bin" 2>&1 || status=$?
  echo "$status" > "${work_dir}/status"
) | tee "${work_dir}/output/test.log"
status=$(cat "${work_dir}/status")

if [ -n "$output_dir" ]; then
  mkdir -p "$output_dir"
  cp "$work_dir"/output/* "${output_dir}/"
fi

passed=$(grep -c '^daml/.*: ok, ' "${work_dir}/output/test.log" || true)
failed=$(grep -c '^daml/.*: failed' "${work_dir}/output/test.log" || true)
if [ "$status" -eq 0 ] && { [ "$failed" -ne 0 ] || [ "$passed" -eq 0 ]; }; then
  status=1
fi
if [ "$ids_agree" = no ]; then
  echo "== the package ids are not those of daml/package-ids.lock, see above"
  if [ "$status" -eq 0 ]; then status=1; fi
fi
echo "== ${passed} tests passed, ${failed} failed"
exit "$status"
