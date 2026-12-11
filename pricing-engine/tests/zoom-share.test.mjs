import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const html = readFileSync('index.html', 'utf8');
const share = html.slice(html.indexOf('const zoomShareState ='), html.indexOf('async function shareZoomCard('));
const first = 'https://img.cardcorpus.com/s1/480/bd23db2b0844169f8e7d56063227c47d.avif';
const base = 'https://img.cardcorpus.com/s1/480/4ae57c08438d41152a12107752361f9e.avif';
const card = { id: 'base3-2', name: 'Articuno', number: '2' };

function setup(type, { decode = true, rejectFetch = false, size = 48 } = {}) {
  const fetches = [];
  const button = { setAttribute() {} };
  const drawing = [];
  class TestImage {
    naturalWidth = 480;
    naturalHeight = 670;
    set src(url) { if (url) queueMicrotask(() => (decode ? this.onload : this.onerror)?.()); }
  }
  const context = {
    AbortController, Blob, File, DOMException, URL, setTimeout, clearTimeout,
    Image: TestImage,
    card, first, base,
    fetch: async (url) => {
      fetches.push(url);
      return { ok: !rejectFetch, blob: async () => new Blob([new Uint8Array(size)], { type }) };
    },
    document: {
      getElementById: () => button,
      createElement: () => ({
        getContext: () => ({ drawImage: (_image, ...dimensions) => drawing.push(dimensions) }),
        toBlob: (done, mime) => done(new Blob(['png fixture'], { type: mime }))
      })
    },
    navigator: { share() {}, canShare: ({ files }) => files[0].type === 'image/png' },
    getCardArtworkSources: () => ({ large: [base], small: [] }),
    getCardFingerprint: (value) => value.id,
    isValidFrontCardImage: () => true,
    TCG_CARD_ARTWORK_UNAVAILABLE: 'missing'
  };
  const api = runInNewContext(share + '({ prepareZoomCardShare, zoomShareState })', context);
  return { ...api, fetches, drawing };
}
for (const mime of ['image/avif', 'image/png', 'image/webp', 'image/jpeg']) {
  test(`${mime} makes a PNG attachment before the user taps Share`, async () => {
    const { prepareZoomCardShare, zoomShareState, fetches, drawing } = setup(mime);
    await prepareZoomCardShare(card, first);
    assert.equal(zoomShareState.mode, 'share');
    assert.equal(zoomShareState.file.type, 'image/png');
    assert.equal(zoomShareState.file.name, 'Articuno-2.png');
    assert.deepEqual(fetches, [first]);
    assert.deepEqual(drawing, [[0, 0, 480, 670]]);
  });
}
for (const [label, mime, settings] of [
  ['failed fetch', 'image/avif', { rejectFetch: true }],
  ['unsupported MIME', 'image/svg+xml', {}],
  ['failed decode', 'image/avif', { decode: false }],
  ['empty body', 'image/avif', { size: 0 }]
]) {
  test(`${label} falls back to the same printing’s link, never Unlimited`, async () => {
    const { prepareZoomCardShare, zoomShareState, fetches } = setup(mime, settings);
    await prepareZoomCardShare(card, first);
    assert.equal(zoomShareState.mode, 'link');
    assert.equal(zoomShareState.file, null);
    assert.equal(zoomShareState.url, first);
    assert.deepEqual(fetches, [first]);
  });
}
test('same-card refresh resolves the Share source after rendering variant rows', () => {
  const update = html.slice(html.indexOf('function updateZoomModalContent('));
  assert.match(update, /renderZoomVariantLinks\(card\);\s*\/\/[^\n]*\n\s*\/\/[^\n]*\n\s*prepareZoomCardShare\(card, window\.zoomVariantArtwork\?\.artworkForMagnifier\(\)\?\.src\)/);
});
