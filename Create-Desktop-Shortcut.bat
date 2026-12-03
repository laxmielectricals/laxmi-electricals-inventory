@echo off
cd /d "%~dp0"
set "TARGET=%~dp0start-laxmi.bat"
set "WORKDIR=%~dp0"

powershell -NoProfile -Command "$ws = New-Object -ComObject WScript.Shell; $sc = $ws.CreateShortcut([Environment]::GetFolderPath('Desktop') + '\Laxmi Electricals Inventory.lnk'); $sc.TargetPath = '%TARGET%'; $sc.WorkingDirectory = '%WORKDIR%'; $sc.Description = 'Laxmi Electricals Inventory & Billing Portal'; $sc.Save()"

if errorlevel 1 (
  echo Could not create shortcut automatically. You can right-click start-laxmi.bat ^> Send to ^> Desktop.
) else (
  echo Desktop shortcut "Laxmi Electricals Inventory" created successfully!
)
pause
