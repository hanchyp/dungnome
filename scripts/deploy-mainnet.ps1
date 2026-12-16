# Deploy Dungnome to Gno.land mainnet (gnoland-1), in dependency order.
# Usage (from the Dungnome folder):  .\scripts\deploy-mainnet.ps1 -Key <your-gnokey-key-name>
# gnokey asks for your key password on each transaction.
param(
  [Parameter(Mandatory = $true)][string]$Key,
  [int]$Start = 0   # resume from this index if a step failed
)

$ns     = "g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd"
$remote = "https://rpc.gno.land:443"
$root   = Split-Path -Parent $PSScriptRoot

# dir => on-chain path; order matters (imports first)
$pkgs = @(
  @("p/dungnome/floorkit",          "gno.land/p/$ns/dungnome/floorkit"),
  @("p/pixel/v2",                   "gno.land/p/$ns/pixel/v2"),
  @("r/dungnome/certs",             "gno.land/r/$ns/dungnome/certs"),
  @("r/dungnome/v2",                "gno.land/r/$ns/dungnome/v2"),
  @("r/dungnome/floors/f7/intruder","gno.land/r/$ns/dungnome/floors/f7/intruder"),
  @("r/dungnome/floors/p2/visitor", "gno.land/r/$ns/dungnome/floors/p2/visitor"),
  @("r/dungnome/floors/p3/lich",    "gno.land/r/$ns/dungnome/floors/p3/lich"),
  @("r/dungnome/floors/f1",         "gno.land/r/$ns/dungnome/floors/f1"),
  @("r/dungnome/floors/f2",         "gno.land/r/$ns/dungnome/floors/f2"),
  @("r/dungnome/floors/f3",         "gno.land/r/$ns/dungnome/floors/f3"),
  @("r/dungnome/floors/f4",         "gno.land/r/$ns/dungnome/floors/f4"),
  @("r/dungnome/floors/f5",         "gno.land/r/$ns/dungnome/floors/f5"),
  @("r/dungnome/floors/f6",         "gno.land/r/$ns/dungnome/floors/f6"),
  @("r/dungnome/floors/f7",         "gno.land/r/$ns/dungnome/floors/f7"),
  @("r/dungnome/floors/p2",         "gno.land/r/$ns/dungnome/floors/p2"),
  @("r/dungnome/floors/p3",         "gno.land/r/$ns/dungnome/floors/p3")
)

for ($i = $Start; $i -lt $pkgs.Count; $i++) {
  $dir  = Join-Path $root $pkgs[$i][0]
  $path = $pkgs[$i][1]
  Write-Host "`n[$i/$($pkgs.Count - 1)] $path" -ForegroundColor Cyan
  gnokey maketx addpkg `
    -pkgdir $dir -pkgpath $path `
    -gas-wanted 300000000 -gas-fee 600000ugnot -max-deposit 20000000ugnot `
    -chainid gnoland-1 -remote $remote -broadcast $Key
  if ($LASTEXITCODE -ne 0) {
    Write-Host "Failed at index $i. Fix it, then rerun with -Start $i" -ForegroundColor Red
    exit 1
  }
}
Write-Host "`nDone. Check: https://gno.land/r/$ns/dungnome/v2" -ForegroundColor Green
