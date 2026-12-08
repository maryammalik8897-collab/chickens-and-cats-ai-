import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractJsonFromModelText,
  normalizeAudioMimeType,
  stripDataUrlPrefix,
} from './jsonParser.ts';

test('extractJsonFromModelText parses plain JSON and markdown-fenced JSON', () => {
  const plain = extractJsonFromModelText<{ ok: boolean }>('{"ok":true}');
  assert.equal(plain.ok, true);

  const fenced = extractJsonFromModelText<{ title: string }>('Here is the JSON:\n```json\n{"title":"Demo"}\n```');
  assert.equal(fenced.title, 'Demo');
});

test('normalizeAudioMimeType cleans codecs and video/webm browser quirks', () => {
  assert.equal(normalizeAudioMimeType('audio/webm;codecs=opus'), 'audio/webm');
  assert.equal(normalizeAudioMimeType('video/webm;codecs=vp8,opus'), 'audio/webm');
  assert.equal(normalizeAudioMimeType('audio/x-m4a'), 'audio/mp4');
  assert.equal(normalizeAudioMimeType(''), 'audio/webm');
});

test('stripDataUrlPrefix removes data URL header safely', () => {
  assert.equal(stripDataUrlPrefix('data:audio/webm;base64,AAAA'), 'AAAA');
  assert.equal(stripDataUrlPrefix('BBBB'), 'BBBB');
});
