# Prepares the songs for the site (Windows only, nothing to install):
#   material/<disc>/1.wav|m4a...  ->  material/musicas/<disc>/1.m4a      light copies (128 kbps), kept out of Git
#                                     src/assets/discos/<disc>/barras/   the display's bars, already measured
# Usage: npm run songs -- braxilia piramide
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime] | Out-Null
[Windows.Media.Transcoding.MediaTranscoder, Windows.Media, ContentType = WindowsRuntime] | Out-Null
[Windows.Media.MediaProperties.MediaEncodingProfile, Windows.Media, ContentType = WindowsRuntime] | Out-Null
$tasks = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 }
$operation = @($tasks | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
$action = @($tasks | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncActionWithProgress`1' })[0]
function Wait-Result($work, $type) { $t = $operation.MakeGenericMethod($type).Invoke($null, @($work)); $t.Wait(); $t.Result }

function Convert-Song($from, $folder, $name, $profile) {
  $source = Wait-Result ([Windows.Storage.StorageFile]::GetFileFromPathAsync($from)) ([Windows.Storage.StorageFile])
  $target = Wait-Result ([Windows.Storage.StorageFolder]::GetFolderFromPathAsync($folder)) ([Windows.Storage.StorageFolder])
  $file = Wait-Result ($target.CreateFileAsync($name, [Windows.Storage.CreationCollisionOption]::ReplaceExisting)) ([Windows.Storage.StorageFile])
  $transcoder = New-Object Windows.Media.Transcoding.MediaTranscoder
  $ready = Wait-Result ($transcoder.PrepareFileTranscodeAsync($source, $file, $profile)) ([Windows.Media.Transcoding.PrepareTranscodeResult])
  if (-not $ready.CanTranscode) { throw "$from : $($ready.FailureReason)" }
  $action.MakeGenericMethod([double]).Invoke($null, @($ready.TranscodeAsync())).Wait()
}

foreach ($disc in $args) {
  $light = Join-Path $root "material\musicas\$disc"
  $plain = Join-Path $env:TEMP "tn1-barras-$disc"
  $bars = Join-Path $root "src\assets\discos\$disc\barras"
  $light, $plain, $bars | ForEach-Object { New-Item -ItemType Directory -Force $_ | Out-Null }
  Get-ChildItem (Join-Path $root "material\$disc") -File | Where-Object { $_.Name -match '^\d+\.(wav|m4a|mp3)$' } | ForEach-Object {
    $aac = [Windows.Media.MediaProperties.MediaEncodingProfile]::CreateM4a([Windows.Media.MediaProperties.AudioEncodingQuality]::Medium)
    $aac.Audio.Bitrate = 128000
    Convert-Song $_.FullName $light "$($_.BaseName).m4a" $aac
    $pcm = [Windows.Media.MediaProperties.MediaEncodingProfile]::CreateWav([Windows.Media.MediaProperties.AudioEncodingQuality]::Low)
    $pcm.Audio = [Windows.Media.MediaProperties.AudioEncodingProperties]::CreatePcm(16000, 1, 16)
    Convert-Song $_.FullName $plain "$($_.BaseName).wav" $pcm
    "$disc $($_.BaseName): $([math]::Round((Get-Item "$light\$($_.BaseName).m4a").Length / 1MB, 1)) MB"
  }
  & npx.cmd tsx (Join-Path $PSScriptRoot 'song-bars.ts') $plain $bars
  Remove-Item -Recurse -Force $plain
}
