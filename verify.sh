#!/bin/bash
set -euo pipefail
unzip -tq "$1" >/dev/null
L=$(unzip -Z1 "$1")
grep -qE '^Payload/[^/]+\.app/_CodeSignature/CodeResources$' <<<"$L"
grep -qE '^Payload/[^/]+\.app/embedded\.mobileprovision$' <<<"$L"
