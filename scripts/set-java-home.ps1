$env:JAVA_HOME = 'C:\Program Files\Microsoft\jdk-17.0.21.1'
[System.Environment]::SetEnvironmentVariable('JAVA_HOME', 'C:\Program Files\Microsoft\jdk-17.0.21.1', 'User')
$env:PATH = $env:PATH + ';' + 'C:\Program Files\Microsoft\jdk-17.0.21.1\bin'
[System.Environment]::SetEnvironmentVariable('PATH', $env:PATH, 'User')
Write-Host "JAVA_HOME set to: $env:JAVA_HOME"