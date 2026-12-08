import test from 'node:test';
import assert from 'node:assert/strict';
import { getAspectDimensions, sanitizeSvgMarkup, svgToDataUrl } from './svgArtwork.ts';

test('getAspectDimensions resolves supported ratios cleanly', () => {
  assert.deepEqual(getAspectDimensions('16:9'), { width: 1280, height: 720 });
  assert.deepEqual(getAspectDimensions('9:16'), { width: 720, height: 1280 });
  assert.deepEqual(getAspectDimensions('1:1'), { width: 1024, height: 1024 });
});

test('sanitizeSvgMarkup strips scripts, event handlers, and wraps fragments', () => {
  const dirty = '```svg\n<svg onclick="alert(1)"><script>evil()</script><circle cx="50" cy="50" r="20" fill="#38bdf8"/></svg>\n```';
  const clean = sanitizeSvgMarkup(dirty, '16:9');
  assert.equal(clean.includes('<script'), false);
  assert.equal(clean.includes('onclick'), false);
  assert.equal(clean.includes('xmlns="http://www.w3.org/2000/svg"'), true);
  assert.equal(clean.includes('viewBox="0 0 1280 720"'), true);

  const url = svgToDataUrl(clean);
  assert.equal(url.startsWith('data:image/svg+xml;base64,'), true);
});
