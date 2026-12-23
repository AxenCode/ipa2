#!/bin/bash
# macOS فقط. الاستخدام: sign-app.sh <dir> <out.ipa>
set -euo pipefail
D="$1"; OUT="$2"; K="$D/k.keychain"; KP=$(openssl rand -hex 16)
OLD=$(security list-keychains -d user | tr -d '"')
trap 'security list-keychains -d user -s $OLD; security delete-keychain "$K" 2>/dev/null || true' EXIT
security create-keychain -p "$KP" "$K"; security unlock-keychain -p "$KP" "$K"
security import "$D/cert.p12" -k "$K" -P "$P12PW" -T /usr/bin/codesign >/dev/null
security set-key-partition-list -S apple-tool:,apple: -s -k "$KP" "$K" >/dev/null
security list-keychains -d user -s "$K" $OLD
ID=$(security find-identity -v -p codesigning "$K" | awk '/[0-9A-F]{40}/{print $2; exit}')
unzip -q "$D/app.ipa" -d "$D/x"; APP=$(echo "$D"/x/Payload/*.app)
rm -rf "$APP/PlugIns" "$APP/Watch"
cp "$D/profile.mobileprovision" "$APP/embedded.mobileprovision"
security cms -D -i "$D/profile.mobileprovision" > "$D/p.plist"
/usr/libexec/PlistBuddy -x -c 'Print :Entitlements' "$D/p.plist" > "$D/ent.plist"
if [ -n "${BUNDLE:-}" ]; then /usr/libexec/PlistBuddy -c "Set :CFBundleIdentifier $BUNDLE" "$APP/Info.plist"; fi
find "$APP" -depth \( -name '*.dylib' -o -name '*.framework' \) -exec codesign -f -s "$ID" {} \;
codesign -f -s "$ID" --entitlements "$D/ent.plist" "$APP"
codesign --verify --deep --strict "$APP"
bash "$(dirname "$0")/export.sh" "$D/x" "$OUT"
