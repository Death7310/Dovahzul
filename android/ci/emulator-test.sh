#!/usr/bin/env bash
# SPDX-License-Identifier: GPL-3.0-or-later
# Installs the APK on a running emulator, opens six screens, and checks each by its text on screen.
# Pictures are printed to the log as base64 between ZTD-PICTURE markers. Exits 1 if a check fails.
set -uo pipefail
APK="$1"
PKG=io.github.death7310.zuutinvaakdovah
fail=0
adb install -r "$APK" || exit 1
adb shell pm dump "$PKG" | grep -E "versionName|targetSdk" | head -3
echo "permissions requested:"; adb shell dumpsys package "$PKG" | sed -n '/requested permissions:/,/install permissions:/p' | head -5

check() { # route, text to find, picture name
  # Quoted for the phone's own shell too: a route holds # ? & =.
  adb shell "am start -S -W -n $PKG/.MainActivity --es route '$1'" >/dev/null
  local found=0
  for _ in $(seq 1 20); do
    sleep 1
    adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 || continue
    if adb shell cat /sdcard/ui.xml | grep -qF "$2"; then found=1; break; fi
  done
  if [ "$found" = 1 ]; then echo "ok   $1 shows \"$2\""; else echo "FAIL $1 does not show \"$2\""; fail=1; fi
  adb exec-out screencap -p > "$3.png"
  if command -v convert >/dev/null; then convert "$3.png" -resize 360x -quality 70 "$3.jpg"; else cp "$3.png" "$3.jpg"; fi
  echo "ZTD-PICTURE-BEGIN $3"; base64 -w0 "$3.jpg"; echo; echo "ZTD-PICTURE-END $3"
}

check '#/' "Tinvaak Dovah" home
check '#/dictionary?q=dovah' "Dragon" dictionary
check '#/runes' "34 runes" runes
check '#/read/ww-dismay-1' "All inscriptions" read
check '#/learn/8' "Build it up" learn
check '#/translate?q=I%20am%20the%20Dragonborn.' "los Dovahkiin." translate
echo "--- what the page logged:"
adb logcat -d -s chromium:V | grep -iE "console|error|refused|uncaught" | tail -20
exit $fail
