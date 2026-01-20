$baseSource = "C:\Users\rust1\.gemini\antigravity\brain\196c58fe-cebd-4755-aa2e-178ba210f008"
$baseDest = "e:\6e\ide开发版本\public\assets\bosses"

# Ensure base folder exists
New-Item -ItemType Directory -Force -Path $baseDest

# 1. Rotting Shogun
$shogunDir = "$baseDest\rotting-shogun"
New-Item -ItemType Directory -Force -Path $shogunDir
Copy-Item -Path "$baseSource\rotting_shogun_sprites_1768857787285.png" -Destination "$shogunDir\sprites.png" -Force

# 2. Toxic Titan
$titanDir = "$baseDest\toxic-titan"
New-Item -ItemType Directory -Force -Path $titanDir
Copy-Item -Path "$baseSource\toxic_titan_sprites_1768857804167.png" -Destination "$titanDir\sprites.png" -Force

# 3. Frost Heteromorph
$frostDir = "$baseDest\frost-heteromorph"
New-Item -ItemType Directory -Force -Path $frostDir
Copy-Item -Path "$baseSource\frost_heteromorph_sprites_1768857819929.png" -Destination "$frostDir\sprites.png" -Force

Write-Host "Assets deployment complete."
