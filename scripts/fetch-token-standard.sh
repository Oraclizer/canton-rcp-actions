#!/bin/sh
# Copyright (c) 2026 Oraclizer Labs, Inc.
# SPDX-License-Identifier: Apache-2.0
#
# Downloads the token standard packages that the Daml packages of this
# repository are built against, from a fixed commit of canton-network/splice,
# and checks each file against its SHA-256 digest. They are the files of the
# Splice release 0.8.3.
#
# The files are written to daml/.dars, which is not part of the repository.
#
# Usage: scripts/fetch-token-standard.sh

set -eu

commit=f89718a9fab9151a378d712c34140f96773e7d8b
base_url="https://raw.githubusercontent.com/canton-network/splice/${commit}/daml/dars"

repo_root=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd)
target_dir="${repo_root}/daml/.dars"

# Prints the SHA-256 digest of a file.
digest_of() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$1" | cut -d ' ' -f 1
  else
    shasum -a 256 "$1" | cut -d ' ' -f 1
  fi
}

# Downloads a file unless it is already there, and fails on a wrong digest.
fetch() {
  expected=$1
  name=$2
  file="${target_dir}/${name}"

  if [ -f "$file" ] && [ "$(digest_of "$file")" = "$expected" ]; then
    echo "present  ${name}"
    return
  fi

  curl --fail --silent --show-error --location --retry 3 --retry-all-errors \
    --output "${file}.part" "${base_url}/${name}"
  actual=$(digest_of "${file}.part")
  if [ "$actual" != "$expected" ]; then
    rm -f "${file}.part"
    echo "wrong digest for ${name}" >&2
    echo "  expected ${expected}" >&2
    echo "  actual   ${actual}" >&2
    exit 1
  fi
  mv "${file}.part" "$file"
  echo "fetched  ${name}"
}

mkdir -p "$target_dir"
fetch 455eb160cb5abd4ae9918a6fbb9dad471f721adda39f0e5c76feef08d05637fc splice-api-token-metadata-v1-1.0.0.dar
fetch ef75f8eb41a65810221784fdb78bb9dfac7cb22245aba14fa7cb7f69c34e0175 splice-api-token-holding-v1-1.0.0.dar
fetch f044b34d7a28c2b6c8a540af720297d55450a889b451dc4eed64a9914f1d6b00 splice-api-token-holding-v2-1.0.0.dar
fetch 720e766456b33abdd26bfc21e54d19413559f0a7ee52000e12d3b6c308199faa splice-api-token-transfer-instruction-v2-1.0.0.dar
fetch 9a1ebe5aece0a7f1a49069fd7aba0ced92c4ae94e5e3d49cdb097733a87dddbc splice-api-token-transfer-events-v2-1.0.0.dar
