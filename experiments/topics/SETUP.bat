@echo off
setlocal
cd /d "%~dp0"
echo Install Python packages into .venv and download E5-small (about 490 MB plus dependencies).
choice /C YN /M "Continue"
if errorlevel 2 exit /b
py -3.12 -m venv .venv || goto failed
".venv\Scripts\python.exe" -m pip install numpy==2.3.5 scikit-learn==1.8.0 tokenizers==0.21.4 onnxruntime==1.32.0 || goto failed
".venv\Scripts\python.exe" -X utf8 report.py --prepare || goto failed
echo Ready. Run START.bat.
pause
exit /b
:failed
echo Setup failed. Check Python 3.12, network access and disk space.
pause
