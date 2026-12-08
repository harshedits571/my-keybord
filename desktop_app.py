import ctypes
import os
import socket
import sys
import threading
import urllib.request
import clr
import webview

clr.AddReference("System.Windows.Forms")
clr.AddReference("System.Drawing")
import System.Drawing as Drawing  # type: ignore
import System.Windows.Forms as WinForms  # type: ignore

import server

BASE_DIR = getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(__file__)))
PORT_FILE = os.path.join(server.DATA_DIR, "port.txt")


def find_free_port(preferred=8787):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        if s.connect_ex(("127.0.0.1", preferred)) != 0:
            return preferred
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def make_tray_icon():
    ico_path = os.path.join(BASE_DIR, "app.ico")
    if os.path.exists(ico_path):
        try:
            return Drawing.Icon(ico_path)
        except Exception:
            pass
    bmp = Drawing.Bitmap(32, 32)
    g = Drawing.Graphics.FromImage(bmp)
    g.Clear(Drawing.Color.FromArgb(255, 23, 25, 29))
    brush = Drawing.SolidBrush(Drawing.Color.FromArgb(255, 96, 165, 250))
    g.FillRectangle(brush, 5, 9, 22, 14)
    inner = Drawing.SolidBrush(Drawing.Color.FromArgb(255, 241, 243, 245))
    g.FillRectangle(inner, 8, 12, 16, 8)
    g.Dispose()
    return Drawing.Icon.FromHandle(bmp.GetHicon())


def check_single_instance():
    k32 = ctypes.windll.kernel32
    mutex = k32.CreateMutexW(None, False, "Hive75RGBStudio_SingleInstance_Mutex")
    if k32.GetLastError() == 183:  # ERROR_ALREADY_EXISTS
        try:
            if os.path.exists(PORT_FILE):
                p = open(PORT_FILE, "r", encoding="utf-8").read().strip()
                urllib.request.urlopen(f"http://127.0.0.1:{p}/api/show", timeout=1.5)
        except Exception:
            pass
        return None
    return mutex


def main():
    mutex = check_single_instance()
    if mutex is None:
        return

    os.makedirs(server.DATA_DIR, exist_ok=True)
    port = find_free_port(8787)
    with open(PORT_FILE, "w", encoding="utf-8") as f:
        f.write(str(port))

    threading.Thread(target=server.start_server, args=(port,), daemon=True).start()

    start_hidden = "--background" in sys.argv or "--tray" in sys.argv
    quitting = {"flag": False}
    tray_ref = {"icon": None}

    window = webview.create_window(
        "Hive 75 HE — Studio",
        f"http://127.0.0.1:{port}",
        width=1280,
        height=780,
        min_size=(960, 620),
        hidden=start_hidden,
    )

    def show_app(sender=None, args=None):
        window.show()
        window.restore()

    server.ON_SHOW_CALLBACK = show_app

    def on_closing():
        if quitting["flag"]:
            return True
        window.hide()
        if tray_ref["icon"] is not None:
            try:
                tray_ref["icon"].ShowBalloonTip(
                    1800,
                    "Hive 75 HE Studio",
                    "Running in background. Double-click tray icon to open.",
                    WinForms.ToolTipIcon.Info,
                )
            except Exception:
                pass
        return False

    window.events.closing += on_closing

    def run_tray():
        WinForms.Application.EnableVisualStyles()
        notify = WinForms.NotifyIcon()
        notify.Icon = make_tray_icon()
        notify.Text = "Hive 75 HE — Studio"
        notify.Visible = True

        menu = WinForms.ContextMenuStrip()
        show_item = WinForms.ToolStripMenuItem("Open Studio")
        exit_item = WinForms.ToolStripMenuItem("Exit")

        def exit_app(sender=None, args=None):
            quitting["flag"] = True
            try:
                server.GAMEPAD_EMU.configure(enabled=False)
                pkt = [0x1E, 0x00, 0x00, 0x00, 0x1E, 0x00, 0x00]
                server.HID_BRIDGE.send_and_read(6, pkt, expect_reply=False)
                server.HID_BRIDGE.close()
            except Exception:
                pass
            notify.Visible = False
            notify.Dispose()
            window.destroy()
            WinForms.Application.ExitThread()

        show_item.Click += show_app
        exit_item.Click += exit_app
        notify.DoubleClick += show_app
        menu.Items.Add(show_item)
        menu.Items.Add(exit_item)
        notify.ContextMenuStrip = menu
        tray_ref["icon"] = notify
        WinForms.Application.Run()

    threading.Thread(target=run_tray, daemon=True).start()
    webview.start(private_mode=False, storage_path=os.path.join(server.DATA_DIR, "webview"))


if __name__ == "__main__":
    main()
