# ミエルームHPで配る Excel のひな形の仕上げ。make-mieroom-templates.py のあとに実行する。
#   powershell -ExecutionPolicy Bypass -File scripts\finish-mieroom-templates.ps1
# 1) Excel で開いて計算し直し、値の入った形で保存する（開いた直後から数字が見えるように）
# 2) 見本の画像にする範囲だけを PDF に書き出す（画像にするのは finish-mieroom-templates.py）
param([string]$PdfDir = "$env:TEMP\mieroom-templates", [string]$Only = "")   # -Only 名前 で1冊だけ（同時に走らせるとき）
$ErrorActionPreference = 'Stop'
$dir = Join-Path (Split-Path $PSScriptRoot -Parent) 'mieroom\assets\templates'
New-Item -ItemType Directory -Force $PdfDir | Out-Null
# ファイル名 = 見本にするシートの番号と範囲
$shots = @{
  'moushikomi-kanrihyo' = @(@(1, 'A1:T15'), @(2, 'A1:F18'))
  'ato-ad-nyukinhyo'    = @(@(1, 'A1:Q15'), @(2, 'A1:F14'))
  'uriage-kanrihyo'     = @(@(1, 'A1:G42'), @(2, 'A1:F18'), @(3, 'A1:J19'))
  'hankyo-kanrihyo'     = @(@(1, 'A1:R15'), @(2, 'A1:J18'))
  'raiten-enquete'      = @(@(1, 'A1:L25'), @(2, 'A1:B21'))
}
$excel = New-Object -ComObject Excel.Application
$excel.Visible = $false
$excel.DisplayAlerts = $false
try {
  foreach ($name in @($shots.Keys | Where-Object { -not $Only -or $_ -eq $Only })) {
    $wb = $excel.Workbooks.Open((Join-Path $dir "$name.xlsx"))
    $excel.CalculateFull()
    for ($i = $wb.Worksheets.Count; $i -ge 1; $i--) {
      $ws = $wb.Worksheets.Item($i)
      $ws.Activate()
      $excel.ActiveWindow.ScrollRow = 1
      $excel.ActiveWindow.ScrollColumn = 1
      $ws.Range('A1').Select() | Out-Null
    }
    $wb.Save()
    $n = 0
    foreach ($s in $shots[$name]) {
      $n++
      $ws = $wb.Worksheets.Item($s[0])
      $ws.PageSetup.PrintArea = $s[1]
      $ws.PageSetup.PrintTitleRows = ''
      $ws.PageSetup.CenterFooter = ''
      $ws.PageSetup.Zoom = $false
      $ws.PageSetup.FitToPagesWide = 1
      $ws.PageSetup.FitToPagesTall = 1
      $ws.ExportAsFixedFormat(0, (Join-Path $PdfDir "$name-$n.pdf"))
    }
    $wb.Close($false)
    Write-Output "done $name"
  }
} finally {
  $excel.Quit()
  [void][Runtime.InteropServices.Marshal]::ReleaseComObject($excel)
}
