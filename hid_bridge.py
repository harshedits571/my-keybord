import colorsys
import ctypes
from ctypes import wintypes
import math
import random
import threading
import time
from PIL import ImageGrab

# Kreo Hive 75 HE (VID 0x28E9, PID 0x3201) — Usage Page 0xFF87, Usage 0x0020 (COL05)
REPORT_ID = 0x06
REPORT_LEN = 63
CHUNK_PAYLOAD = REPORT_LEN - 7  # 56 bytes

CMD_GET_DATA = 0x14
CMD_SET_DATA = 0x15
CMD_SET_LIGHT_MSG = 0x1A
CMD_TB_LIGHT_SETTING = 0x1D
CMD_CLOSE_TB_LIGHT = 0x1E

# Exact HIVE 75 HE LED matrix indices (0..89) with normalized (x, y) positions
KEYS = [
    ("Escape", 0, 0.03, 0.0), ("F1", 1, 0.12, 0.0), ("F2", 2, 0.18, 0.0), ("F3", 3, 0.25, 0.0),
    ("F4", 4, 0.31, 0.0), ("F5", 5, 0.40, 0.0), ("F6", 6, 0.46, 0.0), ("F7", 7, 0.53, 0.0),
    ("F8", 8, 0.59, 0.0), ("F9", 9, 0.68, 0.0), ("F10", 10, 0.75, 0.0), ("F11", 11, 0.81, 0.0),
    ("F12", 12, 0.87, 0.0), ("PrintScreen", 13, 0.96, 0.0),
    ("Backquote", 15, 0.03, 0.2), ("Digit1", 16, 0.09, 0.2), ("Digit2", 17, 0.15, 0.2),
    ("Digit3", 18, 0.21, 0.2), ("Digit4", 19, 0.28, 0.2), ("Digit5", 20, 0.34, 0.2),
    ("Digit6", 21, 0.40, 0.2), ("Digit7", 22, 0.46, 0.2), ("Digit8", 23, 0.53, 0.2),
    ("Digit9", 24, 0.59, 0.2), ("Digit0", 25, 0.65, 0.2), ("Minus", 26, 0.71, 0.2),
    ("Equal", 27, 0.78, 0.2), ("Backspace", 28, 0.87, 0.2), ("Home", 29, 0.96, 0.2),
    ("Tab", 30, 0.04, 0.4), ("KeyQ", 31, 0.12, 0.4), ("KeyW", 32, 0.18, 0.4),
    ("KeyE", 33, 0.25, 0.4), ("KeyR", 34, 0.31, 0.4), ("KeyT", 35, 0.37, 0.4),
    ("KeyY", 36, 0.43, 0.4), ("KeyU", 37, 0.50, 0.4), ("KeyI", 38, 0.56, 0.4),
    ("KeyO", 39, 0.62, 0.4), ("KeyP", 40, 0.68, 0.4), ("BracketLeft", 41, 0.75, 0.4),
    ("BracketRight", 42, 0.81, 0.4), ("Backslash", 43, 0.89, 0.4), ("Delete", 44, 0.96, 0.4),
    ("CapsLock", 45, 0.05, 0.6), ("KeyA", 46, 0.14, 0.6), ("KeyS", 47, 0.20, 0.6),
    ("KeyD", 48, 0.26, 0.6), ("KeyF", 49, 0.32, 0.6), ("KeyG", 50, 0.39, 0.6),
    ("KeyH", 51, 0.45, 0.6), ("KeyJ", 52, 0.51, 0.6), ("KeyK", 53, 0.57, 0.6),
    ("KeyL", 54, 0.64, 0.6), ("Semicolon", 55, 0.70, 0.6), ("Quote", 56, 0.76, 0.6),
    ("Enter", 58, 0.86, 0.6), ("PageUp", 59, 0.96, 0.6),
    ("ShiftLeft", 60, 0.07, 0.8), ("KeyZ", 62, 0.17, 0.8), ("KeyX", 63, 0.23, 0.8),
    ("KeyC", 64, 0.29, 0.8), ("KeyV", 65, 0.35, 0.8), ("KeyB", 66, 0.42, 0.8),
    ("KeyN", 67, 0.48, 0.8), ("KeyM", 68, 0.54, 0.8), ("Comma", 69, 0.60, 0.8),
    ("Period", 70, 0.67, 0.8), ("Slash", 71, 0.73, 0.8), ("ShiftRight", 72, 0.82, 0.8),
    ("ArrowUp", 73, 0.90, 0.8), ("PageDown", 74, 0.96, 0.8),
    ("ControlLeft", 75, 0.04, 1.0), ("MetaLeft", 76, 0.11, 1.0), ("AltLeft", 77, 0.19, 1.0),
    ("Space", 81, 0.42, 1.0), ("AltRight", 84, 0.65, 1.0), ("Fn", 85, 0.71, 1.0),
    ("ControlRight", 86, 0.78, 1.0), ("ArrowLeft", 87, 0.84, 1.0),
    ("ArrowDown", 88, 0.90, 1.0), ("ArrowRight", 89, 0.96, 1.0),
]

setupapi = ctypes.windll.setupapi
hid = ctypes.windll.hid
kernel32 = ctypes.windll.kernel32


class GUID(ctypes.Structure):
    _fields_ = [("Data1", wintypes.DWORD), ("Data2", wintypes.WORD), ("Data3", wintypes.WORD), ("Data4", ctypes.c_ubyte * 8)]


class SP_DEVICE_INTERFACE_DATA(ctypes.Structure):
    _fields_ = [("cbSize", wintypes.DWORD), ("InterfaceClassGuid", GUID), ("Flags", wintypes.DWORD), ("Reserved", ctypes.POINTER(ctypes.c_ulong))]


setupapi.SetupDiGetClassDevsW.restype = wintypes.HANDLE
setupapi.SetupDiGetClassDevsW.argtypes = [ctypes.POINTER(GUID), wintypes.LPCWSTR, wintypes.HWND, wintypes.DWORD]
setupapi.SetupDiEnumDeviceInterfaces.restype = wintypes.BOOL
setupapi.SetupDiEnumDeviceInterfaces.argtypes = [wintypes.HANDLE, ctypes.c_void_p, ctypes.POINTER(GUID), wintypes.DWORD, ctypes.POINTER(SP_DEVICE_INTERFACE_DATA)]
setupapi.SetupDiGetDeviceInterfaceDetailW.restype = wintypes.BOOL
setupapi.SetupDiGetDeviceInterfaceDetailW.argtypes = [wintypes.HANDLE, ctypes.POINTER(SP_DEVICE_INTERFACE_DATA), ctypes.c_void_p, wintypes.DWORD, ctypes.POINTER(wintypes.DWORD), ctypes.c_void_p]
setupapi.SetupDiDestroyDeviceInfoList.argtypes = [wintypes.HANDLE]

kernel32.CreateFileW.restype = wintypes.HANDLE
kernel32.CreateFileW.argtypes = [wintypes.LPCWSTR, wintypes.DWORD, wintypes.DWORD, ctypes.c_void_p, wintypes.DWORD, wintypes.DWORD, wintypes.HANDLE]
kernel32.WriteFile.restype = wintypes.BOOL
kernel32.WriteFile.argtypes = [wintypes.HANDLE, ctypes.c_void_p, wintypes.DWORD, ctypes.POINTER(wintypes.DWORD), ctypes.c_void_p]
kernel32.ReadFile.restype = wintypes.BOOL
kernel32.ReadFile.argtypes = [wintypes.HANDLE, ctypes.c_void_p, wintypes.DWORD, ctypes.POINTER(wintypes.DWORD), ctypes.c_void_p]
kernel32.CloseHandle.argtypes = [wintypes.HANDLE]
hid.HidD_SetNumInputBuffers.restype = wintypes.BOOL
hid.HidD_SetNumInputBuffers.argtypes = [wintypes.HANDLE, wintypes.ULONG]


def find_hive75_path():
    hid_guid = GUID()
    hid.HidD_GetHidGuid(ctypes.byref(hid_guid))
    h_dev = setupapi.SetupDiGetClassDevsW(ctypes.byref(hid_guid), None, None, 0x12)
    iface = SP_DEVICE_INTERFACE_DATA()
    iface.cbSize = ctypes.sizeof(iface)
    idx = 0
    found = None
    while setupapi.SetupDiEnumDeviceInterfaces(h_dev, None, ctypes.byref(hid_guid), idx, ctypes.byref(iface)):
        req = wintypes.DWORD()
        setupapi.SetupDiGetDeviceInterfaceDetailW(h_dev, ctypes.byref(iface), None, 0, ctypes.byref(req), None)
        buf = ctypes.create_string_buffer(req.value)
        ctypes.cast(buf, ctypes.POINTER(wintypes.DWORD))[0] = 8 if ctypes.sizeof(ctypes.c_void_p) == 8 else 6
        if setupapi.SetupDiGetDeviceInterfaceDetailW(h_dev, ctypes.byref(iface), buf, req.value, None, None):
            path = ctypes.wstring_at(ctypes.addressof(buf) + 4)
            if "vid_28e9&pid_3201" in path.lower() and "col05" in path.lower():
                found = path
                break
        idx += 1
    setupapi.SetupDiDestroyDeviceInfoList(h_dev)
    return found


def build_packet(cmd, payload=b"", offset=0):
    pkt = bytearray(1 + REPORT_LEN)  # 64 bytes: [REPORT_ID, ...63 bytes]
    pkt[0] = REPORT_ID
    length = min(len(payload), CHUNK_PAYLOAD)
    pkt[1] = cmd & 0xFF
    pkt[2] = offset & 0xFF
    pkt[3] = (offset >> 8) & 0xFF
    pkt[4] = length & 0xFF
    pkt[5] = 0x00
    pkt[6] = 0x00
    pkt[7] = 0x00
    for i in range(length):
        pkt[8 + i] = payload[i] & 0xFF
    checksum = sum(pkt[1 : 8 + length])
    pkt[5] = checksum & 0xFF
    pkt[6] = (checksum >> 8) & 0xFF
    return bytes(pkt)


def hsl_to_rgb(h, s, l):
    r, g, b = colorsys.hls_to_rgb(h % 1.0, l, s)
    return int(r * 255), int(g * 255), int(b * 255)


class NativeHiveController:
    """Connects directly to HIVE 75 HE via Windows HID and streams effects in a background thread."""

    def __init__(self, audio_meter):
        self.audio_meter = audio_meter
        self.handle = None
        self.lock = threading.Lock()
        self.streaming = False
        self.mode = "wave"
        self.primary = [0, 229, 255]
        self.secondary = [255, 87, 34]
        self.brightness = 1.0
        self.speed = 0.5
        self.sensitivity = 1.0
        self.custom_colors = {}
        self.auto_dj = False
        self._last_dj = time.time()
        self._audio_peak_max = 0.25
        self._audio_history = [0.0] * 16
        self._audio_target = 0.0
        self._shift_acc = 0.0
        self._matrix_drops = [{"y": random.random(), "speed": 0.4 + random.random() * 0.8} for _ in range(16)]
        self._twinkles = {}
        self._chaos = {}
        self._stop_event = threading.Event()
        self._thread = threading.Thread(target=self._loop, daemon=True)
        self._thread.start()

    def connect(self):
        with self.lock:
            if self.handle:
                return True
            path = find_hive75_path()
            if not path:
                return False
            h = kernel32.CreateFileW(path, 0xC0000000, 3, None, 3, 0, None)
            if h in (None, -1, 0xFFFFFFFFFFFFFFFF):
                return False
            hid.HidD_SetNumInputBuffers(h, 64)
            self.handle = h
            self._read_thread = threading.Thread(target=self._drain_input, daemon=True)
            self._read_thread.start()
            return True

    def _drain_input(self):
        buf = (ctypes.c_ubyte * 64)()
        read_bytes = wintypes.DWORD()
        while self.handle and not self._stop_event.is_set():
            if not kernel32.ReadFile(self.handle, buf, 64, ctypes.byref(read_bytes), None):
                time.sleep(0.02)

    def disconnect(self):
        with self.lock:
            if self.handle:
                kernel32.CloseHandle(self.handle)
                self.handle = None

    def _write_packet(self, pkt_bytes):
        if not self.handle and not self.connect():
            return False
        written = wintypes.DWORD()
        buf = (ctypes.c_ubyte * len(pkt_bytes))(*pkt_bytes)
        ok = kernel32.WriteFile(self.handle, buf, len(pkt_bytes), ctypes.byref(written), None)
        if not ok:
            self.disconnect()
            return False
        return True

    def write_block(self, cmd, data_bytes):
        with self.lock:
            for offset in range(0, len(data_bytes), CHUNK_PAYLOAD):
                chunk = data_bytes[offset : offset + CHUNK_PAYLOAD]
                if not self._write_packet(build_packet(cmd, chunk, offset)):
                    return False
                time.sleep(0.004)
            return True

    def apply_hardware_mode(self, mode_id, rainbow, primary, brightness, speed):
        ld = bytearray(64)
        ld[1] = int(mode_id) & 0xFF
        ld[2] = max(0, min(4, round(brightness * 4)))
        ld[3] = 4 - max(0, min(4, round(speed * 4)))
        ld[5] = 1 if rainbow else 0
        ld[6], ld[7], ld[8] = primary[0] & 0xFF, primary[1] & 0xFF, primary[2] & 0xFF
        return self.write_block(CMD_SET_DATA, bytes(ld))

    def save_custom_per_key(self):
        self.apply_hardware_mode(17, False, self.primary, self.brightness, self.speed)
        buf = self._render_frame(time.time(), 0.045)
        return self.write_block(CMD_SET_LIGHT_MSG, buf)

    def update_state(self, data):
        was_streaming = self.streaming
        self.streaming = bool(data.get("streaming", self.streaming))
        self.mode = data.get("mode", self.mode)
        self.primary = data.get("primary", self.primary)
        self.secondary = data.get("secondary", self.secondary)
        self.brightness = float(data.get("brightness", self.brightness))
        self.speed = float(data.get("speed", self.speed))
        self.sensitivity = float(data.get("sensitivity", self.sensitivity))
        self.auto_dj = bool(data.get("autoDj", self.auto_dj))
        if "customColors" in data:
            self.custom_colors = data["customColors"]
        if was_streaming and not self.streaming:
            self.write_block(CMD_CLOSE_TB_LIGHT, b"")

    def _render_frame(self, now, dt):
        spd = 0.25 + self.speed * 2.2
        screen_px = None
        if self.mode == "screen":
            try:
                img = ImageGrab.grab().resize((16, 6))
                screen_px = list(img.getdata())
            except Exception:
                screen_px = None

        if self.mode in ("audio", "bass_pulse"):
            peak = self.audio_meter.read_peak()
            self._audio_peak_max = max(0.12, self._audio_peak_max * 0.97 + peak * 0.03, peak)
            if peak < 0.01:
                self._audio_target = 0.0
            else:
                norm = min(1.0, (peak / max(0.12, self._audio_peak_max)) * self.sensitivity)
                self._audio_target = norm ** 1.1
            self._shift_acc += dt * (4.0 + self.speed * 26.0)
            while self._shift_acc >= 1.0:
                self._shift_acc -= 1.0
                self._audio_history = [self._audio_target] + [v * 0.94 for v in self._audio_history[:-1]]
            self._audio_target *= 0.88

        if self.mode == "matrix":
            mult = 0.35 + self.speed * 1.4
            for d in self._matrix_drops:
                d["y"] = (d["y"] + d["speed"] * mult * dt) % 1.2

        if self.auto_dj and now - self._last_dj > 7.0:
            self._last_dj = now
            pool = ["wave", "breathing", "spectrum", "fire", "matrix", "twinkle", "aurora", "scanner", "chaos", "disco", "cyberpunk", "lava", "sunset", "ocean", "neon_dual", "meteor", "helix", "vortex"]
            self.mode = random.choice(pool)
            self.primary = list(hsl_to_rgb(random.random(), 1.0, 0.5))
            self.secondary = list(hsl_to_rgb(random.random(), 1.0, 0.5))

        buf = bytearray(270)  # 90 keys (0..89) * 3 bytes = 5 clean HID packets
        for key_id, led, kx, ky in KEYS:
            r, g, b = 0, 0, 0
            m = self.mode
            if m == "static":
                r, g, b = self.primary
            elif m == "wave":
                r, g, b = hsl_to_rgb(kx * 0.85 + ky * 0.15 - now * spd * 0.25, 1.0, 0.5)
            elif m == "spectrum":
                r, g, b = hsl_to_rgb(now * spd * 0.18, 1.0, 0.5)
            elif m == "breathing":
                p = 0.5 - 0.5 * math.cos(now * spd * 2.4)
                r, g, b = [int(c * p) for c in self.primary]
            elif m == "custom":
                r, g, b = self.custom_colors.get(key_id, [20, 24, 32])
            elif m == "fire":
                fl = 0.55 + 0.45 * math.sin(now * spd * 7 + kx * 19 + ky * 15) * math.cos(now * spd * 4.3 + kx * 11)
                heat = max(0.0, min(1.0, (ky * 0.9 + 0.25) * fl))
                r = int(255 * min(1.0, heat * 1.6))
                g = int(140 * (heat ** 1.8))
                b = int(20 * (heat ** 3))
            elif m == "matrix":
                drop = self._matrix_drops[min(15, int(kx * 16))]
                dist = drop["y"] - ky
                if dist < 0:
                    dist += 1.2
                tail = (1.0 - dist / 0.55) ** 2.2 if dist < 0.55 else 0.0
                head = 1.0 if dist < 0.09 else 0.0
                r = int(self.primary[0] * tail + (255 - self.primary[0]) * head * 0.6)
                g = int(self.primary[1] * tail + (255 - self.primary[1]) * head * 0.6)
                b = int(self.primary[2] * tail + (255 - self.primary[2]) * head * 0.6)
            elif m == "twinkle":
                tw = self._twinkles.get(key_id)
                if not tw or now > tw[0] + tw[1]:
                    if random.random() < (0.015 + self.speed * 0.04):
                        self._twinkles[key_id] = (now, 0.7 + random.random() * 1.1, random.random())
                tw = self._twinkles.get(key_id)
                if tw and now <= tw[0] + tw[1]:
                    inten = math.sin(((now - tw[0]) / tw[1]) * math.pi)
                    tr, tg, tb = hsl_to_rgb(tw[2], 0.85, 0.55)
                    r, g, b = int(tr * inten), int(tg * inten), int(tb * inten)
            elif m == "aurora":
                mix = (math.sin(kx * 5 + now * spd * 1.2) + math.cos(ky * 4 - now * spd * 0.9 + kx * 3) + 2) / 4
                r = int(self.primary[0] * mix + self.secondary[0] * (1 - mix))
                g = int(self.primary[1] * mix + self.secondary[1] * (1 - mix))
                b = int(self.primary[2] * mix + self.secondary[2] * (1 - mix))
            elif m == "scanner":
                pos = 0.5 + 0.5 * math.sin(now * spd * 2.2)
                glow = max(0.0, 1.0 - abs(kx - pos) * 6.5)
                r = int(self.secondary[0] * 0.15 + self.primary[0] * glow)
                g = int(self.secondary[1] * 0.15 + self.primary[1] * glow)
                b = int(self.secondary[2] * 0.15 + self.primary[2] * glow)
            elif m == "chaos":
                c = self._chaos.get(key_id)
                if not c or now >= c[3]:
                    cr, cg, cb = hsl_to_rgb(random.random(), 1.0, 0.5)
                    interval = 0.9 - self.speed * 0.78
                    self._chaos[key_id] = (cr, cg, cb, now + interval * (0.5 + random.random()))
                r, g, b = self._chaos[key_id][:3]
            elif m == "disco":
                beat = int(now * (2 + self.speed * 6))
                zone = (int(kx * 5) + int(ky * 5) + beat) % 6
                r, g, b = hsl_to_rgb((zone * 0.17 + beat * 0.11) % 1.0, 1.0, 0.52)
            elif m == "cyberpunk":
                if math.sin(now * 37 + kx * 53 + ky * 85) > 0.94:
                    r, g, b = 255, 240, 60
                else:
                    mix = (math.sin(kx * 8 - now * spd * 2.5 + ky * 2) + 1) / 2
                    r = int(255 * mix)
                    g = int(20 * mix + 235 * (1 - mix))
                    b = int(160 * mix + 255 * (1 - mix))
            elif m == "lava":
                blob = math.sin(kx * 4.5 + now * spd * 0.7) + math.cos(ky * 4.2 - now * spd * 0.6) + math.sin((kx + ky) * 3.5 + now * spd * 0.4)
                r, g, b = hsl_to_rgb(((blob + 3) / 6 * 0.5 + now * 0.03) % 1.0, 0.95, 0.48)
            elif m == "sunset":
                t = 0.5 + 0.5 * math.sin(kx * 3.2 + ky * 1.4 - now * spd * 0.9)
                hue = (0.04 + t * 0.78) % 1.0
                if 0.16 < hue < 0.72:
                    hue = 0.95 if hue < 0.44 else 0.78
                r, g, b = hsl_to_rgb(hue, 0.96, 0.5)
            elif m == "ocean":
                w = 0.5 + 0.5 * math.sin(kx * 5.2 - now * spd * 1.3 + math.cos(ky * 3 + now * 0.8))
                foam = w ** 3
                r, g, b = int(10 + 20 * w + 210 * foam), int(55 + 165 * w + 35 * foam), int(145 + 100 * w)
            elif m == "neon_dual":
                p1 = (now * spd * 0.55) % 1.2 - 0.1
                p2 = 1.0 - p1
                d1 = max(0.0, 1.0 - abs(kx - p1) * 5.5)
                d2 = max(0.0, 1.0 - abs(kx - p2) * 5.5)
                r = min(255, int(self.primary[0] * d1 + self.secondary[0] * d2 + 12))
                g = min(255, int(self.primary[1] * d1 + self.secondary[1] * d2 + 14))
                b = min(255, int(self.primary[2] * d1 + self.secondary[2] * d2 + 22))
            elif m == "meteor":
                streak = (kx * 0.75 + ky * 0.45 - now * spd * 0.65) % 1.0
                tail = (1.0 - streak / 0.28) ** 2.4 if streak < 0.28 else 0.0
                mr, mg, mb = hsl_to_rgb((now * 0.08 + ky * 0.15) % 1.0, 0.9, 0.6)
                flash = 255 if streak < 0.04 else 0
                r, g, b = min(255, int(mr * tail + flash)), min(255, int(mg * tail + flash)), min(255, int(mb * tail + flash))
            elif m == "helix":
                y1 = 0.5 + 0.42 * math.sin(kx * 8 - now * spd * 1.6)
                y2 = 0.5 - 0.42 * math.sin(kx * 8 - now * spd * 1.6)
                d1, d2 = max(0.0, 1.0 - abs(ky - y1) * 2.6), max(0.0, 1.0 - abs(ky - y2) * 2.6)
                r = min(255, int(self.primary[0] * d1 + self.secondary[0] * d2))
                g = min(255, int(self.primary[1] * d1 + self.secondary[1] * d2))
                b = min(255, int(self.primary[2] * d1 + self.secondary[2] * d2))
            elif m == "vortex":
                dx, dy = kx - 0.5, (ky - 0.5) * 0.55
                r, g, b = hsl_to_rgb((math.atan2(dy, dx) / (math.pi * 2) + math.hypot(dx, dy) * 0.6 - now * spd * 0.35) % 1.0, 1.0, 0.5)
            elif m == "screen" and screen_px:
                sx, sy = min(15, max(0, int(kx * 16))), min(5, max(0, int(ky * 6)))
                px = screen_px[sy * 16 + sx]
                boost = lambda v: min(255, int(((v / 255.0) ** 0.65) * 255))
                r, g, b = boost(px[0]), boost(px[1]), boost(px[2])
                avg = (r + g + b) / 3.0
                r = min(255, max(0, int(avg + (r - avg) * 1.45)))
                g = min(255, max(0, int(avg + (g - avg) * 1.45)))
                b = min(255, max(0, int(avg + (b - avg) * 1.45)))
            elif m == "audio":
                col = min(15, max(0, int(kx * 16)))
                h_idx = min(15, int(abs(col - 7.5) * 2))
                val = self._audio_history[h_idx]
                if val > 0.025 and (1.0 - ky) <= val:
                    r, g, b = hsl_to_rgb((kx * 0.65 + now * 0.12) % 1.0, 1.0, 0.52)
            elif m == "bass_pulse":
                level = min(1.0, (self._audio_target / max(0.12, self._audio_peak_max)) * self.sensitivity) if self._audio_target > 0 else 0.0
                br, bg, bb = hsl_to_rgb((now * 0.12 + kx * 0.2) % 1.0, 1.0, 0.5)
                r, g, b = int(br * level), int(bg * level), int(bb * level)

            off = led * 3
            buf[off] = int(r * self.brightness) & 0xFF
            buf[off + 1] = int(g * self.brightness) & 0xFF
            buf[off + 2] = int(b * self.brightness) & 0xFF
        return bytes(buf)

    def _loop(self):
        last = time.time()
        while not self._stop_event.is_set():
            now = time.time()
            dt = min(0.1, now - last)
            last = now
            if self.streaming:
                buf = self._render_frame(now, dt)
                self.write_block(CMD_TB_LIGHT_SETTING, buf)
            time.sleep(0.05)
