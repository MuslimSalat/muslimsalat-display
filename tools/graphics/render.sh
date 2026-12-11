#!/bin/sh
# Renders the Android TV banner and store graphics. Needs Google Chrome. Run from the repository's top folder.

CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
HERE="$(cd "$(dirname "$0")" && pwd)"
TOP="$(cd "$HERE/../.." && pwd)"
shot() { # out width height [hash]
  P=$(mktemp -d)
  "$CHROME" --headless=new --user-data-dir="$P" --hide-scrollbars --force-device-scale-factor=1 --window-size="$2,$3" \
    --screenshot="$1" "file://$HERE/banner.html$4" >/dev/null 2>&1
  sleep 1; rm -rf "$P" 2>/dev/null || true
}
shot "$TOP/store/graphics/tv-banner-1280x720.png" 1280 720
# Chrome will not lay out a page as narrow as 320 px, so the app banner is the big one scaled down.
sips -z 180 320 "$TOP/store/graphics/tv-banner-1280x720.png" --out "$TOP/android/app/src/main/res/drawable-xhdpi/banner.png" >/dev/null
shot "$TOP/store/graphics/feature-graphic-1024x500.png" 1024 500 '#wide'
shot "$TOP/store/graphics/amazon-background-1920x1080.png" 1920 1080 '#wide'
cp "$TOP/web/assets/icon-512.png" "$TOP/store/graphics/icon-512.png"
for d in mdpi:48 hdpi:72 xhdpi:96 xxhdpi:144 xxxhdpi:192; do
  sips -z "${d#*:}" "${d#*:}" "$TOP/web/assets/icon-512.png" --out "$TOP/android/app/src/main/res/mipmap-${d%%:*}/ic_launcher.png" >/dev/null
done
sips -z 114 114 "$TOP/web/assets/icon-512.png" --out "$TOP/store/graphics/amazon-icon-114.png" >/dev/null
echo "graphics rendered"
