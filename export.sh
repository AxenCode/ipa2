#!/bin/bash
set -euo pipefail
OUT=$(cd "$(dirname "$2")" && pwd)/$(basename "$2")
cd "$1" && zip -qry "$OUT" .
