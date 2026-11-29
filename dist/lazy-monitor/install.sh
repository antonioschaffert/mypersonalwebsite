#!/bin/sh
# lazy-monitor installer (macOS / Linux)
#   curl -fsSL https://tonyschaffert.com/lazy-monitor/install.sh | sh
# Downloads the tool into ~/lazy-monitor and seeds a config. Sends nothing.
set -eu

BASE="https://tonyschaffert.com/lazy-monitor"
DIR="${LAZY_MONITOR_DIR:-$HOME/lazy-monitor}"

echo "lazy-monitor: installing to $DIR"

if command -v python3 >/dev/null 2>&1; then PY=python3
elif command -v python  >/dev/null 2>&1; then PY=python
else
  echo "Python 3 is required. Install it from https://www.python.org/downloads/ and re-run."
  exit 1
fi

fetch() {
  if command -v curl >/dev/null 2>&1; then curl -fsSL "$1" -o "$2"
  elif command -v wget >/dev/null 2>&1; then wget -qO "$2" "$1"
  else echo "Need curl or wget to download."; exit 1; fi
}

mkdir -p "$DIR"
fetch "$BASE/lazy_monitor.py"      "$DIR/lazy_monitor.py"
fetch "$BASE/config.example.json"  "$DIR/config.example.json"
[ -f "$DIR/config.json" ] || cp "$DIR/config.example.json" "$DIR/config.json"

echo ""
echo "Installed. Next steps:"
echo "  1. Edit your settings:   $DIR/config.json   (put your mobile number in sms_to)"
echo "  2. Check the setup:      cd \"$DIR\" && $PY lazy_monitor.py doctor"
echo "  3. Run it:               $PY lazy_monitor.py      (or: $PY lazy_monitor.py install)"
echo ""
echo "The bundled README (config.example.json alongside it) explains the browser hook,"
echo "the alert hub, and Windows setup."
