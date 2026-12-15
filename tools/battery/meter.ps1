$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms
$desktop=$env:MEASURE_MODE -eq 'desktop'
if($desktop){
  $e=[Diagnostics.PerformanceCounter]::new('Energy Meter','Energy','RAPL_Package0_PKG')
  $t=[Diagnostics.PerformanceCounter]::new('Energy Meter','Time','RAPL_Package0_PKG')
  $cpu=[Diagnostics.PerformanceCounter]::new('Processor','% Processor Time','_Total')
  $null=$cpu.NextValue()
}
function Read-Sample {
 $s=[System.Windows.Forms.SystemInformation]::PowerStatus
 $now=[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
 if($desktop){
  return @{at=$now;energy=$e.RawValue;ms=$t.RawValue;load=$cpu.NextValue();power=$s.PowerLineStatus.ToString();battery=$s.BatteryChargeStatus.ToString()}
 }
 if($s.BatteryChargeStatus.ToString() -match 'NoSystemBattery|Unknown'){throw 'No system battery available.'}
 if($s.PowerLineStatus.ToString() -ne 'Offline'){throw 'AC power detected or unknown. Run unplugged.'}
 if($s.BatteryLifePercent -lt .25 -or $s.BatteryLifePercent -gt 1){throw 'Battery below 25 percent or unreadable. Test stopped.'}
 $b=@(Get-CimInstance -Namespace root/wmi -ClassName BatteryStatus | Where-Object Active)
 if($b.Count -ne 1 -or $b[0].PowerOnline -or !$b[0].Discharging -or $b[0].Critical){throw 'Need exactly one active discharging battery.'}
 $b=$b[0]
 $max=Get-CimInstance -Namespace root/wmi -ClassName BatteryFullChargedCapacity | Where-Object InstanceName -eq $b.InstanceName
 $full=[double]$max.FullChargedCapacity
 if($full -le 0 -or $full -ge 4294967295 -or $b.RemainingCapacity -le 0 -or $b.RemainingCapacity -gt $full*1.03){throw 'Battery capacity unavailable.'}
 if($null -eq $units){
  $units='relative or unknown'
  try{
    $info=Get-CimInstance -Namespace root/wmi -ClassName BatteryStaticData | Where-Object InstanceName -eq $b.InstanceName
    if($null -ne $info.Capabilities -and (([int64]$info.Capabilities -band 1073741824) -eq 0)){$units='mWh'}
  }catch{}
  $script:units=$units
 }
 return @{at=$now;units=$units;remaining=$b.RemainingCapacity;full=$full;tag=$b.Tag;rate=$b.DischargeRate;percent=$s.BatteryLifePercent*100}
}
try {
 while($true){
  $sample=Read-Sample
  [Console]::WriteLine(($sample|ConvertTo-Json -Compress))
  if($env:MEASURE_MODE -eq 'check'){break}
  Start-Sleep -Milliseconds $(if($desktop){1000}else{5000})
 }
}catch{
 [Console]::WriteLine((@{error=$_.Exception.Message}|ConvertTo-Json -Compress))
 exit 2
}