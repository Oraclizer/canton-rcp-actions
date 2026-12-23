#!/bin/sh
# Copyright (c) 2026 Oraclizer Labs, Inc.
# SPDX-License-Identifier: Apache-2.0
#
# Installs the Daml SDK that the daml.yaml files name, on Linux on amd64, and
# checks the archive against its SHA-256 digest. The workflows use it. On your
# own machine, `dpm install` does the same without the digest.
#
# To move to another SDK version, change the daml.yaml files and add the digest
# of the new archive here. A version without a digest is not installed.
#
# Usage: scripts/install-daml-sdk.sh

set -eu

repo_root=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd)
version=$(sed -n 's/^sdk-version: *//p' "${repo_root}/daml/rcp-actions-registry/daml.yaml")
case "$version" in
  3.5.2) digest=0c65e97cb4f148cda1dd736d9e25e98b404b3f310fa57918793e5f4ba4bcb604 ;;
  *)
    echo "scripts/install-daml-sdk.sh has no digest for the Daml SDK ${version}" >&2
    exit 1
    ;;
esac

work_dir=$(mktemp -d "${TMPDIR:-/tmp}/daml-sdk.XXXXXX")
trap 'rm -rf "$work_dir"' EXIT
trap 'exit 1' HUP INT TERM

file="dpm-${version}-linux-amd64.tar.gz"
url="https://artifactregistry.googleapis.com/download/v1/projects/da-images/locations/europe/repositories/public-generic/files/dpm-sdk:${version}:${file}:download?alt=media"
curl --fail --silent --show-error --location --retry 3 --retry-all-errors \
  --output "${work_dir}/${file}" "$url"
echo "${digest}  ${work_dir}/${file}" | sha256sum --check

mkdir "${work_dir}/bundle"
tar xzf "${work_dir}/${file}" -C "${work_dir}/bundle" --strip-components 1
"${work_dir}/bundle/bin/dpm" bootstrap "${work_dir}/bundle"

# On a GitHub runner, the steps that follow find dpm on their PATH.
if [ -n "${GITHUB_PATH:-}" ]; then
  echo "${HOME}/.dpm/bin" >> "$GITHUB_PATH"
fi
