$path = 'resident\documents.html'
$utf8 = New-Object System.Text.UTF8Encoding($false)
$text = [System.IO.File]::ReadAllText((Resolve-Path $path), [System.Text.Encoding]::UTF8)
# Undo the double-encoding: re-read the mis-decoded text as Windows-1252 bytes, then decode as UTF-8.
$fixed = [System.Text.Encoding]::UTF8.GetString([System.Text.Encoding]::GetEncoding(1252).GetBytes($text))
[System.IO.File]::WriteAllText((Resolve-Path $path), $fixed, $utf8)
Select-String -Path $path -Pattern '<title>|Resident portal' | ForEach-Object { $_.Line.Trim() }
