/**
 * Local map from a Shopify product handle to a 3D file. Shopify is not
 * written. getShopifyProducts stays edges[].node.
 *
 * To add a hero piece:
 * 1. Export a GLB (web and Android) and, for iOS AR, a USDZ. See the PR
 *    notes for CLO3D settings, size, and polygon budget.
 * 2. Host it at https on a host listed in MODEL_HOSTS. The path ends in
 *    .glb or .usdz. The server must send Access-Control-Allow-Origin.
 *    The Mint placeholder is the one hash URL without an extension.
 * 3. Add a row to HERO_MODELS keyed by the product handle.
 * 4. Leave HERO_3D_VIEWER off. Set EXPO_PUBLIC_HERO_3D=true to preview.
 */

import { isAthosMerch } from './athosCatalog';
import { isJukeMerch, type JukeFields } from './jukeCatalog';

/** Pinned model-viewer build. Loaded only after a hero stage mounts. */
export const MODEL_VIEWER_SCRIPT_URL = 'https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js';

/**
 * Draco and KTX2 decoders fetched by that model-viewer build, and only when
 * the file uses those encodings. Uncompressed GLBs do not request them.
 */
const DECODER_PREFIXES = [
  'https://www.gstatic.com/draco/versioned/decoders/1.5.6/',
  'https://www.gstatic.com/basis-universal/versioned/2021-04-15-ba1c3e4/',
];

/** Hosts a hero file may be loaded from. Add a host here before using it. */
const MODEL_HOSTS = new Set(['cdn.mint.gg']);

const MINT_ARTIFACT = /^\/owned-artifacts\/[a-f0-9]{64}$/;
const STAGE_ID = /^[a-z0-9-]{8,40}$/;

export type HeroModelEntry = {
  handle: string;
  placeholder: true;
  /** Short on-screen explanation. This is not the photographed garment. */
  label: string;
  sourceName: string;
  sourceUrl: string;
  license: 'CC0-1.0';
  /** glTF binary for web and Android. */
  glbUrl: string;
  /** USDZ for iOS AR Quick Look. Omit when the file does not exist. */
  usdzUrl?: string;
};

/**
 * White Crew Neck T-Shirt by Mint, CC0 1.0.
 * https://mint.gg/free-3d-models/white-crew-neck-t-shirt
 * 19,440 triangles, 1.2 MB, textures embedded. Not an Only The Finest garment.
 */
const PLACEHOLDER_GLB_URL = 'https://cdn.mint.gg/owned-artifacts/458fae7dde065a18127e6184bf8186b06641f20e89aa858e45153e5352874b62';

export const HERO_MODELS: Record<string, HeroModelEntry> = {
  'king-of-the-jungle-tee': {
    handle: 'king-of-the-jungle-tee',
    placeholder: true,
    label: 'Placeholder garment. Not the photographed print.',
    sourceName: 'White Crew Neck T-Shirt',
    sourceUrl: 'https://mint.gg/free-3d-models/white-crew-neck-t-shirt',
    license: 'CC0-1.0',
    glbUrl: PLACEHOLDER_GLB_URL,
  },
};

type ModelKind = 'glb' | 'usdz';

function httpsUrl(raw: string): URL | null {
  const value = raw.trim();
  if (!value || /[\s"'<>]/.test(value) || value.length > 2000) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.hash) return null;
  return url;
}

export function isAllowedModelUrl(raw: string, kind: ModelKind): boolean {
  const url = httpsUrl(raw);
  if (!url || !MODEL_HOSTS.has(url.hostname.toLowerCase())) return false;
  const path = url.pathname;
  if (kind === 'usdz') return path.toLowerCase().endsWith('.usdz');
  if (path.toLowerCase().endsWith('.glb')) return true;
  return url.hostname.toLowerCase() === 'cdn.mint.gg' && MINT_ARTIFACT.test(path);
}

function productFields(product: JukeFields): JukeFields {
  return {
    id: product.id,
    handle: product.handle,
    title: product.title,
    vendor: product.vendor,
    productType: product.productType,
    collection: product.collection,
    tags: product.tags,
    url: product.url,
  };
}

export function heroModelFor(product: JukeFields | null | undefined): HeroModelEntry | null {
  if (!product) return null;
  const fields = productFields(product);
  if (isJukeMerch(fields) || isAthosMerch(fields)) return null;
  const key = (fields.handle ?? '').trim().toLowerCase();
  const entry = HERO_MODELS[key];
  if (!entry || entry.handle !== key) return null;
  if (!isAllowedModelUrl(entry.glbUrl, 'glb')) return null;
  if (entry.usdzUrl && !isAllowedModelUrl(entry.usdzUrl, 'usdz')) return null;
  return entry;
}

export function heroDropProduct<T extends JukeFields & { handle: string }>(
  products: readonly T[],
  enabled: boolean,
): T | null {
  if (!enabled) return null;
  return products.find((product) => heroModelFor(product)) ?? null;
}

export type ModelStageInput = {
  stageId: string;
  glbUrl: string;
  usdzUrl?: string;
  title: string;
  autoSpin: boolean;
  background: string;
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function stageBackground(value: string): string {
  return /^#[0-9a-f]{6}$/i.test(value) ? value : '#0a0a0a';
}

/** HTML document for the web iframe and the native WebView. Null when the file URL is not allowed. */
export function modelStageDocument(input: ModelStageInput): string | null {
  if (!STAGE_ID.test(input.stageId)) return null;
  if (!isAllowedModelUrl(input.glbUrl, 'glb')) return null;
  const usdz = input.usdzUrl && isAllowedModelUrl(input.usdzUrl, 'usdz') ? input.usdzUrl : '';
  const background = stageBackground(input.background);
  const spin = input.autoSpin
    ? 'auto-rotate auto-rotate-delay="0" rotation-per-second="12deg"'
    : '';
  const ios = usdz ? `ios-src="${escapeHtml(usdz)}" ar` : '';
  const alt = escapeHtml(`Placeholder 3D garment for ${input.title}. Not the photographed piece.`);
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<style>
  html, body { margin: 0; height: 100%; background: ${background}; }
  model-viewer { width: 100%; height: 100%; background: ${background}; touch-action: none; }
</style>
<script type="module" src="${MODEL_VIEWER_SCRIPT_URL}"></script>
</head>
<body>
<model-viewer id="stage" src="${escapeHtml(input.glbUrl)}" alt="${alt}" camera-controls interaction-prompt="none" camera-orbit="30deg 75deg 105%" min-camera-orbit="auto auto 55%" max-camera-orbit="auto auto 220%" shadow-intensity="0.35" ${spin} ${ios}></model-viewer>
<script>
  (function () {
    var stageId = "${input.stageId}";
    window.__otfReport = function (status) {
      var payload = JSON.stringify({ type: "otf-model", id: stageId, status: status });
      var bridge = window.ReactNativeWebView;
      if (bridge && typeof bridge.postMessage === "function") bridge.postMessage(payload);
      if (window.parent && window.parent !== window) window.parent.postMessage(payload, "*");
    };
    setTimeout(function () {
      if (!window.customElements || !customElements.get("model-viewer")) window.__otfReport("error");
    }, 8000);
  })();
</script>
<script type="module">
  const viewer = document.getElementById("stage");
  const report = window.__otfReport;
  const webgl = () => {
    try {
      const canvas = document.createElement("canvas");
      return !!(canvas.getContext("webgl") || canvas.getContext("webgl2"));
    } catch (err) {
      return false;
    }
  };
  if (!viewer || !webgl()) {
    report("error");
  } else {
    const stop = () => viewer.removeAttribute("auto-rotate");
    viewer.addEventListener("pointerdown", stop, { capture: true, once: true });
    viewer.addEventListener("wheel", (event) => {
      event.preventDefault();
      stop();
    }, { capture: true, passive: false });
    const timer = setTimeout(() => report("error"), 15000);
    viewer.addEventListener("load", () => {
      clearTimeout(timer);
      report("load");
    });
    viewer.addEventListener("error", () => {
      clearTimeout(timer);
      report("error");
    });
  }
</script>
</body>
</html>`;
}

export function parseModelStageMessage(raw: string): { id: string; status: 'load' | 'error' } | null {
  try {
    const value = JSON.parse(raw) as unknown;
    if (!value || typeof value !== 'object') return null;
    const record = value as Record<string, unknown>;
    if (record.type !== 'otf-model') return null;
    if (typeof record.id !== 'string' || !STAGE_ID.test(record.id)) return null;
    if (record.status !== 'load' && record.status !== 'error') return null;
    return { id: record.id, status: record.status };
  } catch {
    return null;
  }
}

/** Top-frame and subresource loads for the native stage WebView. */
export function modelStageRequestAllowed(rawUrl: string): boolean {
  const value = rawUrl.trim();
  if (value === 'about:blank' || value.startsWith('about:blank#') || value.startsWith('about:blank?')) return true;
  if (value === MODEL_VIEWER_SCRIPT_URL) return true;
  if (DECODER_PREFIXES.some((prefix) => value.startsWith(prefix))) return true;
  return isAllowedModelUrl(value, 'glb') || isAllowedModelUrl(value, 'usdz');
}
