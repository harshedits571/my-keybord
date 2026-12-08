# Hive 75 HE — RGB Studio

A lightweight, open-source Windows RGB lighting studio built specifically for the **Kreo Hive 75 HE** (`VID 0x28E9 · PID 0x3201`). Runs silently in your Windows System Tray at startup with native Windows HID support — no browser WebHID prompts required.

---

## Features

- **29+ Real-Time Studio Effects**: Wave, Static, Breathing, Spectrum, Key Ripple, Shockwave, Rain & Thunder, Fire, Matrix, Starlight, Aurora, Scanner, Key Flash, Chaos, Disco, Cyberpunk, Lava, Sunset, Ocean, Neon Dual, Meteor, DNA Helix, Vortex, Random Key, and Per-Key Paint.
- **14-Mode Live Audio Visualizer**: Center Waves, Left/Right/Dual-Side VU Meters, Vertical & Top-Down Equalizers, Diagonal & 4-Edge Clap VU Meters — powered by Windows Core Audio (`IAudioMeterInformation`).
- **Screen Sync & Edge Ambilight**: Mirrors your monitor's colors across the keyboard in real time.
- **Smart Keyboard Features**:
  - **Auto Idle-Off Timer** (15s to 10m smooth fade-out)
  - **Volume Knob RGB Bar** (live Windows master volume overlay)
  - **6-Row PC Telemetry HUD** (CPU, RAM, Disk, Network, GPU, Volume)
  - **CapsLock & Ctrl/Alt Shortcut Glow**
  - **Copy / Paste / Screenshot Tactile Wave**
- **Built-in LED Mini-Games**: Play **Reaction**, **Simon**, and **Snake** directly on your physical keys.
- **GitHub Auto-Update Notifier**: Automatically checks `harshedits571/my-keybord` for new releases.

---

## Installation (Windows)

1. Go to the **[Releases](https://github.com/harshedits571/my-keybord/releases)** page.
2. Download **`Hive75Studio_Setup.exe`**.
3. Run the setup wizard (`Next -> Install`).
   - Optionally creates a Desktop shortcut and registers **Hive 75 HE Studio** to start minimized in the System Tray when Windows boots.
   - Can be uninstalled anytime from **Windows Settings → Apps** or **Control Panel → Programs and Features**.

---

## Running from Source (Developers)

Requires **Python 3.10+** on Windows:

```powershell
git clone https://github.com/harshedits571/my-keybord.git
cd my-keybord
pip install psutil pillow pywebview pystray
python desktop_app.py
```

Or launch in your browser via `start.bat` (`http://127.0.0.1:8787`).

---

## License

Open-source for personal and community use.
