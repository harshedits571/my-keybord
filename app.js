// Kreo Hive 75 HE (VID 0x28E9, PID 0x3201) — Real WebHID Protocol + 75% RGB Studio
const DEFAULT_REPORT_ID = 0x06;
const DEFAULT_REPORT_LEN = 63; // 64-byte Windows HID output report minus 1-byte reportId (0x06)

const CMD = {
  BEGIN_CONNECT: 0x10,
  END_CONNECT: 0x11,
  GET_DEVICE_INFO: 0x12,
  GET_DATA: 0x14,
  SET_DATA: 0x15,
  GET_LIGHT_MSG: 0x19,
  SET_LIGHT_MSG: 0x1a,
  TB_LIGHT_SETTING: 0x1d,
  CLOSE_TB_LIGHT: 0x1e,
  GET_LIGHT_RECT: 0x21,
  ANALOG_TEST: 0x36,
};

const HARDWARE_MODES = [
  { id: 0, name: "Wave" },
  { id: 1, name: "Cloud" },
  { id: 2, name: "Neon" },
  { id: 3, name: "Vortex" },
  { id: 4, name: "Flower" },
  { id: 5, name: "Fly" },
  { id: 6, name: "Traversal" },
  { id: 7, name: "Rain" },
  { id: 8, name: "Ray" },
  { id: 9, name: "Breath" },
  { id: 10, name: "Constant" },
  { id: 11, name: "Ripple" },
  { id: 12, name: "Laser" },
  { id: 13, name: "Point" },
  { id: 14, name: "Diffusion" },
  { id: 15, name: "Scan" },
  { id: 16, name: "Gradient" },
  { id: 17, name: "Custom" },
  { id: 18, name: "OFF" },
];

// Map key DOM code -> standard USB HID usage byte (for matching key_rect entries)
const HID_CODE_MAP = {
  Escape: 0x29, F1: 0x3a, F2: 0x3b, F3: 0x3c, F4: 0x3d, F5: 0x3e, F6: 0x3f,
  F7: 0x40, F8: 0x41, F9: 0x42, F10: 0x43, F11: 0x44, F12: 0x45, Delete: 0x4c,
  Backquote: 0x35, Digit1: 0x1e, Digit2: 0x1f, Digit3: 0x20, Digit4: 0x21,
  Digit5: 0x22, Digit6: 0x23, Digit7: 0x24, Digit8: 0x25, Digit9: 0x26,
  Digit0: 0x27, Minus: 0x2d, Equal: 0x2e, Backspace: 0x2a, Home: 0x4a,
  Tab: 0x2b, KeyQ: 0x14, KeyW: 0x1a, KeyE: 0x08, KeyR: 0x15, KeyT: 0x17,
  KeyY: 0x1c, KeyU: 0x18, KeyI: 0x0c, KeyO: 0x12, KeyP: 0x13, BracketLeft: 0x2f,
  BracketRight: 0x30, Backslash: 0x31, PageUp: 0x4b,
  CapsLock: 0x39, KeyA: 0x04, KeyS: 0x16, KeyD: 0x07, KeyF: 0x09, KeyG: 0x0a,
  KeyH: 0x0b, KeyJ: 0x0d, KeyK: 0x0e, KeyL: 0x0f, Semicolon: 0x33, Quote: 0x34,
  Enter: 0x28, PageDown: 0x4e,
  ShiftLeft: 0xe1, KeyZ: 0x1d, KeyX: 0x1b, KeyC: 0x06, KeyV: 0x19, KeyB: 0x05,
  KeyN: 0x11, KeyM: 0x10, Comma: 0x36, Period: 0x37, Slash: 0x38, ShiftRight: 0xe5,
  ArrowUp: 0x52, End: 0x4d,
  ControlLeft: 0xe0, MetaLeft: 0xe3, AltLeft: 0xe2, Space: 0x2c,
  AltRight: 0xe6, ControlRight: 0xe4, ArrowLeft: 0x50, ArrowDown: 0x51, ArrowRight: 0x4f,
};

const LAYOUT_ROWS = [
  [
    { id: "Escape", label: "ESC", w: 4, led: 0 }, { gap: 2 },
    { id: "F1", label: "F1", w: 4, led: 1 }, { id: "F2", label: "F2", w: 4, led: 2 },
    { id: "F3", label: "F3", w: 4, led: 3 }, { id: "F4", label: "F4", w: 4, led: 4 }, { gap: 2 },
    { id: "F5", label: "F5", w: 4, led: 5 }, { id: "F6", label: "F6", w: 4, led: 6 },
    { id: "F7", label: "F7", w: 4, led: 7 }, { id: "F8", label: "F8", w: 4, led: 8 }, { gap: 2 },
    { id: "F9", label: "F9", w: 4, led: 9 }, { id: "F10", label: "F10", w: 4, led: 10 },
    { id: "F11", label: "F11", w: 4, led: 11 }, { id: "F12", label: "F12", w: 4, led: 12 }, { gap: 2 },
    { id: "PrintScreen", label: "PRT", w: 4, led: 13 },
  ],
  [
    { id: "Backquote", label: "`", w: 4, led: 15 }, { id: "Digit1", label: "1", w: 4, led: 16 },
    { id: "Digit2", label: "2", w: 4, led: 17 }, { id: "Digit3", label: "3", w: 4, led: 18 },
    { id: "Digit4", label: "4", w: 4, led: 19 }, { id: "Digit5", label: "5", w: 4, led: 20 },
    { id: "Digit6", label: "6", w: 4, led: 21 }, { id: "Digit7", label: "7", w: 4, led: 22 },
    { id: "Digit8", label: "8", w: 4, led: 23 }, { id: "Digit9", label: "9", w: 4, led: 24 },
    { id: "Digit0", label: "0", w: 4, led: 25 }, { id: "Minus", label: "-", w: 4, led: 26 },
    { id: "Equal", label: "=", w: 4, led: 27 }, { id: "Backspace", label: "BKSP", w: 8, led: 28 },
    { id: "Home", label: "HOME", w: 4, led: 29 },
  ],
  [
    { id: "Tab", label: "TAB", w: 6, led: 30 }, { id: "KeyQ", label: "Q", w: 4, led: 31 },
    { id: "KeyW", label: "W", w: 4, led: 32 }, { id: "KeyE", label: "E", w: 4, led: 33 },
    { id: "KeyR", label: "R", w: 4, led: 34 }, { id: "KeyT", label: "T", w: 4, led: 35 },
    { id: "KeyY", label: "Y", w: 4, led: 36 }, { id: "KeyU", label: "U", w: 4, led: 37 },
    { id: "KeyI", label: "I", w: 4, led: 38 }, { id: "KeyO", label: "O", w: 4, led: 39 },
    { id: "KeyP", label: "P", w: 4, led: 40 }, { id: "BracketLeft", label: "[", w: 4, led: 41 },
    { id: "BracketRight", label: "]", w: 4, led: 42 }, { id: "Backslash", label: "\\", w: 6, led: 43 },
    { id: "Delete", label: "DEL", w: 4, led: 44 },
  ],
  [
    { id: "CapsLock", label: "CAPS", w: 7, led: 45 }, { id: "KeyA", label: "A", w: 4, led: 46 },
    { id: "KeyS", label: "S", w: 4, led: 47 }, { id: "KeyD", label: "D", w: 4, led: 48 },
    { id: "KeyF", label: "F", w: 4, led: 49 }, { id: "KeyG", label: "G", w: 4, led: 50 },
    { id: "KeyH", label: "H", w: 4, led: 51 }, { id: "KeyJ", label: "J", w: 4, led: 52 },
    { id: "KeyK", label: "K", w: 4, led: 53 }, { id: "KeyL", label: "L", w: 4, led: 54 },
    { id: "Semicolon", label: ";", w: 4, led: 55 }, { id: "Quote", label: "'", w: 4, led: 56 },
    { id: "Enter", label: "ENTER", w: 9, led: 58 }, { id: "PageUp", label: "PGUP", w: 4, led: 59 },
  ],
  [
    { id: "ShiftLeft", label: "SHIFT", w: 9, led: 60 }, { id: "KeyZ", label: "Z", w: 4, led: 62 },
    { id: "KeyX", label: "X", w: 4, led: 63 }, { id: "KeyC", label: "C", w: 4, led: 64 },
    { id: "KeyV", label: "V", w: 4, led: 65 }, { id: "KeyB", label: "B", w: 4, led: 66 },
    { id: "KeyN", label: "N", w: 4, led: 67 }, { id: "KeyM", label: "M", w: 4, led: 68 },
    { id: "Comma", label: ",", w: 4, led: 69 }, { id: "Period", label: ".", w: 4, led: 70 },
    { id: "Slash", label: "/", w: 4, led: 71 }, { id: "ShiftRight", label: "SHIFT", w: 7, led: 72 },
    { id: "ArrowUp", label: "↑", w: 4, led: 73 }, { id: "PageDown", label: "PGDN", w: 4, led: 74 },
  ],
  [
    { id: "ControlLeft", label: "CTRL", w: 5, led: 75 }, { id: "MetaLeft", label: "WIN", w: 5, led: 76 },
    { id: "AltLeft", label: "ALT", w: 5, led: 77 }, { id: "Space", label: "SPACE", w: 25, led: 81 },
    { id: "AltRight", label: "ALT", w: 4, led: 84 }, { id: "Fn", label: "FN", w: 4, led: 85 },
    { id: "ControlRight", label: "CTRL", w: 4, led: 86 }, { id: "ArrowLeft", label: "←", w: 4, led: 87 },
    { id: "ArrowDown", label: "↓", w: 4, led: 88 }, { id: "ArrowRight", label: "→", w: 4, led: 89 },
  ],
];

const state = {
  mode: "wave",
  primary: [0, 229, 255],
  secondary: [255, 87, 34],
  brightness: 1.0,
  speed: 0.5,
  sensitivity: 1.0,
  keys: [],
  customColors: {},
  ripples: [],
  keyFlashes: {}, // key.id -> timestamp
  reactiveHues: {}, // key.id -> hue
  twinkles: {},   // key.id -> { start, dur, hue }
  chaosCells: {}, // key.id -> { r, g, b, nextMs }
  matrixDrops: Array.from({ length: 16 }, (_, i) => ({ x: i / 15, y: Math.random(), speed: 0.4 + Math.random() * 0.8 })),
  autoDj: false,
  lastDjSwitch: 0,
  audioPeak: 60,
  painting: false,
  hidDevice: null,
  reportId: DEFAULT_REPORT_ID,
  reportLen: DEFAULT_REPORT_LEN,
  lightData: new Uint8Array(64),
  keyRect: null, // raw bytes from GET_LIGHT_RECT (3 bytes per key)
  keyToRectOffset: {}, // key.id -> byte offset in customLightData
  rectSize: 384, // fallback 128 * 3 bytes if GET_LIGHT_RECT unavailable
  hidQueue: Promise.resolve(),
  streamingBusy: false,
  lastStreamTime: 0,
  screenVideo: null,
  screenCanvas: null,
  screenCtx: null,
  directScreenPixels: null,
  directAudioPeak: 0,
  directAudioPeakMax: 0.25,
  directAudioTarget: 0,
  directAudioHistory: new Array(16).fill(0),
  directAudioShiftAcc: 0,
  directPollBusy: false,
  apiBase: (location.hostname === "localhost" || location.hostname === "127.0.0.1") ? "" : "http://127.0.0.1:8787",
  hasLocalServer: true,
  nativeMode: false,
  audioAnalyser: null,
  audioData: null,
  analogActive: false,
  analogDeadzone: 0.1,
  analogMaxMm: 3.6,
  keyStepMarker: 0.01,
  keyMaxMarker: 400,
  analogTravel: { KeyW: 0, KeyA: 0, KeyS: 0, KeyD: 0, KeyQ: 0, KeyE: 0, ShiftLeft: 0, Space: 0 },
  digitalHeld: {},
};

const els = {
  keyboardGrid: document.getElementById("keyboardGrid"),
  connectBtn: document.getElementById("connectBtn"),
  statusDot: document.getElementById("statusDot"),
  hidBadge: document.getElementById("hidBadge"),
  hidLog: document.getElementById("hidLog"),
  liveStreamToggle: document.getElementById("liveStreamToggle"),
  hwModeSelect: document.getElementById("hwModeSelect"),
  hwRainbowToggle: document.getElementById("hwRainbowToggle"),
  applyHwBtn: document.getElementById("applyHwBtn"),
  saveCustomHwBtn: document.getElementById("saveCustomHwBtn"),
  primaryColor: document.getElementById("primaryColor"),
  secondaryColor: document.getElementById("secondaryColor"),
  primaryHex: document.getElementById("primaryHex"),
  secondaryHex: document.getElementById("secondaryHex"),
  brightnessSlider: document.getElementById("brightnessSlider"),
  speedSlider: document.getElementById("speedSlider"),
  sensitivitySlider: document.getElementById("sensitivitySlider"),
  brightnessVal: document.getElementById("brightnessVal"),
  speedVal: document.getElementById("speedVal"),
  sensitivityVal: document.getElementById("sensitivityVal"),
  paintTools: document.getElementById("paintTools"),
  syncTools: document.getElementById("syncTools"),
  startSyncBtn: document.getElementById("startSyncBtn"),
  syncHint: document.getElementById("syncHint"),
};

function logHid(msg, level = "") {
  const line = document.createElement("div");
  line.className = `log-line ${level}`;
  const ts = new Date().toLocaleTimeString();
  line.textContent = `[${ts}] ${msg}`;
  els.hidLog.appendChild(line);
  els.hidLog.scrollTop = els.hidLog.scrollHeight;
  while (els.hidLog.children.length > 80) {
    els.hidLog.removeChild(els.hidLog.firstChild);
  }
}

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function hslToRgb(h, s, l) {
  h = ((h % 1) + 1) % 1;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2rgb = (t) => {
    t = ((t % 1) + 1) % 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [
    Math.round(hue2rgb(h + 1 / 3) * 255),
    Math.round(hue2rgb(h) * 255),
    Math.round(hue2rgb(h - 1 / 3) * 255),
  ];
}

// Build a Kreo / HIVE 75 HE HID packet (63 bytes for reportId 0x06) with 16-bit LE checksum at bytes 4..5
function buildPacket(cmd, payload = [], offset = 0) {
  const pkt = new Uint8Array(state.reportLen);
  const maxPayload = state.reportLen - 7;
  const len = Math.min(payload.length, maxPayload);
  pkt[0] = cmd & 0xff;
  pkt[1] = offset & 0xff;
  pkt[2] = (offset >> 8) & 0xff;
  pkt[3] = len & 0xff;
  pkt[4] = 0x00;
  pkt[5] = 0x00;
  pkt[6] = 0x00;
  for (let i = 0; i < len; i++) {
    pkt[7 + i] = payload[i] & 0xff;
  }
  let sum = 0;
  for (let i = 0; i < 7 + len; i++) {
    sum += pkt[i];
  }
  pkt[4] = sum & 0xff;
  pkt[5] = (sum >> 8) & 0xff;
  return pkt;
}

function sendPacketAndWait(pkt, timeoutMs = 1500) {
  state.hidQueue = state.hidQueue.then(async () => {
    const dev = state.hidDevice;
    if (!dev?.opened) throw new Error("Keyboard not connected");

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        dev.removeEventListener("inputreport", onInput);
        reject(new Error(`HID timeout on cmd 0x${pkt[0].toString(16)}`));
      }, timeoutMs);

      function onInput(ev) {
        if (ev.reportId !== state.reportId && ev.reportId !== 0) return;
        const arr = new Uint8Array(ev.data.buffer);
        if (arr[0] === pkt[0] && arr[1] === pkt[1]) {
          clearTimeout(timer);
          dev.removeEventListener("inputreport", onInput);
          resolve(arr);
        }
      }

      dev.addEventListener("inputreport", onInput);
      dev.sendReport(state.reportId, pkt).catch((err) => {
        clearTimeout(timer);
        dev.removeEventListener("inputreport", onInput);
        reject(err);
      });
    });
  });
  return state.hidQueue;
}

async function readBlock(cmd, totalBytes) {
  const out = new Uint8Array(totalBytes);
  const maxPayload = state.reportLen - 7;
  const chunks = Math.ceil(totalBytes / maxPayload);
  for (let c = 0; c < chunks; c++) {
    const offset = c * maxPayload;
    const len = Math.min(maxPayload, totalBytes - offset);
    const pkt = new Uint8Array(state.reportLen);
    pkt[0] = cmd;
    pkt[1] = offset & 0xff;
    pkt[2] = (offset >> 8) & 0xff;
    pkt[3] = len & 0xff;
    let sum = pkt[0] + pkt[1] + pkt[2] + pkt[3];
    pkt[4] = sum & 0xff;
    pkt[5] = (sum >> 8) & 0xff;
    const resp = await sendPacketAndWait(pkt);
    for (let i = 0; i < len; i++) {
      out[offset + i] = resp[7 + i];
    }
  }
  return out;
}

async function writeBlock(cmd, dataBytes) {
  const maxPayload = state.reportLen - 7;
  const chunks = Math.ceil(dataBytes.length / maxPayload);
  for (let c = 0; c < chunks; c++) {
    const offset = c * maxPayload;
    const slice = dataBytes.slice(offset, offset + maxPayload);
    const pkt = buildPacket(cmd, slice, offset);
    await sendPacketAndWait(pkt);
  }
}

function mapKeyRectOffsets(rectBytes) {
  state.keyToRectOffset = {};
  for (const key of state.keys) {
    state.keyToRectOffset[key.id] = key.led * 3;
  }
  logHid(`Mapped ${state.keys.length} keys using HIVE 75 HE LED matrix (0..89, ${state.rectSize} bytes).`, "ok");
}

function buildLiveRgbBuffer() {
  const buf = new Uint8Array(Math.max(state.rectSize, 270));
  for (let i = 0; i < state.keys.length; i++) {
    const key = state.keys[i];
    const off = state.keyToRectOffset[key.id] ?? key.led * 3;
    if (off + 2 < buf.length) {
      buf[off] = key.rgb[0];
      buf[off + 1] = key.rgb[1];
      buf[off + 2] = key.rgb[2];
    }
  }
  return buf;
}

async function syncNativeState() {
  if (!state.nativeMode) return;
  try {
    await fetch(`${state.apiBase}/api/native/state`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        streaming: els.liveStreamToggle.checked,
        mode: state.mode,
        primary: state.primary,
        secondary: state.secondary,
        brightness: state.brightness,
        speed: state.speed,
        sensitivity: state.sensitivity,
        autoDj: state.autoDj,
        customColors: state.customColors,
      }),
    });
  } catch {}
}

async function applyHardwareMode() {
  if (state.nativeMode) {
    const modeId = Number(els.hwModeSelect.value);
    await fetch(`${state.apiBase}/api/native/hw_mode`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        modeId,
        rainbow: els.hwRainbowToggle.checked,
        primary: state.primary,
        brightness: state.brightness,
        speed: state.speed,
      }),
    });
    logHid(`Applied hardware mode "${HARDWARE_MODES[modeId]?.name}" (Native Windows).`, "ok");
    return;
  }
  if (!state.hidDevice?.opened) return logHid("Connect the keyboard first.", "warn");
  try {
    const modeId = Number(els.hwModeSelect.value);
    const bright = Math.round(state.brightness * 4); // 0..4
    const speedRaw = Math.round(state.speed * 4); // 0..4
    const speedHw = 4 - speedRaw; // inverted in Hive 75 HE firmware: {0:4, 1:3, 2:2, 3:1, 4:0}

    const ld = new Uint8Array(state.lightData);
    ld[1] = modeId;
    ld[2] = bright;
    ld[3] = speedHw;
    ld[5] = els.hwRainbowToggle.checked ? 1 : 0;
    ld[6] = state.primary[0];
    ld[7] = state.primary[1];
    ld[8] = state.primary[2];

    state.lightData = ld;
    await writeBlock(CMD.SET_DATA, ld);
    logHid(`Applied hardware mode "${HARDWARE_MODES[modeId]?.name}" (Brightness ${bright}/4, Speed ${speedRaw}/4).`, "ok");
  } catch (err) {
    logHid(`Failed to apply hardware mode: ${err.message}`, "warn");
  }
}

async function saveCustomPerKeyToKeyboard() {
  if (state.nativeMode) {
    await syncNativeState();
    await fetch(`${state.apiBase}/api/native/save_custom`, { method: "POST" });
    logHid("Saved per-key custom colors to keyboard memory (Native Windows)!", "ok");
    return;
  }
  if (!state.hidDevice?.opened) return logHid("Connect the keyboard first.", "warn");
  try {
    els.hwModeSelect.value = "17"; // Custom mode
    const ld = new Uint8Array(state.lightData);
    ld[1] = 17;
    ld[2] = Math.round(state.brightness * 4);
    state.lightData = ld;
    await writeBlock(CMD.SET_DATA, ld);

    const rgbBuf = buildLiveRgbBuffer();
    await writeBlock(CMD.SET_LIGHT_MSG, rgbBuf);
    logHid("Saved per-key custom colors to keyboard memory!", "ok");
  } catch (err) {
    logHid(`Failed to save custom colors: ${err.message}`, "warn");
  }
}

async function streamLiveFrame() {
  if (!state.hidDevice?.opened || state.streamingBusy) return;
  state.streamingBusy = true;
  try {
    const rgbBuf = buildLiveRgbBuffer();
    await writeBlock(CMD.TB_LIGHT_SETTING, rgbBuf);
  } catch (err) {
    els.liveStreamToggle.checked = false;
    logHid(`Live stream stopped: ${err.message}`, "warn");
  } finally {
    state.streamingBusy = false;
  }
}

async function openPairedDevice(dev) {
  if (!dev) return;
  if (!dev.opened) await dev.open();
  state.hidDevice = dev;

  const outCol = dev.collections.find((c) => c.outputReports && c.outputReports.length > 0);
  if (outCol) {
    const rep = outCol.outputReports[0];
    const byteLen = rep.items.reduce((acc, it) => acc + Math.ceil((it.reportSize * it.reportCount) / 8), 0);
    state.reportId = rep.reportId ?? DEFAULT_REPORT_ID;
    if (byteLen >= 32 && byteLen <= 64) state.reportLen = byteLen;
  }

  els.statusDot.classList.add("connected");
  els.hidBadge.textContent = "Connected";
  els.hidBadge.classList.add("ok");
  els.connectBtn.textContent = "Connected: HIVE 75 HE";
  logHid(`Connected to ${dev.productName || "HIVE 75 HE"} (reportId=0x${state.reportId.toString(16).padStart(2, "0")}, len=${state.reportLen}).`, "ok");

  try {
    const ld = await readBlock(CMD.GET_DATA, 64);
    state.lightData = ld;
    els.hwModeSelect.value = String(ld[1] ?? 0);
    els.hwRainbowToggle.checked = ld[5] === 1;
    logHid(`Synced keyboard state: mode=${ld[1]}, brightness=${ld[2]}/4, RGB=(${ld[6]},${ld[7]},${ld[8]}).`, "ok");

    const devInfo = await readBlock(CMD.GET_DEVICE_INFO, 64);
    const rectSize = (devInfo[4] * 3) || 384;
    if (rectSize >= 60 && rectSize <= 768) state.rectSize = rectSize;
    const stepM = devInfo[16];
    const maxM = devInfo[17] | (devInfo[18] << 8);
    if (stepM > 0) state.keyStepMarker = stepM;
    if (maxM > 0) state.keyMaxMarker = maxM;

    const rect = await readBlock(CMD.GET_LIGHT_RECT, state.rectSize);
    state.keyRect = rect;
    mapKeyRectOffsets(rect);
  } catch (initErr) {
    logHid(`Read init warning (using default 384-byte LED map): ${initErr.message}`, "warn");
    mapKeyRectOffsets(new Uint8Array(state.rectSize));
  }
}

async function autoReconnect() {
  try {
    const res = await fetch(`${state.apiBase}/api/native/status`);
    if (res.ok) {
      const st = await res.json();
      if (st.native && st.connected) {
        state.nativeMode = true;
        els.statusDot.classList.add("connected");
        els.hidBadge.textContent = "Connected (Native)";
        els.hidBadge.classList.add("ok");
        els.connectBtn.textContent = "Connected: HIVE 75 HE (Native)";
        logHid("Connected to HIVE 75 HE via Native Windows HID (runs in background when minimized!).", "ok");
        return;
      }
    }
  } catch {}
  if (!("hid" in navigator)) return;
  try {
    const devices = await navigator.hid.getDevices();
    const dev = devices.find((d) =>
      d.vendorId === 0x28e9 && d.productId === 0x3201 &&
      d.collections.some((c) => c.usagePage === 0xff87 && c.usage === 0x0020)
    ) || devices.find((d) => d.vendorId === 0x28e9 && d.productId === 0x3201);
    if (dev) {
      logHid("Auto-reconnecting to previously paired HIVE 75 HE...", "ok");
      await openPairedDevice(dev);
    }
  } catch (err) {
    logHid(`Auto-reconnect skipped: ${err.message}`, "warn");
  }
}

async function connectKeyboard() {
  if (!("hid" in navigator)) {
    logHid("WebHID is not supported in this browser. Use Google Chrome or Microsoft Edge.", "warn");
    return;
  }
  try {
    const devices = await navigator.hid.requestDevice({
      filters: [
        { vendorId: 0x28e9, productId: 0x3201, usagePage: 0xff87, usage: 0x0020 },
        { vendorId: 0x28e9, productId: 0x3201 },
      ],
    });
    if (!devices.length) return logHid("No device selected.", "warn");

    const dev = devices.find((d) =>
      d.collections.some((c) => c.usagePage === 0xff87 && c.usage === 0x0020)
    ) || devices[0];

    await openPairedDevice(dev);
  } catch (err) {
    logHid(`Connection error: ${err.message}`, "warn");
  }
}

function buildKeyboard() {
  els.keyboardGrid.innerHTML = "";
  state.keys = [];
  LAYOUT_ROWS.forEach((row, rIdx) => {
    let colCursor = 1;
    row.forEach((item) => {
      if (item.gap) { colCursor += item.gap; return; }
      const keyEl = document.createElement("div");
      keyEl.className = "keycap";
      keyEl.textContent = item.label;
      keyEl.style.gridRow = `${rIdx + 1}`;
      keyEl.style.gridColumn = `${colCursor} / span ${item.w}`;

      const keyObj = {
        id: item.id,
        led: item.led,
        row: rIdx,
        x: (colCursor + item.w / 2 - 1) / 64,
        y: rIdx / 5,
        el: keyEl,
        rgb: [0, 0, 0],
      };

      const paintKey = () => {
        if (state.mode === "custom") state.customColors[keyObj.id] = [...state.primary];
        else if (state.mode === "ripple") state.ripples.push({ x: keyObj.x, y: keyObj.y, t: performance.now() });
        else if (state.mode === "flash" || state.mode === "reactive_rainbow") {
          state.keyFlashes[keyObj.id] = performance.now();
          state.reactiveHues[keyObj.id] = Math.random();
        }
      };

      keyEl.addEventListener("mousedown", () => { state.painting = true; paintKey(); });
      keyEl.addEventListener("mouseenter", () => { if (state.painting && state.mode === "custom") paintKey(); });

      els.keyboardGrid.appendChild(keyEl);
      state.keys.push(keyObj);
      colCursor += item.w;
    });
  });
  window.addEventListener("mouseup", () => { state.painting = false; });
}

function computeKeyColor(key, nowSec) {
  const speed = 0.25 + state.speed * 2.2;
  let r = 0, g = 0, b = 0;

  switch (state.mode) {
    case "static":
      [r, g, b] = state.primary;
      break;
    case "wave":
      [r, g, b] = hslToRgb(key.x * 0.85 + key.y * 0.15 - nowSec * speed * 0.25, 1, 0.5);
      break;
    case "spectrum":
      [r, g, b] = hslToRgb(nowSec * speed * 0.18, 1, 0.5);
      break;
    case "breathing": {
      const pulse = 0.5 - 0.5 * Math.cos(nowSec * speed * 2.4);
      [r, g, b] = state.primary.map((c) => Math.round(c * pulse));
      break;
    }
    case "custom":
      [r, g, b] = state.customColors[key.id] || [20, 24, 32];
      break;
    case "ripple": {
      [r, g, b] = state.secondary.map((c) => Math.round(c * 0.15));
      const nowMs = nowSec * 1000;
      for (const rip of state.ripples) {
        const age = (nowMs - rip.t) / 1000;
        const radius = age * (0.6 + state.speed * 1.4);
        const dist = Math.hypot(key.x - rip.x, (key.y - rip.y) * 0.45);
        const ring = Math.max(0, 1 - Math.abs(dist - radius) * 7) * Math.max(0, 1 - age * 0.9);
        r = Math.min(255, r + Math.round(state.primary[0] * ring));
        g = Math.min(255, g + Math.round(state.primary[1] * ring));
        b = Math.min(255, b + Math.round(state.primary[2] * ring));
      }
      break;
    }
    case "fire": {
      const flicker = 0.55 + 0.45 * Math.sin(nowSec * speed * 7 + key.x * 19 + key.row * 3.1)
        * Math.cos(nowSec * speed * 4.3 + key.x * 11);
      const heat = Math.max(0, Math.min(1, (key.y * 0.9 + 0.25) * flicker));
      r = Math.round(255 * Math.min(1, heat * 1.6));
      g = Math.round(140 * Math.pow(heat, 1.8));
      b = Math.round(20 * Math.pow(heat, 3));
      break;
    }
    case "matrix": {
      const colIdx = Math.min(15, Math.floor(key.x * 16));
      const drop = state.matrixDrops[colIdx];
      let dist = drop.y - key.y;
      if (dist < 0) dist += 1.2;
      const tail = dist < 0.55 ? Math.pow(1 - dist / 0.55, 2.2) : 0;
      const headBoost = dist < 0.09 ? 1 : 0;
      r = Math.round(state.primary[0] * tail + (255 - state.primary[0]) * headBoost * 0.6);
      g = Math.round(state.primary[1] * tail + (255 - state.primary[1]) * headBoost * 0.6);
      b = Math.round(state.primary[2] * tail + (255 - state.primary[2]) * headBoost * 0.6);
      break;
    }
    case "twinkle": {
      const tw = state.twinkles[key.id];
      if (tw) {
        const p = (nowSec * 1000 - tw.start) / tw.dur;
        if (p >= 0 && p <= 1) {
          const intensity = Math.sin(p * Math.PI);
          const [tr, tg, tb] = hslToRgb(tw.hue, 0.85, 0.55);
          r = Math.round(tr * intensity);
          g = Math.round(tg * intensity);
          b = Math.round(tb * intensity);
        }
      }
      break;
    }
    case "aurora": {
      const w1 = Math.sin(key.x * 5 + nowSec * speed * 1.2);
      const w2 = Math.cos(key.y * 4 - nowSec * speed * 0.9 + key.x * 3);
      const mix = (w1 + w2 + 2) / 4;
      r = Math.round(state.primary[0] * mix + state.secondary[0] * (1 - mix));
      g = Math.round(state.primary[1] * mix + state.secondary[1] * (1 - mix));
      b = Math.round(state.primary[2] * mix + state.secondary[2] * (1 - mix));
      break;
    }
    case "scanner": {
      const pos = 0.5 + 0.5 * Math.sin(nowSec * speed * 2.2);
      const glow = Math.max(0, 1 - Math.abs(key.x - pos) * 6.5);
      r = Math.round(state.secondary[0] * 0.15 + state.primary[0] * glow);
      g = Math.round(state.secondary[1] * 0.15 + state.primary[1] * glow);
      b = Math.round(state.secondary[2] * 0.15 + state.primary[2] * glow);
      break;
    }
    case "flash": {
      const base = state.secondary.map((c) => Math.round(c * 0.18));
      const t = state.keyFlashes[key.id];
      const decay = t ? Math.max(0, 1 - (nowSec * 1000 - t) / (700 / (0.4 + state.speed))) : 0;
      r = Math.min(255, base[0] + Math.round(state.primary[0] * decay));
      g = Math.min(255, base[1] + Math.round(state.primary[1] * decay));
      b = Math.min(255, base[2] + Math.round(state.primary[2] * decay));
      break;
    }
    case "reactive_rainbow": {
      const t = state.keyFlashes[key.id];
      const decay = t ? Math.max(0, 1 - (nowSec * 1000 - t) / (900 / (0.4 + state.speed))) : 0;
      const [hr, hg, hb] = hslToRgb(state.reactiveHues[key.id] ?? key.x, 1, 0.55);
      r = Math.round(hr * decay);
      g = Math.round(hg * decay);
      b = Math.round(hb * decay);
      break;
    }
    case "chaos": {
      const cell = state.chaosCells[key.id];
      if (cell) { r = cell.r; g = cell.g; b = cell.b; }
      break;
    }
    case "disco": {
      const beat = Math.floor(nowSec * (2 + state.speed * 6));
      const zone = (Math.floor(key.x * 5) + key.row + beat) % 6;
      [r, g, b] = hslToRgb((zone * 0.17 + beat * 0.11) % 1, 1, 0.52);
      break;
    }
    case "cyberpunk": {
      const wave = Math.sin(key.x * 8 - nowSec * speed * 2.5 + key.y * 2);
      const glitch = Math.sin(nowSec * 37 + key.x * 53 + key.row * 17) > 0.94;
      if (glitch) { r = 255; g = 240; b = 60; }
      else {
        const m = (wave + 1) / 2;
        r = Math.round(255 * m + 0 * (1 - m));
        g = Math.round(20 * m + 235 * (1 - m));
        b = Math.round(160 * m + 255 * (1 - m));
      }
      break;
    }
    case "lava": {
      const blob = Math.sin(key.x * 4.5 + nowSec * speed * 0.7)
        + Math.cos(key.y * 4.2 - nowSec * speed * 0.6)
        + Math.sin((key.x + key.y) * 3.5 + nowSec * speed * 0.4);
      const t = (blob + 3) / 6;
      [r, g, b] = hslToRgb((t * 0.5 + nowSec * 0.03) % 1, 0.95, 0.48);
      break;
    }
    case "sunset": {
      const t = 0.5 + 0.5 * Math.sin(key.x * 3.2 + key.y * 1.4 - nowSec * speed * 0.9);
      // Warm gold -> coral -> magenta -> deep violet
      const hue = (0.04 + t * 0.78) % 1;
      [r, g, b] = hslToRgb(hue > 0.16 && hue < 0.72 ? (hue < 0.44 ? 0.95 : 0.78) : hue, 0.96, 0.5);
      break;
    }
    case "ocean": {
      const w = 0.5 + 0.5 * Math.sin(key.x * 5.2 - nowSec * speed * 1.3 + Math.cos(key.y * 3 + nowSec * 0.8));
      const foam = Math.pow(w, 3);
      r = Math.round(10 + 20 * w + 210 * foam);
      g = Math.round(55 + 165 * w + 35 * foam);
      b = Math.round(145 + 100 * w);
      break;
    }
    case "neon_dual": {
      const p1 = (nowSec * speed * 0.55) % 1.2 - 0.1;
      const p2 = 1 - p1;
      const d1 = Math.max(0, 1 - Math.abs(key.x - p1) * 5.5);
      const d2 = Math.max(0, 1 - Math.abs(key.x - p2) * 5.5);
      r = Math.min(255, Math.round(state.primary[0] * d1 + state.secondary[0] * d2 + 12));
      g = Math.min(255, Math.round(state.primary[1] * d1 + state.secondary[1] * d2 + 14));
      b = Math.min(255, Math.round(state.primary[2] * d1 + state.secondary[2] * d2 + 22));
      break;
    }
    case "meteor": {
      const streak = ((key.x * 0.75 + key.y * 0.45 - nowSec * speed * 0.65) % 1 + 1) % 1;
      const tail = streak < 0.28 ? Math.pow(1 - streak / 0.28, 2.4) : 0;
      const [mr, mg, mb] = hslToRgb((nowSec * 0.08 + key.y * 0.15) % 1, 0.9, 0.6);
      r = Math.min(255, Math.round(mr * tail + (streak < 0.04 ? 255 : 0)));
      g = Math.min(255, Math.round(mg * tail + (streak < 0.04 ? 255 : 0)));
      b = Math.min(255, Math.round(mb * tail + (streak < 0.04 ? 255 : 0)));
      break;
    }
    case "helix": {
      const y1 = 0.5 + 0.42 * Math.sin(key.x * 8 - nowSec * speed * 1.6);
      const y2 = 0.5 - 0.42 * Math.sin(key.x * 8 - nowSec * speed * 1.6);
      const d1 = Math.max(0, 1 - Math.abs(key.y - y1) * 2.6);
      const d2 = Math.max(0, 1 - Math.abs(key.y - y2) * 2.6);
      r = Math.min(255, Math.round(state.primary[0] * d1 + state.secondary[0] * d2));
      g = Math.min(255, Math.round(state.primary[1] * d1 + state.secondary[1] * d2));
      b = Math.min(255, Math.round(state.primary[2] * d1 + state.secondary[2] * d2));
      break;
    }
    case "vortex": {
      const dx = key.x - 0.5;
      const dy = (key.y - 0.5) * 0.55;
      const angle = Math.atan2(dy, dx) / (Math.PI * 2);
      const dist = Math.hypot(dx, dy);
      [r, g, b] = hslToRgb((angle + dist * 0.6 - nowSec * speed * 0.35) % 1, 1, 0.5);
      break;
    }
    case "screen":
      if (state.screenCtx && state.screenVideo?.readyState >= 2) {
        const sx = Math.min(15, Math.max(0, Math.floor(key.x * 16)));
        const sy = Math.min(5, Math.max(0, Math.floor(key.y * 6)));
        const px = state.screenCtx.getImageData(sx, sy, 1, 1).data;
        const boost = (v) => Math.min(255, Math.round(Math.pow(v / 255, 0.65) * 255));
        r = boost(px[0]); g = boost(px[1]); b = boost(px[2]);
        const avg = (r + g + b) / 3;
        r = Math.min(255, Math.max(0, Math.round(avg + (r - avg) * 1.45)));
        g = Math.min(255, Math.max(0, Math.round(avg + (g - avg) * 1.45)));
        b = Math.min(255, Math.max(0, Math.round(avg + (b - avg) * 1.45)));
      } else if (state.directScreenPixels) {
        const sx = Math.min(15, Math.max(0, Math.floor(key.x * 16)));
        const sy = Math.min(5, Math.max(0, Math.floor(key.y * 6)));
        const px = state.directScreenPixels[sy * 16 + sx] || [0, 0, 0];
        const boost = (v) => Math.min(255, Math.round(Math.pow(v / 255, 0.65) * 255));
        r = boost(px[0]); g = boost(px[1]); b = boost(px[2]);
        const avg = (r + g + b) / 3;
        r = Math.min(255, Math.max(0, Math.round(avg + (r - avg) * 1.45)));
        g = Math.min(255, Math.max(0, Math.round(avg + (g - avg) * 1.45)));
        b = Math.min(255, Math.max(0, Math.round(avg + (b - avg) * 1.45)));
      } else [r, g, b] = [25, 30, 40];
      break;
    case "audio":
      if (state.audioAnalyser && state.audioData) {
        const bin = 1 + Math.min(27, Math.floor(Math.pow(key.x, 1.3) * 27));
        const raw = state.audioData[bin] || 0;
        const norm = Math.min(1, (raw / Math.max(40, state.audioPeak)) * state.sensitivity);
        const barHeight = Math.pow(norm, 1.1);
        if (barHeight > 0.03 && (1 - key.y) <= barHeight) {
          [r, g, b] = hslToRgb((key.x * 0.65 + nowSec * 0.12) % 1, 1, 0.52);
        } else {
          r = 0; g = 0; b = 0;
        }
      } else {
        // Direct Windows System Audio Bars (synchronized symmetrical wave, black when silent)
        const col = Math.min(15, Math.max(0, Math.floor(key.x * 16)));
        const distFromCenter = Math.abs(col - 7.5);
        const hIdx = Math.min(15, Math.floor(distFromCenter * 2));
        const val = state.directAudioHistory[hIdx] || 0;
        if (val > 0.025 && (1 - key.y) <= val) {
          [r, g, b] = hslToRgb((key.x * 0.65 + nowSec * 0.12) % 1, 1, 0.52);
        } else {
          r = 0; g = 0; b = 0;
        }
      }
      break;
    case "bass_pulse":
      if (state.audioAnalyser && state.audioData) {
        const bass = (state.audioData[1] + state.audioData[2] + state.audioData[3] + state.audioData[4]) / 4;
        const level = Math.min(1, (bass / Math.max(40, state.audioPeak)) * state.sensitivity);
        const [br, bg, bb] = hslToRgb((nowSec * 0.12 + key.x * 0.2) % 1, 1, 0.5);
        const glow = level < 0.02 ? 0 : Math.pow(level, 1.15);
        r = Math.round(br * glow);
        g = Math.round(bg * glow);
        b = Math.round(bb * glow);
      } else {
        const level = Math.min(1, (state.directAudioPeak / Math.max(0.12, state.directAudioPeakMax)) * state.sensitivity);
        const [br, bg, bb] = hslToRgb((nowSec * 0.12 + key.x * 0.2) % 1, 1, 0.5);
        const glow = state.directAudioPeak < 0.01 ? 0 : Math.pow(level, 1.1);
        r = Math.round(br * glow);
        g = Math.round(bg * glow);
        b = Math.round(bb * glow);
      }
      break;
  }
  return [
    Math.round(r * state.brightness),
    Math.round(g * state.brightness),
    Math.round(b * state.brightness),
  ];
}

let lastFrameMs = 0;
function updateEffectColors(nowMs) {
  const dt = Math.min(0.1, (nowMs - lastFrameMs) / 1000 || 0.016);
  lastFrameMs = nowMs;
  const nowSec = nowMs / 1000;
  state.ripples = state.ripples.filter((rip) => nowMs - rip.t < 1500);

  if (state.mode === "matrix") {
    const mult = 0.35 + state.speed * 1.4;
    for (const d of state.matrixDrops) {
      d.y = (d.y + d.speed * mult * dt) % 1.2;
    }
  }
  if (state.mode === "twinkle") {
    for (const k of state.keys) {
      const tw = state.twinkles[k.id];
      if ((!tw || nowMs - tw.start > tw.dur) && Math.random() < (0.015 + state.speed * 0.04)) {
        state.twinkles[k.id] = { start: nowMs, dur: 700 + Math.random() * 1100, hue: Math.random() };
      }
    }
  }

  if (state.mode === "chaos") {
    const interval = 900 - state.speed * 780;
    for (const k of state.keys) {
      const c = state.chaosCells[k.id];
      if (!c || nowMs >= c.nextMs) {
        const [cr, cg, cb] = hslToRgb(Math.random(), 1, 0.5);
        state.chaosCells[k.id] = { r: cr, g: cg, b: cb, nextMs: nowMs + interval * (0.5 + Math.random()) };
      }
    }
  }
  if (state.autoDj && nowMs - state.lastDjSwitch > 7000) {
    state.lastDjSwitch = nowMs;
    randomizeEffectAndColors();
  }
  if (state.mode === "screen" && state.screenCtx && state.screenVideo?.readyState >= 2) {
    state.screenCtx.drawImage(state.screenVideo, 0, 0, 16, 6);
  }
  if (state.mode === "audio" && !state.audioAnalyser) {
    // Advance synchronized wave at a rate controlled by the Speed slider
    const stepRate = 4 + state.speed * 26;
    state.directAudioShiftAcc += dt * stepRate;
    while (state.directAudioShiftAcc >= 1) {
      state.directAudioShiftAcc -= 1;
      for (let i = state.directAudioHistory.length - 1; i > 0; i--) {
        state.directAudioHistory[i] = state.directAudioHistory[i - 1] * 0.94;
      }
      state.directAudioHistory[0] = state.directAudioTarget;
    }
    // Smoothly decay center when silent
    state.directAudioTarget *= 0.88;
  }
  if ((state.mode === "audio" || state.mode === "bass_pulse") && state.audioAnalyser) {
    state.audioAnalyser.getByteFrequencyData(state.audioData);
    let maxBin = 0;
    for (let i = 1; i <= 28 && i < state.audioData.length; i++) {
      if (state.audioData[i] > maxBin) maxBin = state.audioData[i];
    }
    state.audioPeak = Math.max(35, state.audioPeak * 0.94 + maxBin * 0.06, maxBin);
  }

  for (const key of state.keys) {
    const [r, g, b] = computeKeyColor(key, nowSec);
    key.rgb = [r, g, b];
  }
}

function renderLoop(nowMs) {
  updateEffectColors(nowMs);
  for (const key of state.keys) {
    const [r, g, b] = key.rgb;
    key.el.style.setProperty("--led", `rgb(${r}, ${g}, ${b})`);
    key.el.style.color = r + g + b > 340 ? "#ffffff" : "#b8c2d1";
  }
  requestAnimationFrame(renderLoop);
}

async function pollDirectSystemSync() {
  if (state.directPollBusy || !state.hasLocalServer) return;
  const markNoServer = () => {
    state.hasLocalServer = false;
    const btn = document.getElementById("startSyncBtn");
    if (btn) btn.hidden = false;
    els.syncHint.textContent = "Hosted mode (GitHub Pages): click below and pick a Tab/Entire Screen with 'Share audio' enabled.";
  };

  if (state.mode === "screen" && !(state.screenCtx && state.screenVideo?.readyState >= 2)) {
    state.directPollBusy = true;
    try {
      const res = await fetch(`${state.apiBase}/api/screen`);
      if (res.ok) {
        const data = await res.json();
        if (data.ok) state.directScreenPixels = data.pixels;
      } else {
        markNoServer();
      }
    } catch {
      markNoServer();
    } finally {
      state.directPollBusy = false;
    }
  } else if ((state.mode === "audio" || state.mode === "bass_pulse") && !state.audioAnalyser) {
    state.directPollBusy = true;
    try {
      const res = await fetch(`${state.apiBase}/api/audio`);
      if (res.ok) {
        const data = await res.json();
        const peak = data.peak || 0;
        state.directAudioPeak = peak;
        state.directAudioPeakMax = Math.max(0.12, state.directAudioPeakMax * 0.97 + peak * 0.03, peak);
        if (peak < 0.01) {
          state.directAudioTarget = 0;
        } else {
          const norm = Math.min(1, (peak / Math.max(0.12, state.directAudioPeakMax)) * state.sensitivity);
          state.directAudioTarget = Math.pow(norm, 1.1);
        }
      } else {
        markNoServer();
      }
    } catch {
      markNoServer();
    } finally {
      state.directPollBusy = false;
    }
  }
}

// Background Web Worker ticker so streaming keeps running when switching browser tabs
const bgWorker = new Worker(
  URL.createObjectURL(new Blob(["setInterval(() => postMessage(0), 45);"], { type: "application/javascript" }))
);
bgWorker.onmessage = () => {
  pollDirectSystemSync();
  if (!state.nativeMode && state.hidDevice?.opened && els.liveStreamToggle.checked) {
    if (document.hidden) updateEffectColors(performance.now());
    streamLiveFrame();
  }
};

window.addEventListener("beforeunload", () => {
  if (state.hidDevice?.opened && els.liveStreamToggle.checked) {
    state.hidDevice.sendReport(state.reportId, buildPacket(CMD.CLOSE_TB_LIGHT, [])).catch(() => {});
  }
});

async function startLiveSync() {
  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: true,
      systemAudio: "include",
    });

    if (state.mode === "screen" || stream.getVideoTracks().length > 0) {
      const video = document.createElement("video");
      video.srcObject = stream;
      video.muted = true;
      await video.play();
      const canvas = document.createElement("canvas");
      canvas.width = 16; canvas.height = 6;
      state.screenVideo = video; state.screenCanvas = canvas;
      state.screenCtx = canvas.getContext("2d", { willReadFrequently: true });
    }

    if (stream.getAudioTracks().length > 0) {
      const ctx = new AudioContext();
      if (ctx.state === "suspended") await ctx.resume();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.55;
      src.connect(analyser);
      state.audioAnalyser = analyser;
      state.audioData = new Uint8Array(analyser.frequencyBinCount);
      els.syncHint.textContent = "System Audio + Screen Sync active!";
      logHid("System Audio capture active (no microphone).", "ok");
    } else if (state.mode === "audio" || state.mode === "bass_pulse") {
      els.syncHint.textContent = "No audio track shared! Click again, choose 'Entire Screen', and check 'Also share system audio'.";
      logHid("No system audio track found—make sure 'Also share system audio' is checked.", "warn");
    } else {
      els.syncHint.textContent = "Screen Sync active!";
    }
  } catch (err) {
    els.syncHint.textContent = `Capture cancelled: ${err.message}`;
  }
}

function wireEvents() {
  HARDWARE_MODES.forEach((m) => {
    const opt = document.createElement("option");
    opt.value = String(m.id);
    opt.textContent = m.name;
    els.hwModeSelect.appendChild(opt);
  });

  document.querySelectorAll(".mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".mode-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.mode = btn.dataset.mode;
      els.paintTools.hidden = state.mode !== "custom";
      els.syncTools.hidden = !(state.mode === "screen" || state.mode === "audio" || state.mode === "bass_pulse");
    });
  });

  const rgbToHex = (r, g, b) => "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
  window.randomizeEffectAndColors = () => {
    const fxPool = ["wave", "breathing", "spectrum", "fire", "matrix", "twinkle", "aurora", "scanner", "chaos", "disco", "cyberpunk", "lava", "sunset", "ocean", "neon_dual", "meteor", "helix", "vortex"];
    const pick = fxPool[Math.floor(Math.random() * fxPool.length)];
    state.mode = pick;
    document.querySelectorAll(".mode-btn").forEach((b) => b.classList.toggle("active", b.dataset.mode === pick));
    els.paintTools.hidden = true;
    els.syncTools.hidden = true;
    const c1 = hslToRgb(Math.random(), 1, 0.5);
    const c2 = hslToRgb(Math.random(), 1, 0.5);
    state.primary = c1; state.secondary = c2;
    els.primaryColor.value = rgbToHex(...c1);
    els.secondaryColor.value = rgbToHex(...c2);
    els.primaryHex.textContent = els.primaryColor.value.toUpperCase();
    els.secondaryHex.textContent = els.secondaryColor.value.toUpperCase();
  };

  document.getElementById("randomizeBtn").addEventListener("click", window.randomizeEffectAndColors);
  document.getElementById("autoDjBtn").addEventListener("click", (e) => {
    state.autoDj = !state.autoDj;
    state.lastDjSwitch = performance.now();
    e.target.textContent = state.autoDj ? "Auto-DJ: ON" : "Auto-DJ: OFF";
    e.target.classList.toggle("btn-primary", state.autoDj);
    if (state.autoDj) window.randomizeEffectAndColors();
  });

  els.primaryColor.addEventListener("input", (e) => {
    state.primary = hexToRgb(e.target.value);
    els.primaryHex.textContent = e.target.value.toUpperCase();
  });
  els.secondaryColor.addEventListener("input", (e) => {
    state.secondary = hexToRgb(e.target.value);
    els.secondaryHex.textContent = e.target.value.toUpperCase();
  });
  els.brightnessSlider.addEventListener("input", (e) => {
    state.brightness = Number(e.target.value) / 100;
    els.brightnessVal.textContent = `${e.target.value}%`;
  });
  els.speedSlider.addEventListener("input", (e) => {
    state.speed = Number(e.target.value) / 100;
    els.speedVal.textContent = `${e.target.value}%`;
  });
  els.sensitivitySlider.addEventListener("input", (e) => {
    state.sensitivity = Number(e.target.value) / 100;
    els.sensitivityVal.textContent = `${e.target.value}%`;
  });

  document.getElementById("fillAllBtn").addEventListener("click", () => {
    state.keys.forEach((k) => (state.customColors[k.id] = [...state.primary]));
  });
  document.getElementById("clearAllBtn").addEventListener("click", () => {
    state.customColors = {};
  });

  document.getElementById("saveProfileBtn").addEventListener("click", () => {
    localStorage.setItem("hive75_profile", JSON.stringify({
      mode: state.mode,
      primary: els.primaryColor.value,
      secondary: els.secondaryColor.value,
      brightness: els.brightnessSlider.value,
      speed: els.speedSlider.value,
      customColors: state.customColors,
    }));
    logHid("Saved profile to browser storage.", "ok");
  });

  document.getElementById("loadProfileBtn").addEventListener("click", () => {
    const raw = localStorage.getItem("hive75_profile");
    if (!raw) return logHid("No saved profile found.", "warn");
    const p = JSON.parse(raw);
    els.primaryColor.value = p.primary || "#00e5ff";
    els.secondaryColor.value = p.secondary || "#ff5722";
    state.primary = hexToRgb(els.primaryColor.value);
    state.secondary = hexToRgb(els.secondaryColor.value);
    els.primaryHex.textContent = els.primaryColor.value.toUpperCase();
    els.secondaryHex.textContent = els.secondaryColor.value.toUpperCase();
    els.brightnessSlider.value = p.brightness ?? 100;
    els.speedSlider.value = p.speed ?? 50;
    state.brightness = Number(els.brightnessSlider.value) / 100;
    state.speed = Number(els.speedSlider.value) / 100;
    els.brightnessVal.textContent = `${els.brightnessSlider.value}%`;
    els.speedVal.textContent = `${els.speedSlider.value}%`;
    state.customColors = p.customColors || {};
    logHid("Loaded saved profile.", "ok");
  });

  els.connectBtn.addEventListener("click", connectKeyboard);
  els.applyHwBtn.addEventListener("click", applyHardwareMode);
  els.saveCustomHwBtn.addEventListener("click", saveCustomPerKeyToKeyboard);
  const startSyncBtn = document.getElementById("startSyncBtn");
  if (startSyncBtn) {
    startSyncBtn.addEventListener("click", startLiveSync);
    if (location.hostname !== "localhost" && location.hostname !== "127.0.0.1") {
      startSyncBtn.hidden = false;
      els.syncHint.textContent = "On GitHub Pages: click below and pick a Tab or Entire Screen with 'Share audio' enabled (or run start.bat locally for zero-popup sync).";
    }
  }

  els.liveStreamToggle.addEventListener("change", async (e) => {
    if (!e.target.checked && state.hidDevice?.opened) {
      try {
        await sendPacketAndWait(buildPacket(CMD.CLOSE_TB_LIGHT, []));
        logHid("Exited live stream mode.", "ok");
      } catch {}
    } else if (e.target.checked) {
      logHid("Streaming live studio effects to keyboard...", "ok");
    }
  });

  window.addEventListener("keydown", (e) => {
    state.digitalHeld[e.code] = true;
    const key = state.keys.find((k) => k.id === e.code);
    if (!key) return;
    key.el.classList.add("pressed");
    if (state.mode === "ripple") state.ripples.push({ x: key.x, y: key.y, t: performance.now() });
    if (state.mode === "flash" || state.mode === "reactive_rainbow") {
      state.keyFlashes[key.id] = performance.now();
      state.reactiveHues[key.id] = Math.random();
    }
  });
  window.addEventListener("keyup", (e) => {
    state.digitalHeld[e.code] = false;
    const key = state.keys.find((k) => k.id === e.code);
    if (key) key.el.classList.remove("pressed");
  });

  // Topbar tab switching (RGB Studio <-> Gamepad Sim)
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const tab = btn.dataset.tab;
      document.getElementById("tabRgb").hidden = tab !== "rgb";
      document.getElementById("tabGamepad").hidden = tab !== "gamepad";
    });
  });

  const analogLog = document.getElementById("analogLog");
  const logAnalog = (msg, level = "") => {
    const line = document.createElement("div");
    line.className = `log-line ${level}`;
    line.textContent = `[${new Date().toLocaleTimeString()}] ${msg}`;
    analogLog.appendChild(line);
    analogLog.scrollTop = analogLog.scrollHeight;
    while (analogLog.children.length > 50) analogLog.removeChild(analogLog.firstChild);
  };

  const toggleAnalogBtn = document.getElementById("toggleAnalogBtn");
  const ledToCode = {};
  state.keys.forEach((k) => { ledToCode[k.led] = k.id; });

  let prevAnalogKey = 255;
  let prevAnalogLow6 = 4095;

  const parseTravelPair = (pair) => {
    if (pair.length < 2) return;
    const keyIdx = pair[0];
    const val = pair[1];
    // 12-bit two-packet protocol on reportId 7: bit 6 (0x40) marks split 6-bit chunks
    if (((val & 64) >> 6) === 1) {
      if (keyIdx !== prevAnalogKey) {
        prevAnalogKey = keyIdx;
        prevAnalogLow6 = val & 63;
      } else {
        const raw12 = ((val & 63) << 6) | prevAnalogLow6;
        prevAnalogKey = 255;
        prevAnalogLow6 = 4095;
        const code = ledToCode[keyIdx];
        if (code && code in state.analogTravel) {
          const maxUnits = state.keyMaxMarker > 0 ? state.keyMaxMarker : 400;
          const mm = (raw12 / maxUnits) * 4.0;
          state.analogTravel[code] = Math.min(1, mm / state.analogMaxMm);
        }
      }
    } else {
      // Direct 6-bit/8-bit fallback if firmware sends single-packet travel
      const code = ledToCode[keyIdx];
      if (code && code in state.analogTravel) {
        state.analogTravel[code] = Math.min(1, (val / 40) * (4.0 / state.analogMaxMm));
      }
    }
  };

  const onAnalogInput = (ev) => {
    if (ev.reportId !== 7) return;
    const arr = new Uint8Array(ev.data.buffer);
    if (arr.length > 2) {
      let chunk = [];
      for (let i = 0; i < arr.length; i++) {
        if (arr[i] === 7) {
          if (chunk.length > 0) { parseTravelPair(chunk); chunk = []; }
        } else {
          chunk.push(arr[i]);
        }
      }
      if (chunk.length > 0) parseTravelPair(chunk);
    } else {
      parseTravelPair(arr);
    }
  };

  toggleAnalogBtn.addEventListener("click", async () => {
    if (!state.hidDevice?.opened) return logAnalog("Connect your HIVE 75 HE first!", "warn");
    state.analogActive = !state.analogActive;
    try {
      if (state.analogActive) {
        prevAnalogKey = 255;
        prevAnalogLow6 = 4095;
        state.hidDevice.addEventListener("inputreport", onAnalogInput);
        await sendPacketAndWait(buildPacket(CMD.ANALOG_TEST, [0x01]));
        toggleAnalogBtn.textContent = "Stop Analog Test (0x36)";
        logAnalog("0x36 Analog Travel active (listening on reportId=0x07)! Slowly press W/A/S/D/Space/Shift.", "ok");
      } else {
        state.hidDevice.removeEventListener("inputreport", onAnalogInput);
        await sendPacketAndWait(buildPacket(CMD.ANALOG_TEST, [0x00]));
        toggleAnalogBtn.textContent = "Start Analog Test (0x36)";
        logAnalog("Exited 0x36 Analog Simulation Test mode.", "ok");
      }
    } catch (err) {
      state.analogActive = false;
      toggleAnalogBtn.textContent = "Start Analog Test (0x36)";
      logAnalog(`0x36 command error: ${err.message}`, "warn");
    }
  });

  document.getElementById("deadzoneSlider").addEventListener("input", (e) => {
    state.analogDeadzone = Number(e.target.value) / 100;
    document.getElementById("deadzoneVal").textContent = `${e.target.value}%`;
  });
  document.getElementById("maxTravelSlider").addEventListener("input", (e) => {
    state.analogMaxMm = Number(e.target.value) / 10;
    document.getElementById("maxTravelVal").textContent = `${state.analogMaxMm.toFixed(1)} mm`;
  });

  setInterval(() => {
    if (document.getElementById("tabGamepad").hidden) return;
    const val = (code) => {
      const t = state.analogActive ? (state.analogTravel[code] || 0) : (state.digitalHeld[code] ? 1 : 0);
      return t <= state.analogDeadzone ? 0 : Math.min(1, (t - state.analogDeadzone) / (1 - state.analogDeadzone));
    };
    const w = val("KeyW"), s = val("KeyS"), a = val("KeyA"), d = val("KeyD");
    const lt = Math.max(val("KeyQ"), val("ShiftLeft"));
    const rt = Math.max(val("KeyE"), val("Space"));
    const x = Math.max(-1, Math.min(1, d - a));
    const y = Math.max(-1, Math.min(1, w - s));
    document.getElementById("stickDot").style.left = `${50 + x * 42}%`;
    document.getElementById("stickDot").style.top = `${50 - y * 42}%`;
    document.getElementById("stickReadout").textContent = `X: ${x.toFixed(2)} · Y: ${y.toFixed(2)}`;
    document.getElementById("ltBar").style.width = `${Math.round(lt * 100)}%`;
    document.getElementById("rtBar").style.width = `${Math.round(rt * 100)}%`;
    document.getElementById("ltVal").textContent = `${Math.round(lt * 100)}%`;
    document.getElementById("rtVal").textContent = `${Math.round(rt * 100)}%`;
    document.getElementById("wBar").style.width = `${Math.round(w * 100)}%`;
    document.getElementById("aBar").style.width = `${Math.round(a * 100)}%`;
    document.getElementById("sBar").style.width = `${Math.round(s * 100)}%`;
    document.getElementById("dBar").style.width = `${Math.round(d * 100)}%`;
  }, 33);

  if ("hid" in navigator) {
    navigator.hid.addEventListener("connect", (e) => {
      if (e.device.vendorId === 0x28e9 && e.device.productId === 0x3201) autoReconnect();
    });
    navigator.hid.addEventListener("disconnect", (e) => {
      if (state.hidDevice === e.device) {
        state.hidDevice = null;
        els.statusDot.classList.remove("connected");
        els.hidBadge.textContent = "Disconnected";
        els.hidBadge.classList.remove("ok");
        els.connectBtn.textContent = "Connect Keyboard (WebHID)";
        logHid("Keyboard disconnected.", "warn");
      }
    });
  }
  // Sync studio changes to Native Windows background thread
  ["modeGrid", "primaryColor", "secondaryColor", "brightnessSlider", "speedSlider", "sensitivitySlider", "liveStreamToggle", "randomizeBtn", "autoDjBtn", "fillAllBtn", "clearAllBtn"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener(el.tagName === "INPUT" ? "input" : "click", () => setTimeout(syncNativeState, 20));
  });
  els.liveStreamToggle.addEventListener("change", () => setTimeout(syncNativeState, 20));
}

buildKeyboard();
wireEvents();
autoReconnect();
requestAnimationFrame(renderLoop);
