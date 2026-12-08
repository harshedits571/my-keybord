import ctypes
from ctypes import wintypes
import http.server
import json
import os
import psutil
import socketserver
import subprocess
import sys
import threading
import time
import uuid
import winreg
from PIL import ImageGrab

PORT = 8787
BASE_DIR = getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(os.environ.get("APPDATA", BASE_DIR), "Hive75RGBStudio")
SETTINGS_FILE = os.path.join(DATA_DIR, "settings.json")

# HIVE 75 HE LED/Key Index -> DOM Key Code (RP matrix 0..89)
LED_TO_CODE = {
    0: "Escape", 1: "F1", 2: "F2", 3: "F3", 4: "F4", 5: "F5", 6: "F6", 7: "F7",
    8: "F8", 9: "F9", 10: "F10", 11: "F11", 12: "F12", 13: "PrintScreen",
    15: "Backquote", 16: "Digit1", 17: "Digit2", 18: "Digit3", 19: "Digit4",
    20: "Digit5", 21: "Digit6", 22: "Digit7", 23: "Digit8", 24: "Digit9",
    25: "Digit0", 26: "Minus", 27: "Equal", 28: "Backspace", 29: "Home",
    30: "Tab", 31: "KeyQ", 32: "KeyW", 33: "KeyE", 34: "KeyR", 35: "KeyT",
    36: "KeyY", 37: "KeyU", 38: "KeyI", 39: "KeyO", 40: "KeyP", 41: "BracketLeft",
    42: "BracketRight", 43: "Backslash", 44: "Delete",
    45: "CapsLock", 46: "KeyA", 47: "KeyS", 48: "KeyD", 49: "KeyF", 50: "KeyG",
    51: "KeyH", 52: "KeyJ", 53: "KeyK", 54: "KeyL", 55: "Semicolon", 56: "Quote",
    58: "Enter", 59: "PageUp",
    60: "ShiftLeft", 62: "KeyZ", 63: "KeyX", 64: "KeyC", 65: "KeyV", 66: "KeyB",
    67: "KeyN", 68: "KeyM", 69: "Comma", 70: "Period", 71: "Slash", 72: "ShiftRight",
    73: "ArrowUp", 74: "PageDown",
    75: "ControlLeft", 76: "MetaLeft", 77: "AltLeft", 81: "Space",
    84: "AltRight", 85: "Fn", 86: "ControlRight", 87: "ArrowLeft", 88: "ArrowDown", 89: "ArrowRight",
}


class OVERLAPPED(ctypes.Structure):
    _fields_ = [
        ("Internal", ctypes.c_void_p),
        ("InternalHigh", ctypes.c_void_p),
        ("Offset", wintypes.DWORD),
        ("OffsetHigh", wintypes.DWORD),
        ("hEvent", wintypes.HANDLE),
    ]


class GUID(ctypes.Structure):
    _fields_ = [
        ("Data1", wintypes.DWORD),
        ("Data2", wintypes.WORD),
        ("Data3", wintypes.WORD),
        ("Data4", ctypes.c_ubyte * 8),
    ]

    @classmethod
    def from_str(cls, s):
        u = uuid.UUID(s)
        g = cls()
        g.Data1, g.Data2, g.Data3 = u.time_low, u.time_mid, u.time_hi_version
        for i, b in enumerate(u.bytes[8:]):
            g.Data4[i] = b
        return g


class WindowsAudioMeter:
    """Reads live Windows default speaker output peak via Core Audio IAudioMeterInformation."""

    def __init__(self):
        self.lock = threading.Lock()
        self.ready = False
        self._get_peak = None
        self._meter = None
        self._init_com()

    def _init_com(self):
        try:
            ole32 = ctypes.windll.ole32
            ole32.CoInitializeEx(None, 0)
            clsid_enum = GUID.from_str("BCDE0395-E52F-467C-8E3D-C4579291692E")
            iid_enum = GUID.from_str("A95664D2-9614-4F35-A746-DE8DB63617E6")
            iid_meter = GUID.from_str("C02216F6-8C67-4B5B-9D00-D008E73E0064")

            p_enum = ctypes.c_void_p()
            if ole32.CoCreateInstance(ctypes.byref(clsid_enum), None, 1, ctypes.byref(iid_enum), ctypes.byref(p_enum)) != 0:
                return
            vt_enum = ctypes.cast(ctypes.cast(p_enum, ctypes.POINTER(ctypes.c_void_p))[0], ctypes.POINTER(ctypes.c_void_p))
            get_def = ctypes.WINFUNCTYPE(ctypes.HRESULT, ctypes.c_void_p, ctypes.c_int, ctypes.c_int, ctypes.POINTER(ctypes.c_void_p))(vt_enum[4])
            p_dev = ctypes.c_void_p()
            if get_def(p_enum, 0, 1, ctypes.byref(p_dev)) != 0:
                return
            vt_dev = ctypes.cast(ctypes.cast(p_dev, ctypes.POINTER(ctypes.c_void_p))[0], ctypes.POINTER(ctypes.c_void_p))
            activate = ctypes.WINFUNCTYPE(ctypes.HRESULT, ctypes.c_void_p, ctypes.POINTER(GUID), wintypes.DWORD, ctypes.c_void_p, ctypes.POINTER(ctypes.c_void_p))(vt_dev[3])
            p_meter = ctypes.c_void_p()
            if activate(p_dev, ctypes.byref(iid_meter), 23, None, ctypes.byref(p_meter)) != 0:
                return
            vt_meter = ctypes.cast(ctypes.cast(p_meter, ctypes.POINTER(ctypes.c_void_p))[0], ctypes.POINTER(ctypes.c_void_p))
            self._get_peak = ctypes.WINFUNCTYPE(ctypes.HRESULT, ctypes.c_void_p, ctypes.POINTER(ctypes.c_float))(vt_meter[3])
            self._meter = p_meter
            self.ready = True
        except Exception:
            self.ready = False

    def read_peak(self):
        with self.lock:
            if not self.ready or not self._get_peak:
                return 0.0
            peak = ctypes.c_float()
            if self._get_peak(self._meter, ctypes.byref(peak)) == 0:
                return float(peak.value)
            self._init_com()
            return 0.0


class WindowsHidBridge:
    """Overlapped Windows HID communication + real-time 0x36 Hall Effect analog travel parser."""

    def __init__(self, vid="28E9", pid="3201", col="COL05"):
        self.vid = vid.upper()
        self.pid = pid.upper()
        self.col = col.upper()
        self.lock = threading.Lock()
        self.handle = None
        self.analog_handle = None
        self.path = None
        self.k32 = ctypes.windll.kernel32
        self.k32.CreateFileW.restype = wintypes.HANDLE
        self.analog_running = False
        self.analog_packets = []
        self.analog_travel = {}  # DOM code -> 0.0..1.0
        self.key_max_marker = 350
        self._prev_key = 255
        self._prev_low6 = 4095
        self._analog_thread = None

    def _find_paths(self, col=None):
        target_col = (col or self.col).upper()
        paths = []
        enum_path = r"SYSTEM\CurrentControlSet\Enum\HID"
        try:
            with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, enum_path) as root:
                for i in range(winreg.QueryInfoKey(root)[0]):
                    sub = winreg.EnumKey(root, i)
                    up = sub.upper()
                    if f"VID_{self.vid}" in up and f"PID_{self.pid}" in up and target_col in up:
                        with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, f"{enum_path}\\{sub}") as devkey:
                            for j in range(winreg.QueryInfoKey(devkey)[0]):
                                inst = winreg.EnumKey(devkey, j)
                                paths.append(f"\\\\?\\HID#{sub}#{inst}#{{4d1e55b2-f16f-11cf-88cb-001111000030}}")
        except Exception:
            pass
        return paths

    def connect(self):
        with self.lock:
            if not self.handle:
                for p in self._find_paths("COL05"):
                    h = self.k32.CreateFileW(p, 0xC0000000, 3, None, 3, 0x40000000, None)
                    if h and h != 0xFFFFFFFFFFFFFFFF and h != -1:
                        self.handle = h
                        self.path = p
                        break
            if not self.analog_handle:
                for p in self._find_paths("COL06"):
                    h2 = self.k32.CreateFileW(p, 0xC0000000, 3, None, 3, 0x40000000, None)
                    if h2 and h2 != 0xFFFFFFFFFFFFFFFF and h2 != -1:
                        self.analog_handle = h2
                        break
            return self.handle is not None

    def close(self):
        self.analog_running = False
        with self.lock:
            for attr in ("handle", "analog_handle"):
                h = getattr(self, attr)
                if h:
                    try:
                        self.k32.CancelIo(h)
                        self.k32.CloseHandle(h)
                    except Exception:
                        pass
                    setattr(self, attr, None)
            self.path = None

    def _overlapped_write(self, buf):
        ev = self.k32.CreateEventW(None, True, False, None)
        ov = OVERLAPPED()
        ov.hEvent = ev
        written = wintypes.DWORD()
        ok = self.k32.WriteFile(self.handle, buf, 64, ctypes.byref(written), ctypes.byref(ov))
        if not ok:
            if self.k32.GetLastError() == 997:
                self.k32.WaitForSingleObject(ev, 400)
                ok = self.k32.GetOverlappedResult(self.handle, ctypes.byref(ov), ctypes.byref(written), False)
        self.k32.CloseHandle(ev)
        return bool(ok)

    def _overlapped_read(self, timeout_ms=250, handle=None, buf_size=64):
        target = handle or self.handle
        ev = self.k32.CreateEventW(None, True, False, None)
        ov = OVERLAPPED()
        ov.hEvent = ev
        rbuf = (ctypes.c_ubyte * buf_size)()
        read = wintypes.DWORD()
        ok = self.k32.ReadFile(target, rbuf, buf_size, ctypes.byref(read), ctypes.byref(ov))
        if not ok:
            if self.k32.GetLastError() == 997:
                w = self.k32.WaitForSingleObject(ev, timeout_ms)
                if w == 0:
                    ok = self.k32.GetOverlappedResult(target, ctypes.byref(ov), ctypes.byref(read), False)
                else:
                    self.k32.CancelIoEx(target, ctypes.byref(ov))
                    ok = False
        self.k32.CloseHandle(ev)
        if not ok:
            return None
        return [rbuf[i] for i in range(read.value)]

    def _parse_analog_report(self, data):
        def handle_pair(pair):
            if len(pair) < 2:
                return
            k_idx, val = pair[0], pair[1]
            if ((val & 64) >> 6) == 1:
                if k_idx != self._prev_key:
                    self._prev_key = k_idx
                    self._prev_low6 = val & 63
                else:
                    raw12 = ((val & 63) << 6) | self._prev_low6
                    self._prev_key = 255
                    self._prev_low6 = 4095
                    code = LED_TO_CODE.get(k_idx)
                    if code:
                        max_u = self.key_max_marker if self.key_max_marker > 0 else 400
                        self.analog_travel[code] = min(1.0, max(0.0, raw12 / max_u))
            else:
                code = LED_TO_CODE.get(k_idx)
                if code:
                    self.analog_travel[code] = min(1.0, max(0.0, val / 40.0))

        if len(data) > 2:
            chunk = []
            for b in data:
                if b == 7:
                    if chunk:
                        handle_pair(chunk)
                        chunk = []
                else:
                    chunk.append(b)
            if chunk:
                handle_pair(chunk)
        else:
            handle_pair(data)

    def send_and_read(self, report_id, payload, expect_reply=True):
        with self.lock:
            if not self.handle:
                for p in self._find_paths():
                    h = self.k32.CreateFileW(p, 0xC0000000, 3, None, 3, 0x40000000, None)
                    if h and h != 0xFFFFFFFFFFFFFFFF and h != -1:
                        self.handle = h
                        self.path = p
                        break
            if not self.handle:
                return None, "HIVE 75 HE not connected"

            buf = (ctypes.c_ubyte * 64)()
            buf[0] = report_id & 0xFF
            for i, b in enumerate(payload[:63]):
                buf[1 + i] = b & 0xFF

            if not self._overlapped_write(buf):
                self.k32.CloseHandle(self.handle)
                self.handle = None
                return None, f"WriteFile failed ({self.k32.GetLastError()})"

            if not expect_reply:
                return [], None

            for _ in range(6):
                raw = self._overlapped_read(timeout_ms=250)
                if not raw:
                    return [], None
                if raw[0] == 7:
                    self._parse_analog_report(raw[1:])
                    self.analog_packets.append(raw[1:])
                    continue
                if len(raw) >= 3 and raw[1] == (payload[0] & 0xFF) and raw[2] == (payload[1] & 0xFF):
                    return raw[1:], None
            return [], None

    def set_analog_mode(self, enabled):
        if enabled == self.analog_running:
            return
        self.analog_running = bool(enabled)
        if enabled:
            self._prev_key = 255
            self._prev_low6 = 4095
            self.analog_travel = {}
            self.analog_packets = []
            # Send 0x36 [0x01] to enter live Hall Effect analog travel mode
            self.send_and_read(6, [0x36, 0x00, 0x00, 0x01, 0x38, 0x00, 0x00, 0x01], expect_reply=False)
            if not self._analog_thread or not self._analog_thread.is_alive():
                self._analog_thread = threading.Thread(target=self._analog_loop, daemon=True)
                self._analog_thread.start()
        else:
            # Send 0x36 [0x00] to exit live analog travel mode
            self.send_and_read(6, [0x36, 0x00, 0x00, 0x01, 0x37, 0x00, 0x00, 0x00], expect_reply=False)
            self.analog_travel = {}

    def _analog_loop(self):
        while self.analog_running:
            h = self.analog_handle
            if h:
                # Read 3-byte reportId=7 packets from COL06 without blocking COL05 RGB streaming
                raw = self._overlapped_read(timeout_ms=15, handle=h, buf_size=3)
                if raw and raw[0] == 7:
                    self._parse_analog_report(raw[1:])
                    self.analog_packets.append(raw[1:])
                    if len(self.analog_packets) > 100:
                        self.analog_packets = self.analog_packets[-50:]
            else:
                with self.lock:
                    if not self.handle:
                        break
                    raw = self._overlapped_read(timeout_ms=15)
                    if raw and raw[0] == 7:
                        self._parse_analog_report(raw[1:])
                        self.analog_packets.append(raw[1:])
                        if len(self.analog_packets) > 100:
                            self.analog_packets = self.analog_packets[-50:]
                time.sleep(0.002)

    def pop_analog_packets(self):
        with self.lock:
            pkts = self.analog_packets
            self.analog_packets = []
            return pkts


class VIGEM_CHECK_VERSION(ctypes.Structure):
    _fields_ = [("Size", wintypes.ULONG), ("Version", wintypes.ULONG)]


class VIGEM_PLUGIN_TARGET(ctypes.Structure):
    _fields_ = [
        ("Size", wintypes.ULONG), ("SerialNo", wintypes.ULONG),
        ("TargetType", wintypes.ULONG), ("VendorId", wintypes.USHORT), ("ProductId", wintypes.USHORT),
    ]


class VIGEM_UNPLUG_TARGET(ctypes.Structure):
    _fields_ = [("Size", wintypes.ULONG), ("SerialNo", wintypes.ULONG)]


class VIGEM_WAIT_DEVICE_READY(ctypes.Structure):
    _fields_ = [("Size", wintypes.ULONG), ("SerialNo", wintypes.ULONG)]


class XUSB_REPORT(ctypes.Structure):
    _pack_ = 1
    _fields_ = [
        ("wButtons", wintypes.USHORT), ("bLeftTrigger", ctypes.c_ubyte), ("bRightTrigger", ctypes.c_ubyte),
        ("sThumbLX", ctypes.c_short), ("sThumbLY", ctypes.c_short),
        ("sThumbRX", ctypes.c_short), ("sThumbRY", ctypes.c_short),
    ]


class XUSB_SUBMIT_REPORT(ctypes.Structure):
    _fields_ = [("Size", wintypes.ULONG), ("SerialNo", wintypes.ULONG), ("Report", XUSB_REPORT)]


class PureViGEmXbox360:
    """Zero-dependency pure-Python Xbox 360 virtual controller via ViGEmBus kernel IOCTLs."""

    def __init__(self):
        self.k32 = ctypes.windll.kernel32
        self.k32.CreateFileW.restype = wintypes.HANDLE
        self.handle = None
        self.serial = 1

    @staticmethod
    def is_driver_installed():
        try:
            with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, r"SYSTEM\CurrentControlSet\Services\ViGEmBus"):
                return True
        except Exception:
            return False

    def plug_in(self):
        if self.handle:
            return True
        try:
            p = r"SYSTEM\CurrentControlSet\Control\DeviceClasses\{96e42b22-f5e9-42f8-b043-ed0f932f014f}"
            with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, p) as k:
                sub = winreg.EnumKey(k, 0)
            path = sub.replace("##?#", "\\\\?\\")
            h = self.k32.CreateFileW(path, 0xC0000000, 3, None, 3, 0, None)
            if not h or h == -1 or h == 0xFFFFFFFFFFFFFFFF:
                return False
            ret = wintypes.DWORD()
            ver = VIGEM_CHECK_VERSION(8, 1)
            self.k32.DeviceIoControl(h, 0x002AA00C, ctypes.byref(ver), 8, None, 0, ctypes.byref(ret), None)
            plug = VIGEM_PLUGIN_TARGET(16, self.serial, 0, 0x045E, 0x028E)
            if not self.k32.DeviceIoControl(h, 0x002AA004, ctypes.byref(plug), 16, None, 0, ctypes.byref(ret), None):
                self.k32.CloseHandle(h)
                return False
            wait = VIGEM_WAIT_DEVICE_READY(8, self.serial)
            self.k32.DeviceIoControl(h, 0x002AA010, ctypes.byref(wait), 8, None, 0, ctypes.byref(ret), None)
            self.handle = h
            return True
        except Exception:
            return False

    def submit(self, buttons, lt, rt, lx, ly, rx, ry):
        if not self.handle and not self.plug_in():
            return False
        rep = XUSB_SUBMIT_REPORT(
            20, self.serial,
            XUSB_REPORT(buttons & 0xFFFF, lt & 0xFF, rt & 0xFF, int(lx), int(ly), int(rx), int(ry))
        )
        ret = wintypes.DWORD()
        return bool(self.k32.DeviceIoControl(self.handle, 0x002AA808, ctypes.byref(rep), 20, None, 0, ctypes.byref(ret), None))

    def unplug(self):
        if not self.handle:
            return
        try:
            self.submit(0, 0, 0, 0, 0, 0, 0)
            ret = wintypes.DWORD()
            unplug = VIGEM_UNPLUG_TARGET(8, self.serial)
            self.k32.DeviceIoControl(self.handle, 0x002AA008, ctypes.byref(unplug), 8, None, 0, ctypes.byref(ret), None)
            self.k32.CloseHandle(self.handle)
        except Exception:
            pass
        self.handle = None


class LASTINPUTINFO(ctypes.Structure):
    _fields_ = [("cbSize", wintypes.UINT), ("dwTime", wintypes.DWORD)]


class WindowsSystemMonitor:
    """Reads Windows global idle time (GetLastInputInfo) and Master Volume / Mute."""

    def __init__(self):
        self.lock = threading.Lock()
        self.user32 = ctypes.windll.user32
        self.k32 = ctypes.windll.kernel32
        self._get_vol = None
        self._get_mute = None
        self._vol_ep = None
        self._init_vol()
        self._last_hw_poll = 0
        self._cpu = 0.0
        self._ram = 0.0
        self._disk = 0.0
        self._net = 0.0
        self._gpu = 0.0
        self._prev_disk = psutil.disk_io_counters()
        self._prev_net = psutil.net_io_counters()
        self._last_action = None
        self._last_action_id = 0
        self._prev_c = False
        self._prev_v = False
        self._prev_shot = False
        psutil.cpu_percent(interval=None)
        threading.Thread(target=self._gpu_loop, daemon=True).start()

    def _gpu_loop(self):
        while True:
            try:
                out = subprocess.check_output(
                    ["nvidia-smi", "--query-gpu=utilization.gpu", "--format=csv,noheader,nounits"],
                    creationflags=0x08000000,
                    timeout=2,
                    text=True,
                ).strip()
                self._gpu = max(0.0, min(100.0, float(out.splitlines()[0])))
            except Exception:
                self._gpu = 0.0
            time.sleep(1.0)

    def _init_vol(self):
        try:
            ole32 = ctypes.windll.ole32
            ole32.CoInitializeEx(None, 0)
            p_enum = ctypes.c_void_p()
            if ole32.CoCreateInstance(
                ctypes.byref(GUID.from_str("BCDE0395-E52F-467C-8E3D-C4579291692E")),
                None, 1,
                ctypes.byref(GUID.from_str("A95664D2-9614-4F35-A746-DE8DB63617E6")),
                ctypes.byref(p_enum),
            ) != 0:
                return
            vt_enum = ctypes.cast(ctypes.cast(p_enum, ctypes.POINTER(ctypes.c_void_p))[0], ctypes.POINTER(ctypes.c_void_p))
            get_def = ctypes.WINFUNCTYPE(ctypes.HRESULT, ctypes.c_void_p, ctypes.c_int, ctypes.c_int, ctypes.POINTER(ctypes.c_void_p))(vt_enum[4])
            p_dev = ctypes.c_void_p()
            if get_def(p_enum, 0, 1, ctypes.byref(p_dev)) != 0:
                return
            vt_dev = ctypes.cast(ctypes.cast(p_dev, ctypes.POINTER(ctypes.c_void_p))[0], ctypes.POINTER(ctypes.c_void_p))
            activate = ctypes.WINFUNCTYPE(ctypes.HRESULT, ctypes.c_void_p, ctypes.POINTER(GUID), wintypes.DWORD, ctypes.c_void_p, ctypes.POINTER(ctypes.c_void_p))(vt_dev[3])
            p_vol = ctypes.c_void_p()
            if activate(p_dev, ctypes.byref(GUID.from_str("5CDF2C82-841E-4546-9722-0CF74078229A")), 23, None, ctypes.byref(p_vol)) != 0:
                return
            vt_vol = ctypes.cast(ctypes.cast(p_vol, ctypes.POINTER(ctypes.c_void_p))[0], ctypes.POINTER(ctypes.c_void_p))
            self._get_vol = ctypes.WINFUNCTYPE(ctypes.HRESULT, ctypes.c_void_p, ctypes.POINTER(ctypes.c_float))(vt_vol[9])
            self._get_mute = ctypes.WINFUNCTYPE(ctypes.HRESULT, ctypes.c_void_p, ctypes.POINTER(wintypes.BOOL))(vt_vol[15])
            self._vol_ep = p_vol
        except Exception:
            pass

    def get_status(self):
        lii = LASTINPUTINFO(ctypes.sizeof(LASTINPUTINFO), 0)
        self.user32.GetLastInputInfo(ctypes.byref(lii))
        idle_ms = (self.k32.GetTickCount() - lii.dwTime) & 0xFFFFFFFF
        vol, muted = 0.5, False
        with self.lock:
            if self._get_vol and self._vol_ep:
                v = ctypes.c_float()
                m = wintypes.BOOL()
                if self._get_vol(self._vol_ep, ctypes.byref(v)) == 0:
                    vol = float(v.value)
                    if self._get_mute and self._get_mute(self._vol_ep, ctypes.byref(m)) == 0:
                        muted = bool(m.value)
                else:
                    self._init_vol()
        now = time.time()
        dt_hw = now - self._last_hw_poll
        if dt_hw > 0.7:
            self._last_hw_poll = now
            try:
                self._cpu = psutil.cpu_percent(interval=None)
                self._ram = psutil.virtual_memory().percent
                d_now = psutil.disk_io_counters()
                n_now = psutil.net_io_counters()
                if d_now and self._prev_disk:
                    d_bytes = (d_now.read_bytes - self._prev_disk.read_bytes) + (d_now.write_bytes - self._prev_disk.write_bytes)
                    d_mb_s = (d_bytes / max(0.1, dt_hw)) / (1024 * 1024)
                    # 50 MB/s = 100% bar (smoothly visible for normal loads & games)
                    self._disk = min(100.0, (d_mb_s / 50.0) * 100.0)
                if n_now and self._prev_net:
                    n_bytes = (n_now.bytes_sent - self._prev_net.bytes_sent) + (n_now.bytes_recv - self._prev_net.bytes_recv)
                    n_mbps = ((n_bytes * 8) / max(0.1, dt_hw)) / 1_000_000
                    # 25 Mbps = 100% bar
                    self._net = min(100.0, (n_mbps / 25.0) * 100.0)
                self._prev_disk = d_now
                self._prev_net = n_now
            except Exception:
                pass
        caps_on = bool(self.user32.GetKeyState(0x14) & 0x0001)
        ctrl_held = bool(self.user32.GetAsyncKeyState(0x11) & 0x8000)
        alt_held = bool(self.user32.GetAsyncKeyState(0x12) & 0x8000)
        shift_held = bool(self.user32.GetAsyncKeyState(0x10) & 0x8000)
        win_held = bool((self.user32.GetAsyncKeyState(0x5B) & 0x8000) or (self.user32.GetAsyncKeyState(0x5C) & 0x8000))

        c_down = bool(ctrl_held and (self.user32.GetAsyncKeyState(0x43) & 0x8000))
        v_down = bool(ctrl_held and (self.user32.GetAsyncKeyState(0x56) & 0x8000))
        s_down = bool(self.user32.GetAsyncKeyState(0x53) & 0x8000)
        prt_down = bool(self.user32.GetAsyncKeyState(0x2C) & 0x8000)
        shot_down = prt_down or (win_held and shift_held and s_down)

        if c_down and not self._prev_c:
            self._last_action = "copy"
            self._last_action_id += 1
        if v_down and not self._prev_v:
            self._last_action = "paste"
            self._last_action_id += 1
        if shot_down and not self._prev_shot:
            self._last_action = "screenshot"
            self._last_action_id += 1
        self._prev_c, self._prev_v, self._prev_shot = c_down, v_down, shot_down

        return {
            "idleSec": round(idle_ms / 1000.0, 2),
            "volume": round(vol, 3),
            "muted": muted,
            "cpu": round(self._cpu, 1),
            "ram": round(self._ram, 1),
            "disk": round(self._disk, 1),
            "net": round(self._net, 1),
            "gpu": round(self._gpu, 1),
            "capsLock": caps_on,
            "ctrlHeld": ctrl_held,
            "altHeld": alt_held,
            "action": self._last_action,
            "actionId": self._last_action_id,
        }


AUDIO_METER = WindowsAudioMeter()
SYS_MONITOR = WindowsSystemMonitor()
class WraithPrismBridge:
    """Direct USB HID RGB controller for AMD Wraith Prism (VID 0x2516, PID 0x0051, MI_01)."""

    RING_IDS = [0x08, 0x07, 0x06, 0x05, 0x04, 0x03, 0x02, 0x10, 0x0F, 0x0E, 0x0D, 0x0C, 0x0B, 0x0A, 0x09]

    def __init__(self):
        self.k32 = ctypes.windll.kernel32
        self.k32.CreateFileW.restype = wintypes.HANDLE
        self.handle = None
        self.path = None
        self.direct_enabled = False
        self.lock = threading.Lock()
        self.last_ts = 0.0

    def find_path(self):
        enum_path = r"SYSTEM\CurrentControlSet\Enum\HID"
        try:
            with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, enum_path) as root:
                for i in range(winreg.QueryInfoKey(root)[0]):
                    sub = winreg.EnumKey(root, i)
                    if "VID_2516&PID_0051&MI_01" not in sub.upper():
                        continue
                    with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, f"{enum_path}\\{sub}") as devkey:
                        for j in range(winreg.QueryInfoKey(devkey)[0]):
                            inst = winreg.EnumKey(devkey, j)
                            path = f"\\\\?\\HID#{sub}#{inst}#{{4d1e55b2-f16f-11cf-88cb-001111000030}}"
                            h = self.k32.CreateFileW(path, 0xC0000000, 3, None, 3, 0, None)
                            if h and h != -1 and h != 0xFFFFFFFFFFFFFFFF:
                                self.k32.CloseHandle(h)
                                return path
        except Exception:
            pass
        return None

    def connect(self):
        with self.lock:
            if self.handle:
                return True
            path = self.find_path()
            if not path:
                return False
            h = self.k32.CreateFileW(path, 0xC0000000, 3, None, 3, 0, None)
            if not h or h == -1 or h == 0xFFFFFFFFFFFFFFFF:
                return False
            self.handle = h
            self.path = path
            self.direct_enabled = False
            return True

    def _write_65(self, payload):
        buf = (ctypes.c_ubyte * 65)()
        for i, b in enumerate(payload[:65]):
            buf[i] = b & 0xFF
        w = wintypes.DWORD()
        ok = self.k32.WriteFile(self.handle, buf, 65, ctypes.byref(w), None)
        if not ok:
            try:
                self.k32.CloseHandle(self.handle)
            except Exception:
                pass
            self.handle = None
            self.direct_enabled = False
        return bool(ok)

    def _ensure_direct(self, enable=True):
        if self.direct_enabled == enable:
            return True
        pkt = [0x00, 0x41, 0x03 if enable else 0x00]
        if self._write_65(pkt):
            self.direct_enabled = enable
            return True
        return False

    def send_direct(self, logo_rgb, fan_rgb, ring_rgbs):
        now = time.monotonic()
        if now - self.last_ts < 0.032:
            return True
        if not self.connect():
            return False
        with self.lock:
            if not self.handle or not self._ensure_direct(True):
                return False
            # Packet 1: Logo (0x00) + Fan (0x01)
            p1 = [0x00, 0xC0, 0x01, 0x02, 0x00,
                  0x00, logo_rgb[0], logo_rgb[1], logo_rgb[2],
                  0x01, fan_rgb[0], fan_rgb[1], fan_rgb[2]]
            if not self._write_65(p1):
                return False
            # Packet 2: 15 Ring LEDs
            p2 = [0x00, 0xC0, 0x01, len(self.RING_IDS), 0x00]
            for idx, led_id in enumerate(self.RING_IDS):
                c = ring_rgbs[idx % len(ring_rgbs)] if ring_rgbs else fan_rgb
                p2.extend([led_id, c[0], c[1], c[2]])
            ok = self._write_65(p2)
            if ok:
                self.last_ts = now
            return ok

    def set_hw_mode(self, mode_name, fan_rgb, ring_rgb, brightness=255, speed=2):
        if not self.connect():
            return False
        with self.lock:
            if not self.handle or not self._ensure_direct(False):
                return False
            spd_idx = max(0, min(4, int(speed)))
            if mode_name == "off":
                self._write_65([0x00, 0x51, 0xA0, 0x01, 0x00, 0x00, 0x03, 0x00, 0x00] + [0x00] * 17)
                return self._write_65([0x00, 0x51, 0x28, 0x00, 0x00, 0xE0])

            # Fan & Logo mode: 1=Static, 2=ColorCycle, 3=Breathing
            fl_mode = 2 if mode_name in ("cycle", "rainbow") else (3 if mode_name == "breathing" else 1)
            fl_spd = [0xFF, 0x96, 0x80, 0x6E, 0x68][spd_idx] if fl_mode == 2 else ([0x3C, 0x37, 0x31, 0x2C, 0x26][spd_idx] if fl_mode == 3 else 0xFF)
            ring_ch = 0x07 if mode_name == "rainbow" else (0x02 if mode_name == "cycle" else (0x01 if mode_name == "breathing" else 0x00))
            ring_spd = [0x72, 0x68, 0x64, 0x62, 0x61][spd_idx] if ring_ch == 0x07 else fl_spd
            ring_mval = 0x05 if ring_ch == 0x07 else (0xFF if ring_ch == 0 else 0x03)

            # Remap channels
            remap = [0x00, 0x51, 0xA0, 0x01, 0x00, 0x00, 0x03, 0x00, 0x00, 0x05, 0x06] + [ring_ch] * 15
            self._write_65(remap)

            def _upd(ch, spd, mval, bright, r, g, b):
                pkt = [0x00, 0x51, 0x2C, 0x01, 0x00, ch, spd, 0x00, mval, 0xFF, bright, r, g, b, 0x00, 0x00, 0x00] + [0xFF] * 48
                self._write_65(pkt)

            _upd(0x05, fl_spd, fl_mode, brightness, fan_rgb[0], fan_rgb[1], fan_rgb[2])
            _upd(0x06, fl_spd, fl_mode, brightness, fan_rgb[0], fan_rgb[1], fan_rgb[2])
            _upd(ring_ch, ring_spd, ring_mval, brightness, ring_rgb[0], ring_rgb[1], ring_rgb[2])
            return self._write_65([0x00, 0x51, 0x28, 0x00, 0x00, 0xE0])


HID_BRIDGE = WindowsHidBridge()
WRAITH_PRISM = WraithPrismBridge()
ON_SHOW_CALLBACK = None

VK_MAP = {
    "KeyA": 0x41, "KeyB": 0x42, "KeyC": 0x43, "KeyD": 0x44, "KeyE": 0x45,
    "KeyF": 0x46, "KeyG": 0x47, "KeyH": 0x48, "KeyI": 0x49, "KeyJ": 0x4A,
    "KeyK": 0x4B, "KeyL": 0x4C, "KeyM": 0x4D, "KeyN": 0x4E, "KeyO": 0x4F,
    "KeyP": 0x50, "KeyQ": 0x51, "KeyR": 0x52, "KeyS": 0x53, "KeyT": 0x54,
    "KeyU": 0x55, "KeyV": 0x56, "KeyW": 0x57, "KeyX": 0x58, "KeyY": 0x59, "KeyZ": 0x5A,
    "Digit0": 0x30, "Digit1": 0x31, "Digit2": 0x32, "Digit3": 0x33, "Digit4": 0x34,
    "Digit5": 0x35, "Digit6": 0x36, "Digit7": 0x37, "Digit8": 0x38, "Digit9": 0x39,
    "Space": 0x20, "Enter": 0x0D, "Tab": 0x09, "Backspace": 0x08, "Escape": 0x1B,
    "ShiftLeft": 0xA0, "ShiftRight": 0xA1, "ControlLeft": 0xA2, "ControlRight": 0xA3,
    "AltLeft": 0xA4, "AltRight": 0xA5,
    "ArrowLeft": 0x25, "ArrowUp": 0x26, "ArrowRight": 0x27, "ArrowDown": 0x28,
    "F1": 0x70, "F2": 0x71, "F3": 0x72, "F4": 0x73, "F5": 0x74, "F6": 0x75,
    "F7": 0x76, "F8": 0x77, "F9": 0x78, "F10": 0x79, "F11": 0x7A, "F12": 0x7B,
}

XUSB_BUTTONS = {
    "DPAD_UP": 0x0001, "DPAD_DOWN": 0x0002, "DPAD_LEFT": 0x0004, "DPAD_RIGHT": 0x0008,
    "Start": 0x0010, "Back": 0x0020, "L3": 0x0040, "R3": 0x0080,
    "LB": 0x0100, "RB": 0x0200,
    "A": 0x1000, "B": 0x2000, "X": 0x4000, "Y": 0x8000,
}


class GamepadEmulator:
    """Pressure-sensitive Hall Effect Xbox 360 emulator using PureViGEmXbox360 + 0x36 travel."""

    def __init__(self):
        self.user32 = ctypes.windll.user32
        self.enabled = False
        self.hotkey = "F9"
        self.bindings = {}
        self.deadzone = 0.10
        self.max_travel_mm = 3.6
        self.curve = 1.0
        self.lock = threading.Lock()
        self.vigem_installed = PureViGEmXbox360.is_driver_installed()
        self.pad = PureViGEmXbox360()
        self._prev_hotkey_down = False
        threading.Thread(target=self._loop, daemon=True).start()

    def configure(self, enabled=None, hotkey=None, bindings=None, deadzone=None, max_travel_mm=None, curve=None):
        with self.lock:
            if hotkey:
                self.hotkey = hotkey
            if bindings is not None:
                self.bindings = dict(bindings)
            if deadzone is not None:
                self.deadzone = float(deadzone)
            if max_travel_mm is not None:
                self.max_travel_mm = float(max_travel_mm)
            if curve is not None:
                self.curve = max(0.3, min(3.0, float(curve)))
            if enabled is not None and bool(enabled) != self.enabled:
                self._set_enabled(bool(enabled))

    def _set_enabled(self, state):
        self.enabled = state
        if state:
            HID_BRIDGE.set_analog_mode(True)
            self.pad.plug_in()
        else:
            HID_BRIDGE.set_analog_mode(False)
            self.pad.unplug()

    def _vk_down(self, code):
        vk = VK_MAP.get(code)
        return bool(vk and (self.user32.GetAsyncKeyState(vk) & 0x8000))

    def _analog_val(self, code):
        if not code:
            return 0.0
        raw = HID_BRIDGE.analog_travel.get(code)
        if raw is not None and raw > 0.0:
            scaled = min(1.0, (raw * 3.5) / max(0.5, self.max_travel_mm))
            if scaled <= self.deadzone:
                return 0.0
            norm = min(1.0, (scaled - self.deadzone) / max(0.05, 1.0 - self.deadzone))
            return pow(norm, self.curve)
        return 1.0 if self._vk_down(code) else 0.0

    def _loop(self):
        while True:
            time.sleep(0.008)
            with self.lock:
                # Check BOTH Windows VK and 0x36 analog travel so hotkey works even if 0x36 suppresses OS keys
                hk_down = self._vk_down(self.hotkey) or (HID_BRIDGE.analog_travel.get(self.hotkey, 0.0) > 0.25)
                if hk_down and not self._prev_hotkey_down:
                    self._set_enabled(not self.enabled)
                self._prev_hotkey_down = hk_down

                if not self.enabled or not self.vigem_installed:
                    continue

                b = self.bindings
                btns = 0
                for name, mask in XUSB_BUTTONS.items():
                    if self._analog_val(b.get(name, "")) > 0.2:
                        btns |= mask

                lt = int(self._analog_val(b.get("LT", "")) * 255)
                rt = int(self._analog_val(b.get("RT", "")) * 255)
                lx = int((self._analog_val(b.get("LS_RIGHT", "")) - self._analog_val(b.get("LS_LEFT", ""))) * 32767)
                ly = int((self._analog_val(b.get("LS_UP", "")) - self._analog_val(b.get("LS_DOWN", ""))) * 32767)
                rx = int((self._analog_val(b.get("RS_RIGHT", "")) - self._analog_val(b.get("RS_LEFT", ""))) * 32767)
                ry = int((self._analog_val(b.get("RS_UP", "")) - self._analog_val(b.get("RS_DOWN", ""))) * 32767)
                self.pad.submit(btns, lt, rt, lx, ly, rx, ry)


GAMEPAD_EMU = GamepadEmulator()


class StudioHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def log_message(self, format, *args):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()

    def _send_json(self, obj, status=200):
        body = json.dumps(obj).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.startswith("/api/show"):
            if callable(ON_SHOW_CALLBACK):
                try:
                    ON_SHOW_CALLBACK()
                except Exception:
                    pass
            self._send_json({"ok": True})
            return
        if self.path.startswith("/api/audio"):
            self._send_json({"peak": AUDIO_METER.read_peak()})
            return
        if self.path.startswith("/api/system/status"):
            self._send_json(SYS_MONITOR.get_status())
            return
        if self.path.startswith("/api/screen"):
            try:
                img = ImageGrab.grab().resize((16, 6))
                self._send_json({"ok": True, "w": 16, "h": 6, "pixels": list(img.getdata())})
            except Exception as e:
                self._send_json({"ok": False, "error": str(e)}, status=500)
            return
        if self.path.startswith("/api/hid/connect"):
            ok = HID_BRIDGE.connect()
            self._send_json({"ok": ok, "path": HID_BRIDGE.path})
            return
        if self.path.startswith("/api/hid/status"):
            self._send_json({"connected": HID_BRIDGE.handle is not None, "path": HID_BRIDGE.path})
            return
        if self.path.startswith("/api/cooler/status"):
            ok = WRAITH_PRISM.connect()
            self._send_json({"ok": ok, "connected": WRAITH_PRISM.handle is not None, "path": WRAITH_PRISM.path})
            return
        if self.path.startswith("/api/hid/analog"):
            self._send_json({"ok": True, "packets": HID_BRIDGE.pop_analog_packets()})
            return
        if self.path.startswith("/api/gamepad/status"):
            self._send_json({
                "enabled": GAMEPAD_EMU.enabled,
                "hotkey": GAMEPAD_EMU.hotkey,
                "vigemInstalled": GAMEPAD_EMU.vigem_installed,
                "travel": HID_BRIDGE.analog_travel,
            })
            return
        if self.path.startswith("/api/cooler/frame"):
            length = int(self.headers.get("Content-Length", 0))
            body = json.loads(self.rfile.read(length).decode("utf-8")) if length else {}
            logo = body.get("logo", [0, 229, 255])
            fan = body.get("fan", [0, 229, 255])
            ring = body.get("ring", [fan] * 15)
            ok = WRAITH_PRISM.send_direct(logo, fan, ring)
            self._send_json({"ok": ok})
            return
        if self.path.startswith("/api/cooler/mode"):
            length = int(self.headers.get("Content-Length", 0))
            body = json.loads(self.rfile.read(length).decode("utf-8")) if length else {}
            ok = WRAITH_PRISM.set_hw_mode(
                body.get("mode", "static"),
                body.get("fan", [0, 229, 255]),
                body.get("ring", [255, 87, 34]),
                int(body.get("brightness", 255)),
                int(body.get("speed", 2)),
            )
            self._send_json({"ok": ok})
            return
        if self.path.startswith("/api/settings"):
            try:
                if os.path.exists(SETTINGS_FILE):
                    with open(SETTINGS_FILE, "r", encoding="utf-8") as f:
                        self._send_json({"ok": True, "settings": json.load(f)})
                else:
                    self._send_json({"ok": True, "settings": None})
            except Exception as e:
                self._send_json({"ok": False, "error": str(e)}, status=500)
            return
        super().do_GET()

    def do_POST(self):
        if self.path.startswith("/api/cooler/frame"):
            length = int(self.headers.get("Content-Length", 0))
            body = json.loads(self.rfile.read(length).decode("utf-8")) if length else {}
            logo = body.get("logo", [0, 229, 255])
            fan = body.get("fan", [0, 229, 255])
            ring = body.get("ring", [fan] * 15)
            ok = WRAITH_PRISM.send_direct(logo, fan, ring)
            self._send_json({"ok": ok})
            return
        if self.path.startswith("/api/cooler/mode"):
            length = int(self.headers.get("Content-Length", 0))
            body = json.loads(self.rfile.read(length).decode("utf-8")) if length else {}
            ok = WRAITH_PRISM.set_hw_mode(
                body.get("mode", "static"),
                body.get("fan", [0, 229, 255]),
                body.get("ring", [255, 87, 34]),
                int(body.get("brightness", 255)),
                int(body.get("speed", 2)),
            )
            self._send_json({"ok": ok})
            return
        if self.path.startswith("/api/settings"):
            try:
                length = int(self.headers.get("Content-Length", 0))
                body = json.loads(self.rfile.read(length).decode("utf-8")) if length else {}
                os.makedirs(DATA_DIR, exist_ok=True)
                with open(SETTINGS_FILE, "w", encoding="utf-8") as f:
                    json.dump(body, f)
                self._send_json({"ok": True})
            except Exception as e:
                self._send_json({"ok": False, "error": str(e)}, status=500)
            return
        if self.path.startswith("/api/gamepad/config"):
            length = int(self.headers.get("Content-Length", 0))
            body = json.loads(self.rfile.read(length).decode("utf-8")) if length else {}
            GAMEPAD_EMU.configure(
                enabled=body.get("enabled"),
                hotkey=body.get("hotkey"),
                bindings=body.get("bindings"),
                deadzone=body.get("deadzone"),
                max_travel_mm=body.get("maxTravelMm"),
                curve=body.get("curve"),
            )
            self._send_json({"ok": True, "enabled": GAMEPAD_EMU.enabled})
            return
        if self.path.startswith("/api/hid/send"):
            length = int(self.headers.get("Content-Length", 0))
            body = json.loads(self.rfile.read(length).decode("utf-8")) if length else {}
            report_id = int(body.get("reportId", 6))
            data = body.get("data", [])
            expect_reply = bool(body.get("expectReply", True))
            if data and data[0] == 0x36 and len(data) > 7:
                HID_BRIDGE.set_analog_mode(data[7] == 1)
            reply, err = HID_BRIDGE.send_and_read(report_id, data, expect_reply=expect_reply)
            if err:
                self._send_json({"ok": False, "error": err}, status=500)
            else:
                self._send_json({"ok": True, "data": reply})
            return
        self._send_json({"ok": False, "error": "Not found"}, status=404)


class ThreadingHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True


def start_server(port=PORT):
    srv = ThreadingHTTPServer(("127.0.0.1", port), StudioHandler)
    srv.serve_forever()


if __name__ == "__main__":
    print(f"HIVE 75 HE RGB Studio running at http://localhost:{PORT}")
    print(f"Windows System Audio Meter: {'READY' if AUDIO_METER.ready else 'UNAVAILABLE'}")
    print(f"Native HID Bridge: {'CONNECTED' if HID_BRIDGE.connect() else 'WAITING FOR KEYBOARD'}")
    print(f"ViGEmBus Driver: {'READY' if GAMEPAD_EMU.vigem_installed else 'NOT INSTALLED'}")
    start_server(PORT)
