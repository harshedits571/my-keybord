// Kreo Hive 75 HE (VID 0x28E9, PID 0x3201) — Real WebHID Protocol + 75% RGB Studio
const APP_VERSION = "1.0.0";
const GITHUB_REPO = "harshedits571/my-keybord";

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
  effectRainbow: false,
  modeConfigs: {}, // mode -> { primary: "#...", secondary: "#...", rainbow: bool }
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
  nativeHid: false,
  coolerConnected: false,
  coolerBusy: false,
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
  lastAudioActiveMs: performance.now(),
  audioStyle: "center_rainbow",
  directPollBusy: false,
  idleTimeoutSec: 0,
  idleSec: 0,
  idleFactor: 1.0,
  volumeOverlayEnabled: true,
  currentVolume: null,
  currentMuted: false,
  volOverlayStart: 0,
  volOverlayUntil: 0,
  hwHudEnabled: false,
  smartModEnabled: true,
  tactileWaveEnabled: true,
  thunderState: { nextMs: 0, startMs: 0, strikeX: 0.5 },
  rainDrops: [],
  sysCpu: 0,
  sysRam: 0,
  sysDisk: 0,
  sysNet: 0,
  sysGpu: 0,
  capsLock: false,
  ctrlHeld: false,
  altHeld: false,
  lastActionId: 0,
  waveEvent: null, // { type, startMs }
  gameType: null, // "reaction" | "simon"
  gameTargetKey: null,
  gameTargetShownMs: 0,
  gameBestMs: null,
  gameFlash: null, // { r, g, b, untilMs }
  simonSeq: [],
  simonStep: 0,
  simonShowing: false,
  simonLitKey: null,
  snakeBody: [], // array of { r, c }
  snakeDir: { dr: 0, dc: 1 },
  snakeNextDir: { dr: 0, dc: 1 },
  snakeFood: null, // { r, c }
  snakeScore: 0,
  snakeBest: 0,
  snakeTimer: null,
  sysPollBusy: false,
  lastSysPoll: 0,
  audioAnalyser: null,
  audioData: null,
  analogActive: false,
  analogDeadzone: 0.1,
  analogMaxMm: 3.6,
  analogCurve: 1.0,
  keyStepMarker: 0.01,
  keyMaxMarker: 400,
  analogTravel: { KeyW: 0, KeyA: 0, KeyS: 0, KeyD: 0, KeyQ: 0, KeyE: 0, ShiftLeft: 0, Space: 0 },
  digitalHeld: {},
  gamepadEnabled: false,
  gamepadHotkey: "F9",
  listeningTarget: null, // "hotkey" or gamepad button name
  gamepadBindings: {
    LT: "KeyQ", LB: "Tab", RT: "KeyE", RB: "KeyR",
    Back: "Backspace", Start: "Enter",
    LS_UP: "KeyW", LS_DOWN: "KeyS", LS_LEFT: "KeyA", LS_RIGHT: "KeyD", L3: "ShiftLeft",
    DPAD_UP: "ArrowUp", DPAD_DOWN: "ArrowDown", DPAD_LEFT: "ArrowLeft", DPAD_RIGHT: "ArrowRight",
    RS_UP: "KeyI", RS_DOWN: "KeyK", RS_LEFT: "KeyJ", RS_RIGHT: "KeyL", R3: "KeyM",
    Y: "Digit1", X: "KeyF", B: "KeyC", A: "Space",
  },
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
  coolerBadge: document.getElementById("coolerBadge"),
  coolerModeSelect: document.getElementById("coolerModeSelect"),
  coolerFanColor: document.getElementById("coolerFanColor"),
  coolerRingColor: document.getElementById("coolerRingColor"),
  coolerFanHex: document.getElementById("coolerFanHex"),
  coolerRingHex: document.getElementById("coolerRingHex"),
  primaryColor: document.getElementById("primaryColor"),
  secondaryColor: document.getElementById("secondaryColor"),
  effectRainbowToggle: document.getElementById("effectRainbowToggle"),
  primaryHex: document.getElementById("primaryHex"),
  secondaryHex: document.getElementById("secondaryHex"),
  brightnessSlider: document.getElementById("brightnessSlider"),
  speedSlider: document.getElementById("speedSlider"),
  sensitivitySlider: document.getElementById("sensitivitySlider"),
  brightnessVal: document.getElementById("brightnessVal"),
  speedVal: document.getElementById("speedVal"),
  sensitivityVal: document.getElementById("sensitivityVal"),
  paintTools: document.getElementById("paintTools"),
  idleTimeoutSelect: document.getElementById("idleTimeoutSelect"),
  volumeOverlayToggle: document.getElementById("volumeOverlayToggle"),
  hwHudToggle: document.getElementById("hwHudToggle"),
  smartModToggle: document.getElementById("smartModToggle"),
  tactileWaveToggle: document.getElementById("tactileWaveToggle"),
  gameTools: document.getElementById("gameTools"),
  gameStatusText: document.getElementById("gameStatusText"),
  audioTools: document.getElementById("audioTools"),
  audioStyleSelect: document.getElementById("audioStyleSelect"),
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
    if (state.nativeHid) {
      const res = await fetch("/api/hid/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId: state.reportId, data: Array.from(pkt), expectReply: true }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || "Native HID write failed");
      return new Uint8Array(json.data || []);
    }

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

async function applyHardwareMode() {
  if (!state.nativeHid && !state.hidDevice?.opened) return logHid("Connect the keyboard first.", "warn");
  try {
    if (els.liveStreamToggle.checked) {
      els.liveStreamToggle.checked = false;
      await sendPacketAndWait(buildPacket(CMD.CLOSE_TB_LIGHT, [])).catch(() => { });
    }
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
  if (!state.nativeHid && !state.hidDevice?.opened) return logHid("Connect the keyboard first.", "warn");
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
  if ((!state.nativeHid && !state.hidDevice?.opened) || state.streamingBusy) return;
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

function buildCoolerPreviewRing() {
  const g = document.getElementById("coolerRingLeds");
  if (!g || g.childElementCount === 15) return;
  const ns = "http://www.w3.org/2000/svg";
  g.innerHTML = "";
  for (let i = 0; i < 15; i++) {
    const theta = (i / 15) * Math.PI * 2 - Math.PI / 2;
    const cx = 70 + 46 * Math.cos(theta);
    const cy = 70 + 46 * Math.sin(theta);
    const dot = document.createElementNS(ns, "circle");
    dot.setAttribute("cx", cx.toFixed(1));
    dot.setAttribute("cy", cy.toFixed(1));
    dot.setAttribute("r", "4.3");
    dot.setAttribute("fill", "#00e5ff");
    g.appendChild(dot);
  }
}

function getNearestKeyRgb(tx, ty) {
  let best = state.keys[0];
  let bestD = Infinity;
  for (const k of state.keys) {
    const dx = k.x - tx;
    const dy = k.y - ty;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = k;
    }
  }
  return best ? best.rgb : [0, 229, 255];
}

function computeCoolerColors(nowMs = performance.now()) {
  const mode = els.coolerModeSelect?.value || "sync";
  if (mode === "sync" && state.keys.length) {
    const ring = [];
    for (let i = 0; i < 15; i++) {
      const theta = (i / 15) * Math.PI * 2 - Math.PI / 2;
      const tx = 0.5 + 0.42 * Math.cos(theta);
      const ty = 0.5 + 0.42 * Math.sin(theta);
      ring.push(getNearestKeyRgb(tx, ty));
    }
    const fan = getNearestKeyRgb(0.5, 0.5);
    const logo = getNearestKeyRgb(0.05, 0.05);
    return { logo, fan, ring };
  }
  const f = hexToRgb(els.coolerFanColor?.value || "#00e5ff");
  const r = hexToRgb(els.coolerRingColor?.value || "#ff5722");
  const fanRgb = [f.r, f.g, f.b];
  const ringRgb = [r.r, r.g, r.b];
  if (mode === "off") return { logo: [0, 0, 0], fan: [0, 0, 0], ring: Array(15).fill([0, 0, 0]) };
  if (mode === "rainbow") {
    const t = (nowMs * 0.00025 * (0.4 + state.speed)) % 1;
    const ring = Array.from({ length: 15 }, (_, i) => hslToRgb((t + i / 15) % 1, 1, 0.5));
    const c = hslToRgb(t, 1, 0.5);
    return { logo: c, fan: c, ring };
  }
  if (mode === "cycle") {
    const c = hslToRgb((nowMs * 0.0002 * (0.4 + state.speed)) % 1, 1, 0.5);
    return { logo: c, fan: c, ring: Array(15).fill(c) };
  }
  if (mode === "breathing") {
    const b = 0.15 + 0.85 * (0.5 + 0.5 * Math.sin(nowMs * 0.003 * (0.4 + state.speed)));
    const sf = fanRgb.map((v) => Math.round(v * b));
    const sr = ringRgb.map((v) => Math.round(v * b));
    return { logo: sf, fan: sf, ring: Array(15).fill(sr) };
  }
  return { logo: fanRgb, fan: fanRgb, ring: Array(15).fill(ringRgb) };
}

function updateCoolerPreview(nowMs) {
  const g = document.getElementById("coolerRingLeds");
  if (!g || g.childElementCount !== 15) return;
  const { logo, fan, ring } = computeCoolerColors(nowMs);
  const logoEl = document.getElementById("coolerLogoGlow");
  const fanEl = document.getElementById("coolerFanGlow");
  if (logoEl) logoEl.setAttribute("fill", `rgb(${logo[0]}, ${logo[1]}, ${logo[2]})`);
  if (fanEl) fanEl.setAttribute("fill", `rgba(${fan[0]}, ${fan[1]}, ${fan[2]}, 0.42)`);
  for (let i = 0; i < 15; i++) {
    const c = ring[i];
    g.children[i].setAttribute("fill", `rgb(${c[0]}, ${c[1]}, ${c[2]})`);
  }
}

async function initCooler() {
  buildCoolerPreviewRing();
  try {
    const res = await fetch("/api/cooler/status");
    if (!res.ok) return;
    const json = await res.json();
    state.coolerConnected = Boolean(json.connected);
    if (els.coolerBadge) {
      els.coolerBadge.textContent = state.coolerConnected ? "Wraith Prism" : "Not found";
      els.coolerBadge.classList.toggle("ok", state.coolerConnected);
    }
    if (state.coolerConnected) {
      logHid("Detected AMD Wraith Prism USB cooler (2516:0051).", "ok");
      if (els.coolerModeSelect && els.coolerModeSelect.value !== "sync") {
        applyCoolerHardwareMode();
      }
    }
  } catch { }
}

async function applyCoolerHardwareMode() {
  if (!state.coolerConnected || !els.coolerModeSelect) return;
  const mode = els.coolerModeSelect.value;
  if (mode === "sync") return;
  const fan = hexToRgb(els.coolerFanColor?.value || "#00e5ff");
  const ring = hexToRgb(els.coolerRingColor?.value || "#ff5722");
  try {
    await fetch("/api/cooler/mode", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode,
        fan: [fan.r, fan.g, fan.b],
        ring: [ring.r, ring.g, ring.b],
        brightness: Math.round(state.brightness * 255),
        speed: Math.round(state.speed * 4),
      }),
    });
  } catch { }
}

async function streamCoolerFrame() {
  if (!state.coolerConnected || state.coolerBusy || els.coolerModeSelect?.value !== "sync") return;
  if (!state.keys.length) return;
  state.coolerBusy = true;
  try {
    const { logo, fan, ring } = computeCoolerColors(performance.now());
    await fetch("/api/cooler/frame", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ logo, fan, ring }),
    });
  } catch { } finally {
    state.coolerBusy = false;
  }
}

async function syncInitialKeyboardState() {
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

async function tryNativeConnect() {
  try {
    const res = await fetch("/api/hid/connect");
    if (!res.ok) return false;
    const json = await res.json();
    if (!json.ok) return false;

    state.nativeHid = true;
    state.reportId = DEFAULT_REPORT_ID;
    state.reportLen = DEFAULT_REPORT_LEN;
    els.statusDot.classList.add("connected");
    els.hidBadge.textContent = "Connected (Native)";
    els.hidBadge.classList.add("ok");
    els.connectBtn.textContent = "Connected: HIVE 75 HE";
    logHid("Connected natively via Windows HID (HIVE 75 HE).", "ok");
    await syncInitialKeyboardState();
    return true;
  } catch {
    return false;
  }
}

async function openPairedDevice(dev) {
  if (!dev) return;
  if (!dev.opened) await dev.open();
  state.hidDevice = dev;
  state.nativeHid = false;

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
  await syncInitialKeyboardState();
}

async function autoReconnect() {
  if (await tryNativeConnect()) return;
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
  if (await tryNativeConnect()) return;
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
        else if (state.mode === "ripple" || state.mode === "shockwave") state.ripples.push({ x: keyObj.x, y: keyObj.y, t: performance.now() });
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

function fitKeyboardToFrame() {
  const frame = els.keyboardGrid?.parentElement;
  const grid = els.keyboardGrid;
  if (!frame || !grid) return;
  grid.style.transform = "none";
  const cooler = document.getElementById("coolerPreview");
  const extraW = cooler && cooler.offsetParent !== null ? cooler.offsetWidth + 24 : 0;
  const availW = Math.max(200, frame.clientWidth - 32 - extraW);
  const availH = Math.max(160, frame.clientHeight - 24);
  const natW = grid.scrollWidth || 760;
  const natH = grid.scrollHeight || 300;
  const scale = Math.min(1, availW / natW, availH / natH);
  grid.style.transformOrigin = "center center";
  grid.style.transform = scale < 0.99 ? `scale(${scale.toFixed(3)})` : "none";
}

async function checkGithubUpdate() {
  if (!GITHUB_REPO) return;
  try {
    const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`);
    if (!res.ok) return;
    const rel = await res.json();
    const latest = String(rel.tag_name || "").replace(/^v/i, "").trim();
    if (!latest || latest === APP_VERSION) return;
    const asset = (rel.assets || []).find((a) => /\.exe$/i.test(a.name));
    const dlUrl = asset?.browser_download_url || rel.html_url;
    const btn = document.getElementById("updateBtn");
    if (btn && dlUrl) {
      btn.textContent = `Update v${latest}`;
      btn.hidden = false;
      btn.onclick = () => window.open(dlUrl, "_blank");
    }
  } catch { }
}

function boostScreenPixel(px) {
  let r = px[0] || 0, g = px[1] || 0, b = px[2] || 0;
  const maxC = Math.max(r, g, b);
  if (maxC < 32) return [0, 0, 0];
  // Smooth ramp for near-black backgrounds so dark screens stay black, while real colors hit full 255
  const ramp = maxC < 65 ? (maxC - 32) / 33 : 1.0;
  const gain = Math.min(2.6, 255 / maxC) * ramp;
  r = Math.min(255, Math.round(r * gain));
  g = Math.min(255, Math.round(g * gain));
  b = Math.min(255, Math.round(b * gain));
  const avg = (r + g + b) / 3;
  r = Math.min(255, Math.max(0, Math.round(avg + (r - avg) * 1.45)));
  g = Math.min(255, Math.max(0, Math.round(avg + (g - avg) * 1.45)));
  b = Math.min(255, Math.max(0, Math.round(avg + (b - avg) * 1.45)));
  return [r, g, b];
}

function getActiveColors(key, nowSec) {
  if (!state.effectRainbow) return [state.primary, state.secondary];
  const hue = (key.x * 0.65 + key.y * 0.15 - nowSec * (0.15 + state.speed * 0.35)) % 1;
  return [hslToRgb(hue, 1, 0.52), hslToRgb((hue + 0.45) % 1, 1, 0.5)];
}

function computeKeyColor(key, nowSec) {
  const speed = 0.25 + state.speed * 2.2;
  const [pri, sec] = getActiveColors(key, nowSec);
  let r = 0, g = 0, b = 0;

  switch (state.mode) {
    case "static":
      [r, g, b] = pri;
      break;
    case "wave":
      [r, g, b] = hslToRgb(key.x * 0.85 + key.y * 0.15 - nowSec * speed * 0.25, 1, 0.5);
      break;
    case "spectrum":
      [r, g, b] = hslToRgb(nowSec * speed * 0.18, 1, 0.5);
      break;
    case "breathing": {
      const pulse = 0.5 - 0.5 * Math.cos(nowSec * speed * 2.4);
      [r, g, b] = pri.map((c) => Math.round(c * pulse));
      break;
    }
    case "custom": {
      const c = state.customColors[key.id];
      if (c && (c[0] > 0 || c[1] > 0 || c[2] > 0)) {
        [r, g, b] = state.effectRainbow ? pri : c;
      } else {
        r = 0; g = 0; b = 0;
      }
      break;
    }
    case "ripple": {
      [r, g, b] = state.effectRainbow ? [0, 0, 0] : sec.map((c) => Math.round(c * 0.15));
      const nowMs = nowSec * 1000;
      for (const rip of state.ripples) {
        const age = (nowMs - rip.t) / 1000;
        const radius = age * (0.6 + state.speed * 1.4);
        const dist = Math.hypot(key.x - rip.x, (key.y - rip.y) * 0.45);
        const ring = Math.max(0, 1 - Math.abs(dist - radius) * 7) * Math.max(0, 1 - age * 0.9);
        r = Math.min(255, r + Math.round(pri[0] * ring));
        g = Math.min(255, g + Math.round(pri[1] * ring));
        b = Math.min(255, b + Math.round(pri[2] * ring));
      }
      break;
    }
    case "fire": {
      const flicker = 0.55 + 0.45 * Math.sin(nowSec * speed * 7 + key.x * 19 + key.row * 3.1)
        * Math.cos(nowSec * speed * 4.3 + key.x * 11);
      const heat = Math.max(0, Math.min(1, (key.y * 0.9 + 0.25) * flicker));
      if (state.effectRainbow) {
        r = Math.round(pri[0] * heat); g = Math.round(pri[1] * heat); b = Math.round(pri[2] * heat);
      } else {
        r = Math.round(255 * Math.min(1, heat * 1.6));
        g = Math.round(140 * Math.pow(heat, 1.8));
        b = Math.round(20 * Math.pow(heat, 3));
      }
      break;
    }
    case "matrix": {
      const colIdx = Math.min(15, Math.floor(key.x * 16));
      const drop = state.matrixDrops[colIdx];
      let dist = drop.y - key.y;
      if (dist < 0) dist += 1.2;
      const tail = dist < 0.55 ? Math.pow(1 - dist / 0.55, 2.2) : 0;
      const headBoost = dist < 0.09 ? 1 : 0;
      r = Math.round(pri[0] * tail + (255 - pri[0]) * headBoost * 0.6);
      g = Math.round(pri[1] * tail + (255 - pri[1]) * headBoost * 0.6);
      b = Math.round(pri[2] * tail + (255 - pri[2]) * headBoost * 0.6);
      break;
    }
    case "twinkle": {
      const tw = state.twinkles[key.id];
      if (tw) {
        const p = (nowSec * 1000 - tw.start) / tw.dur;
        if (p >= 0 && p <= 1) {
          const intensity = Math.sin(p * Math.PI);
          const [tr, tg, tb] = state.effectRainbow ? hslToRgb(tw.hue, 0.9, 0.55) : pri;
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
      r = Math.round(pri[0] * mix + sec[0] * (1 - mix));
      g = Math.round(pri[1] * mix + sec[1] * (1 - mix));
      b = Math.round(pri[2] * mix + sec[2] * (1 - mix));
      break;
    }
    case "scanner": {
      const pos = 0.5 + 0.5 * Math.sin(nowSec * speed * 2.2);
      const glow = Math.max(0, 1 - Math.abs(key.x - pos) * 6.5);
      r = Math.round(pri[0] * glow);
      g = Math.round(pri[1] * glow);
      b = Math.round(pri[2] * glow);
      break;
    }
    case "flash": {
      const base = state.effectRainbow ? [0, 0, 0] : sec.map((c) => Math.round(c * 0.18));
      const t = state.keyFlashes[key.id];
      const decay = t ? Math.max(0, 1 - (nowSec * 1000 - t) / (700 / (0.4 + state.speed))) : 0;
      r = Math.min(255, base[0] + Math.round(pri[0] * decay));
      g = Math.min(255, base[1] + Math.round(pri[1] * decay));
      b = Math.min(255, base[2] + Math.round(pri[2] * decay));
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
      const foam = Math.pow(w, 3.2);
      const baseR = sec[0] * 0.35 * (1 - w) + pri[0] * w;
      const baseG = sec[1] * 0.35 * (1 - w) + pri[1] * w;
      const baseB = sec[2] * 0.35 * (1 - w) + pri[2] * w;
      r = Math.min(255, Math.round(baseR + (255 - baseR) * foam * 0.65));
      g = Math.min(255, Math.round(baseG + (255 - baseG) * foam * 0.65));
      b = Math.min(255, Math.round(baseB + (255 - baseB) * foam * 0.65));
      break;
    }
    case "neon_dual": {
      const p1 = (nowSec * speed * 0.55) % 1.2 - 0.1;
      const p2 = 1 - p1;
      const d1 = Math.max(0, 1 - Math.abs(key.x - p1) * 5.5);
      const d2 = Math.max(0, 1 - Math.abs(key.x - p2) * 5.5);
      r = Math.min(255, Math.round(pri[0] * d1 + sec[0] * d2));
      g = Math.min(255, Math.round(pri[1] * d1 + sec[1] * d2));
      b = Math.min(255, Math.round(pri[2] * d1 + sec[2] * d2));
      break;
    }
    case "meteor": {
      const streak = ((key.x * 0.75 + key.y * 0.45 - nowSec * speed * 0.65) % 1 + 1) % 1;
      const tail = streak < 0.30 ? Math.pow(1 - streak / 0.30, 2.2) : 0;
      const head = streak < 0.05 ? 1 : 0;
      const mix = streak < 0.30 ? streak / 0.30 : 1;
      const tr = pri[0] * (1 - mix) + sec[0] * mix;
      const tg = pri[1] * (1 - mix) + sec[1] * mix;
      const tb = pri[2] * (1 - mix) + sec[2] * mix;
      r = Math.min(255, Math.round(tr * tail + pri[0] * head * 0.5));
      g = Math.min(255, Math.round(tg * tail + pri[1] * head * 0.5));
      b = Math.min(255, Math.round(tb * tail + pri[2] * head * 0.5));
      break;
    }
    case "helix": {
      const y1 = 0.5 + 0.42 * Math.sin(key.x * 8 - nowSec * speed * 1.6);
      const y2 = 0.5 - 0.42 * Math.sin(key.x * 8 - nowSec * speed * 1.6);
      const d1 = Math.max(0, 1 - Math.abs(key.y - y1) * 2.6);
      const d2 = Math.max(0, 1 - Math.abs(key.y - y2) * 2.6);
      r = Math.min(255, Math.round(pri[0] * d1 + sec[0] * d2));
      g = Math.min(255, Math.round(pri[1] * d1 + sec[1] * d2));
      b = Math.min(255, Math.round(pri[2] * d1 + sec[2] * d2));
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
    case "shockwave": {
      const nowMs = performance.now();
      let intensity = 0;
      for (const rp of state.ripples) {
        const age = (nowMs - rp.t) / 1000;
        const rad = age * (0.9 + speed * 0.8);
        const dist = Math.hypot(key.x - rp.x, (key.y - rp.y) * 0.55);
        const ring = Math.max(0, 1 - Math.abs(dist - rad) * 9.0) * Math.max(0, 1 - age * 1.1);
        intensity = Math.min(1, intensity + ring);
      }
      r = Math.round(sec[0] * intensity);
      g = Math.round(sec[1] * intensity);
      b = Math.round(sec[2] * intensity);
      break;
    }
    case "rain_thunder": {
      const nowMs = performance.now();
      let rain = 0;
      for (const drop of state.rainDrops) {
        if (Math.abs(key.x - drop.x) < 0.045) {
          const dy = drop.y - key.y;
          if (dy >= -0.06 && dy <= 0.30) {
            const tail = dy < 0 ? 1 - (-dy / 0.06) : Math.pow(1 - dy / 0.30, 2.2);
            rain = Math.max(rain, tail);
          }
        }
      }

      // Double-flicker lightning strike
      const tAge = (nowMs - state.thunderState.startMs) / 1000;
      let flash = 0;
      if (tAge >= 0 && tAge < 0.48) {
        const flicker = (tAge < 0.08) ? 1.0 : (tAge < 0.14 ? 0.2 : (tAge < 0.24 ? 0.9 : Math.max(0, 1 - (tAge - 0.24) / 0.24)));
        const boltDist = Math.abs(key.x - state.thunderState.strikeX + Math.sin(key.y * 9) * 0.04);
        const bolt = Math.max(0, 1 - boltDist * 5.2);
        flash = flicker * (0.28 + 0.72 * bolt);
      }

      r = Math.min(255, Math.round(pri[0] * 0.35 * rain + 220 * flash));
      g = Math.min(255, Math.round(pri[1] * 0.85 * rain + 235 * flash));
      b = Math.min(255, Math.round(Math.max(pri[2], 210) * rain + 255 * flash));
      break;
    }
    case "screen":
      if (state.screenCtx && state.screenVideo?.readyState >= 2) {
        const sx = Math.min(15, Math.max(0, Math.floor(key.x * 16)));
        const sy = Math.min(5, Math.max(0, Math.floor(key.y * 6)));
        [r, g, b] = boostScreenPixel(state.screenCtx.getImageData(sx, sy, 1, 1).data);
      } else if (state.directScreenPixels) {
        const sx = Math.min(15, Math.max(0, Math.floor(key.x * 16)));
        const sy = Math.min(5, Math.max(0, Math.floor(key.y * 6)));
        [r, g, b] = boostScreenPixel(state.directScreenPixels[sy * 16 + sx] || [0, 0, 0]);
      } else[r, g, b] = [25, 30, 40];
      break;
    case "edge_ambilight":
      if (state.directScreenPixels) {
        const sx = Math.min(15, Math.max(0, Math.floor(key.x * 16)));
        const sy = Math.min(5, Math.max(0, Math.floor(key.y * 6)));
        let ex = sx, ey = sy;
        if (key.y <= 0.25) ey = 0;
        else if (key.y >= 0.75) ey = 5;
        else ex = key.x < 0.5 ? 0 : 15;
        [r, g, b] = boostScreenPixel(state.directScreenPixels[ey * 16 + ex] || [0, 0, 0]);
      } else[r, g, b] = [20, 24, 34];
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
        // Direct Windows System Audio Visualizers (via /api/audio)
        const silentMs = performance.now() - state.lastAudioActiveMs;
        if (silentMs > 5000) {
          const fade = Math.min(1, (silentMs - 5000) / 1000);
          r = Math.round(pri[0] * fade);
          g = Math.round(pri[1] * fade);
          b = Math.round(pri[2] * fade);
          break;
        }
        const col = Math.min(15, Math.max(0, Math.floor(key.x * 16)));
        const distFromCenter = Math.abs(col - 7.5);
        const hIdx = Math.min(15, Math.floor(distFromCenter * 2));
        const waveVal = state.directAudioHistory[hIdx] || 0;
        const instantVal = state.directAudioHistory[0] || 0;
        const rowPct = 1 - key.y;

        switch (state.audioStyle) {
          case "center_custom":
            if (waveVal > 0.025 && rowPct <= waveVal) {
              r = Math.round(pri[0] * (1 - rowPct) + sec[0] * rowPct);
              g = Math.round(pri[1] * (1 - rowPct) + sec[1] * rowPct);
              b = Math.round(pri[2] * (1 - rowPct) + sec[2] * rowPct);
            } else { r = 0; g = 0; b = 0; }
            break;
          case "vu_ltr":
            if (instantVal > 0.025 && key.x <= instantVal) {
              [r, g, b] = key.x < 0.6 ? pri : sec;
            } else { r = 0; g = 0; b = 0; }
            break;
          case "vu_rtl":
            if (instantVal > 0.025 && (1 - key.x) <= instantVal) {
              [r, g, b] = (1 - key.x) < 0.6 ? pri : sec;
            } else { r = 0; g = 0; b = 0; }
            break;
          case "vu_dual": {
            const edgeDist = Math.min(key.x, 1 - key.x) * 2;
            if (instantVal > 0.025 && edgeDist <= instantVal) {
              [r, g, b] = edgeDist < 0.65 ? pri : sec;
            } else { r = 0; g = 0; b = 0; }
            break;
          }
          case "eq_bars": {
            const eqIdx = (col * 3 + Math.floor(nowSec * 2)) % 8;
            const eqH = state.directAudioHistory[eqIdx] || 0;
            if (eqH > 0.025 && rowPct <= eqH) {
              [r, g, b] = hslToRgb((0.33 - rowPct * 0.33 + nowSec * 0.04) % 1, 1, 0.5);
            } else { r = 0; g = 0; b = 0; }
            break;
          }
          case "eq_fire": {
            const eqIdx = (col * 5 + Math.floor(nowSec * 3)) % 8;
            const eqH = state.directAudioHistory[eqIdx] || 0;
            if (eqH > 0.025 && rowPct <= eqH) {
              if (state.effectRainbow) {
                [r, g, b] = pri;
              } else {
                r = 255;
                g = Math.round(60 + rowPct * 165);
                b = Math.round(rowPct > 0.8 ? 80 : 0);
              }
            } else { r = 0; g = 0; b = 0; }
            break;
          }
          case "eq_top_down": {
            const eqIdx = (col * 3 + Math.floor(nowSec * 2)) % 8;
            const eqH = state.directAudioHistory[eqIdx] || 0;
            if (eqH > 0.025 && key.y <= eqH) {
              r = Math.round(pri[0] * (1 - key.y) + sec[0] * key.y);
              g = Math.round(pri[1] * (1 - key.y) + sec[1] * key.y);
              b = Math.round(pri[2] * (1 - key.y) + sec[2] * key.y);
            } else { r = 0; g = 0; b = 0; }
            break;
          }
          case "vu_top_down":
            if (instantVal > 0.025 && key.y <= instantVal) {
              [r, g, b] = key.y < 0.6 ? pri : sec;
            } else { r = 0; g = 0; b = 0; }
            break;
          case "vu_bot_up":
            if (instantVal > 0.025 && rowPct <= instantVal) {
              [r, g, b] = rowPct < 0.6 ? pri : sec;
            } else { r = 0; g = 0; b = 0; }
            break;
          case "vu_vert_split": {
            const vDist = Math.abs(key.y - 0.5) * 2;
            if (instantVal > 0.025 && vDist <= instantVal) {
              [r, g, b] = vDist < 0.6 ? pri : sec;
            } else { r = 0; g = 0; b = 0; }
            break;
          }
          case "vu_diag_ltr": {
            const diag = (key.x + key.y) * 0.5;
            if (instantVal > 0.025 && diag <= instantVal) {
              [r, g, b] = diag < 0.6 ? pri : sec;
            } else { r = 0; g = 0; b = 0; }
            break;
          }
          case "vu_diag_rtl": {
            const diag = ((1 - key.x) + key.y) * 0.5;
            if (instantVal > 0.025 && diag <= instantVal) {
              [r, g, b] = diag < 0.6 ? pri : sec;
            } else { r = 0; g = 0; b = 0; }
            break;
          }
          case "vu_cross": {
            const edge = Math.min(key.x, 1 - key.x, key.y, 1 - key.y) * 2;
            if (instantVal > 0.025 && edge <= instantVal) {
              [r, g, b] = edge < 0.6 ? pri : sec;
            } else { r = 0; g = 0; b = 0; }
            break;
          }
          default: // center_rainbow
            if (waveVal > 0.025 && rowPct <= waveVal) {
              [r, g, b] = hslToRgb((key.x * 0.65 + nowSec * 0.12) % 1, 1, 0.52);
            } else { r = 0; g = 0; b = 0; }
            break;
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
    case "led_game": {
      const nowMs = nowSec * 1000;
      if (state.gameFlash && nowMs < state.gameFlash.untilMs) {
        r = state.gameFlash.r; g = state.gameFlash.g; b = state.gameFlash.b;
      } else if (state.gameType === "reaction" && state.gameTargetKey === key.id) {
        r = 0; g = 255; b = 120;
      } else if (state.gameType === "simon" && state.simonLitKey === key.id) {
        r = 0; g = 220; b = 255;
      } else if (state.gameType === "snake" && state.snakeBody.length > 0) {
        const head = state.snakeBody[0];
        const headKey = state.snakeRows?.[head.r]?.[head.c];
        const foodKey = state.snakeFood ? state.snakeRows?.[state.snakeFood.r]?.[state.snakeFood.c] : null;
        if (headKey && headKey.id === key.id) {
          r = 0; g = 255; b = 255;
        } else if (state.snakeBody.some((seg, idx) => idx > 0 && state.snakeRows?.[seg.r]?.[seg.c]?.id === key.id)) {
          r = 0; g = 220; b = 85;
        } else if (foodKey && foodKey.id === key.id) {
          const pulse = 0.65 + 0.35 * Math.sin(nowSec * 10);
          r = Math.round(255 * pulse); g = Math.round(50 * pulse); b = 20;
        } else {
          r = 0; g = 0; b = 0;
        }
      } else {
        r = 0; g = 0; b = 0;
      }
      break;
    }
  }
  return [
    Math.round(r * state.brightness),
    Math.round(g * state.brightness),
    Math.round(b * state.brightness),
  ];
}

let lastFrameMs = 0;
const CPU_KEYS = ["F1", "F2", "F3", "F4", "F5", "F6"];
const RAM_KEYS = ["F7", "F8", "F9", "F10", "F11", "F12"];
const CTRL_SHORTCUTS = new Set(["ControlLeft", "ControlRight", "KeyC", "KeyV", "KeyX", "KeyZ", "KeyY", "KeyA", "KeyS", "KeyF", "KeyW", "KeyT"]);
const ALT_SHORTCUTS = new Set(["AltLeft", "AltRight", "Tab", "F4"]);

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
  if (state.mode === "rain_thunder") {
    if (nowMs >= state.thunderState.nextMs) {
      state.thunderState.startMs = nowMs;
      state.thunderState.strikeX = 0.1 + Math.random() * 0.8;
      state.thunderState.nextMs = nowMs + 2600 + Math.random() * 4400;
    }
    const fallSpeed = 0.24 + state.speed * 0.34;
    for (const d of state.rainDrops) d.y += dt * fallSpeed * d.v;
    state.rainDrops = state.rainDrops.filter((d) => d.y < 1.35);
    if (state.rainDrops.length < 7 && Math.random() < 0.06 + state.speed * 0.06) {
      state.rainDrops.push({ x: 0.04 + Math.random() * 0.92, y: -0.1, v: 0.8 + Math.random() * 0.4 });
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

  if (state.idleTimeoutSec > 0 && state.idleSec >= state.idleTimeoutSec) {
    state.idleFactor = Math.max(0, state.idleFactor - dt * 0.45); // ~2.2s smooth fade out
  } else {
    state.idleFactor = Math.min(1, state.idleFactor + dt * 4.0); // fast smooth wake-up
  }

  for (const key of state.keys) {
    let [r, g, b] = computeKeyColor(key, nowSec);

    // Smart Modifier & CapsLock Indicators
    if (state.smartModEnabled) {
      if (state.ctrlHeld) {
        if (CTRL_SHORTCUTS.has(key.id)) { r = 0; g = 235; b = 255; }
        else { r = Math.round(r * 0.15); g = Math.round(g * 0.15); b = Math.round(b * 0.15); }
      } else if (state.altHeld) {
        if (ALT_SHORTCUTS.has(key.id)) { r = 255; g = 185; b = 0; }
        else { r = Math.round(r * 0.15); g = Math.round(g * 0.15); b = Math.round(b * 0.15); }
      }
      if (state.capsLock && key.id === "CapsLock") {
        r = 255; g = 35; b = 35;
      }
    }

    // 6-Row Full-Keyboard PC Hardware HUD:
    // Row 0: CPU %, Row 1: RAM %, Row 2: Disk %, Row 3: Network %, Row 4: GPU %, Row 5: Volume %
    if (state.hwHudEnabled) {
      const rowMetrics = [
        { pct: state.sysCpu, c0: [0, 235, 90], c1: [255, 45, 30] },       // Row 0: CPU (Green -> Red)
        { pct: state.sysRam, c0: [0, 220, 255], c1: [210, 50, 255] },     // Row 1: RAM (Cyan -> Magenta)
        { pct: state.sysDisk, c0: [255, 195, 0], c1: [255, 70, 0] },      // Row 2: Disk (Gold -> Orange-Red)
        { pct: state.sysNet, c0: [0, 255, 170], c1: [40, 140, 255] },     // Row 3: Network (Mint -> Blue)
        { pct: state.sysGpu, c0: [160, 70, 255], c1: [255, 30, 140] },    // Row 4: GPU (Purple -> Hot Pink)
        { pct: state.currentMuted ? 100 : (state.currentVolume ?? 0.5) * 100, c0: [0, 255, 80], c1: [255, 40, 30] }, // Row 5: Volume
      ];
      const m = rowMetrics[key.row];
      if (m) {
        if (key.row === 5 && state.currentMuted) {
          const pulse = 0.45 + 0.45 * Math.sin(nowSec * 12);
          r = Math.round(255 * pulse); g = 0; b = 0;
        } else if (key.x <= (m.pct / 100) + 0.02 && m.pct > 1) {
          const t = key.x;
          r = Math.round(m.c0[0] * (1 - t) + m.c1[0] * t);
          g = Math.round(m.c0[1] * (1 - t) + m.c1[1] * t);
          b = Math.round(m.c0[2] * (1 - t) + m.c1[2] * t);
        } else {
          r = 0; g = 0; b = 0;
        }
      }
    }

    // Volume Knob Overlay: fades in/out across entire keyboard from Right -> Left
    if (state.volumeOverlayEnabled && nowMs < state.volOverlayUntil && state.currentVolume !== null) {
      const elapsed = nowMs - state.volOverlayStart;
      const remaining = state.volOverlayUntil - nowMs;
      const env = Math.min(1, elapsed / 140) * Math.min(1, remaining / 550);
      const rtlPos = 1 - key.x; // 0 on right edge (knob), 1 on left edge (Esc)
      let vr = 0, vg = 0, vb = 0;
      if (state.currentMuted) {
        const pulse = 0.5 + 0.5 * Math.sin(nowSec * 14);
        vr = Math.round(255 * pulse * state.brightness);
      } else if (rtlPos <= state.currentVolume + 0.01) {
        // Smooth Green -> Yellow -> Red gradient from Right -> Left
        if (rtlPos <= 0.5) {
          const t = rtlPos / 0.5;
          vr = Math.round(255 * t);
          vg = Math.round(255 - 25 * t);
          vb = Math.round(60 * (1 - t));
        } else {
          const t = (rtlPos - 0.5) / 0.5;
          vr = 255;
          vg = Math.round(230 * (1 - t) + 25 * t);
          vb = 0;
        }
        vr = Math.round(vr * state.brightness);
        vg = Math.round(vg * state.brightness);
        vb = Math.round(vb * state.brightness);
      }
      r = Math.round(r * (1 - env) + vr * env);
      g = Math.round(g * (1 - env) + vg * env);
      b = Math.round(b * (1 - env) + vb * env);
    }

    // Tactile Copy / Paste / Screenshot Confirmation Wave
    if (state.tactileWaveEnabled && state.waveEvent) {
      const elapsed = nowMs - state.waveEvent.startMs;
      if (elapsed >= 0 && elapsed < 650) {
        const p = elapsed / 650;
        let wr = 0, wg = 0, wb = 0, glow = 0;
        if (state.waveEvent.type === "copy") {
          glow = Math.max(0, 1 - Math.abs(key.x - p * 1.2 + 0.1) * 4.5);
          wr = 0; wg = 255; wb = 100;
        } else if (state.waveEvent.type === "paste") {
          glow = Math.max(0, 1 - Math.abs((1 - key.x) - p * 1.2 + 0.1) * 4.5);
          wr = 0; wg = 225; wb = 255;
        } else {
          glow = Math.max(0, 1 - p);
          wr = 255; wg = 230; wb = 120;
        }
        r = Math.min(255, Math.round(r * (1 - glow * 0.85) + wr * glow));
        g = Math.min(255, Math.round(g * (1 - glow * 0.85) + wg * glow));
        b = Math.min(255, Math.round(b * (1 - glow * 0.85) + wb * glow));
      }
    }

    // Auto Idle-Off smooth fade-down (1.0 -> 0.0)
    if (state.idleFactor < 0.999) {
      r = Math.round(r * state.idleFactor);
      g = Math.round(g * state.idleFactor);
      b = Math.round(b * state.idleFactor);
    }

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
  updateCoolerPreview(nowMs);
  requestAnimationFrame(renderLoop);
}

async function pollDirectSystemSync() {
  if (state.directPollBusy) return;
  if ((state.mode === "screen" || state.mode === "edge_ambilight") && !(state.screenCtx && state.screenVideo?.readyState >= 2)) {
    state.directPollBusy = true;
    try {
      const res = await fetch("/api/screen");
      if (res.ok) {
        const data = await res.json();
        if (data.ok) state.directScreenPixels = data.pixels;
      }
    } catch { } finally {
      state.directPollBusy = false;
    }
  } else if ((state.mode === "audio" || state.mode === "bass_pulse") && !state.audioAnalyser) {
    state.directPollBusy = true;
    try {
      const res = await fetch("/api/audio");
      if (res.ok) {
        const data = await res.json();
        const peak = data.peak || 0;
        state.directAudioPeak = peak;
        state.directAudioPeakMax = Math.max(0.12, state.directAudioPeakMax * 0.97 + peak * 0.03, peak);
        if (peak < 0.01) {
          state.directAudioTarget = 0;
        } else {
          state.lastAudioActiveMs = performance.now();
          const norm = Math.min(1, (peak / Math.max(0.12, state.directAudioPeakMax)) * state.sensitivity);
          state.directAudioTarget = Math.pow(norm, 1.1);
        }
      }
    } catch { } finally {
      state.directPollBusy = false;
    }
  }
}

async function pollSystemStatus() {
  const now = performance.now();
  if (state.sysPollBusy || now - state.lastSysPoll < 110) return;
  state.sysPollBusy = true;
  state.lastSysPoll = now;
  try {
    const res = await fetch("/api/system/status");
    if (res.ok) {
      const d = await res.json();
      state.idleSec = d.idleSec ?? 0;
      state.sysCpu = d.cpu ?? 0;
      state.sysRam = d.ram ?? 0;
      state.sysDisk = d.disk ?? 0;
      state.sysNet = d.net ?? 0;
      state.sysGpu = d.gpu ?? 0;
      state.capsLock = Boolean(d.capsLock);
      state.ctrlHeld = Boolean(d.ctrlHeld);
      state.altHeld = Boolean(d.altHeld);
      if (d.actionId && d.actionId !== state.lastActionId) {
        if (state.lastActionId !== 0 && d.action) {
          state.waveEvent = { type: d.action, startMs: performance.now() };
        }
        state.lastActionId = d.actionId;
      }
      if (state.currentVolume === null) {
        state.currentVolume = d.volume;
        state.currentMuted = Boolean(d.muted);
      } else if (Math.abs(d.volume - state.currentVolume) > 0.004 || Boolean(d.muted) !== state.currentMuted) {
        const nowMs = performance.now();
        state.currentVolume = d.volume;
        state.currentMuted = Boolean(d.muted);
        // Only start fade-in if overlay wasn't already active, so fast scrolling never blinks back to rainbow
        if (nowMs >= state.volOverlayUntil) {
          state.volOverlayStart = nowMs;
        }
        state.volOverlayUntil = nowMs + 2000;
      }
    }
  } catch { } finally {
    state.sysPollBusy = false;
  }
}

// Background Web Worker ticker (65ms = ~15fps to avoid MCU buffer saturation/flicker)
const bgWorker = new Worker(
  URL.createObjectURL(new Blob(["setInterval(() => postMessage(0), 65);"], { type: "application/javascript" }))
);
bgWorker.onmessage = () => {
  pollDirectSystemSync();
  pollSystemStatus();
  if ((state.nativeHid || state.hidDevice?.opened) && els.liveStreamToggle.checked) {
    if (document.hidden) updateEffectColors(performance.now());
    streamLiveFrame();
  }
  if (state.coolerConnected && els.coolerModeSelect?.value === "sync") {
    if (document.hidden && !els.liveStreamToggle.checked) updateEffectColors(performance.now());
    streamCoolerFrame();
  }
};

window.addEventListener("beforeunload", () => {
  if (state.hidDevice?.opened && els.liveStreamToggle.checked) {
    state.hidDevice.sendReport(state.reportId, buildPacket(CMD.CLOSE_TB_LIGHT, [])).catch(() => { });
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

let saveTimer = null;
function scheduleSaveSettings() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const payload = {
      mode: state.mode,
      primary: els.primaryColor.value,
      secondary: els.secondaryColor.value,
      brightness: els.brightnessSlider.value,
      speed: els.speedSlider.value,
      sensitivity: els.sensitivitySlider.value,
      audioStyle: state.audioStyle,
      idleTimeoutSec: state.idleTimeoutSec,
      volumeOverlayEnabled: state.volumeOverlayEnabled,
      hwHudEnabled: state.hwHudEnabled,
      smartModEnabled: state.smartModEnabled,
      tactileWaveEnabled: state.tactileWaveEnabled,
      effectRainbow: state.effectRainbow,
      modeConfigs: state.modeConfigs,
      customColors: state.customColors,
      liveStream: els.liveStreamToggle.checked,
      gamepadHotkey: state.gamepadHotkey,
      gamepadBindings: state.gamepadBindings,
      deadzone: Math.round(state.analogDeadzone * 100),
      maxTravelMm: state.analogMaxMm,
      curve: state.analogCurve,
    };
    try { localStorage.setItem("hive75_profile", JSON.stringify(payload)); } catch { }
    fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).catch(() => { });
  }, 300);
}

function applyLoadedSettings(p) {
  if (!p) return;
  if (p.mode) {
    state.mode = p.mode;
    document.querySelectorAll(".mode-btn").forEach((b) => b.classList.toggle("active", b.dataset.mode === p.mode));
    els.paintTools.hidden = p.mode !== "custom";
    if (els.audioTools) els.audioTools.hidden = p.mode !== "audio";
    els.syncTools.hidden = !(p.mode === "screen" || p.mode === "audio" || p.mode === "bass_pulse");
  }
  if (p.audioStyle) {
    state.audioStyle = p.audioStyle;
    if (els.audioStyleSelect) els.audioStyleSelect.value = p.audioStyle;
  }
  if (p.idleTimeoutSec !== undefined) {
    state.idleTimeoutSec = Number(p.idleTimeoutSec) || 0;
    if (els.idleTimeoutSelect) els.idleTimeoutSelect.value = String(state.idleTimeoutSec);
  }
  if (typeof p.volumeOverlayEnabled === "boolean") {
    state.volumeOverlayEnabled = p.volumeOverlayEnabled;
    if (els.volumeOverlayToggle) els.volumeOverlayToggle.checked = p.volumeOverlayEnabled;
  }
  if (typeof p.hwHudEnabled === "boolean") {
    state.hwHudEnabled = p.hwHudEnabled;
    if (els.hwHudToggle) els.hwHudToggle.checked = p.hwHudEnabled;
  }
  if (typeof p.smartModEnabled === "boolean") {
    state.smartModEnabled = p.smartModEnabled;
    if (els.smartModToggle) els.smartModToggle.checked = p.smartModEnabled;
  }
  if (typeof p.tactileWaveEnabled === "boolean") {
    state.tactileWaveEnabled = p.tactileWaveEnabled;
    if (els.tactileWaveToggle) els.tactileWaveToggle.checked = p.tactileWaveEnabled;
  }
  if (p.modeConfigs) state.modeConfigs = p.modeConfigs;
  if (typeof p.effectRainbow === "boolean") {
    state.effectRainbow = p.effectRainbow;
    if (els.effectRainbowToggle) els.effectRainbowToggle.checked = p.effectRainbow;
  }
  if (p.primary) {
    els.primaryColor.value = p.primary;
    state.primary = hexToRgb(p.primary);
    els.primaryHex.textContent = p.primary.toUpperCase();
  }
  if (p.secondary) {
    els.secondaryColor.value = p.secondary;
    state.secondary = hexToRgb(p.secondary);
    els.secondaryHex.textContent = p.secondary.toUpperCase();
  }
  if (p.brightness !== undefined) {
    els.brightnessSlider.value = p.brightness;
    state.brightness = Number(p.brightness) / 100;
    els.brightnessVal.textContent = `${p.brightness}%`;
  }
  if (p.speed !== undefined) {
    els.speedSlider.value = p.speed;
    state.speed = Number(p.speed) / 100;
    els.speedVal.textContent = `${p.speed}%`;
  }
  if (p.sensitivity !== undefined) {
    els.sensitivitySlider.value = p.sensitivity;
    state.sensitivity = Number(p.sensitivity) / 100;
    els.sensitivityVal.textContent = `${p.sensitivity}%`;
  }
  if (p.customColors) state.customColors = p.customColors;
  if (typeof p.liveStream === "boolean") els.liveStreamToggle.checked = p.liveStream;
  if (p.gamepadHotkey) state.gamepadHotkey = p.gamepadHotkey;
  if (p.gamepadBindings) state.gamepadBindings = { ...state.gamepadBindings, ...p.gamepadBindings };
  if (p.deadzone !== undefined) {
    state.analogDeadzone = Number(p.deadzone) / 100;
    const dzS = document.getElementById("deadzoneSlider");
    const dzN = document.getElementById("deadzoneNum");
    if (dzS) dzS.value = p.deadzone;
    if (dzN) dzN.value = p.deadzone;
  }
  if (p.maxTravelMm !== undefined) {
    state.analogMaxMm = Number(p.maxTravelMm);
    const mtS = document.getElementById("maxTravelSlider");
    const mtN = document.getElementById("maxTravelNum");
    if (mtS) mtS.value = Math.round(state.analogMaxMm * 10);
    if (mtN) mtN.value = state.analogMaxMm.toFixed(1);
  }
  if (p.curve !== undefined) {
    state.analogCurve = Number(p.curve);
    const cS = document.getElementById("curveSlider");
    const cN = document.getElementById("curveNum");
    if (cS) cS.value = Math.round(state.analogCurve * 10);
    if (cN) cN.value = state.analogCurve.toFixed(1);
  }
  if (typeof window.refreshGamepadBindingsUI === "function") window.refreshGamepadBindingsUI();
}

async function loadSavedSettings() {
  try {
    const res = await fetch("/api/settings");
    if (res.ok) {
      const json = await res.json();
      if (json.ok && json.settings) {
        applyLoadedSettings(json.settings);
        logHid("Restored your saved colors, effect, and settings.", "ok");
        return;
      }
    }
  } catch { }
  try {
    const raw = localStorage.getItem("hive75_profile");
    if (raw) applyLoadedSettings(JSON.parse(raw));
  } catch { }
}

function wireEvents() {
  HARDWARE_MODES.forEach((m) => {
    const opt = document.createElement("option");
    opt.value = String(m.id);
    opt.textContent = m.name;
    els.hwModeSelect.appendChild(opt);
  });

  const saveCurrentModeConfig = () => {
    state.modeConfigs[state.mode] = {
      primary: els.primaryColor.value,
      secondary: els.secondaryColor.value,
      rainbow: state.effectRainbow,
    };
  };

  const loadModeConfig = (mode) => {
    const cfg = state.modeConfigs[mode];
    if (cfg) {
      if (cfg.primary) {
        els.primaryColor.value = cfg.primary;
        state.primary = hexToRgb(cfg.primary);
        els.primaryHex.textContent = cfg.primary.toUpperCase();
      }
      if (cfg.secondary) {
        els.secondaryColor.value = cfg.secondary;
        state.secondary = hexToRgb(cfg.secondary);
        els.secondaryHex.textContent = cfg.secondary.toUpperCase();
      }
      state.effectRainbow = Boolean(cfg.rainbow);
      if (els.effectRainbowToggle) els.effectRainbowToggle.checked = state.effectRainbow;
    } else {
      state.effectRainbow = false;
      if (els.effectRainbowToggle) els.effectRainbowToggle.checked = false;
    }
  };

  document.querySelectorAll(".mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      saveCurrentModeConfig();
      document.querySelectorAll(".mode-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.mode = btn.dataset.mode;
      loadModeConfig(state.mode);
      els.paintTools.hidden = state.mode !== "custom";
      if (els.audioTools) els.audioTools.hidden = state.mode !== "audio";
      if (els.gameTools) els.gameTools.hidden = state.mode !== "led_game";
      els.syncTools.hidden = !(state.mode === "screen" || state.mode === "edge_ambilight" || state.mode === "audio" || state.mode === "bass_pulse");
      scheduleSaveSettings();
    });
  });

  if (els.effectRainbowToggle) {
    els.effectRainbowToggle.addEventListener("change", (e) => {
      state.effectRainbow = e.target.checked;
      saveCurrentModeConfig();
      scheduleSaveSettings();
    });
  }

  if (els.audioStyleSelect) {
    els.audioStyleSelect.addEventListener("change", (e) => {
      state.audioStyle = e.target.value;
      scheduleSaveSettings();
    });
  }
  if (els.idleTimeoutSelect) {
    els.idleTimeoutSelect.addEventListener("change", (e) => {
      state.idleTimeoutSec = Number(e.target.value) || 0;
      state.idleSec = 0;
      state.idleFactor = 1.0;
      scheduleSaveSettings();
    });
  }
  if (els.volumeOverlayToggle) {
    els.volumeOverlayToggle.addEventListener("change", (e) => {
      state.volumeOverlayEnabled = e.target.checked;
      scheduleSaveSettings();
    });
  }
  if (els.hwHudToggle) {
    els.hwHudToggle.addEventListener("change", (e) => {
      state.hwHudEnabled = e.target.checked;
      scheduleSaveSettings();
    });
  }
  if (els.smartModToggle) {
    els.smartModToggle.addEventListener("change", (e) => {
      state.smartModEnabled = e.target.checked;
      scheduleSaveSettings();
    });
  }
  if (els.tactileWaveToggle) {
    els.tactileWaveToggle.addEventListener("change", (e) => {
      state.tactileWaveEnabled = e.target.checked;
      scheduleSaveSettings();
    });
  }

  // Keyboard LED Mini-Games (Reaction Test & Simon Says)
  const GAME_POOL = state.keys.filter((k) => /^Key[A-Z]$/.test(k.id)).map((k) => k.id);
  const spawnReactionTarget = () => {
    state.gameTargetKey = null;
    els.gameStatusText.textContent = "Wait for a green key...";
    setTimeout(() => {
      if (state.gameType !== "reaction" || state.mode !== "led_game") return;
      state.gameTargetKey = GAME_POOL[Math.floor(Math.random() * GAME_POOL.length)];
      state.gameTargetShownMs = performance.now();
      els.gameStatusText.textContent = `PRESS ${state.gameTargetKey.replace("Key", "")} NOW!`;
    }, 500 + Math.random() * 1100);
  };

  const playSimonSequence = () => {
    state.simonShowing = true;
    state.simonStep = 0;
    els.gameStatusText.textContent = `Round ${state.simonSeq.length}: Watch the keys...`;
    state.simonSeq.forEach((kId, idx) => {
      setTimeout(() => { state.simonLitKey = kId; }, idx * 650);
      setTimeout(() => { state.simonLitKey = null; }, idx * 650 + 420);
    });
    setTimeout(() => {
      state.simonShowing = false;
      els.gameStatusText.textContent = `Your turn! Repeat ${state.simonSeq.length} key(s).`;
    }, state.simonSeq.length * 650 + 100);
  };

  const startReactionBtn = document.getElementById("startReactionBtn");
  const startSimonBtn = document.getElementById("startSimonBtn");
  const startSnakeBtn = document.getElementById("startSnakeBtn");

  // Build 6-row grid for Snake game
  state.snakeRows = [0, 1, 2, 3, 4, 5].map((r) =>
    state.keys.filter((k) => k.row === r).sort((a, b) => a.x - b.x)
  );

  const spawnSnakeFood = () => {
    const candidates = [];
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < state.snakeRows[r].length; c++) {
        if (!state.snakeBody.some((s) => s.r === r && s.c === c)) {
          candidates.push({ r, c });
        }
      }
    }
    state.snakeFood = candidates[Math.floor(Math.random() * candidates.length)] || { r: 2, c: 5 };
  };

  const stepSnake = () => {
    if (state.mode !== "led_game" || state.gameType !== "snake" || state.snakeBody.length === 0) {
      clearInterval(state.snakeTimer);
      return;
    }
    state.snakeDir = state.snakeNextDir;
    const head = state.snakeBody[0];
    let nr = head.r + state.snakeDir.dr;
    let nc = head.c + state.snakeDir.dc;

    // Wrap or map closest X when moving vertically across staggered rows
    if (nr < 0 || nr >= 6) {
      // Wall hit
      state.gameFlash = { r: 255, g: 30, b: 30, untilMs: performance.now() + 450 };
      els.gameStatusText.textContent = `Game Over! Score: ${state.snakeScore} (Best: ${state.snakeBest}). Click Snake to play again.`;
      state.snakeBody = [];
      clearInterval(state.snakeTimer);
      return;
    }
    if (state.snakeDir.dr !== 0) {
      const curX = state.snakeRows[head.r][head.c].x;
      let bestC = 0, bestD = 99;
      state.snakeRows[nr].forEach((k, idx) => {
        const d = Math.abs(k.x - curX);
        if (d < bestD) { bestD = d; bestC = idx; }
      });
      nc = bestC;
    }
    if (nc < 0 || nc >= state.snakeRows[nr].length || state.snakeBody.some((s) => s.r === nr && s.c === nc)) {
      state.gameFlash = { r: 255, g: 30, b: 30, untilMs: performance.now() + 450 };
      els.gameStatusText.textContent = `Game Over! Score: ${state.snakeScore} (Best: ${state.snakeBest}). Click Snake to play again.`;
      state.snakeBody = [];
      clearInterval(state.snakeTimer);
      return;
    }

    const newHead = { r: nr, c: nc };
    state.snakeBody.unshift(newHead);
    if (state.snakeFood && nr === state.snakeFood.r && nc === state.snakeFood.c) {
      state.snakeScore++;
      if (state.snakeScore > state.snakeBest) state.snakeBest = state.snakeScore;
      els.gameStatusText.textContent = `Snake Score: ${state.snakeScore} (Best: ${state.snakeBest}) — Use Arrows or WASD!`;
      spawnSnakeFood();
    } else {
      state.snakeBody.pop();
    }
  };

  if (startReactionBtn) {
    startReactionBtn.addEventListener("click", () => {
      clearInterval(state.snakeTimer);
      state.gameType = "reaction";
      state.gameBestMs = null;
      spawnReactionTarget();
    });
  }
  if (startSimonBtn) {
    startSimonBtn.addEventListener("click", () => {
      clearInterval(state.snakeTimer);
      state.gameType = "simon";
      state.simonSeq = [GAME_POOL[Math.floor(Math.random() * GAME_POOL.length)]];
      playSimonSequence();
    });
  }
  if (startSnakeBtn) {
    startSnakeBtn.addEventListener("click", () => {
      clearInterval(state.snakeTimer);
      state.gameType = "snake";
      state.snakeScore = 0;
      state.snakeBody = [{ r: 2, c: 4 }, { r: 2, c: 3 }, { r: 2, c: 2 }];
      state.snakeDir = { dr: 0, dc: 1 };
      state.snakeNextDir = { dr: 0, dc: 1 };
      spawnSnakeFood();
      els.gameStatusText.textContent = `Snake Score: 0 (Best: ${state.snakeBest}) — Use Arrows or WASD!`;
      state.snakeTimer = setInterval(stepSnake, 300);
    });
  }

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
    saveCurrentModeConfig();
    scheduleSaveSettings();
  });
  els.secondaryColor.addEventListener("input", (e) => {
    state.secondary = hexToRgb(e.target.value);
    els.secondaryHex.textContent = e.target.value.toUpperCase();
    saveCurrentModeConfig();
    scheduleSaveSettings();
  });
  els.brightnessSlider.addEventListener("input", (e) => {
    state.brightness = Number(e.target.value) / 100;
    els.brightnessVal.textContent = `${e.target.value}%`;
    scheduleSaveSettings();
  });
  els.speedSlider.addEventListener("input", (e) => {
    state.speed = Number(e.target.value) / 100;
    els.speedVal.textContent = `${e.target.value}%`;
    scheduleSaveSettings();
  });
  els.sensitivitySlider.addEventListener("input", (e) => {
    state.sensitivity = Number(e.target.value) / 100;
    els.sensitivityVal.textContent = `${e.target.value}%`;
    scheduleSaveSettings();
  });

  document.getElementById("fillAllBtn").addEventListener("click", () => {
    state.keys.forEach((k) => (state.customColors[k.id] = [...state.primary]));
    scheduleSaveSettings();
  });
  document.getElementById("clearAllBtn").addEventListener("click", () => {
    state.customColors = {};
    scheduleSaveSettings();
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
  if (els.coolerModeSelect) {
    els.coolerModeSelect.addEventListener("change", () => {
      if (els.coolerModeSelect.value !== "sync") applyCoolerHardwareMode();
    });
  }
  if (els.coolerFanColor) {
    els.coolerFanColor.addEventListener("input", () => {
      if (els.coolerFanHex) els.coolerFanHex.textContent = els.coolerFanColor.value.toUpperCase();
      applyCoolerHardwareMode();
    });
  }
  if (els.coolerRingColor) {
    els.coolerRingColor.addEventListener("input", () => {
      if (els.coolerRingHex) els.coolerRingHex.textContent = els.coolerRingColor.value.toUpperCase();
      applyCoolerHardwareMode();
    });
  }
  els.applyHwBtn.addEventListener("click", applyHardwareMode);
  els.saveCustomHwBtn.addEventListener("click", saveCustomPerKeyToKeyboard);
  if (els.startSyncBtn) els.startSyncBtn.addEventListener("click", startLiveSync);

  els.liveStreamToggle.addEventListener("change", async (e) => {
    scheduleSaveSettings();
    if (!e.target.checked && (state.nativeHid || state.hidDevice?.opened)) {
      try {
        await sendPacketAndWait(buildPacket(CMD.CLOSE_TB_LIGHT, []));
        logHid("Exited live stream mode.", "ok");
      } catch { }
    } else if (e.target.checked) {
      logHid("Streaming live studio effects to keyboard...", "ok");
    }
  });

  window.addEventListener("keydown", (e) => {
    state.idleSec = 0;
    if (state.mode === "led_game" && !state.listeningTarget) {
      if (state.gameType === "reaction" && state.gameTargetKey) {
        if (e.code === state.gameTargetKey) {
          const ms = Math.round(performance.now() - state.gameTargetShownMs);
          if (!state.gameBestMs || ms < state.gameBestMs) state.gameBestMs = ms;
          state.gameFlash = { r: 255, g: 215, b: 0, untilMs: performance.now() + 200 };
          els.gameStatusText.textContent = `Hit in ${ms} ms! (Best: ${state.gameBestMs} ms)`;
          spawnReactionTarget();
        } else {
          state.gameFlash = { r: 255, g: 30, b: 30, untilMs: performance.now() + 200 };
          els.gameStatusText.textContent = `Wrong key! Expected ${state.gameTargetKey.replace("Key", "")}`;
        }
      } else if (state.gameType === "simon" && !state.simonShowing && state.simonSeq.length > 0) {
        if (e.code === state.simonSeq[state.simonStep]) {
          state.simonLitKey = e.code;
          setTimeout(() => { state.simonLitKey = null; }, 160);
          state.simonStep++;
          if (state.simonStep >= state.simonSeq.length) {
            state.gameFlash = { r: 0, g: 255, b: 120, untilMs: performance.now() + 250 };
            state.simonSeq.push(GAME_POOL[Math.floor(Math.random() * GAME_POOL.length)]);
            setTimeout(playSimonSequence, 450);
          }
        } else {
          const score = state.simonSeq.length - 1;
          state.gameFlash = { r: 255, g: 30, b: 30, untilMs: performance.now() + 450 };
          els.gameStatusText.textContent = `Game Over! Score: ${score} round(s). Click Simon Says to retry.`;
          state.simonSeq = [];
        }
      } else if (state.gameType === "snake" && state.snakeBody.length > 0) {
        const d = state.snakeDir;
        if ((e.code === "ArrowUp" || e.code === "KeyW") && d.dr !== 1) {
          e.preventDefault(); state.snakeNextDir = { dr: -1, dc: 0 };
        } else if ((e.code === "ArrowDown" || e.code === "KeyS") && d.dr !== -1) {
          e.preventDefault(); state.snakeNextDir = { dr: 1, dc: 0 };
        } else if ((e.code === "ArrowLeft" || e.code === "KeyA") && d.dc !== 1) {
          e.preventDefault(); state.snakeNextDir = { dr: 0, dc: -1 };
        } else if ((e.code === "ArrowRight" || e.code === "KeyD") && d.dc !== -1) {
          e.preventDefault(); state.snakeNextDir = { dr: 0, dc: 1 };
        }
      }
    }
    if (state.listeningTarget) {
      e.preventDefault();
      if (state.listeningTarget === "hotkey") {
        state.gamepadHotkey = e.code;
        logAnalog(`Toggle Hotkey set to ${e.code}`, "ok");
      } else {
        state.gamepadBindings[state.listeningTarget] = e.code;
        logAnalog(`Bound ${state.listeningTarget} → ${e.code}`, "ok");
      }
      state.listeningTarget = null;
      window.refreshGamepadBindingsUI();
      syncGamepadConfig();
      scheduleSaveSettings();
      return;
    }
    state.digitalHeld[e.code] = true;
    const key = state.keys.find((k) => k.id === e.code);
    if (!key) return;
    key.el.classList.add("pressed");
    if (state.mode === "ripple" || state.mode === "shockwave") state.ripples.push({ x: key.x, y: key.y, t: performance.now() });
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

  const processAnalogBytes = (arr) => {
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

  const onAnalogInput = (ev) => {
    if (ev.reportId !== 7) return;
    processAnalogBytes(new Uint8Array(ev.data.buffer));
  };

  let analogPollTimer = null;
  toggleAnalogBtn.addEventListener("click", async () => {
    if (!state.nativeHid && !state.hidDevice?.opened) return logAnalog("Connect your HIVE 75 HE first!", "warn");
    state.analogActive = !state.analogActive;
    try {
      if (state.analogActive) {
        prevAnalogKey = 255;
        prevAnalogLow6 = 4095;
        if (!state.nativeHid && state.hidDevice) {
          state.hidDevice.addEventListener("inputreport", onAnalogInput);
          await sendPacketAndWait(buildPacket(CMD.ANALOG_TEST, [0x01]));
        } else {
          await fetch("/api/hid/send", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ reportId: 6, data: Array.from(buildPacket(CMD.ANALOG_TEST, [0x01])), expectReply: false }),
          });
          clearInterval(analogPollTimer);
          analogPollTimer = setInterval(async () => {
            if (!state.analogActive) return;
            try {
              const r = await fetch("/api/hid/analog");
              if (r.ok) {
                const j = await r.json();
                (j.packets || []).forEach((p) => processAnalogBytes(p));
              }
            } catch { }
          }, 25);
        }
        toggleAnalogBtn.textContent = "Stop Analog Test (0x36)";
        logAnalog("0x36 Analog Travel active (listening on COL06 reportId=0x07)! Slowly press W/A/S/D/Space/Shift.", "ok");
      } else {
        clearInterval(analogPollTimer);
        if (!state.nativeHid && state.hidDevice) {
          state.hidDevice.removeEventListener("inputreport", onAnalogInput);
          await sendPacketAndWait(buildPacket(CMD.ANALOG_TEST, [0x00]));
        } else {
          await fetch("/api/hid/send", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ reportId: 6, data: Array.from(buildPacket(CMD.ANALOG_TEST, [0x00])), expectReply: false }),
          });
        }
        toggleAnalogBtn.textContent = "Start Analog Test (0x36)";
        logAnalog("Exited 0x36 Analog Simulation Test mode.", "ok");
      }
    } catch (err) {
      state.analogActive = false;
      clearInterval(analogPollTimer);
      toggleAnalogBtn.textContent = "Start Analog Test (0x36)";
      logAnalog(`0x36 command error: ${err.message}`, "warn");
    }
  });

  const dzSlider = document.getElementById("deadzoneSlider");
  const dzNum = document.getElementById("deadzoneNum");
  const mtSlider = document.getElementById("maxTravelSlider");
  const mtNum = document.getElementById("maxTravelNum");
  const cvSlider = document.getElementById("curveSlider");
  const cvNum = document.getElementById("curveNum");

  const setDeadzone = (pct) => {
    const v = Math.max(0, Math.min(50, Number(pct) || 0));
    state.analogDeadzone = v / 100;
    dzSlider.value = v;
    dzNum.value = v;
    syncGamepadConfig();
    scheduleSaveSettings();
  };
  const setMaxTravel = (mm) => {
    const v = Math.max(0.5, Math.min(4.0, Number(mm) || 3.6));
    state.analogMaxMm = v;
    mtSlider.value = Math.round(v * 10);
    mtNum.value = v.toFixed(1);
    syncGamepadConfig();
    scheduleSaveSettings();
  };
  const setCurve = (c) => {
    const v = Math.max(0.3, Math.min(3.0, Number(c) || 1.0));
    state.analogCurve = v;
    cvSlider.value = Math.round(v * 10);
    cvNum.value = v.toFixed(1);
    syncGamepadConfig();
    scheduleSaveSettings();
  };

  dzSlider.addEventListener("input", (e) => setDeadzone(e.target.value));
  dzNum.addEventListener("input", (e) => setDeadzone(e.target.value));
  mtSlider.addEventListener("input", (e) => setMaxTravel(Number(e.target.value) / 10));
  mtNum.addEventListener("input", (e) => setMaxTravel(e.target.value));
  cvSlider.addEventListener("input", (e) => setCurve(Number(e.target.value) / 10));
  cvNum.addEventListener("input", (e) => setCurve(e.target.value));

  const toggleGamepadModeBtn = document.getElementById("toggleGamepadModeBtn");
  const rebindHotkeyBtn = document.getElementById("rebindHotkeyBtn");
  const vigemStatusEl = document.getElementById("vigemStatus");
  const vigemDownloadLink = document.getElementById("vigemDownloadLink");

  const shortKeyLabel = (code) => (code || "-").replace(/^Key/, "").replace(/^Digit/, "");

  const syncGamepadConfig = () => {
    fetch("/api/gamepad/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        enabled: state.gamepadEnabled,
        hotkey: state.gamepadHotkey,
        bindings: state.gamepadBindings,
        deadzone: state.analogDeadzone,
        maxTravelMm: state.analogMaxMm,
        curve: state.analogCurve,
      }),
    }).catch(() => { });
  };

  window.refreshGamepadBindingsUI = () => {
    document.querySelectorAll(".pad-btn").forEach((btn) => {
      const name = btn.dataset.btn;
      btn.classList.toggle("listening", state.listeningTarget === name);
      const tag = btn.querySelector(".bind-tag");
      if (tag) tag.textContent = shortKeyLabel(state.gamepadBindings[name]);
    });
    rebindHotkeyBtn.textContent = state.listeningTarget === "hotkey" ? "Press key..." : shortKeyLabel(state.gamepadHotkey);
    toggleGamepadModeBtn.textContent = state.gamepadEnabled ? `Gamepad Mode: ON (${shortKeyLabel(state.gamepadHotkey)})` : `Gamepad Mode: OFF (${shortKeyLabel(state.gamepadHotkey)})`;
    toggleGamepadModeBtn.classList.toggle("btn-accent", state.gamepadEnabled);
    toggleGamepadModeBtn.classList.toggle("btn-primary", !state.gamepadEnabled);
  };

  document.querySelectorAll(".pad-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.listeningTarget = btn.dataset.btn;
      window.refreshGamepadBindingsUI();
      logAnalog(`Press any keyboard key to bind to ${btn.dataset.btn}...`);
    });
  });

  rebindHotkeyBtn.addEventListener("click", () => {
    state.listeningTarget = "hotkey";
    window.refreshGamepadBindingsUI();
    logAnalog("Press any keyboard key to set as the global Gamepad Mode toggle hotkey...");
  });

  toggleGamepadModeBtn.addEventListener("click", () => {
    state.gamepadEnabled = !state.gamepadEnabled;
    window.refreshGamepadBindingsUI();
    syncGamepadConfig();
    logAnalog(state.gamepadEnabled ? "Gamepad Mode ON!" : "Gamepad Mode OFF (Normal Keyboard).", "ok");
  });

  document.getElementById("presetRacingBtn").addEventListener("click", () => {
    state.gamepadBindings = {
      ...state.gamepadBindings,
      LS_UP: "KeyW", LS_DOWN: "KeyS", LS_LEFT: "KeyA", LS_RIGHT: "KeyD",
      RT: "KeyW", LT: "KeyS", A: "Space", B: "KeyE", X: "KeyQ", Y: "KeyR",
      LB: "KeyZ", RB: "KeyC",
    };
    window.refreshGamepadBindingsUI();
    syncGamepadConfig();
    scheduleSaveSettings();
    logAnalog("Loaded Racing preset.", "ok");
  });

  document.getElementById("presetActionBtn").addEventListener("click", () => {
    state.gamepadBindings = {
      ...state.gamepadBindings,
      LS_UP: "KeyW", LS_DOWN: "KeyS", LS_LEFT: "KeyA", LS_RIGHT: "KeyD",
      A: "Space", B: "KeyC", X: "KeyF", Y: "Digit1",
      LB: "Tab", RB: "KeyE", LT: "KeyQ", RT: "KeyR", L3: "ShiftLeft",
    };
    window.refreshGamepadBindingsUI();
    syncGamepadConfig();
    scheduleSaveSettings();
    logAnalog("Loaded Action / RPG preset.", "ok");
  });

  document.getElementById("resetGamepadBtn").addEventListener("click", () => {
    state.gamepadBindings = {
      LT: "KeyQ", LB: "Tab", RT: "KeyE", RB: "KeyR",
      Back: "Backspace", Start: "Enter",
      LS_UP: "KeyW", LS_DOWN: "KeyS", LS_LEFT: "KeyA", LS_RIGHT: "KeyD", L3: "ShiftLeft",
      DPAD_UP: "ArrowUp", DPAD_DOWN: "ArrowDown", DPAD_LEFT: "ArrowLeft", DPAD_RIGHT: "ArrowRight",
      RS_UP: "KeyI", RS_DOWN: "KeyK", RS_LEFT: "KeyJ", RS_RIGHT: "KeyL", R3: "KeyM",
      Y: "Digit1", X: "KeyF", B: "KeyC", A: "Space",
    };
    window.refreshGamepadBindingsUI();
    syncGamepadConfig();
    scheduleSaveSettings();
    logAnalog("Reset gamepad bindings to default.", "ok");
  });

  window.refreshGamepadBindingsUI();
  syncGamepadConfig();

  setInterval(async () => {
    if (document.getElementById("tabGamepad").hidden && !state.gamepadEnabled) return;
    try {
      const r = await fetch("/api/gamepad/status");
      if (r.ok) {
        const s = await r.json();
        if (s.enabled !== state.gamepadEnabled) {
          state.gamepadEnabled = s.enabled;
          window.refreshGamepadBindingsUI();
        }
        if (s.travel && state.gamepadEnabled) {
          state.analogTravel = s.travel;
        }
        if (s.vigemInstalled) {
          vigemStatusEl.textContent = "ViGEmBus Driver: INSTALLED (Xbox 360 Controller Active)";
          vigemStatusEl.style.color = "#22c55e";
          vigemDownloadLink.style.display = "none";
        } else {
          vigemStatusEl.textContent = "ViGEmBus Driver not installed yet — install once so PC games detect the virtual Xbox 360 controller.";
          vigemStatusEl.style.color = "#f59e0b";
          vigemDownloadLink.style.display = "inline-block";
        }
      }
    } catch { }
  }, 100);

  setInterval(() => {
    if (document.getElementById("tabGamepad").hidden) return;
    const valByCode = (code) => {
      if (!code) return 0;
      const useAnalog = state.analogActive || state.gamepadEnabled;
      const raw = useAnalog ? (state.analogTravel[code] ?? (state.digitalHeld[code] ? 1 : 0)) : (state.digitalHeld[code] ? 1 : 0);
      const scaled = Math.min(1, (raw * 4.0) / Math.max(0.5, state.analogMaxMm));
      return scaled <= state.analogDeadzone ? 0 : Math.min(1, (scaled - state.analogDeadzone) / (1 - state.analogDeadzone));
    };
    const b = state.gamepadBindings;
    const w = valByCode(b.LS_UP), s = valByCode(b.LS_DOWN), a = valByCode(b.LS_LEFT), d = valByCode(b.LS_RIGHT);
    const x = Math.max(-1, Math.min(1, d - a));
    const y = Math.max(-1, Math.min(1, w - s));
    document.getElementById("stickDot").style.left = `${50 + x * 42}%`;
    document.getElementById("stickDot").style.top = `${50 - y * 42}%`;
    document.getElementById("stickReadout").textContent = `X: ${x.toFixed(2)} · Y: ${y.toFixed(2)}`;
    document.querySelectorAll(".pad-btn").forEach((btn) => {
      const code = b[btn.dataset.btn];
      btn.classList.toggle("active-press", Boolean(code && valByCode(code) > 0.1));
    });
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
}

buildKeyboard();
fitKeyboardToFrame();
window.addEventListener("resize", fitKeyboardToFrame);
wireEvents();
loadSavedSettings();
autoReconnect();
initCooler();
checkGithubUpdate();
requestAnimationFrame(renderLoop);
