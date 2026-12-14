import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { isAthosMerch } from '../lib/athosCatalog';
import {
  HERO_MODELS,
  MODEL_VIEWER_SCRIPT_URL,
  heroDropProduct,
  heroModelFor,
  isAllowedModelUrl,
  modelStageDocument,
  modelStageRequestAllowed,
  parseModelStageMessage,
} from '../lib/heroModels';
import { isJukeMerch, JUKE_PRODUCTS } from '../lib/jukeCatalog';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEMO = 'king-of-the-jungle-tee';
const HIDDEN = [
  'black-graffiti-tee-mens-premium-heavyweight-tee',
  'black-graffiti-tee-mens-swim-trunk-1',
  'black-graffiti-tee-mens-premium-heavyweight-sleeveless-hoodie-1',
  'black-graffiti-tee-mens-jogger-shorts',
  'black-logo-hoodie-mens-hoodie',
];

test('the demo hero is one live handle and skips hidden, Juke, and Athos pieces', () => {
  assert.deepEqual(Object.keys(HERO_MODELS), [DEMO]);
  const model = heroModelFor({ handle: DEMO, title: 'King of the Jungle Tee', vendor: 'Only The Finest' });
  assert.ok(model);
  assert.equal(model.placeholder, true);
  assert.equal(model.license, 'CC0-1.0');
  assert.equal(model.usdzUrl, undefined);
  assert.equal(isJukeMerch({ handle: DEMO, title: 'King of the Jungle Tee' }), false);
  assert.equal(isAthosMerch({ handle: DEMO, title: 'King of the Jungle Tee' }), false);
  assert.equal(heroModelFor({ handle: 'not-a-product', title: 'Cap' }), null);
  for (const handle of HIDDEN) {
    assert.equal(Object.hasOwn(HERO_MODELS, handle), false);
    assert.equal(heroModelFor({ handle, title: handle }), null);
    assert.equal(JUKE_PRODUCTS.some((item) => item.handle === handle), true);
  }
  assert.equal(heroModelFor({ handle: DEMO, title: 'Juke Hoodie Men\'s Tee' }), null);
  assert.equal(heroModelFor({ handle: DEMO, title: 'Athos Peak Tee' }), null);
  const products = [
    { handle: 'other', title: 'Other' },
    { handle: DEMO, title: 'King of the Jungle Tee' },
  ];
  assert.equal(heroDropProduct(products, false), null);
  assert.equal(heroDropProduct(products, true)?.handle, DEMO);
});

test('model urls stay on the allowlist and the stage document cannot inject markup', () => {
  const model = HERO_MODELS[DEMO];
  assert.equal(isAllowedModelUrl(model.glbUrl, 'glb'), true);
  assert.equal(isAllowedModelUrl(model.glbUrl, 'usdz'), false);
  assert.equal(isAllowedModelUrl('https://cdn.mint.gg/owned-artifacts/' + 'a'.repeat(64), 'glb'), true);
  assert.equal(isAllowedModelUrl('https://cdn.mint.gg/files/tee.glb', 'glb'), true);
  assert.equal(isAllowedModelUrl('https://cdn.mint.gg/files/tee.usdz', 'usdz'), true);
  assert.equal(isAllowedModelUrl('https://evil.example/tee.glb', 'glb'), false);
  assert.equal(isAllowedModelUrl('http://cdn.mint.gg/files/tee.glb', 'glb'), false);
  assert.equal(isAllowedModelUrl('https://user:pass@cdn.mint.gg/files/tee.glb', 'glb'), false);
  assert.equal(isAllowedModelUrl('javascript:alert(1)', 'glb'), false);
  assert.equal(modelStageRequestAllowed('about:blank'), true);
  assert.equal(modelStageRequestAllowed(MODEL_VIEWER_SCRIPT_URL), true);
  assert.equal(modelStageRequestAllowed('https://ajax.googleapis.com/ajax/libs/model-viewer/9.9.9/model-viewer.min.js'), false);
  assert.equal(modelStageRequestAllowed('https://www.gstatic.com/draco/versioned/decoders/1.5.6/draco_decoder.js'), true);
  assert.equal(modelStageRequestAllowed('https://www.gstatic.com/evil.js'), false);
  assert.equal(modelStageRequestAllowed(model.glbUrl), true);
  assert.equal(modelStageRequestAllowed('https://example.com/phish'), false);

  const html = modelStageDocument({
    stageId: 'stage-demo1',
    glbUrl: model.glbUrl,
    title: '<img onerror=alert(1)>',
    autoSpin: true,
    background: '#0a0a0a;}</style><script>alert(1)</script>',
  });
  assert.ok(html);
  assert.equal(html.includes('<img'), false);
  assert.match(html, /&lt;img onerror=alert\(1\)&gt;/);
  assert.equal(html.includes('#0a0a0a;}'), false);
  assert.match(html, /background: #0a0a0a;/);
  const tag = html.match(/<model-viewer[\s\S]*?>/)?.[0] ?? '';
  assert.match(tag, /camera-controls/);
  assert.match(tag, /auto-rotate/);
  assert.match(tag, /rotation-per-second="12deg"/);
  assert.match(tag, /min-camera-orbit="auto auto 55%"/);
  assert.match(tag, /max-camera-orbit="auto auto 220%"/);
  assert.doesNotMatch(tag, /ios-src/);
  const scripts = [...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map((match) => match[1]);
  assert.ok(scripts.length >= 2);
  for (const body of scripts) {
    assert.equal(body.includes('cdn.mint.gg'), false);
    assert.equal(body.includes(model.glbUrl), false);
  }
  assert.match(html, /pointerdown/);
  assert.match(html, /wheel/);
  assert.match(html, /removeAttribute\("auto-rotate"\)/);

  const still = modelStageDocument({
    stageId: 'stage-demo1',
    glbUrl: model.glbUrl,
    title: 'King of the Jungle Tee',
    autoSpin: false,
    background: '#f6f3ee',
  });
  const stillTag = still?.match(/<model-viewer[\s\S]*?>/)?.[0] ?? '';
  assert.doesNotMatch(stillTag, /auto-rotate/);
  assert.equal(modelStageDocument({
    stageId: 'bad id',
    glbUrl: model.glbUrl,
    title: 'Tee',
    autoSpin: true,
    background: '#0a0a0a',
  }), null);
  assert.equal(modelStageDocument({
    stageId: 'stage-demo1',
    glbUrl: 'https://evil.example/tee.glb',
    title: 'Tee',
    autoSpin: true,
    background: '#0a0a0a',
  }), null);
  assert.equal(parseModelStageMessage(JSON.stringify({ type: 'otf-model', id: 'stage-demo1', status: 'load' }))?.status, 'load');
  assert.equal(parseModelStageMessage(JSON.stringify({ type: 'otf-model', id: 'x', status: 'load' })), null);
  assert.equal(parseModelStageMessage('not-json'), null);
});

test('the product page does not load the viewer until the hero asks for it', () => {
  const product = fs.readFileSync(path.join(ROOT, 'app/product/[id].tsx'), 'utf8');
  const hero = fs.readFileSync(path.join(ROOT, 'components/ProductHeroMedia.tsx'), 'utf8');
  const lookbook = fs.readFileSync(path.join(ROOT, 'app/(tabs)/lookbook.tsx'), 'utf8');
  assert.equal(product.includes('react-native-webview'), false);
  assert.equal(product.includes('model-viewer'), false);
  assert.match(product, /ProductHeroMedia/);
  assert.match(hero, /import\('\.\/productModel\/ProductModelViewer'\)/);
  assert.equal(hero.includes('react-native-webview'), false);
  assert.match(lookbook, /hero3dViewerEnabled/);
  assert.match(lookbook, /heroDropProduct/);
  const flags = fs.readFileSync(path.join(ROOT, 'lib/launchFlags.ts'), 'utf8');
  assert.match(flags, /HERO_3D_VIEWER = 'off'/);
});
