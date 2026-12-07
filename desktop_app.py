import threading
import webview
from server import PORT, StudioHandler, ThreadingHTTPServer, NATIVE_HID, AUDIO_METER


def start_server():
    ThreadingHTTPServer(("127.0.0.1", PORT), StudioHandler).serve_forever()


if __name__ == "__main__":
    print(f"Starting HIVE 75 HE RGB Studio (Windows Native App) on http://127.0.0.1:{PORT}")
    print(f"Windows System Audio Meter: {'READY' if AUDIO_METER.ready else 'UNAVAILABLE'}")
    NATIVE_HID.connect()
    threading.Thread(target=start_server, daemon=True).start()
    webview.create_window(
        "HIVE 75 HE — RGB Studio",
        f"http://127.0.0.1:{PORT}",
        width=1280,
        height=820,
        min_size=(960, 660),
        background_color="#0f1115",
    )
    webview.start()
