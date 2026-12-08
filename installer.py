import os
import shutil
import subprocess
import sys
import threading
import time
import tkinter as tk
from tkinter import filedialog, messagebox, ttk
import winreg

APP_NAME = "Hive 75 HE Studio"
EXE_NAME = "Hive75RGBStudio.exe"
DEFAULT_INSTALL_DIR = os.path.join(
    os.environ.get("LOCALAPPDATA", os.path.expanduser("~")),
    "Programs",
    "Hive75Studio",
)
SOURCE_DIR = getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(__file__)))


def create_shortcut(target_exe, lnk_path, working_dir, icon_path=""):
    icon_line = f'$s.IconLocation = "{icon_path}"; ' if icon_path else ""
    ps = (
        f'$ws = New-Object -ComObject WScript.Shell; '
        f'$s = $ws.CreateShortcut("{lnk_path}"); '
        f'$s.TargetPath = "{target_exe}"; '
        f'$s.WorkingDirectory = "{working_dir}"; '
        f'{icon_line}'
        f'$s.Description = "{APP_NAME}"; '
        f'$s.Save()'
    )
    subprocess.run(
        ["powershell", "-NoProfile", "-WindowStyle", "Hidden", "-Command", ps],
        creationflags=0x08000000,
        check=False,
    )


def register_uninstall(target_exe, install_dir):
    uninst_bat = os.path.join(install_dir, "Uninstall.bat")
    with open(uninst_bat, "w", encoding="utf-8") as f:
        f.write(
            "@echo off\n"
            f"taskkill /F /IM {EXE_NAME} >nul 2>&1\n"
            'reg delete "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" /v "Hive75Studio" /f >nul 2>&1\n'
            'reg delete "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" /v "Hive75RGBStudio" /f >nul 2>&1\n'
            'reg delete "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Hive75Studio" /f >nul 2>&1\n'
            f'del /f /q "%USERPROFILE%\\Desktop\\{APP_NAME}.lnk" >nul 2>&1\n'
            f'del /f /q "%APPDATA%\\Microsoft\\Windows\\Start Menu\\Programs\\{APP_NAME}.lnk" >nul 2>&1\n'
            f'rmdir /s /q "{install_dir}"\n'
        )
    key_path = r"Software\Microsoft\Windows\CurrentVersion\Uninstall\Hive75Studio"
    with winreg.CreateKey(winreg.HKEY_CURRENT_USER, key_path) as k:
        winreg.SetValueEx(k, "DisplayName", 0, winreg.REG_SZ, APP_NAME)
        winreg.SetValueEx(k, "Publisher", 0, winreg.REG_SZ, "Hive 75 HE Studio")
        winreg.SetValueEx(k, "DisplayVersion", 0, winreg.REG_SZ, "1.0.0")
        winreg.SetValueEx(k, "InstallLocation", 0, winreg.REG_SZ, install_dir)
        winreg.SetValueEx(k, "DisplayIcon", 0, winreg.REG_SZ, target_exe)
        winreg.SetValueEx(k, "UninstallString", 0, winreg.REG_SZ, f'"{uninst_bat}"')


class SetupWizard:
    def __init__(self):
        self.root = tk.Tk()
        self.root.title(f"{APP_NAME} Setup")
        self.root.geometry("540x390")
        self.root.resizable(False, False)
        self.root.configure(bg="#111214")

        ico = os.path.join(SOURCE_DIR, "app.ico")
        if os.path.exists(ico):
            try:
                self.root.iconbitmap(ico)
            except Exception:
                pass

        self.install_dir = tk.StringVar(value=DEFAULT_INSTALL_DIR)
        self.desktop_var = tk.BooleanVar(value=True)
        self.startmenu_var = tk.BooleanVar(value=True)
        self.startup_var = tk.BooleanVar(value=True)
        self.launch_var = tk.BooleanVar(value=True)

        self._build_chrome()
        self.show_step(0)

    def _build_chrome(self):
        # Top Header
        hdr = tk.Frame(self.root, bg="#17191d", height=64)
        hdr.pack(fill="x")
        hdr.pack_propagate(False)
        self.hdr_title = tk.Label(hdr, text="", font=("Segoe UI", 13, "bold"), fg="#eceef2", bg="#17191d")
        self.hdr_title.pack(anchor="w", padx=24, pady=(12, 0))
        self.hdr_sub = tk.Label(hdr, text="", font=("Segoe UI", 9), fg="#7c838f", bg="#17191d")
        self.hdr_sub.pack(anchor="w", padx=24)

        tk.Frame(self.root, bg="#262930", height=1).pack(fill="x")

        # Main Body Container
        self.body = tk.Frame(self.root, bg="#111214")
        self.body.pack(fill="both", expand=True, padx=24, pady=18)

        tk.Frame(self.root, bg="#262930", height=1).pack(fill="x")

        # Bottom Navigation Bar
        ftr = tk.Frame(self.root, bg="#17191d", height=54)
        ftr.pack(fill="x")
        ftr.pack_propagate(False)

        self.cancel_btn = tk.Button(
            ftr, text="Cancel", font=("Segoe UI", 9), bg="#1f2228", fg="#b4bac4",
            relief="flat", padx=14, pady=5, cursor="hand2", command=self.root.destroy
        )
        self.cancel_btn.pack(side="left", padx=20, pady=10)

        self.next_btn = tk.Button(
            ftr, text="Next >", font=("Segoe UI", 9, "bold"), bg="#f1f3f5", fg="#111214",
            relief="flat", padx=18, pady=5, cursor="hand2"
        )
        self.next_btn.pack(side="right", padx=20, pady=10)

        self.back_btn = tk.Button(
            ftr, text="< Back", font=("Segoe UI", 9), bg="#1f2228", fg="#eceef2",
            relief="flat", padx=14, pady=5, cursor="hand2"
        )
        self.back_btn.pack(side="right", pady=10)

    def _clear_body(self):
        for w in self.body.winfo_children():
            w.destroy()

    def show_step(self, step):
        self._clear_body()
        if step == 0:
            self.hdr_title.config(text=f"Welcome to {APP_NAME}")
            self.hdr_sub.config(text="Setup Wizard · Version 1.0.0")
            self.back_btn.pack_forget()
            self.cancel_btn.config(state="normal")
            self.next_btn.config(text="Next >", state="normal", command=lambda: self.show_step(1))

            tk.Label(
                self.body,
                text=(
                    f"This wizard will install {APP_NAME} on your computer.\n\n"
                    "Features included:\n"
                    "  • Auto-detection for Kreo Hive 75 HE, QMK/VIA & OpenRGB keyboards\n"
                    "  • 28+ RGB effects, 18 Audio visualizers & Screen Ambilight\n"
                    "  • Volume knob meter, 6-row PC HUD, Idle-Off & LED Mini-Games\n"
                    "  • Hall Effect Xbox 360 gamepad simulation (with ViGEmBus)\n"
                    "  • Runs silently in the Windows System Tray at startup"
                ),
                justify="left", font=("Segoe UI", 10), fg="#b4bac4", bg="#111214"
            ).pack(anchor="w", pady=6)

        elif step == 1:
            self.hdr_title.config(text="Destination & Options")
            self.hdr_sub.config(text="Choose where to install and startup behavior")
            self.back_btn.pack(side="right", pady=10)
            self.back_btn.config(state="normal", command=lambda: self.show_step(0))
            self.next_btn.config(text="Install", state="normal", command=lambda: self.show_step(2))

            tk.Label(self.body, text="Destination folder:", font=("Segoe UI", 9, "bold"), fg="#eceef2", bg="#111214").pack(anchor="w")
            path_row = tk.Frame(self.body, bg="#111214")
            path_row.pack(fill="x", pady=(4, 14))
            tk.Entry(
                path_row, textvariable=self.install_dir, font=("Consolas", 9),
                bg="#17191d", fg="#eceef2", insertbackground="#eceef2", relief="flat", bd=6
            ).pack(side="left", fill="x", expand=True)

            def browse():
                d = filedialog.askdirectory(initialdir=self.install_dir.get())
                if d:
                    self.install_dir.set(os.path.join(d, "Hive75Studio"))

            tk.Button(
                path_row, text="Browse...", font=("Segoe UI", 9), bg="#1f2228", fg="#eceef2",
                relief="flat", padx=10, pady=4, cursor="hand2", command=browse
            ).pack(side="right", padx=(8, 0))

            opts = tk.Frame(self.body, bg="#17191d", padx=14, pady=10)
            opts.pack(fill="x")
            for text, var in [
                ("Create Desktop shortcut", self.desktop_var),
                ("Create Start Menu shortcut", self.startmenu_var),
                ("Start automatically in background at Windows startup", self.startup_var),
            ]:
                tk.Checkbutton(
                    opts, text=text, variable=var, bg="#17191d", fg="#eceef2",
                    selectcolor="#111214", activebackground="#17191d", activeforeground="#eceef2",
                    font=("Segoe UI", 9), anchor="w"
                ).pack(fill="x", pady=3)

        elif step == 2:
            self.hdr_title.config(text="Installing...")
            self.hdr_sub.config(text="Please wait while files are copied to your PC")
            self.back_btn.config(state="disabled")
            self.next_btn.config(state="disabled")
            self.cancel_btn.config(state="disabled")

            self.prog_lbl = tk.Label(self.body, text="Preparing installation...", font=("Segoe UI", 10), fg="#b4bac4", bg="#111214")
            self.prog_lbl.pack(anchor="w", pady=(18, 8))
            self.prog = ttk.Progressbar(self.body, mode="determinate", maximum=100, length=480)
            self.prog.pack(fill="x")

            threading.Thread(target=self._do_install, daemon=True).start()

        elif step == 3:
            self.hdr_title.config(text="Installation Complete")
            self.hdr_sub.config(text=f"{APP_NAME} is ready")
            self.back_btn.pack_forget()
            self.cancel_btn.pack_forget()
            self.next_btn.config(text="Finish", state="normal", command=self._finish)

            tk.Label(
                self.body,
                text=(
                    f"{APP_NAME} has been installed to:\n{self.install_dir.get()}\n\n"
                    "Closing the Studio window minimizes it to the System Tray\n"
                    "so your RGB lighting and Volume/Idle features stay active."
                ),
                justify="left", font=("Segoe UI", 10), fg="#b4bac4", bg="#111214"
            ).pack(anchor="w", pady=(8, 16))

            tk.Checkbutton(
                self.body, text=f"Launch {APP_NAME} now", variable=self.launch_var,
                bg="#111214", fg="#eceef2", selectcolor="#17191d",
                activebackground="#111214", activeforeground="#eceef2",
                font=("Segoe UI", 10)
            ).pack(anchor="w")

    def _set_progress(self, pct, msg):
        self.root.after(0, lambda: (self.prog.configure(value=pct), self.prog_lbl.configure(text=msg)))

    def _do_install(self):
        try:
            inst_dir = self.install_dir.get().strip() or DEFAULT_INSTALL_DIR
            self._set_progress(15, "Stopping any running instance...")
            subprocess.run(["taskkill", "/F", "/IM", EXE_NAME], creationflags=0x08000000, check=False)
            time.sleep(0.3)

            self._set_progress(35, f"Copying {EXE_NAME}...")
            os.makedirs(inst_dir, exist_ok=True)
            src_exe = os.path.join(SOURCE_DIR, EXE_NAME)
            if not os.path.exists(src_exe):
                src_exe = os.path.join(os.path.dirname(os.path.abspath(__file__)), "dist", EXE_NAME)
            dst_exe = os.path.join(inst_dir, EXE_NAME)
            shutil.copy2(src_exe, dst_exe)

            src_ico = os.path.join(SOURCE_DIR, "app.ico")
            dst_ico = os.path.join(inst_dir, "app.ico")
            if os.path.exists(src_ico):
                shutil.copy2(src_ico, dst_ico)
            else:
                dst_ico = ""

            self._set_progress(65, "Creating shortcuts...")
            if self.desktop_var.get():
                create_shortcut(dst_exe, os.path.join(os.path.expanduser("~"), "Desktop", f"{APP_NAME}.lnk"), inst_dir, dst_ico)
            if self.startmenu_var.get():
                sm_dir = os.path.join(os.environ.get("APPDATA", ""), "Microsoft", "Windows", "Start Menu", "Programs")
                os.makedirs(sm_dir, exist_ok=True)
                create_shortcut(dst_exe, os.path.join(sm_dir, f"{APP_NAME}.lnk"), inst_dir, dst_ico)

            self._set_progress(85, "Configuring Windows startup & uninstaller...")
            run_key = r"Software\Microsoft\Windows\CurrentVersion\Run"
            with winreg.CreateKey(winreg.HKEY_CURRENT_USER, run_key) as rk:
                if self.startup_var.get():
                    winreg.SetValueEx(rk, "Hive75Studio", 0, winreg.REG_SZ, f'"{dst_exe}" --background')
                else:
                    try:
                        winreg.DeleteValue(rk, "Hive75Studio")
                    except FileNotFoundError:
                        pass

            register_uninstall(dst_exe, inst_dir)
            self._set_progress(100, "Done!")
            time.sleep(0.25)
            self.root.after(0, lambda: self.show_step(3))
        except Exception as e:
            self.root.after(0, lambda: (messagebox.showerror("Install Failed", str(e)), self.show_step(1)))

    def _finish(self):
        if self.launch_var.get():
            dst_exe = os.path.join(self.install_dir.get().strip() or DEFAULT_INSTALL_DIR, EXE_NAME)
            subprocess.Popen([dst_exe], cwd=os.path.dirname(dst_exe), close_fds=True)
        self.root.destroy()

    def run(self):
        self.root.mainloop()


if __name__ == "__main__":
    SetupWizard().run()
