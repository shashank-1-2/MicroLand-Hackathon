#!/usr/bin/env bash
# Renders every src/*.html to a PDF next to this script using headless Chrome.
# Usage: ./build.sh            (all docs)
#        ./build.sh 03-architecture   (one doc, by basename)
set -euo pipefail
cd "$(dirname "$0")"
CHROME="${CHROME:-google-chrome}"
targets=("$@")
if [ ${#targets[@]} -eq 0 ]; then
  for f in src/*.html; do targets+=("$(basename "$f" .html)"); done
fi
for name in "${targets[@]}"; do
  src="$PWD/src/$name.html"
  out="$PWD/$name.pdf"
  "$CHROME" --headless=new --disable-gpu --no-sandbox --no-pdf-header-footer \
    --virtual-time-budget=5000 --print-to-pdf="$out" "file://$src" 2>/dev/null
  pages=$(pdfinfo "$out" 2>/dev/null | awk '/^Pages:/{print $2}')
  echo "built $name.pdf (${pages:-?} pages)"
done
