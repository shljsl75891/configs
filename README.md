# My dotfiles

These are my configs for Ubuntu 26.04 with SwayFX. Follow the steps in order on a fresh machine.

## 1. Clone

```console
git clone --recurse-submodules https://github.com/shljsl75891/configs.git ~/personal/configs
```

The symlink commands below assume this path.

## 2. Build SwayFX and xdpw

Ubuntu has no SwayFX package, and its xdg-desktop-portal-wlr (xdpw) 0.8.1 crashed on my machine when I shared a single window (Launchpad bug 2159516). Docker builds SwayFX 0.6.1 and xdpw 0.8.2 from source into `.deb` files. Each build needs network access and takes a few minutes. The `out/` folders are git-ignored.

Run these commands from the repo root:

```console
cd ~/personal/configs
sudo apt install docker.io
sudo usermod -aG docker $USER
```

Log out and in once so the group applies. Then:

```console
sway/swayfx-build/build.sh
sway/xdpw-build/build.sh
sudo apt install ./sway/swayfx-build/out/swayfx_*.deb \
  ./sway/xdpw-build/out/xdg-desktop-portal-wlr_*.deb
```

- The SwayFX package replaces the apt `sway` package. It provides `sway`, so `waybar` and `swaybg` should stay installed.
- If `out/` holds more than one `.deb` version, name the file instead of using `*`.
- To roll back SwayFX, run `sudo apt install sway`.
- To roll back xdpw, run `sudo apt install --reinstall xdg-desktop-portal-wlr=0.8.1-1`.
- Versions are `ARG` lines at the top of each `Dockerfile`.

## 3. Install dependencies

```console
sudo apt install zsh tmux waybar mako-notifier wmenu swaylock swaybg grim slurp \
  wf-recorder wl-clipboard ffmpeg brightnessctl playerctl copyq pcmanfm \
  network-manager-gnome bluez blueman xdg-desktop-portal-gtk gnome-keyring \
  ghostty qt5ct wtype jq ncal tealdeer cmake libnotify-bin intel-media-va-driver-non-free vainfo
```

## 4. Link the configs

If a target such as `~/.config/sway` is already a real folder, move it away first, for example `mv ~/.config/sway{,.bak}`. Otherwise `ln -sfn` puts the link inside the folder.

```bash
mkdir -p ~/.config
ln -sfn ~/personal/configs/sway    ~/.config/sway
ln -sfn ~/personal/configs/waybar  ~/.config/waybar
ln -sfn ~/personal/configs/mako    ~/.config/mako
ln -sfn ~/personal/configs/qt5ct   ~/.config/qt5ct
ln -sfn ~/personal/configs/voxtype ~/.config/voxtype
ln -sfn ~/personal/configs/xdg-desktop-portal     ~/.config/xdg-desktop-portal
ln -sfn ~/personal/configs/xdg-desktop-portal-wlr ~/.config/xdg-desktop-portal-wlr

mkdir -p ~/.config/gtk-3.0 ~/.config/gtk-4.0 ~/.config/fontconfig
ln -sfn ~/personal/configs/gtk-3.0/settings.ini ~/.config/gtk-3.0/settings.ini
ln -sfn ~/personal/configs/gtk-4.0/settings.ini ~/.config/gtk-4.0/settings.ini
ln -sfn ~/personal/configs/fontconfig/fonts.conf ~/.config/fontconfig/fonts.conf
fc-cache -f

ln -sfn ~/personal/configs/mimeapps.list ~/.config/mimeapps.list

# Sway has no env directive. LightDM reads ~/.profile before it starts the session.
# Run this line once. A second run adds a duplicate.
echo '. ~/.config/sway/env' >> ~/.profile
```

The `chooser_cmd` line in `xdg-desktop-portal-wlr/config` holds an absolute path with my user name. Fix it for your user:

```bash
sed -i "s|/home/[^/]*/|$HOME/|" ~/personal/configs/xdg-desktop-portal-wlr/config
```

## 5. Start the session

At the LightDM login screen, click the session-type gear icon and select sway.

Install these yourself. `sway/config` uses them and the steps above do not:

- Brave. `$browser` is `brave-origin` (line 6). The Mod+B and Mod+Shift+B keys open `Profile 2` and `Profile 1`.
- Wallpapers. `swaybg` picks a random `*.jpg` or `*.png` from `~/personal/wallpapers`. Put at least one image there, or edit the `swaybg` line.
- The Bibata cursor theme (`XCURSOR_THEME` in `sway/env`).
- The NotoSans Nerd Font (used by `sway/scripts/menu.sh`).
- `nvim`, OnlyOffice (`mimeapps.list`), and PipeWire (`wpctl` for the volume keys).

## Visual effects

`sway/config` has a SwayFX block: blur, rounded corners, and dimming of inactive windows. The `layer_effects` lines add blur to waybar and mako. Animations are off. To turn them on, set `animation_duration_ms 150` in `sway/config`. SwayFX 0.6.1 has no setting for only the workspace fade.

## Input

`sway/config` sets the touchpad and mouse (`input type:touchpad`, `input type:pointer`). `scroll_factor` sets the scroll speed: 1 is normal, and a higher value is faster. I use 1.0 for the touchpad and 2 for the mouse. Run `swaymsg -t get_inputs` to see device names if you need a block for one device.

## Multiple monitors

Use your own output name. `HDMI-A-1` and the position are examples.

```bash
swaymsg -t get_outputs
swaymsg output HDMI-A-1 pos 1920 0
```

The command lasts until you log out. To keep it, add the same `output` line to `sway/config`.

## Screen sharing

Window sharing in Google Meet works in Brave with xdpw 0.8.2.

- `xdg-desktop-portal/sway-portals.conf` sends screen-cast requests to xdpw. Without it, the browser can share only a tab or the whole screen.
- xdpw shows a `wmenu` list at the bottom of the screen to pick a window or monitor. `sway/scripts/menu.sh` sets the colours.
- Chromium-based browsers ask the portal twice for each share: first for a preview, then for the real stream. xdpw cannot remember a window. So `sway/scripts/xdpw-chooser.sh` repeats your last pick once within 60 seconds, and you see the menu once.

## Voice dictation (voxtype)

[voxtype](https://github.com/peteonrails/voxtype) sends your speech to Groq (whisper-large-v3-turbo). It types the text with `wtype`.

Set it up once on a fresh machine:

```bash
# 1. Install the binary (avx2 build; use `baseline` on older CPUs) and audio support
mkdir -p ~/.local/bin
wget -O ~/.local/bin/voxtype \
  https://github.com/peteonrails/voxtype/releases/download/v1.3.2/voxtype-1.3.2-linux-x86_64-avx2
chmod +x ~/.local/bin/voxtype
sudo apt install wtype wl-clipboard pipewire-alsa

# 2. Install the systemd user service
mkdir -p ~/.config/systemd/user
cat > ~/.config/systemd/user/voxtype.service << 'EOF'
[Unit]
Description=voxtype voice-to-text daemon
After=graphical-session.target

[Service]
Type=simple
ExecStart=%h/.local/bin/voxtype daemon
Restart=on-failure
RestartSec=3
PassEnvironment=XDG_RUNTIME_DIR WAYLAND_DISPLAY


[Install]
WantedBy=default.target
EOF

# 3. Give the service your Groq API key (console.groq.com)
mkdir -p ~/.config/systemd/user/voxtype.service.d
cat > ~/.config/systemd/user/voxtype.service.d/env.conf << 'EOF'
[Service]
Environment=VOXTYPE_WHISPER_API_KEY=<your-key-here>
EOF

# 4. Enable and start
systemctl --user daemon-reload
systemctl --user enable --now voxtype
```

The config is `~/.config/voxtype/config.toml`, with `[output] driver_order = ["wtype"]`. At each sway start, `sway/config` (line 11) imports `WAYLAND_DISPLAY` and `SWAYSOCK` into the systemd user manager and restarts voxtype. Without the import, wtype fails with "WAYLAND_DISPLAY not set".

Keys:

- `Super+d` starts recording. Press it again to stop and type the text at the cursor.
- `Super+Shift+d` cancels the recording.

## Screen capture

- `Super+s` captures a region with `grim` and `slurp`, copies it to the clipboard, and sends a notification.
- `Super+Shift+s` starts or stops a screen recording (`sway/scripts/recording.sh`). It uses `wf-recorder` with VAAPI encoding on `/dev/dri/renderD128` and saves to `~/Videos/Recordings/`. It sends a notification at start and stop.

## Default applications

Step 4 links `mimeapps.list`. Edit it to set the default app for each MIME type. For example, it opens directories in `pcmanfm` and HTML in Brave.

## pi extension tests

Some extensions in `pi/extensions/` have `*.test.ts` files. They use the Node test runner with native type stripping. They also need the installed pi release. Each extension has a `node_modules` symlink to it. See `AGENTS.md` for the fix command.

```bash
node --test pi/extensions/question-tool/*.test.ts
```

## GTA San Andreas (optional)

This runs GTA SA 1.0 US with the MixMods Essentials Pack on Wayland. It uses `umu-run` and GE-Proton, so it needs no Steam. I did not publish the game files. Put your own copy of the game archive and the [Essentials Pack](https://www.mixmods.com.br/2019/06/sa-essentials-pack/) zip in `~/Games`.

### 1. Install packages

The game is a 32-bit program. DXVK fails to create a Vulkan instance without the i386 Vulkan libraries. The symptom is a black screen that blinks once and closes. Steam used to pull these in, so they are easy to lose when you remove Steam.

```bash
sudo dpkg --add-architecture i386
sudo apt update
sudo apt install mesa-vulkan-drivers:i386 libvulkan1:i386 libgl1-mesa-dri:i386 \
  7zip unshield clamav
```

### 2. Build the game folder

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

### 3. Install umu-run and GE-Proton

Get `umu-run` (the zipapp) from the [umu-launcher releases](https://github.com/Open-Wine-Components/umu-launcher/releases). Put it in `~/.local/bin` and run `chmod +x` on it.

Get GE-Proton from the [GE-Proton releases](https://github.com/GloriousEggroll/proton-ge-custom/releases). Download the `-x86_64.tar.gz` file and its `.sha512sum` file. The latest asset can be the aarch64 build, so check the name. Run `sha512sum -c` on the file, then:

```bash
tar -xf GE-Proton11-16-x86_64.tar.gz -C ~/Games
```

### 4. Add the launcher

Put this in `~/Games/GTA-SA-game/play.sh` and run `chmod +x` on it.

```sh
#!/bin/sh
cd "$(dirname "$(readlink -f "$0")")" || exit 1
export WINEPREFIX="$HOME/Games/prefix" PROTONPATH="$HOME/Games/GE-Proton11-16" GAMEID=umu-12120 \
       WINEDLLOVERRIDES="vorbisFile,vorbisHooked=n,b" \
       DXVK_CONFIG_FILE="$PWD/dxvk.conf"
exec "$HOME/.local/bin/umu-run" gta_sa.exe
```

Create an empty `~/Games/GTA-SA-game/dxvk.conf`. DXVK 3.2 in GE-Proton needs no options for this game, and it ignores a missing file.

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

### 5. Install the extra mods

The Essentials Pack does not include these. I download each from its MixMods page into `~/Games/mods`, run `clamscan` on it, and test the game after each one. The sharemods links sit behind a Cloudflare check, so use a browser. Unpack with `7z x` or `unzip`. The MixSets zip has the password `mixmods.com.br`.

| Mod | What it does | Page | Where it goes |
|---|---|---|---|
| SkyGfx Extended v1.7 | Gives the PC game the PS2 look: PS2 lighting and colour filter on buildings and cars. Adds the wind shader, so trees sway. | https://www.mixmods.com.br/2024/03/sa-skygfx/ | `modloader/SkyGfx` |
| Project2DFX v4.4 (mixmods build) | Draws far-away lights and LOD models, so the map looks bigger at a low cost. | https://www.mixmods.com.br/2020/02/sa-project2dfx/ | `modloader/Project2DFX` |
| Open Limit Adjuster v1.7 | Raises the game's hard limits on objects, peds and cars, so big mods do not crash it. | https://www.mixmods.com.br/2022/10/open-limit-adjuster/ | `modloader/Open Limit Adjuster` |
| Improved Fastloader | Skips the intro and loading screens. | https://www.mixmods.com.br/2014/02/improved-fastloader-by-link2012.html | `imfast.asi` and `imfast.ini` in the game root, not in `modloader/` |
| Proper Streaming v1.3 (`EN` folder) | Successor to Improved Streaming. Loads the map in the background and keeps textures in a separate 64-bit helper (`ProperStreaming64.exe`). It also compresses textures and stores identical ones once, so RAM use drops a lot. Uninstall Improved Streaming first. | https://www.mixmods.com.br/2026/12/proper-streaming/ | `modloader/Proper Streaming` |
| portablegta | Keeps saves and settings inside the game folder. | http://www.mixmods.com.br/2018/07/portablegta-change-saves-folder.html | `modloader/PortableGTA` |
| MixSets | Fixes bugs and gives one `.ini` for many game settings, such as anisotropic filtering. | https://www.mixmods.com.br/2019/08/mod-mixsets.html | `modloader/MixSets` |
| Proper Fixes (about 500 MB, 1.5 GB unpacked) | Fixes map errors: holes, wrong textures, bad collisions and broken objects. | https://www.mixmods.com.br/2022/03/sa-proper-fixes/ | `modloader/Proper Fixes` |
| GPS Redux v1.5 (single player) | Draws a GTA V-style route line on the minimap to your waypoint. | https://www.mixmods.com.br/2022/10/sa-gps-redux/ | `modloader/GPS Redux` |
| Proper Player Retex v3.2 | Gives CJ, his clothes and his tattoos sharper textures. It keeps the original model. | https://www.mixmods.com.br/2024/12/proper-player-retex/ | `modloader/Proper Player Retex` |
| Ragdoll Bullet Physics + Fix (`EN` folder) | Peds fall and tumble with real physics when shot or hit. It does not affect CJ. | https://www.mixmods.com.br/2021/09/mod-ragdoll-bullet-physics-fix-fisica-realista/ | `modloader/Ragdoll Bullet Physics` |
| Real Skybox v1.3.4 | Replaces the clouds with images of real clouds. | https://www.mixmods.com.br/2021/06/sa-real-skybox/ | `modloader/Real Skybox` |
| Real Traffic Fix | Makes traffic drive naturally: cars slow in curves, change lanes less and honk less. | https://www.mixmods.com.br/2022/04/real-traffic-fix/ | `modloader/Real Traffic Fix` |
| Urbanize 12-25 Final 1 | Adds street props, extra pedestrians and cars to the map. | https://www.mixmods.com.br/2026/02/urbanize/ | `CLEO/Urbanize` and `modloader/Urbanize` |
| Void Weapon Wheel 1.5 | Hold Tab or Q to open a GTA V-style weapon wheel and pick with the mouse. | https://libertycity.net/files/gta-san-andreas/211490-void-weapon-wheel.html | `modloader/VoidWeaponWheel_1.5` |
| Void Radio Wheel 0.7 (beta) | Hold Tab in a car to open a radio station wheel. | https://libertycity.net/files/gta-san-andreas/212112-void-radio-wheel.html | `modloader/VoidRadioWheel_0.7(BETA)` |
| Manual DriveBy Refixed | Lets you aim and shoot freely from any vehicle with the right mouse button. | https://libertycity.net/files/gta-san-andreas/213857-manual-driveby-refixed.html | `modloader/Manual Driveby Refixed` |
| Remove Brass Knuckles v1.0 (PC classic folder) | Removes the brass knuckles pickups, so the fist slot stays plain. | https://www.mixmods.com.br/ (search the name) | `modloader/Remove Brass Knuckles` |
| Torch Mod 2018 | Replaces the molotov with a torch. RoSA also replaces `molotov.dff`, so add `Torch Mod = 70` under `[Profiles.Default.Priority]` in `modloader/modloader.ini`. | https://www.mixmods.com.br/ (search the name) | `modloader/Torch Mod` |
| Advanced Aiming Mod v1.4 | Moves the camera over CJ's shoulder while you aim, like GTA IV and V. The shoulder-switch keys (Z and X) are off: `VIRTUAL_KEY 0 0` in `aimingSets.dat`. | https://www.mixmods.com.br/2022/06/advanced-aiming-mod/ | `modloader/Advanced Aiming Mod` |
| SAAS Standard (jul-16) and Update (ago-16) | Adds birds, wind, crickets, gulls and city sounds. It turns the car radio off and mutes engines by default (`turnOffRadio` and `engineLowVol` in `SAAS.ini`). | https://www.mixmods.com.br/2018/07/saas-san-andreas-ambient-sounds/ | `CLEO/` (`SAAS.cs`, `SAAS.ini`, `newOpcodes.cleo`, `CLEO_SOUNDS`) |

The Void and Driveby zips come from libertycity, and the others come from MixMods. All of them are CLEO or ASI mods for ModLoader.

Notes:

- The Project2DFX zip also holds an older Open Limit Adjuster. Do not copy it. Urbanize needs v1.5.9 or newer, and v1.7 comes from its own page. Never install two copies.
- SkyGfx must use `buildingPipe=PS2`, which is the default. Proper Fixes needs it.
- portablegta moves saves and settings to `~/Games/GTA-SA-game/userfiles`. Copy your old `GTA San Andreas User Files` from the prefix into that folder before the first run.
- Improved Fastloader loaded my last save on start, which left no time to choose. I set `AUTO_LOAD=FALSE` in `imfast.ini`, so the game stops at the main menu.
- In `VoidWeaponWheel.ini` and `VoidRadioWheel.ini` I set `OpenWheelWithScroll = 0`. The mouse wheel no longer opens a wheel, and only Tab does. The wheels slow the game while open. Set `EnableSlowMotion = 0` to turn that off.
- Manual DriveBy Refixed needs `NoFixHandsToBars = 1` in `modloader/MixSets/MixSets.ini`. Without it, arms stretch on bikes.
- Real Skybox, Real Traffic Fix, the wheels and DriveBy loaded without trouble.
- Urbanize needs two copies: copy its `CLEO` folder into the game's `CLEO` folder (CLEO 4.4.4 cannot load scripts from `modloader`), and copy `modloader/Urbanize` into `modloader`. Do not copy the `(extras)` folder. I use the Low preset for a steady 60 FPS: copy `(settings)/1- Low/CLEO/Urbanize/Urbanize.ini` over `CLEO/Urbanize/Urbanize.ini`. The Medium preset adds more peds and cars but lags more. Leave its priority at the default.
- Urbanize crashed with the old SkyGfx 4.2b. CLEO+ loads its umbrella model with a long path, and SkyGfx 4.2b overflows a 32-byte name buffer, which breaks its texture table. SkyGfx Extended does not break there, so install Extended first. This cause comes from reading the code and from public crash logs, not from a test.
- In `modloader/MixSets/MixSets.ini` I use the "Fixes (DEFAULT)" file and set `FPSlimit = -1`. Framerate Vigilante (`FPSlimit = 60`) already caps the frame rate. I also set `FxEmissionRateShare = 1`, which keeps smoke and sparks at the Medium rate while Visual FX stays High.
- I changed these lines in `modloader/Project2DFX/SALodLights.ini` to stop stutter when I turn the camera: `LODObjectsDrawDistance = 500.0`, `GenericObjectsDrawDistance = 1.0`, `VegetationDrawDistance = 1.0`. For a shorter, hazier view, also set Options, Display Setup, Advanced, Draw Distance to about a third or half. With RoSA I use `LODObjectsDrawDistance = 1000.0`. A value of 1500.0 was longer but heavier. For a steady 60 FPS I also set `doRadiosity=0` in `modloader/SkyGfx/skygfx1.ini` and `iNumSubsteps = 3` in `modloader/Ragdoll Bullet Physics/RagDoll_physics.ini`.
- In `modloader/GPS Redux/SA.GPS.CONF.ini` I set `displayDistance = 0` to hide the distance counter. Set a waypoint on the pause-menu map to see the route line on the minimap.
- The SkyGfx orange filter is the PS2 look. Set `colorFilter=PC` in `modloader/SkyGfx/skygfx1.ini` for normal colours. Press F11 in game to reload it.
- For a game folder backup, run `tar -cf - GTA-SA-game | zstd -3 -T0 -o GTA-SA-game.backup.tar.zst` in `~/Games`.

### 6. Optional: RoSA Evolved HD textures

RoSA Evolved is a free HD texture pack for the world. The page says it is only about 20% to 30% done, so some textures stay original. I use it as my final setup. If you want a fallback, do the install in a copy of the game with its own prefix.

1. Download RoSA from the author's public post. The MixMods page [RoSA Project Evolved](https://www.mixmods.com.br/2023/07/rosa-project-evolved-remaster-texturas-hd/) links to it. The file is about 6.4 GB packed and 14 GB unpacked.
2. From the Proper Fixes page, download the file "Proper Fixes PC for Rosa Evolved". The normal Proper Fixes crashes with RoSA.
3. Unpack both files with `7z x` and run `clamscan -r` on them. In `GTA-SA-game/modloader`, delete the `Proper Fixes` folder. Put in the RoSA version of `Proper Fixes` and the `RoSA Project Evolved` folder. Delete the `1-SAMP and MTA`, `2-ImgLimitAdjuster error fix` and `3-Bonus Skins` folders inside the RoSA folder. They are not needed here.
4. Add `Proper Fixes = 60` under `[Profiles.Default.Priority]` in `modloader/modloader.ini`. Proper Fixes must have a higher number than RoSA, or the game crashes.
5. RoSA needs at least 1024 MB of streaming memory. Replace `modloader/Proper Streaming/ProperStreaming.ini` with the file in the Proper Streaming zip under `EN/(settings)/Z - (for RoSA Evolved)`. It sets `StreamMemoryForced = 2048`.
6. Run `gta-sa`. The first start loads the HD textures and takes longer.

RoSA already includes Proper Player Retex v3.2, so keep one copy. The Proper Fixes readme asks for SkyGfx Extended or Proper Shaders, so I use SkyGfx Extended. In its `skygfx1.ini` I set `stochasticTexturing=0`, `detailMaps=0`, `vehiclePipe=PS2`, `ps2Modulate=1`, `sunGlare=0`, `neoWaterDrops=0`, `lightningIlluminatesWorld=0` and `colorFilter=PS2`. If the game lags, delete the two RoSA folders, restore the normal Proper Fixes and the Improved Streaming mod, and remove the priority line.

### Troubleshooting

- Black screen blinks and the game closes: install the i386 Vulkan libraries from step 1. Run `PROTON_LOG=1 PROTON_LOG_DIR=/tmp ~/Games/GTA-SA-game/play.sh`, then search `/tmp/steam-*.log` for `Failed to create Vulkan instance`.
- Crash at start after you add mods: delete the ModLoader cache and `gta_sa.set`.
- Pedestrians vanish when you walk away: they use a short default draw distance. Set `PedDrawDist = 80` in `modloader/MixSets/MixSets.ini`. The default is 60. Lower it if the camera lags.
- Textures stay blurry for a few seconds after you leave an interior. The game is streaming the large RoSA textures, so wait.
- Set `PreloadLODs = 0` in `modloader/Project2DFX/SALodLights.ini`, because Proper Streaming already preloads LODs.
- Noisy leaf patches on Intel graphics were fixed by SkyGfx Extended. The old `d3d9.ffUbershader` DXVK options no longer exist in DXVK 3.2.
- Saves are in `~/Games/prefix/drive_c/users/steamuser/Documents/GTA San Andreas User Files/`. Back them up.

## Screenshots

![](assets/2026-11-14-07-56-30.png)

![](assets/2026-11-14-07-55-56.png)
