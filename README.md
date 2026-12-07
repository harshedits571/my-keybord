# HIVE 75 HE — RGB Studio & Gamepad Sim

Custom WebHID RGB controller, real-time effect studio, Windows system audio/screen sync server, and Hall Effect analog travel tester for the **Kreo Hive 75 HE** (`VID 0x28E9`, `PID 0x3201`).

## Features
- **Native WebHID Protocol (`Report ID 0x06`):** Reads/writes onboard lighting modes, brightness, speed, and per-key RGB LEDs (`0xFF87:0x0020`).
- **20+ Live Studio Effects:** Rainbow Wave, Static Solid, Breathing, Spectrum Cycle, Key Ripple, Fire / Ember, Matrix Rain, Starlight, Aurora Plasma, Scanner Sweep, Typing Flash, Random Chaos, Disco Neon, Cyberpunk, Lava Blobs, Sunset Glide, Ocean Tide, Neon Dual, Meteor Shower, DNA Helix, RGB Vortex, Random Key, Per-Key Paint, **Randomize FX**, and **Auto-DJ**.
- **Popup-Free Windows Audio & Screen Sync:** `server.py` reads Windows default speaker output via Core Audio (`IAudioMeterInformation`) and screen colors via `PIL.ImageGrab` with zero browser screen-share popups.
- **Background Tab Streaming & Auto-Reconnect:** Uses a Web Worker ticker so effects keep running when switching tabs, and `navigator.hid.getDevices()` to auto-reconnect on refresh.
- **Gamepad Sim (Beta):** Tests live Hall Effect analog key travel (`0x36` / `Report ID 0x07`) for `WASD` + triggers.

## Quick Start (Windows)
1. Double-click `start.bat` (starts `server.py` on `http://localhost:8787` and opens your browser).
2. Use **Google Chrome** or **Microsoft Edge**.
3. Click **Connect Keyboard (WebHID)** once to pair your **HIVE 75 HE** (future refreshes auto-connect).
4. Enable **Stream Live Effects** to stream Studio effects directly to your keyboard.
