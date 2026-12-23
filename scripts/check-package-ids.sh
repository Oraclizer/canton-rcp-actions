#!/bin/sh
# Copyright (c) 2026 Oraclizer Labs, Inc.
# SPDX-License-Identifier: Apache-2.0
#
# Compares the ids of the built packages with daml/package-ids.lock. A package
# id is the hash of what the package contains, so a change of the code always
# shows in that file.
#
# Prints the name, the version and the id of each package. If an id differs,
# prints the lines that the file needs and ends with a non-zero status.
#
# Reads the packages from the directory given, or from where `dpm build --all`
# puts them.
#
# Usage: scripts/check-package-ids.sh [directory with the built packages]

set -eu

repo_root=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd)
lock_file="${repo_root}/daml/package-ids.lock"
dar_dir=
if [ "$#" -gt 0 ]; then
  dar_dir=$(CDPATH='' cd -- "$1" && pwd)
fi

new_lines=
for package in splice-api-token-regulatory-v1 rcp-actions-registry rcp-actions-conformance; do
  package_dir="${repo_root}/daml/${package}"
  version=$(sed -n 's/^version: *//p' "${package_dir}/daml.yaml")
  dar="${dar_dir:-${package_dir}/.daml/dist}/${package}-${version}.dar"
  id=$(cd "$package_dir" && dpm inspect-dar --json "$dar" | tr -d '\n' |
    sed -n 's/.*"main_package_id" *: *"\([0-9a-f]\{64\}\)".*/\1/p')
  if [ -z "$id" ]; then
    echo "no package id found in ${dar}" >&2
    exit 1
  fi
  line="${package} ${version} ${id}"
  echo "$line"
  if ! grep -qxF -- "$line" "$lock_file"; then
    new_lines="${new_lines}  ${line}
"
  fi
done

if [ -n "$new_lines" ]; then
  {
    echo "daml/package-ids.lock has other ids. If the packages are meant to change,"
    echo "replace its lines for these names and versions with:"
    printf '%s' "$new_lines"
    echo "If the version was released, give the packages a new version instead: a"
    echo "participant node accepts one content for a package name and version."
  } >&2
  exit 1
fi
