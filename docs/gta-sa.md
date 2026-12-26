# GTA San Andreas (optional)

This runs GTA SA 1.0 US with the MixMods Essentials Pack on Wayland. It uses `umu-run` and GE-Proton, so it needs no Steam. I did not publish the game files. Put your own copy of the game archive and the [Essentials Pack](https://www.mixmods.com.br/2019/06/sa-essentials-pack/) zip in `~/Games`.

## 1. Install packages

The game is a 32-bit program. DXVK fails to create a Vulkan instance without the i386 Vulkan libraries. The symptom is a black screen that blinks once and closes. Steam used to pull these in, so they are easy to lose when you remove Steam.

```bash
sudo dpkg --add-architecture i386
sudo apt update
sudo apt install mesa-vulkan-drivers:i386 libvulkan1:i386 libgl1-mesa-dri:i386 \
  7zip unshield clamav
```

## 2. Build the game folder

The MixMods archive is a 7z file with the password `mixmods.com.br`. It holds an InstallShield installer, not a ready game folder. `unshield` unpacks the installer without Wine.

1. Extract the 7z with `7z x`, then run `unshield x` on the `data1.cab` file inside it.
2. Copy the unpacked `anim`, `audio`, `data`, `models`, `movies`, `text` folders and the DLLs from `Root_Data` into `~/Games/GTA-SA-game`. Also copy the `audio` folder from the 7z.
3. Unzip the Essentials Pack over `~/Games/GTA-SA-game`. It replaces `gta_sa.exe` with the 1.0 US build. That build already has the 4 GB patch.
4. Delete the Windows-only files:

```bash
cd ~/Games/GTA-SA-game
rm -r 'modloader/_ESSENTIALS/RunDLL32 Fix' modloader/_ESSENTIALS/RepairGTA
find . -name '_noDEP.asi' -delete
```

5. Check the sizes. Any other value means a wrong version, and the mods will crash.

```bash
stat -c '%s %n' gta_sa.exe data/script/main.scm data/script/script.img
# 14383616 gta_sa.exe
# 3079599  data/script/main.scm
# 581632   data/script/script.img
clamscan -r .
```

## 3. Install umu-run and GE-Proton

Get `umu-run` (the zipapp) from the [umu-launcher releases](https://github.com/Open-Wine-Components/umu-launcher/releases). Put it in `~/.local/bin` and run `chmod +x` on it.

Get GE-Proton from the [GE-Proton releases](https://github.com/GloriousEggroll/proton-ge-custom/releases). Download the `-x86_64.tar.gz` file and its `.sha512sum` file. The latest asset can be the aarch64 build, so check the name. Run `sha512sum -c` on the file, then:

```bash
tar -xf GE-Proton11-19-x86_64.tar.gz -C ~/Games
```

## 4. Add the launcher

Put this in `~/Games/GTA-SA-game/play.sh` and run `chmod +x` on it.

```sh
#!/bin/sh
cd "$(dirname "$(readlink -f "$0")")" || exit 1
export WINEPREFIX="$HOME/Games/prefix" PROTONPATH="$HOME/Games/GE-Proton11-19-x86_64" GAMEID=umu-12120 PROTON_NO_NTSYNC=1 \
       WINEDLLOVERRIDES="vorbisFile,vorbisHooked=n,b" \
       DXVK_CONFIG_FILE="$PWD/dxvk.conf"
# Kill leftovers of a game that Sway closed with Super+Q. A stale Proper Streaming
# server or wineserver can make the next start crash. The [x] trick keeps pkill
# from matching this script.
pkill -f "[g]ta_sa.exe"; pkill -f "[P]roperStreaming64.exe"; pkill -x wineserver
sleep 2
# Keep the logs of each run, because the game rewrites them on every start.
run="runs/$(date +%F_%H-%M-%S)"
mkdir -p "$run"
"$HOME/.local/bin/umu-run" gta_sa.exe >"$run/umu.log" 2>&1
echo "exit code: $?" >>"$run/umu.log"
cp -f modloader/modloader.log cleo.log "modloader/Proper Streaming"/*.log "$run/" 2>/dev/null
ls -dt runs/*/ | tail -n +11 | xargs -r rm -rf
```

Create `~/Games/GTA-SA-game/dxvk.conf` with one line, `d3d9.presentInterval = 1`. It turns on vsync for the 60 Hz screen. Framerate Vigilante is the only frame limiter, so do not set `DXVK_FRAME_RATE`.

- `PROTON_NO_NTSYNC=1` turns NTSync off. I added it while I look for a freeze on the second save load. No freeze has shown up since, but I have not proved that this is the fix.
- `WINEDLLOVERRIDES` loads the ASI loader that the mods need.
- The in-game Frame Limiter (menu) and Framerate Vigilante cap the frame rate at 60, so no DXVK cap is set. Keep the Frame Limiter ON. To see FPS, start with `DXVK_HUD=fps,frametimes gta-sa`.
- `DXVK_CONFIG_FILE` points to the DXVK options file. It is empty by default.
- Do not set `PROTON_ENABLE_WAYLAND=1`. The intro videos start minimized with it.
- `wmenu-run` (`Super+r`) lists only programs on `$PATH`, so add a link. It does not read `.desktop` files.

```bash
ln -sf ~/Games/GTA-SA-game/play.sh ~/.local/bin/gta-sa
```

For other launchers, add `~/.local/share/applications/gta-sa.desktop`:

```ini
[Desktop Entry]
Type=Application
Name=GTA San Andreas
Exec=/home/<user>/Games/GTA-SA-game/play.sh
Path=/home/<user>/Games/GTA-SA-game
Categories=Game;
Terminal=false
```

The first run creates `~/Games/prefix` and downloads the Steam Linux Runtime. That takes a few minutes.

## 5. Install the extra mods

The Essentials Pack does not include these. I download each from its MixMods page into `~/Games/mods`, run `clamscan` on it, and test the game after each one. The sharemods links sit behind a Cloudflare check, so use a browser. Unpack with `7z x` or `unzip`. The MixSets zip has the password `mixmods.com.br`.

| Mod | What it does | Page | Where it goes |
|---|---|---|---|
| SkyGfx Extended v1.7 | Gives the PC game the PS2 look: PS2 lighting and colour filter on buildings and cars. Adds the wind shader, so trees sway. | https://www.mixmods.com.br/2024/03/sa-skygfx/ | `modloader/SkyGfx` |
| Project2DFX v4.4 (mixmods build) | Draws far-away lights and LOD models, so the map looks bigger at a low cost. | https://www.mixmods.com.br/2020/02/sa-project2dfx/ | `modloader/Project2DFX` |
| Open Limit Adjuster v1.7 | Raises the game's hard limits on objects, peds and cars, so big mods do not crash it. | https://www.mixmods.com.br/2022/10/open-limit-adjuster/ | `modloader/Open Limit Adjuster` |
| Improved Fastloader | Skips the intro and loading screens. | https://www.mixmods.com.br/2014/02/improved-fastloader-by-link2012.html | `imfast.asi` and `imfast.ini` in the game root, not in `modloader/` |
| Proper Streaming v1.3.1 (RoSA ini) | Replaces Improved Streaming. Keeps textures in a separate 64-bit program (`ProperStreaming64.exe`), shows distant textures at low resolution first, stores equal textures once and preloads LODs. That means less game RAM, fewer blue holes and less stutter. | https://www.mixmods.com.br/2026/12/proper-streaming/ | `modloader/Proper Streaming` |
| portablegta | Keeps saves and settings inside the game folder. | http://www.mixmods.com.br/2018/07/portablegta-change-saves-folder.html | `modloader/PortableGTA` |
| MixSets | Fixes bugs and gives one `.ini` for many game settings, such as anisotropic filtering. | https://www.mixmods.com.br/2019/08/mod-mixsets.html | `modloader/MixSets` |
| Proper Fixes (about 500 MB, 1.5 GB unpacked) | Fixes map errors: holes, wrong textures, bad collisions and broken objects. Use the "for RoSA Evolved" download and never use it without RoSA, because the load then hangs. Get the 22/12/26 hotfix or newer: older builds froze the cutscene of the mission Stowaway. | https://www.mixmods.com.br/2022/03/sa-proper-fixes/ | `modloader/Proper Fixes` |
| GPS Vanilla Plus v1.1 | Draws a route line on the minimap and the pause map: game red (180, 25, 29) to your waypoint, game cream (226, 192, 99) to mission targets (I changed the default cyan and pink in `[Custom Colors]` to the colours the game uses for its own blips; the mod has only these two colours). It is a fork of GPS Redux that finds a new route after a missed turn. It has no routes on boats. It replaces GPS Redux, so do not install both. | https://libertycity.net/files/gta-san-andreas/248672-vanilla-gps-plus.html | `modloader/GPS Vanilla Plus` |
| Restored Unused Peds | Adds back about 20 peds that Rockstar cut, such as Grove and Ballas members, Texas desert peds and airport workers. Some have their own voices. It needs Open Limit Adjuster. | https://www.mixmods.com.br/2022/07/sa-restore-unused-peds/ | `modloader/Restored Unused Peds` |
| Peds Run Fix | Fixes the run animation of some peds. It replaces `animgrp.dat`. | https://www.mixmods.com.br/gta-sa/sade-to-sa/ | `modloader/Ped Run Fix` |
| Peds Extender | Lets the cut taxi driver, country deputy and SF and LV motorbike cops spawn. It also puts soldiers in military zones and swaps the wrong default ped (MALE01) in taxis, trains, tractors and gangs for a fitting one. | https://www.mixmods.com.br/2022/08/peds-extender/ | `modloader/Peds Extender` |
| Proper Player Retex v3.2 | Gives CJ, his clothes and his tattoos sharper textures. It keeps the original model. | https://www.mixmods.com.br/2024/12/proper-player-retex/ | `modloader/Proper Player Retex` |
| Proper Ragdoll v1.0 | Peds and CJ fall with real physics. Shot peds stagger, put their hands out and trip over bodies. Gore is off in its default `.ini` (`Dismemberment = 0`). I set `AirRagdollKey = 0`, because R is the reload key. Type `PRG` in game to open its settings. | https://www.mixmods.com.br/2026/12/iiivcsa-proper-ragdoll-physics/ | `modloader/Proper Ragdoll` |
| PedSkills v2.2 (`fixes, not hard` ini) | Gives peds weapon skills, so NPCs aim and shoot like the player. I use the preset that keeps the fixes and near-vanilla difficulty. | https://www.mixmods.com.br/2022/08/pedskills/ | `modloader/PedSkills` |
| Glowing Pickups v1.0.3 (kagikn) | Adds a coloured glow to pickups such as weapons, health and armor. I use the default `.ini`. | https://www.mixmods.com.br/gta-sa/ | `modloader/Glowing Pickups` |
| Reload Mod Fixed (Junior_Djjr, fixed by GillianMC) | Adds an R key to reload on demand. It needs CLEO+. I set `RealisticReload = 0` and `KeepNoAmmo = 0`, because the defaults throw away the bullets in your clip and force a reload when it is empty. | https://www.mixmods.com.br/2019/07/reload-mod-by-junior_djjr-recarregar-armas/ | `modloader/Reload Mod` |
| Throw Rotate Fix v2.0 | Stops grenades and Molotovs from spinning in the air. It needs CLEO+. | https://www.mixmods.com.br/2022/08/throw-rotate-fix-molotov-granada-rodando-no-ar/ | `modloader/Throw Rotate Fix` |
| Real Skybox v1.3.4 | Adds images of real clouds to the sky. I use the author's default settings: `NoLowClouds = 1`, `NoHorizonClouds = 1`, `SkyboxDrawAfter = 1` and `MinDrawDistance = 1100.0`. The game's own clouds are off, which costs a little less than the vanilla clouds. | https://www.mixmods.com.br/2021/06/sa-real-skybox/ | `modloader/Real Skybox` |
| Real Traffic Fix | Makes traffic drive naturally: cars slow in curves, change lanes less and honk less. | https://www.mixmods.com.br/2022/04/real-traffic-fix/ | `modloader/Real Traffic Fix` |
| Void Weapon Wheel 1.5 | Hold Tab or Q to open a GTA V-style weapon wheel and pick with the mouse. | https://libertycity.net/files/gta-san-andreas/211490-void-weapon-wheel.html | `modloader/VoidWeaponWheel_1.5` |
| Void Radio Wheel 0.7 (beta) | Hold Tab in a car to open a radio station wheel. | https://libertycity.net/files/gta-san-andreas/212112-void-radio-wheel.html | `modloader/VoidRadioWheel_0.7(BETA)` |
| Manual DriveBy Refixed | Lets you aim and shoot freely from any vehicle with the right mouse button. | https://libertycity.net/files/gta-san-andreas/213857-manual-driveby-refixed.html | `modloader/Manual Driveby Refixed` |
| Remove Brass Knuckles v1.0 (PC classic folder) | Removes the brass knuckles pickups, so the fist slot stays plain. | https://www.mixmods.com.br/ (search the name) | `modloader/Remove Brass Knuckles` |
| Advanced Aiming Mod v1.4 | Moves the camera over CJ's shoulder while you aim, like GTA IV and V. The shoulder-switch keys (Z and X) are off: `VIRTUAL_KEY 0 0` in `aimingSets.dat`. | https://www.mixmods.com.br/2022/06/advanced-aiming-mod/ | `modloader/Advanced Aiming Mod` |
| SAAS Standard (jul-16) and Update (ago-16) | Adds birds, wind, crickets, gulls and city sounds. It turns the car radio off and mutes engines by default (`turnOffRadio` and `engineLowVol` in `SAAS.ini`). | https://www.mixmods.com.br/2018/07/saas-san-andreas-ambient-sounds/ | `CLEO/` (`SAAS.cs`, `SAAS.ini`, `newOpcodes.cleo`, `CLEO_SOUNDS`) |
| Realistic Beach and Realistic Population (v2.6) | Adds swimmers and sunbathers on the beaches. The new `popcycle.dat` picks peds that fit each area. | https://www.mixmods.com.br | `modloader/Realistic Beach`, `modloader/Realistic Population` |
| PedFuncs and Original Peds Vary (13/06/20) | PedFuncs lets one ped model use several textures. The pack gives random HD looks to ambient peds. I skip the `(chars)` folder, because it does not sync with cutscenes. | https://www.mixmods.com.br/2018/11/PedFuncs.html | `modloader/PedFuncs`, `modloader/Original Peds Vary` |
| Combat FX Upgrade | Better explosions, sparks, water splash, tree hit and tank fire effects. It installs EffectLoader and EnhanceFX in `modloader` and the effect files in `models/effects` in the game root. EnhanceFX gives cars and bikes separate fire and smoke effects. | https://www.mixmods.com.br/2020/03/combat-fx-upgrade-novos-efeitos-hd/ | `modloader/EffectLoader`, `modloader/EnhanceFX`, `models/effects` |
| Uncompressed SFX Pack (02/07/20) | Replaces about 250 game sounds, such as guns, footsteps and explosions, with higher quality `.wav` files. ModLoader loads them with its `bank` plugin. I skip the Bonus folder. | https://www.mixmods.com.br | `modloader/Uncompressed SFX Pack` |
| Air Brake Sound v3 (Junior_Djjr) | Adds an air-brake hiss to trucks and buses. It needs CLEO+. I use `Volume = 0.7`. | https://www.mixmods.com.br/gta-sa/sons/ | `modloader/Air Brake Sound` |
| Sprint Everywhere (v1.0) | Lets CJ sprint in places where the game normally blocks it. | https://www.mixmods.com.br | `modloader/Sprint Everywhere` |
| Sprint With All Weapons (Simple) | Lets CJ sprint with heavy weapons such as the M4 and AK, using the LCS and VCS animations. It ships its own `ped.ifp`, `weapon.dat`, `fat.ifp` and `muscular.ifp`, so add `Sprint With All Weapons = 70` under `[Profiles.Default.Priority]` in `modloader.ini` to make it win over Animation Fix. | https://www.mixmods.com.br | `modloader/Sprint With All Weapons` |
| Animation Fix (v1.5, without M4k3 car animations) | Fixes many animations in `ped.ifp` and the bike, swim and fight `.ifp` files. I did not install the M4k3 car animations, because Skate Mod, which also changes bike animations, broke the Sanchez lean. | https://www.mixmods.com.br | `modloader/Animation Fix` |
| Fair Police (v2.0.2) | CLEO+ script that makes the police fairer. | https://www.mixmods.com.br | `modloader/Fair Police` |
| Spread Fix | One `spreadfix.asi` by Ryosuke839 that changes the weapon spread. | https://www.mixmods.com.br | `modloader/Spread Fix` |
| Radar Map by wD D159 (02/2023) | Replaces the mini-map and the pause-menu map with a new map. I use the dark 256 version from `(pc)/(dark)/(256)`. The 512 version is sharper but the radar can go blank at speed. | https://www.mixmods.com.br | `modloader/Radar Map by wD D159` |
| Ladders Mod (v1.0.1, Junior_Djjr) | Lets CJ climb ladders at the San Fierro airport and ship. Walk into a ladder and push W or S. It replaces the old Ladders v2.2, which used the keys L and I. It needs CLEO+. | https://www.mixmods.com.br/2022/11/ladders-mod-subir-escadas/ | `modloader/Ladders Mod` |
| Santa Maria Pier Extended (v0.5.1) | Extends the Santa Maria pier. I merged the low textures and set priority 70 in `modloader.ini`. | https://www.mixmods.com.br | `modloader/Santa Maria Pier Extended` |
| Illuminated Vinewood Sign (PC) | Lights the Vinewood sign at night. | https://www.mixmods.com.br | `modloader/Illuminated Vinewood Sign` |
| Wind Farm (v1.0.2) | Adds a wind farm to the map. | https://www.mixmods.com.br | `modloader/Wind Farm` |
| Beach Club Safehouse | Adds a beach club safehouse. I merged the LOD vegetation. Without the Buy Property mod you cannot buy or save there. Its map file uses three distant tree models that only Proper Fixes defines, so the game crashes at load without Proper Fixes. | https://www.mixmods.com.br | `modloader/Beach Club Safehouse` |
| 24h TimeCycle (The Hero) | Loader that lets the game read a 24-hour `timecyc_24h.dat`. Put `timecycle24.asi` in the game root, not in `modloader`. It crashes if any `timecyc.dat` is inside `modloader`. | https://www.mixmods.com.br/2017/08/24h-timecycle-timecyc-dat-de-24-horas/ | game root |
| Real Linear Graphics (v2.6) | Fixes weather and lighting colours, at no FPS cost, according to the author. I use the `(alt)/(color filter)` file, which suits the SkyGfx PS2 filter. Copy its `timecyc_24h.dat` to the game's `data` folder. It replaces my earlier Skyline Timecyc file, so keep only one. Its readme says to set `ps2Modulate=0` in `skygfx1.ini`, and I do. With `ps2Modulate=1` the scenes were too green at night, and a black shape covered part of a cutscene. | https://www.mixmods.com.br/2022/07/real-linear-graphics/ | `data/timecyc_24h.dat` |
| ImprovedMove (v0.2.2) | Slows the blending between animations, so moves look smoother. CJ walks by default, and you press sprint once to run. I use the default `.ini`. Use the `EN/ImprovedMove` folder. | https://www.mixmods.com.br | `modloader/ImprovedMove` |
| The Exclusion Zone (unofficial fix) | Adds an Area 51-style site near Bayside. Its `countrys_5.col` loses to Proper Fixes, which has priority 60, so only a small tree fix is lost. I skip `CLEO/Properties/Exclusion Zone.ini`, because it needs the Buy Property Mod. | https://www.mixmods.com.br | `modloader/Exclusion Zone` |
| Cars On Dirt Roads (v1.1.1) | CLEO script. Use the PC classic folder. | https://www.mixmods.com.br | `modloader/Cars On Dirt Roads` |
| Urbanize (12-25 Final 1, Medium preset: `Density = 0.9`, `PedPopulationMult = 2.3`, `VehPopulationMult = 1.3`) | Fills the streets with more people, more cars and about 20,000 small props such as bins, benches and hydrants. Copy the zip's `CLEO` folder into the game's `CLEO` folder and its `modloader/Urbanize` folder into `modloader`. Skip `(extras)`. Add `Urbanize = 60` under `[Profiles.Default.Priority]` in `modloader.ini`. It needs CLEO+, Open Limit Adjuster v1.5.9 or newer and SkyGfx Extended. | https://www.mixmods.com.br/2026/02/urbanize/ | `CLEO/Urbanize` and `modloader/Urbanize` |
| Rain Audio Fix (v1.1) | Adds rain and thunder sounds indoors and replaces the thunder sound. Its `bank_099` sounds overlap the Uncompressed SFX Pack, so add `Rain Audio Fix = 70` under `[Profiles.Default.Priority]` in `modloader.ini`. | https://www.mixmods.com.br/2019/07/rain-audio-fix-novos-sons-para-chuva/ | `modloader/Rain Audio Fix` |
| More Radar Icons (v2.0) | Adds more radar icons, such as fire and police stations. Needs CLEO+. Set `Enabled = 0` in its `.ini` to turn a type off. | https://www.mixmods.com.br | `modloader/More Radar Icons` |

The Void and Driveby zips come from libertycity, and the others come from MixMods. All of them are CLEO or ASI mods for ModLoader.

Notes:

- The Project2DFX zip also holds an older Open Limit Adjuster. Do not copy it. I use v1.7 from its own page. Never install two copies.
- SkyGfx must use `buildingPipe=PS2`, which is the default. Proper Fixes needs it.
- For a steady 60 FPS I set `envMapFarClipMult=0.5` and `grassBackfaceCull=1` in `modloader/SkyGfx/skygfx1.ini`. I keep `vehiclePipe=Env`, because `vehiclePipe=PS2` may have caused the black shape in the Catalina cutscene. I did not prove this. I removed VehDeform and VehFuncs to save CPU time, because I do not use mods that need them.
- In the game menu I turn Frame Limiter on, Anti-Aliasing off and Visual FX to High, at 1920x1200.
- Load the `ntsync` kernel module: `sudo modprobe ntsync`, then `echo ntsync | sudo tee /etc/modules-load.d/ntsync.conf`. Wine 11 uses it when `/dev/ntsync` exists. I did not measure the gain.
- portablegta moves saves and settings to `~/Games/GTA-SA-game/userfiles`. Copy your old `GTA San Andreas User Files` from the prefix into that folder before the first run.
- I set `NoRainSteam = 1` in `MixSets.ini`, because rain cost FPS. I did not measure the gain. I keep `NoRainNoise = 0`, so the vanilla grain overlay stays during rain.
- I tried Universal Vehicle Lights and removed it. It has no settings file, so I could not turn off its keys (Z, C, X).
- I removed Loadscreens Definitive. The HD loading screens looked too modern for the old game.
- I also tried Remastered HD loading screens and the Revamped Vehicle Project (Public), and removed both. I saw no benefit from them. The cars and loading screens are vanilla.
- Soundize (v06-26) does not work under Proton for me. Its server exits with `Game process is not started`, and the game then crashes. I removed it.
- Improved Fastloader loaded my last save on start, which left no time to choose. I set `AUTO_LOAD=FALSE` in `imfast.ini`, so the game stops at the main menu.
- In `VoidWeaponWheel.ini` and `VoidRadioWheel.ini` I set `OpenWheelWithScroll = 0`. The mouse wheel no longer opens a wheel, and only Tab does. The wheels slow the game while open. Set `EnableSlowMotion = 0` to turn that off.
- Manual DriveBy Refixed needs `NoFixHandsToBars = 1` in `modloader/MixSets/MixSets.ini`. Without it, arms stretch on bikes.
- Skate Mod broke the motorbike lean animation of the Sanchez, so I do not use it. I found this by taking mods out in groups. Its `bikearmfix.asi` alone was not the cause, and I did not find the exact file.
- Real Skybox, Real Traffic Fix, the wheels and DriveBy loaded without trouble.
- Urbanize needs the `Urbanize = 60` priority line. Without it, my car kept hitting things I could not see in the road in San Fierro, near the footpaths. Other users report the same problem in the comments on the author's Patreon, and two of them fixed it with priority 60. I do not know why the line helps. Urbanize also crashed with the old SkyGfx 4.2b, so it needs SkyGfx Extended.
- In `modloader/MixSets/MixSets.ini` I use the "Fixes (DEFAULT)" file and set `FPSlimit = -1`. Framerate Vigilante (`FPSlimit = 60`) already caps the frame rate. I also set `FxEmissionRateShare = 1`, which keeps smoke and sparks at the Medium rate while Visual FX stays High.
- I changed these lines in `modloader/Project2DFX/SALodLights.ini` to stop stutter when I turn the camera: `LODObjectsDrawDistance = 500.0`, `GenericObjectsDrawDistance = 1.0`, `VegetationDrawDistance = 1.0`. For a shorter, hazier view, also set Options, Display Setup, Advanced, Draw Distance to about a third or half. With RoSA I now use `LODObjectsDrawDistance = 1300.0`. If the game lags, go back to 1000.0. A value of 1500.0 was longer but heavier. Do not set `RenderLodLights = 0`, because the game then crashes at start. For a steady 60 FPS I also set `doRadiosity=0` in `modloader/SkyGfx/skygfx1.ini`.
- In `modloader/GPS Vanilla Plus/SA.GPS.CONF.ini` I set `displayDistance = 1` to show the distance counter, `lineWidth = 2.5` for a thicker line and `enableLog = 0`. `respectTrafficLaneDirection = 1` and `trackMovingTargets = 1` were already the defaults. Set a waypoint on the pause-menu map to see the route line on the minimap.
- The SkyGfx orange filter is the PS2 look. Set `colorFilter=PC` in `modloader/SkyGfx/skygfx1.ini` for normal colours. Press F11 in game to reload it.
- For a game folder backup, run `tar -cf - GTA-SA-game | zstd -3 -T0 -o GTA-SA-game.backup.tar.zst` in `~/Games`.

## 6. Optional: RoSA Evolved HD textures

RoSA Evolved is a free HD texture pack for the world. The page says it is only about 20% to 30% done, so some textures stay original. I use it as my final setup. If you want a fallback, do the install in a copy of the game with its own prefix.

1. Download RoSA from the author's public post. The MixMods page [RoSA Project Evolved](https://www.mixmods.com.br/2023/07/rosa-project-evolved-remaster-texturas-hd/) links to it. The file is about 6.4 GB packed and 14 GB unpacked.
2. From the Proper Fixes page, download the file "Proper Fixes PC for Rosa Evolved". The normal Proper Fixes crashes with RoSA.
3. Unpack both files with `7z x` and run `clamscan -r` on them. In `GTA-SA-game/modloader`, delete the `Proper Fixes` folder. Put in the RoSA version of `Proper Fixes` and the `RoSA Project Evolved` folder. Delete the `1-SAMP and MTA`, `2-ImgLimitAdjuster error fix` and `3-Bonus Skins` folders inside the RoSA folder. They are not needed here.
4. Add `Proper Fixes = 60` under `[Profiles.Default.Priority]` in `modloader/modloader.ini`. Proper Fixes must have a higher number than RoSA, or the game crashes.
5. RoSA needs at least 1024 MB of streaming memory. Replace `modloader/Proper Streaming/ProperStreaming.ini` with the file from `(settings)/Z - (for RoSA Evolved)` in the Proper Streaming zip. It sets `StreamMemoryForced = 2048`. Remove Improved Streaming first, because the two mods conflict. An earlier try with Proper Streaming v1.3 froze the game twice, with the main thread stuck at 100% CPU, so I went back to Improved Streaming then. I did not prove that it caused the freezes. I now use v1.3.1. A 60-second test launch loaded it and the 64-bit program ran, but I have not played a long session yet. If the game freezes, put Improved Streaming back.
6. Run `gta-sa`. The first start loads the HD textures and takes longer.

RoSA already includes Proper Player Retex v3.2, so keep one copy. The Proper Fixes readme asks for SkyGfx Extended or Proper Shaders, so I use SkyGfx Extended. In its `skygfx1.ini` I set `stochasticTexturing=0`, `detailMaps=1`, `vehiclePipe=Env`, `ps2Modulate=0`, `sunGlare=0`, `neoWaterDrops=0`, `lightningIlluminatesWorld=0` and `colorFilter=PS2`. If the game lags, delete the two RoSA folders, restore the normal Proper Fixes and the Improved Streaming mod, and remove the priority line.

## Troubleshooting

- The log said `Too many objects without modelinfo structures` 22 times. I raised `ExtraObjectsDir` from 512 to 1024 in the `[SALIMITS]` section of `modloader/Open Limit Adjuster/III.VC.SA.LimitAdjuster.ini`, and the warning is gone.
- I skipped Collision Interiors Fix. Proper Fixes already has newer versions of all its collision files, and a loose file would replace them. I also skipped Drive Thru Cutscene Fix, because ModLoader cannot load files for `cuts.img`.
- I removed Proper Characters Retex HD, because RoSA already has these textures.
- I removed Enterable Hidden Interiors. The game kept crashing at `0x49646550`, with `0x005A3FDE` first in the stack dump. The [CrashInfo list](https://github.com/JuniorDjjr/CrashInfo/blob/main/Lists/GTA-SA-10US/EN-CrashList.txt) names this mod for that pair, and other players report the crash near the desert airport.
- Black screen blinks and the game closes: install the i386 Vulkan libraries from step 1. Run `PROTON_LOG=1 PROTON_LOG_DIR=/tmp ~/Games/GTA-SA-game/play.sh`, then search `/tmp/steam-*.log` for `Failed to create Vulkan instance`.
- The mission Mountain Cloud Boys said "take out the remaining enemies" when no enemy was left. It worked after I removed the wound animation script (Animação de Ferimento), so I do not use it.
- The cutscene of the mission Stowaway froze the game. I took mods out until only RoSA and Proper Fixes were left, and the freeze stayed with Proper Fixes. The author's page lists a hotfix from 22/12/26 for this freeze, so I downloaded Proper Fixes again. The mission works with it.
- Super+Q in Sway closes only the game window. Wine processes can stay behind and I got crashes on the next start, so `play.sh` kills them first.
- I tried FxsFuncs v1.2, the successor of EnhanceFX, and removed it. The game crashed in `fxsfuncs.asi` (`+0x11408`) soon after a save loaded, so I keep EnhanceFX even though its page calls it obsolete.
- I tried Food Eating Fix and removed it. It did not work well enough to keep.
- I tried Awesome IFP and removed it. The game froze while it loaded.
- I removed Restore Stealth Voices. The game crashed inside CLEO+ while it loaded scripts, and this was the newest script mod. I did not prove that it caused the crash.
- I tried HD Underwater and removed it. The sea floor stayed dark and sparse because of the fog, so it gave no clear benefit.
- Crash at start after you add mods: delete the ModLoader cache and `gta_sa.set`.
- Pedestrians vanish when you walk away: they use a short default draw distance. Set `PedDrawDist = 80` in `modloader/MixSets/MixSets.ini`. The default is 60. Lower it if the camera lags.
- Textures stay blurry for a few seconds after you leave an interior. The game is streaming the large RoSA textures, so wait.
- Set `PreloadLODs = 0` in `modloader/Project2DFX/SALodLights.ini`, because Proper Streaming already preloads LODs.
- Short stutters when you drive fast on Meteor Lake graphics: switch the kernel driver from `i915` to `xe`. A DXVK developer links the stalls to missing memory types in `i915` ([dxvk issue 6103](https://github.com/doitsujin/dxvk/issues/6103)). After I switched, the game ran much smoother, but I did not measure it. Run `sudo cp /etc/default/grub /etc/default/grub.bak`, then add `i915.force_probe=!7dd5 xe.force_probe=7dd5` to `GRUB_CMDLINE_LINUX_DEFAULT` in `/etc/default/grub`, run `sudo update-grub` and reboot. Check with `lspci -k | grep -A3 VGA`, which must show `Kernel driver in use: xe`. To undo, restore the backup and run `sudo update-grub`. Some users report crashes when resuming from hibernate with `xe`.
- Noisy leaf patches on Intel graphics were fixed by SkyGfx Extended. The old `d3d9.ffUbershader` DXVK options no longer exist in DXVK 3.2.
- Saves are in `~/Games/prefix/drive_c/users/steamuser/Documents/GTA San Andreas User Files/`. Back them up.
