import ctypes
from ctypes import wintypes
import http.server
import json
import os
import socketserver
import threading
import uuid
from PIL import ImageGrab
from hid_bridge import NativeHiveController

PORT = 8787
BASE_DIR = os.path.dirname(os.path.abspath(__file__))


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
            ole32.CoInitializeEx(None, 0)  # COINIT_MULTITHREADED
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
            # Re-init in case default audio output device changed (e.g. headphones plugged in)
            self._init_com()
            return 0.0


AUDIO_METER = WindowsAudioMeter()
NATIVE_HID = NativeHiveController(AUDIO_METER)


class StudioHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def log_message(self, format, *args):
        pass  # Keep console clean during 20Hz polling

    def _send_json(self, obj, status=200):
        body = json.dumps(obj).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.startswith("/api/native/status"):
            connected = NATIVE_HID.connect()
            self._send_json({"native": True, "connected": connected, "streaming": NATIVE_HID.streaming})
            return
        if self.path.startswith("/api/audio"):
            self._send_json({"peak": AUDIO_METER.read_peak()})
            return
        if self.path.startswith("/api/screen"):
            try:
                img = ImageGrab.grab().resize((16, 6))
                pixels = list(img.getdata())
                self._send_json({"ok": True, "w": 16, "h": 6, "pixels": pixels})
            except Exception as e:
                self._send_json({"ok": False, "error": str(e)}, status=500)
            return
        super().do_GET()

    def do_POST(self):
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length) if length > 0 else b"{}"
        try:
            body = json.loads(raw.decode("utf-8"))
        except Exception:
            body = {}

        if self.path.startswith("/api/native/state"):
            NATIVE_HID.update_state(body)
            self._send_json({"ok": True})
            return
        if self.path.startswith("/api/native/hw_mode"):
            ok = NATIVE_HID.apply_hardware_mode(
                body.get("modeId", 0),
                body.get("rainbow", True),
                body.get("primary", [0, 229, 255]),
                body.get("brightness", 1.0),
                body.get("speed", 0.5),
            )
            self._send_json({"ok": ok})
            return
        if self.path.startswith("/api/native/save_custom"):
            ok = NATIVE_HID.save_custom_per_key()
            self._send_json({"ok": ok})
            return
        self._send_json({"ok": False}, status=404)


class ThreadingHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True


if __name__ == "__main__":
    print(f"HIVE 75 HE RGB Studio running at http://localhost:{PORT}")
    print(f"Windows System Audio Meter: {'READY' if AUDIO_METER.ready else 'UNAVAILABLE'}")
    ThreadingHTTPServer(("127.0.0.1", PORT), StudioHandler).serve_forever()
