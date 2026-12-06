"use client";

import { UAParser } from "ua-parser-js";

// WebGL debug extension type
interface WEBGL_debug_renderer_info {
  UNMASKED_VENDOR_WEBGL: number;
  UNMASKED_RENDERER_WEBGL: number;
}

export interface DevicePayload {
  browser: string | null;
  browserVersion: string | null;
  operatingSystem: string | null;
  screenResolution: string | null;
  timezone: string | null;
  language: string | null;
  platform: string | null;
  hardwareConcurrency: number | null;
  deviceMemory: number | null;
  touchSupport: boolean;
  userAgent: string | null;
  canvasFingerprint: string | null;
  webglFingerprint: string | null;
  gpuFamily: string | null;
  webdriverDetected: boolean;
  headlessBrowser: boolean;
  browserPluginsCount: number;
  cookiesEnabled: boolean;
  localStorageEnabled: boolean;
  sessionStorageEnabled: boolean;
  incognitoDetected: boolean;
}

/** Generate a simple canvas fingerprint hash */
function getCanvasFingerprint(): string | null {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 200;
    canvas.height = 50;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.textBaseline = "top";
    ctx.font = "14px Arial";
    ctx.fillStyle = "#f60";
    ctx.fillRect(125, 1, 62, 20);
    ctx.fillStyle = "#069";
    ctx.fillText("ResearchFingerprint", 2, 15);
    ctx.fillStyle = "rgba(102, 204, 0, 0.7)";
    ctx.fillText("ResearchFingerprint", 4, 17);

    const dataUrl = canvas.toDataURL();
    // Simple hash from the data URL
    let hash = 0;
    for (let i = 0; i < dataUrl.length; i++) {
      const char = dataUrl.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0;
    }
    return hash.toString(16);
  } catch {
    return null;
  }
}

/**
 * Extract the GPU family from the WebGL unmasked renderer string
 * (e.g. "ANGLE (NVIDIA, ... GeForce ...)"). Maps to the model's
 * `gpu_family` categorical: AMD | Apple Silicon | Intel | NVIDIA |
 * Qualcomm Adreno | Virtual/Headless | Other.
 */
function getGpuFamily(): string | null {
  try {
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl") || canvas.getContext("experimental-webgl")) as WebGLRenderingContext | null;
    if (!gl) return null;
    const debugInfo = gl.getExtension("WEBGL_debug_renderer_info") as WEBGL_debug_renderer_info | null;
    if (!debugInfo) return null;
    const renderer = String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) ?? "");
    const r = renderer.toLowerCase();
    if (r.includes("swiftshader") || r.includes("llvmpipe") || r.includes("software") || r.includes("headless")) return "Virtual/Headless";
    if (r.includes("apple") || r.includes("m1") || r.includes("m2") || r.includes("m3") || r.includes("m4")) return "Apple Silicon";
    if (r.includes("nvidia") || r.includes("geforce")) return "NVIDIA";
    if (r.includes("amd") || r.includes("radeon")) return "AMD";
    if (r.includes("qualcomm") || r.includes("adreno")) return "Qualcomm Adreno";
    if (r.includes("intel")) return "Intel";
    return "Other";
  } catch {
    return null;
  }
}

/** Generate a simple WebGL fingerprint hash */
function getWebGLFingerprint(): string | null {
  try {
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl") || canvas.getContext("experimental-webgl")) as WebGLRenderingContext | null;
    if (!gl) return null;

    const debugInfo = gl.getExtension("WEBGL_debug_renderer_info") as WEBGL_debug_renderer_info | null;
    if (!debugInfo) return null;

    const vendor = gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL);
    const renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
    const raw = `${vendor}|${renderer}`;

    let hash = 0;
    for (let i = 0; i < raw.length; i++) {
      const char = raw.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0;
    }
    return hash.toString(16);
  } catch {
    return null;
  }
}

/** Detect headless browser indicators */
function detectHeadless(): boolean {
  if (typeof window === "undefined") return false;

  // Check navigator properties that headless browsers often expose
  const nav = window.navigator as Navigator & {
    webdriver?: boolean;
    userAgent?: string;
    plugins?: PluginArray;
    languages?: string[];
  };

  // Known headless user agent strings
  const ua = (nav.userAgent || "").toLowerCase();
  const headlessIndicators = [
    "headlesschrome",
    "phantomjs",
    "puppeteer",
    "selenium",
    "nightmare",
    "jsdom",
    "node-fetch",
  ];

  if (headlessIndicators.some((h) => ua.includes(h))) return true;

  // Check for missing plugins (headless browsers typically have 0)
  if (nav.plugins && nav.plugins.length === 0 && !ua.includes("mobile")) return true;

  // Check for missing languages
  if (!nav.languages || nav.languages.length === 0) return true;

  return false;
}

/** Detect if browser is in incognito/private mode */
function detectIncognito(): boolean {
  if (typeof window === "undefined") return false;

  try {
    // Method 1: Check if private browsing storage is available
    const storage = window.localStorage;
    const testKey = "__incognito_test__";
    storage.setItem(testKey, "1");
    storage.removeItem(testKey);
    // If we get here, storage works — not a reliable test alone
  } catch {
    // localStorage blocked = likely incognito
    return true;
  }

  try {
    // Method 2: Check if FileSystem API is available (blocked in incognito)
    const requestFileSystem =
      (window as unknown as Record<string, unknown>)["requestFileSystem"] ||
      (window as unknown as Record<string, unknown>)["webkitRequestFileSystem"];
    if (typeof requestFileSystem === "function") {
      return false; // FileSystem available = not incognito
    }
  } catch {
    // Ignore
  }

  return false;
}

/**
 * Collects device / browser fingerprint-style context from the current window.
 * Includes advanced fingerprinting: canvas, WebGL, headless detection, etc.
 */
export function collectDeviceInfo(): DevicePayload {
  if (typeof window === "undefined") {
    return {
      browser: null,
      browserVersion: null,
      operatingSystem: null,
      screenResolution: null,
      timezone: null,
      language: null,
      platform: null,
      hardwareConcurrency: null,
      deviceMemory: null,
      touchSupport: false,
      userAgent: null,
      canvasFingerprint: null,
      webglFingerprint: null,
      gpuFamily: null,
      webdriverDetected: false,
      headlessBrowser: false,
      browserPluginsCount: 0,
      cookiesEnabled: false,
      localStorageEnabled: false,
      sessionStorageEnabled: false,
      incognitoDetected: false,
    };
  }

  const parser = new UAParser(window.navigator.userAgent);
  const browserInfo = parser.getBrowser();
  const osInfo = parser.getOS();

  const nav = window.navigator as Navigator & {
    deviceMemory?: number;
    userAgentData?: { platform?: string };
    webdriver?: boolean;
  };

  // Check storage availability
  let cookiesEnabled = false;
  let localStorageEnabled = false;
  let sessionStorageEnabled = false;

  try {
    cookiesEnabled = navigator.cookieEnabled;
  } catch {
    cookiesEnabled = false;
  }

  try {
    localStorageEnabled = !!window.localStorage;
  } catch {
    localStorageEnabled = false;
  }

  try {
    sessionStorageEnabled = !!window.sessionStorage;
  } catch {
    sessionStorageEnabled = false;
  }

  return {
    browser: browserInfo.name ?? null,
    browserVersion: browserInfo.version ?? null,
    operatingSystem: osInfo.name
      ? `${osInfo.name}${osInfo.version ? " " + osInfo.version : ""}`
      : null,
    screenResolution: `${window.screen.width}x${window.screen.height}`,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone ?? null,
    language: window.navigator.language ?? null,
    platform: nav.userAgentData?.platform ?? window.navigator.platform ?? null,
    hardwareConcurrency: window.navigator.hardwareConcurrency ?? null,
    deviceMemory: nav.deviceMemory ?? null,
    touchSupport: "ontouchstart" in window || window.navigator.maxTouchPoints > 0,
    userAgent: window.navigator.userAgent ?? null,
    canvasFingerprint: getCanvasFingerprint(),
    webglFingerprint: getWebGLFingerprint(),
    gpuFamily: getGpuFamily(),
    webdriverDetected: nav.webdriver === true,
    headlessBrowser: detectHeadless(),
    browserPluginsCount: window.navigator.plugins?.length ?? 0,
    cookiesEnabled,
    localStorageEnabled,
    sessionStorageEnabled,
    incognitoDetected: detectIncognito(),
  };
}
