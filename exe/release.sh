#!/bin/bash
# Builds the Windows exe and zip, named with the version in app.js.
#   ./release.sh bump   -> raise the version (1.0 -> 1.1) first, then build
set -e
SRC=/home/claude/spire-advisor
EXE=/home/claude/advisor-exe
if [ "$1" = "bump" ]; then
  python3 - "$SRC/app.js" <<'PY'
import re,sys
p=sys.argv[1]; s=open(p).read()
m=re.search(r'const APP_VERSION = "(\d+)\.(\d+)";', s)
nv=f'{m.group(1)}.{int(m.group(2))+1}'
open(p,'w').write(s.replace(m.group(0), f'const APP_VERSION = "{nv}";'))
PY
fi
V=$(grep -oP 'const APP_VERSION = "\K[0-9.]+' "$SRC/app.js")
python3 - <<'PY'
import re
src='/home/claude/spire-advisor/'
s=open(src+'index.html').read()
def inl(m):
    return '<script>\n'+open(src+m.group(1)).read().replace('</script','<\\/script')+'\n</script>'
out=re.sub(r'<script src="([^"]+)"></script>', inl, s)
assert '<script src=' not in out
open('/home/claude/advisor-exe/advisor.html','w').write(out)
PY
NAME="Spire Run Advisor v$V"
rm -rf /tmp/z && mkdir -p "/tmp/z/$NAME"
# Spire Advisor Link (the read-only game mod) is built from ../advisor-link against the game's own
# libraries (staged in /tmp/ref9, never shipped) and packed into the exe. Skipped if those aren't here.
if command -v dotnet >/dev/null && [ -f /tmp/ref9/sts2.dll ]; then
  (cd /home/claude/advisor-link && dotnet build -c Release -o out -v q >/tmp/linkmod.log 2>&1 && cp out/SpireAdvisorLink.dll SpireAdvisorLink.json "$EXE/linkmod/") || { echo "mod build failed (see /tmp/linkmod.log)"; exit 1; }
fi
"$EXE/winres/make.sh" "$V"   # icon, version details and manifest (antivirus trusts exes that describe themselves)
# Not stripped (-s -w): stripped Go exes look more like malware to antivirus heuristics.
# The exe keeps one fixed name so updates can replace it and shortcuts keep working.
cd "$EXE" && GOOS=windows GOARCH=amd64 go build -trimpath -ldflags="-X main.version=$V" -o "/tmp/z/$NAME/Spire Run Advisor.exe" .
for f in README.txt SETUP-WITH-CLAUDE-CODE.md; do sed "s/{{VERSION}}/$V/g" "$EXE/$f" > "/tmp/z/$NAME/$f"; done
# Windows Notepad wants CRLF in the .txt
sed -i 's/$/\r/' "/tmp/z/$NAME/README.txt"
rm -f /mnt/user-data/outputs/Spire\ Run\ Advisor*.zip
cd /tmp/z && zip -qr "/mnt/user-data/outputs/$NAME.zip" "$NAME"
echo "/mnt/user-data/outputs/$NAME.zip"
