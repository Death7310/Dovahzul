#!/usr/bin/env bash
# SPDX-License-Identifier: GPL-3.0-or-later
# Installs the APK on a running emulator, opens six screens and checks each by its text on screen, then presses
# Check for updates and waits for GitHub's answer.
# Pictures are printed to the log as base64 between ZTD-PICTURE markers. Exits 1 if a check fails.
set -uo pipefail
APK="$1"
PKG=io.github.death7310.zuutinvaakdovah
fail=0
adb install -r "$APK" || exit 1
adb shell pm dump "$PKG" | grep -E "versionName|targetSdk" | head -3
echo "permissions requested:"; adb shell dumpsys package "$PKG" | sed -n '/requested permissions:/,/install permissions:/p' | head -5

picture() { # name
  adb exec-out screencap -p > "$1.png"
  if command -v convert >/dev/null; then convert "$1.png" -resize 360x -quality 70 "$1.jpg"; else cp "$1.png" "$1.jpg"; fi
  echo "ZTD-PICTURE-BEGIN $1"; base64 -w0 "$1.jpg"; echo; echo "ZTD-PICTURE-END $1"
}

screen() { adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 && adb shell cat /sdcard/ui.xml; }

tap_text() { # text: scrolls until an element showing it is on the screen, then taps its middle
  local size w h xml b x1 y1 x2 y2
  size=$(adb shell wm size | grep -o '[0-9]*x[0-9]*' | tail -n 1)
  w=${size%x*}; h=${size#*x}
  for _ in $(seq 1 12); do
    xml=$(screen)
    b=$(printf '%s' "$xml" | tr '>' '\n' | grep -F "$1" | grep -o 'bounds="\[[0-9]*,[0-9]*\]\[[0-9]*,[0-9]*\]"' | head -n 1)
    if [ -n "$b" ]; then
      read -r x1 y1 x2 y2 <<< "$(echo "$b" | grep -o '[0-9]*' | tr '\n' ' ')"
      if [ "$y2" -gt "$y1" ] && [ "$y2" -lt $((h * 9 / 10)) ]; then
        adb shell input tap $(((x1 + x2) / 2)) $(((y1 + y2) / 2))
        return 0
      fi
    fi
    adb shell input swipe $((w / 2)) $((h * 3 / 4)) $((w / 2)) $((h / 4)) 300
    sleep 1
  done
  return 1
}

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
# Check for updates: asks GitHub and shows the answer. GitHub may limit requests from shared build machines; that answer counts too.
adb shell "am start -S -W -n $PKG/.MainActivity --es route '#/settings'" >/dev/null
sleep 3
adb logcat -c
if tap_text "Check for updates"; then
  # Waits by the clock, not by tries: each reading of the screen takes a few seconds. The page may split a sentence into
  # several text nodes ("Version ", "0.3.0", " is available"), so only phrases inside one node are matched.
  said=""; err=""; texts=""; start=$SECONDS
  while [ $((SECONDS - start)) -lt 120 ]; do
    sleep 2
    out=$(adb shell uiautomator dump /sdcard/ui.xml 2>&1)
    if printf '%s' "$out" | grep -q "dumped to"; then
      err=""; xml=$(adb shell cat /sdcard/ui.xml)
      said=$(printf '%s' "$xml" | grep -oE 'newest version|is available|limiting requests|Could not reach GitHub' | head -n 1)
      texts=$(printf '%s' "$xml" | grep -o 'text="[^"]*"' | grep -v 'text=""' | tail -n 6 | tr '\n' ' ')
      [ -n "$said" ] && break
    else
      err=$(printf '%s' "$out" | tr '\n' ' ')
    fi
  done
  waited=$((SECONDS - start))
  echo "--- the app's update states (logcat):"; adb logcat -d -v time -s ZtdUpdate:I | tail -n 6
  case "$said" in
    "newest version"|"is available"|"limiting requests") echo "ok   Check for updates answers after ${waited} s: $said" ;;
    *)
      echo "FAIL Check for updates: ${said:-no answer seen} after ${waited} s"
      [ -n "$err" ] && echo "     last error reading the screen: $err"
      echo "     last text read from the screen: ${texts:-none}"
      fail=1 ;;
  esac
else
  echo "FAIL Check for updates: the button was not found"; fail=1
fi
picture update
echo "--- what the page logged:"
adb logcat -d -s chromium:V | grep -iE "console|error|refused|uncaught" | tail -20
exit $fail
