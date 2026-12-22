#!/usr/bin/env bash
# Składa rdzeń biblioteki visi (twarz agenta, MIT, github.com/joshkim456/visi) bez Reacta do modules/agent/visi.js
# jako window.PitayasVisi = { createVisi, mount, expressTool, nazwy uczuć/gestów/postaci/głów/ciał, PAIRS (dozwolone pary), allowed }.
# Użycie: scripts/build-visi.sh [wersja]   (domyślnie 0.2.0). Potem podbij wersję modułu agent i `npm run channel`.
set -euo pipefail
VER="${1:-0.2.0}"
WIDEN="${WIDEN:-0.78}"   # mnożnik x w shaderze: mniej = szersza postać
OUT="$(cd "$(dirname "$0")/.." && pwd)/modules/agent"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$TMP/pkg" "$TMP/build"
(cd "$TMP/pkg" && npm pack "visi-react@$VER" --silent >/dev/null && tar -xzf visi-react-*.tgz)
CORE="$TMP/pkg/package/dist/core"
cat > "$TMP/build/entry.js" <<JS
import { createVisi } from '$CORE/state.js';
import { mount } from '$CORE/render.js';
import { expressTool } from '$CORE/express.js';
import { FEELING_NAMES } from '$CORE/feelings.js';
import { ACCENT_NAMES } from '$CORE/accents.js';
import { FIGURE_NAMES, FIGURES, PAIRS, allowed } from '$CORE/parts/figure.js';
import { HEAD_NAMES } from '$CORE/parts/heads.js';
import { BODY_NAMES } from '$CORE/parts/bodies.js';
import { ACTIVITY_NAMES } from '$CORE/activities.js';
window.PitayasVisi = { createVisi, mount, expressTool, FEELING_NAMES, ACCENT_NAMES, FIGURE_NAMES, FIGURES, PAIRS, allowed, HEAD_NAMES, BODY_NAMES, ACTIVITY_NAMES, version: '$VER' };
JS
npx --yes esbuild@0.24.0 "$TMP/build/entry.js" --bundle --format=iife --minify --target=es2019 --legal-comments=none \
  --banner:js="/*! visi $VER – A face for your agent – (c) 2026 joshkim456, licencja MIT – https://github.com/joshkim456/visi . Rdzeń bez Reacta, złożony dla Pitayas Agent (esbuild); zmiana: postać poszerzona (x * $WIDEN w shaderze). */" \
  --outfile="$OUT/visi.js"
# Postacie visi 0.2.0 wychodzą węższe niż na obrazkach z README („spłaszczone” z boków) – poszerzamy rysunek 1,28×
sed -i "s#vec2 p = (gl_FragCoord.xy - 0.5 \\* uRes) / uUnit - vec2(0.0, uLift);#vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uUnit * vec2($WIDEN, 1.0) - vec2(0.0, uLift);#" "$OUT/visi.js"
grep -q "vec2($WIDEN, 1.0)" "$OUT/visi.js" || { echo "Nie znalazłem linii shadera do poszerzenia – sprawdź nową wersję visi"; exit 1; }
cp "$TMP/pkg/package/LICENSE" "$OUT/visi-LICENSE.txt"
echo "Gotowe: $OUT/visi.js"
