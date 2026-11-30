#!/bin/bash
# Builds dist/Spire Run Advisor vX/ and a zip. Version comes from APP_VERSION in web/app.js.
#   ./build.sh bump   raise the version first (1.6 -> 1.7)
set -e
cd "$(dirname "$0")"
if [ "$1" = "bump" ]; then
  python3 - <<'PY'
import re
p='web/app.js'; s=open(p,encoding='utf-8').read()
m=re.search(r'const APP_VERSION = "(\d+)\.(\d+)";', s)
nv=f'{m.group(1)}.{int(m.group(2))+1}'
open(p,'w',encoding='utf-8').write(s.replace(m.group(0), f'const APP_VERSION = "{nv}";'))
PY
fi
V=$(grep -oP 'const APP_VERSION = "\K[0-9.]+' web/app.js)
python3 tools/bundle.py
NAME="Spire Run Advisor v$V"
rm -rf "dist/$NAME" && mkdir -p "dist/$NAME"
(command -v llvm-rc >/dev/null && exe/winres/make.sh "$V" || true)
(cd exe && GOOS=windows GOARCH=amd64 go build -trimpath -ldflags="-X main.version=$V" -o "../dist/$NAME/Spire Run Advisor.exe" .)
for f in README.txt SETUP-WITH-CLAUDE-CODE.md; do sed "s/{{VERSION}}/$V/g" "exe/$f" > "dist/$NAME/$f"; done
sed -i 's/$/\r/' "dist/$NAME/README.txt"
(cd dist && rm -f "$NAME.zip" && zip -qr "$NAME.zip" "$NAME")
echo "dist/$NAME.zip"
