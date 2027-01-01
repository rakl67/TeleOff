#!/usr/bin/env bash
# Сборка TeleOff.exe (WinForms + WebView2, один файл ~1,3 МБ).
# Требуется только штатный компилятор C# из .NET Framework 4.x (есть в Windows 10/11).
set -e
cd "$(dirname "$0")/.."

FW="C:/Windows/Microsoft.NET/Framework64/v4.0.30319"
CSC="$FW/csc.exe"

# каталог пунктов для оболочки
node engine/build-catalog.js

mkdir -p dist

MSYS2_ARG_CONV_EXCL='*' "$CSC" -nologo -target:winexe -optimize+ -platform:x64 -out:'dist\TeleOff.exe' \
  -r:"$FW/System.Windows.Forms.dll" -r:"$FW/System.Drawing.dll" -r:"$FW/System.Core.dll" -r:"$FW/System.Web.Extensions.dll" \
  -r:'host\vendor\Microsoft.Web.WebView2.Core.dll' -r:'host\vendor\Microsoft.Web.WebView2.WinForms.dll' \
  -resource:'ui\index.html,app/ui/index.html' \
  -resource:'ui\style.css,app/ui/style.css' \
  -resource:'ui\app.js,app/ui/app.js' \
  -resource:'ui\ping.js,app/ui/ping.js' \
  -resource:'ui\diag.js,app/ui/diag.js' \
  -resource:'ui\bg.js,app/ui/bg.js' \
  -resource:'ui\fx.js,app/ui/fx.js' \
  -resource:'ui\gateline.js,app/ui/gateline.js' \
  -resource:'ui\wv-bridge.js,app/ui/wv-bridge.js' \
  -resource:'engine\ps.ps1,app/engine/ps.ps1' \
  -resource:'engine\catalog.json,app/engine/catalog.json' \
  -resource:'build\icon.ico,app/icon.ico' \
  -resource:'host\vendor\Microsoft.Web.WebView2.Core.dll,app/vendor/Microsoft.Web.WebView2.Core.dll' \
  -resource:'host\vendor\Microsoft.Web.WebView2.WinForms.dll,app/vendor/Microsoft.Web.WebView2.WinForms.dll' \
  -resource:'host\vendor\WebView2Loader.dll,app/vendor/WebView2Loader.dll' \
  'host\Program.cs'

ls -la dist/TeleOff.exe
