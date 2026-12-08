@echo off
set JAVA_HOME=C:\Program Files\Microsoft\jdk-17.0.21.1
set PATH=C:\Program Files\Microsoft\jdk-17.0.21.1\bin;%PATH%
cd /d "C:\Users\REV-RESERVA-02\Área de Trabalho\gowod\mobsfree\android"
echo JAVA_HOME=%JAVA_HOME%
echo PATH=%PATH%
java -version
call "C:\Users\REV-RESERVA-02\Área de Trabalho\gowod\mobsfree\android\gradlew.bat" assembleRelease