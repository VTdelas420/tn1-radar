# Prepares the songs for the site (Windows only, nothing to install):
#   material/<disc>/1 - name.wav|m4a|mp3  ->  material/musicas/<disc>/1.m4a      light copies (128 kbps), kept out of Git
#                                     material/musicas/<disc>/1.flac     without compression, for who has the CD; only from a WAV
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
  # The song is known by the number its name begins with; the WAV wins over the other files of the same song
  Get-ChildItem (Join-Path $root "material\$disc") -File | Where-Object { $_.Name -match '^\d+\D' -and $_.Extension -match '^\.(wav|m4a|mp3)$' } |
    Sort-Object { $_.Extension -ne '.wav' } | Group-Object { [int]($_.Name -replace '\D.*$') } | ForEach-Object {
    $song = $_.Group[0]; $number = $_.Name
    $aac = [Windows.Media.MediaProperties.MediaEncodingProfile]::CreateM4a([Windows.Media.MediaProperties.AudioEncodingQuality]::Medium)
    $aac.Audio.Bitrate = 128000
    Convert-Song $song.FullName $light "$number.m4a" $aac
    $pcm = [Windows.Media.MediaProperties.MediaEncodingProfile]::CreateWav([Windows.Media.MediaProperties.AudioEncodingQuality]::Low)
    $pcm.Audio = [Windows.Media.MediaProperties.AudioEncodingProperties]::CreatePcm(16000, 1, 16)
    Convert-Song $song.FullName $plain "$number.wav" $pcm
    $sizes = "$([math]::Round((Get-Item "$light\$number.m4a").Length / 1MB, 1)) MB"
    if ($song.Extension -eq '.wav') {
      # As on the CD: 44.1 kHz, 16 bits, two channels
      $flac = [Windows.Media.MediaProperties.MediaEncodingProfile]::CreateFlac([Windows.Media.MediaProperties.AudioEncodingQuality]::High)
      $flac.Audio = [Windows.Media.MediaProperties.AudioEncodingProperties]::CreateFlac(44100, 2, 16)
      Convert-Song $song.FullName $light "$number.flac" $flac
      $sizes += ", FLAC $([math]::Round((Get-Item "$light\$number.flac").Length / 1MB, 1)) MB"
    }
    "$disc ${number}: $sizes"
  }
  & npx.cmd tsx (Join-Path $PSScriptRoot 'song-bars.ts') $plain $bars
  Remove-Item -Recurse -Force $plain
}
