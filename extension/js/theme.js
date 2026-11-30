export const THEME_CHANGED_EVENT = "com.adobe.csxs.events.ThemeColorChanged";

function clampChannel(value) {
  return Math.max(0, Math.min(255, Math.round(Number(value) || 0)));
}

function readColor(value, fallback) {
  const color = value?.color || value;
  if (!color || color.red === undefined) return fallback;
  return {
    r: clampChannel(color.red),
    g: clampChannel(color.green),
    b: clampChannel(color.blue),
  };
}

function mix(color, target, amount) {
  return {
    r: color.r + (target.r - color.r) * amount,
    g: color.g + (target.g - color.g) * amount,
    b: color.b + (target.b - color.b) * amount,
  };
}

function cssColor(color) {
  return `rgb(${clampChannel(color.r)}, ${clampChannel(color.g)}, ${clampChannel(color.b)})`;
}

function luminance(color) {
  return (color.r * 0.2126 + color.g * 0.7152 + color.b * 0.0722) / 255;
}

function readableText(background) {
  return luminance(background) > 0.55 ? "rgb(20, 20, 20)" : "rgb(248, 248, 248)";
}

export function detectPlatform(platform = "", userAgent = "") {
  const source = `${platform} ${userAgent}`.toLowerCase();
  if (source.includes("win")) return "windows";
  if (source.includes("mac")) return "mac";
  return "other";
}

export function platformFontStack(platform) {
  if (platform === "windows") {
    return '"Segoe UI Variable", "Segoe UI", Arial, sans-serif';
  }
  if (platform === "mac") {
    return '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", sans-serif';
  }
  return 'Arial, "Helvetica Neue", sans-serif';
}

export function createThemeTokens(appSkinInfo = {}, platform = "mac") {
  const panel = readColor(appSkinInfo.panelBackgroundColor, { r: 50, g: 50, b: 50 });
  const accent = readColor(appSkinInfo.systemHighlightColor, { r: 38, g: 128, b: 235 });
  const dark = luminance(panel) < 0.5;
  const lightTarget = { r: 255, g: 255, b: 255 };
  const darkTarget = { r: 0, g: 0, b: 0 };
  const hostFont = String(appSkinInfo.baseFontFamily || "").trim();
  const fallbackFont = platformFontStack(platform);
  const fontFamily = hostFont
    ? `"${hostFont.replace(/"/g, "\\\"")}", ${fallbackFont}`
    : fallbackFont;
  const fontSize = Math.max(10, Math.min(14, Number(appSkinInfo.baseFontSize) || 12));

  return {
    theme: dark ? "dark" : "light",
    values: {
      "--ae-panel-bg": cssColor(panel),
      "--ae-header-bg": cssColor(mix(panel, dark ? darkTarget : lightTarget, 0.05)),
      "--ae-control-bg": cssColor(mix(panel, dark ? lightTarget : darkTarget, 0.08)),
      "--ae-control-hover": cssColor(mix(panel, dark ? lightTarget : darkTarget, 0.14)),
      "--ae-control-active": cssColor(mix(panel, dark ? darkTarget : lightTarget, 0.1)),
      "--ae-field-bg": cssColor(mix(panel, darkTarget, dark ? 0.2 : 0.08)),
      "--ae-preview-bg": cssColor(mix(panel, darkTarget, dark ? 0.66 : 0.25)),
      "--ae-border": cssColor(mix(panel, dark ? lightTarget : darkTarget, 0.2)),
      "--ae-divider": cssColor(mix(panel, dark ? lightTarget : darkTarget, 0.12)),
      "--ae-text": readableText(panel),
      "--ae-text-muted": cssColor(mix(panel, dark ? lightTarget : darkTarget, 0.58)),
      "--ae-text-disabled": cssColor(mix(panel, dark ? lightTarget : darkTarget, 0.36)),
      "--ae-accent": cssColor(accent),
      "--ae-accent-text": readableText(accent),
      "--ae-error": dark ? "rgb(255, 132, 124)" : "rgb(180, 32, 28)",
      "--ae-font-family": fontFamily,
      "--ae-font-size": `${fontSize}px`,
    },
  };
}

function readHostEnvironment(host) {
  if (!host || typeof host.getHostEnvironment !== "function") return null;
  try {
    const environment = host.getHostEnvironment();
    return typeof environment === "string" ? JSON.parse(environment) : environment;
  } catch (error) {
    return null;
  }
}

export function applyHostTheme({
  host = window.__adobe_cep__,
  root = document.documentElement,
  navigatorObject = window.navigator,
} = {}) {
  const platform = detectPlatform(navigatorObject.platform, navigatorObject.userAgent);
  const environment = readHostEnvironment(host);
  const tokens = createThemeTokens(environment?.appSkinInfo || {}, platform);
  root.dataset.platform = platform;
  root.dataset.theme = tokens.theme;
  root.style.colorScheme = tokens.theme;
  for (const [name, value] of Object.entries(tokens.values)) {
    root.style.setProperty(name, value);
  }
  return tokens;
}

export function initializeHostTheme() {
  const host = window.__adobe_cep__;
  const refresh = () => applyHostTheme();
  refresh();
  if (host && typeof host.addEventListener === "function") {
    host.addEventListener(THEME_CHANGED_EVENT, refresh);
  }
  window.addEventListener("focus", refresh);
}
