#!/bin/bash
# Builds the Windows resource (icon, version details, manifest) into ../rsrc_windows_amd64.syso
set -e
cd "$(dirname "$0")"
V="$1"; MA=${V%%.*}; MI=${V#*.}
cat > app.rc <<RC
#include "winver.h"
1 ICON "icon.ico"
1 24 "app.manifest"
1 VERSIONINFO
FILEVERSION $MA,$MI,0,0
PRODUCTVERSION $MA,$MI,0,0
FILEOS 0x40004
FILETYPE 0x1
BEGIN
  BLOCK "StringFileInfo"
  BEGIN
    BLOCK "040904B0"
    BEGIN
      VALUE "CompanyName", "fnooah"
      VALUE "FileDescription", "Spire Run Advisor - Slay the Spire 2 helper"
      VALUE "FileVersion", "$V"
      VALUE "InternalName", "SpireRunAdvisor"
      VALUE "LegalCopyright", "Open source: github.com/fnooah/spire-run-advisor"
      VALUE "OriginalFilename", "Spire Run Advisor.exe"
      VALUE "ProductName", "Spire Run Advisor"
      VALUE "ProductVersion", "$V"
    END
  END
  BLOCK "VarFileInfo"
  BEGIN
    VALUE "Translation", 0x409, 1200
  END
END
RC
sed -i 's/#include "winver.h"//' app.rc
llvm-rc -no-preprocess -fo app.res app.rc
llvm-cvtres -machine:x64 -out:../rsrc_windows_amd64.syso app.res
