$path = (Resolve-Path 'resident\documents-data.js').Path
$utf8 = New-Object System.Text.UTF8Encoding($false)
$text = [System.IO.File]::ReadAllText($path, $utf8)
$pattern = '(?s)const BUILDING_DOCUMENTS = \[.*?\n\];\r?\n'
$replacement = "const BUILDING_DOCUMENTS = [];`n"
$new = [regex]::Replace($text, $pattern, $replacement)
[System.IO.File]::WriteAllText($path, $new, $utf8)
Select-String -Path $path -Pattern 'BUILDING_DOCUMENTS' | ForEach-Object { $_.Line }
