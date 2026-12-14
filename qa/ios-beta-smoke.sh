#!/bin/bash
# Unsigned, clean simulator. No App Store credentials or real user session.
set -euo pipefail
out="${RUNNER_TEMP:-${TMPDIR:-/tmp}}/lorefy-qa"
mkdir -p "$out"
phase=${1:-all}
app="$out/build/Build/Products/Release-iphonesimulator/App.app"
if [[ "$phase" = all || "$phase" = build ]]; then
xcodebuild -version
sdk=$(xcrun --sdk iphonesimulator --show-sdk-version)
test "${sdk%%.*}" -ge 26
udid=$(xcrun simctl list devices available -j | python3 -c '
import json,sys
devices=json.load(sys.stdin)["devices"]
phones=[d["udid"] for k in sorted(devices, reverse=True) if ".iOS-" in k
        for d in devices[k] if d["name"].startswith("iPhone") and d["isAvailable"]]
print(phones[0])')
echo "iPhone simulator $udid on SDK $sdk"
echo "$udid" >"$out/udid"
if ! xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release \
  -destination "platform=iOS Simulator,id=$udid" -derivedDataPath "$out/build" \
  CODE_SIGNING_ALLOWED=NO ONLY_ACTIVE_ARCH=YES build >"$out/xcode.txt" 2>&1; then
  grep -iE 'error:|failed|could not|not found' "$out/xcode.txt" | tail -35 || true
  cause=$(grep -i -m1 'error:' "$out/xcode.txt" | cut -c1-300 || true)
  echo "::error::Xcode failed. $cause"
  tail -25 "$out/xcode.txt"
  exit 1
fi
test -f "$app/public/index.html"
du -sk "$app/public" "$app" | tee "$out/size.txt"
echo "::notice::Release simulator bundle in KiB $(du -sk "$app" | cut -f1)"
[[ "$phase" = build ]] && exit 0
fi

udid=$(cat "$out/udid")
if [[ "$phase" = all || "$phase" = launch ]]; then
  if [[ "$phase" = all ]]; then trap 'xcrun simctl shutdown "$udid" || true' EXIT; fi
  xcrun simctl bootstatus "$udid" -b
  xcrun simctl install "$udid" "$app"
  xcrun simctl launch "$udid" com.lorefy.app
  sleep 5
  xcrun simctl io "$udid" screenshot "$out/launch.png"
  [[ "$phase" = launch ]] && exit 0
fi

npm install --prefix "$out/agent" --no-audit --no-fund agent-device@0.22.1
agent() { "$out/agent/node_modules/.bin/agent-device" "$@" --platform ios --udid "$udid" --session lorefy-beta; }
agent open com.lorefy.app --no-snapshot
# Wait for rendered provider controls, not merely the splash screen or process.
for i in {1..5}; do
  agent snapshot --timeout 12000 >"$out/snapshot.txt" 2>"$out/agent.txt" || break
  if grep -qi 'Google' "$out/snapshot.txt" && grep -qi 'Apple' "$out/snapshot.txt"; then
    xcrun simctl io "$udid" screenshot "$out/launch.png"
    echo "Both sign-in controls rendered on iPhone"
    exit 0
  fi
  sleep 1
done
xcrun simctl io "$udid" screenshot "$out/launch.png"
head -45 "$out/snapshot.txt"
# A WKWebView may not export its accessibility tree to the simulator bridge.
# Verify words in the pixels in that case, without sending images off the Mac.
echo "::warning::No matching accessibility tree. Checking simulator screenshot with Vision."
swift qa/check-ios-signin.swift "$out/launch.png"
