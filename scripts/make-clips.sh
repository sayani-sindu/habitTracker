#!/bin/sh
# Remakes the clips of the app in public/clips. Needs a Mac with the Xcode command line tools.
set -e
cd "$(dirname "$0")/.."
rm -rf node_modules/.clips/*/ # clips that no longer exist
SHOTS=1 npx playwright test clips.shots
tool=node_modules/.clips/make-clip
[ "$tool" -nt scripts/make-clip.swift ] || swiftc -O scripts/make-clip.swift -o "$tool"
for list in node_modules/.clips/*/frames.txt; do
  name=$(basename "$(dirname "$list")")
  # Written next to its pictures first, because the encoder leaves temporary files beside it.
  { "$tool" "$list" "node_modules/.clips/$name/out.mp4" && cp "node_modules/.clips/$name/out.mp4" "public/clips/$name.mp4"; } &
done
wait
