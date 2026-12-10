# Asks the owner for the two service_role keys in a normal Windows box, then runs copy-storage.mjs
# with them in the environment only (never on screen, in files or in the log).
# Usage: powershell -STA -ExecutionPolicy Bypass -File ask-storage-keys.ps1
Add-Type -AssemblyName System.Windows.Forms
$form = New-Object Windows.Forms.Form -Property @{ Text = 'Lorefy'; Width = 460; Height = 300; StartPosition = 'CenterScreen'; TopMost = $true; RightToLeft = 'Yes'; RightToLeftLayout = $true; Font = New-Object Drawing.Font('Segoe UI', 11) }
$hint = New-Object Windows.Forms.Label -Property @{ Text = 'الصق مفتاح service_role لكل خادم (Ctrl+V)'; Left = 20; Top = 10; Width = 400; Height = 25 }
$oldLabel = New-Object Windows.Forms.Label -Property @{ Text = 'مفتاح الخادم القديم (سنغافورة):'; Left = 20; Top = 45; Width = 400 }
$old = New-Object Windows.Forms.TextBox -Property @{ Left = 20; Top = 72; Width = 400; UseSystemPasswordChar = $true; RightToLeft = 'No' }
$newLabel = New-Object Windows.Forms.Label -Property @{ Text = 'مفتاح الخادم الجديد (مومباي):'; Left = 20; Top = 110; Width = 400 }
$new = New-Object Windows.Forms.TextBox -Property @{ Left = 20; Top = 137; Width = 400; UseSystemPasswordChar = $true; RightToLeft = 'No' }
$go = New-Object Windows.Forms.Button -Property @{ Text = 'ابدأ'; Left = 20; Top = 190; Width = 120; Height = 38; DialogResult = 'OK' }
$form.Controls.AddRange(@($hint, $oldLabel, $old, $newLabel, $new, $go)); $form.AcceptButton = $go
if ($form.ShowDialog() -ne 'OK') { exit 1 }
if (-not ($old.Text -replace "\s","") -or -not ($new.Text -replace "\s","")) {
  [Windows.Forms.MessageBox]::Show('واحد من الحقلين فاضي. الصق المفتاحين كلهم ثم اضغط ابدأ.', 'Lorefy') | Out-Null; exit 1 }
# A real key is a JWT (eyJ...) or a new secret key (sb_secret_...); anything else is a copy mistake.
foreach ($pair in @(@('القديم', ($old.Text -replace "\s","")), @('الجديد', ($new.Text -replace "\s","")))) {
  if ($pair[1] -notmatch '^(eyJ[\w-]+\.[\w-]+\.[\w-]+|sb_secret_\S+)$') {
    [Windows.Forms.MessageBox]::Show("مفتاح الخادم $($pair[0]) ما انلصق صح. انسخه مرة ثانية من سطر service_role.", 'Lorefy') | Out-Null; exit 1 }
}

$env:OLD_URL = 'https://qsroxmltioxqozmykens.supabase.co'; $env:OLD_SERVICE_KEY = ($old.Text -replace "\s","")
$env:NEW_URL = 'https://tutbvvpklyqtykqoacbz.supabase.co'; $env:NEW_SERVICE_KEY = ($new.Text -replace "\s","")
$output = & node (Join-Path $PSScriptRoot 'copy-storage.mjs') 2>&1 | ForEach-Object { "$_" }
Remove-Item Env:OLD_SERVICE_KEY, Env:NEW_SERVICE_KEY
$output | Set-Content -Encoding utf8 (Join-Path $env:TEMP 'lorefy-storage-copy.log')
[Windows.Forms.MessageBox]::Show((($output | Select-Object -Last 8) -join "`n"), 'Lorefy') | Out-Null
