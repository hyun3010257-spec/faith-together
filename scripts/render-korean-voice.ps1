param([string]$Manifest,[string]$Output)
$ErrorActionPreference='Stop'
$token=New-Object -ComObject SAPI.SpObjectToken
$token.SetId('HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Speech_OneCore\Voices\Tokens\MSTTS_V110_koKR_HeamiM')
$speaker=New-Object -ComObject SAPI.SpVoice
$speaker.Voice=$token
$items=@((ConvertFrom-Json ([IO.File]::ReadAllText($Manifest))) | Where-Object { $_.voice -ne 'chanbit' })
foreach ($item in $items) {
  $speaker.Rate=[int]$item.rate
  $file=New-Object -ComObject SAPI.SpFileStream
  $file.Open((Join-Path $Output ($item.id + '.wav')),3,$false)
  try {
    $speaker.AudioOutputStream=$file
    [void]$speaker.Speak([string]$item.text, 16)
  } finally {
    $file.Close()
  }
}
Write-Output ("Voice clips: " + $items.Count)
