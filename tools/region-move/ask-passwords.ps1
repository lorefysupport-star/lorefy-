# Asks the owner for the two database passwords in a normal Windows box, then runs move-database.sh
# in WSL with them in the environment only (never on screen, in files or in the log).
# Usage: powershell -STA -ExecutionPolicy Bypass -File ask-passwords.ps1 [-Full | -Cutover]
param([switch]$Full, [switch]$Cutover)
Add-Type -AssemblyName System.Windows.Forms
$form = New-Object Windows.Forms.Form -Property @{ Text = 'Lorefy'; Width = 460; Height = 300; StartPosition = 'CenterScreen'; TopMost = $true; RightToLeft = 'Yes'; RightToLeftLayout = $true; Font = New-Object Drawing.Font('Segoe UI', 11) }
$hint = New-Object Windows.Forms.Label -Property @{ Text = 'اكتب بلوحة المفاتيح الإنجليزية (Alt+Shift للتبديل)'; Left = 20; Top = 10; Width = 400; Height = 25 }
$oldLabel = New-Object Windows.Forms.Label -Property @{ Text = 'رمز الخادم القديم (سنغافورة):'; Left = 20; Top = 45; Width = 400 }
$old = New-Object Windows.Forms.TextBox -Property @{ Left = 20; Top = 72; Width = 400; UseSystemPasswordChar = $true; RightToLeft = 'No' }
$newLabel = New-Object Windows.Forms.Label -Property @{ Text = 'رمز الخادم الجديد (مومباي):'; Left = 20; Top = 110; Width = 400 }
$new = New-Object Windows.Forms.TextBox -Property @{ Left = 20; Top = 137; Width = 400; UseSystemPasswordChar = $true; RightToLeft = 'No' }
$go = New-Object Windows.Forms.Button -Property @{ Text = 'ابدأ'; Left = 20; Top = 190; Width = 120; Height = 38; DialogResult = 'OK' }
$show = New-Object Windows.Forms.CheckBox -Property @{ Text = 'إظهار الرموز'; Left = 160; Top = 195; Width = 200 }
$show.Add_CheckedChanged({ $old.UseSystemPasswordChar = $new.UseSystemPasswordChar = -not $show.Checked })
$form.Controls.AddRange(@($hint, $oldLabel, $old, $newLabel, $new, $go, $show)); $form.AcceptButton = $go
if ($form.ShowDialog() -ne 'OK' -or -not $old.Text -or -not $new.Text) { exit 1 }

$env:OLD_PW = $old.Text; $env:NEW_PW = $new.Text; $env:WSLENV = 'OLD_PW/u:NEW_PW/u'
$mode = if ($Cutover) { '--cutover' } elseif ($Full) { '' } else { '--rehearsal' }
$output = wsl.exe -d Ubuntu-24.04 --cd ~ bash -c "bash lorefy-move/move-database.sh $mode 2>&1 | tee lorefy-move/last-run.log"
Remove-Item Env:OLD_PW, Env:NEW_PW, Env:WSLENV
[Windows.Forms.MessageBox]::Show((($output | Select-Object -Last 6) -join "`n"), 'Lorefy') | Out-Null