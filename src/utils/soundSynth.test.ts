import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SOUND_RECIPE,
  encodeWavFromFloat32,
  normalizeSoundRecipe,
} from './soundSynth.ts';

test('encodeWavFromFloat32 produces valid RIFF WAVE header and byte length', () => {
  const samples = new Float32Array([0, 0.5, -0.5, 1, -1]);
  const wav = encodeWavFromFloat32(samples, 44100);
  assert.equal(wav.byteLength, 44 + samples.length * 2);

  const header = String.fromCharCode(wav[0], wav[1], wav[2], wav[3]);
  const waveTag = String.fromCharCode(wav[8], wav[9], wav[10], wav[11]);
  assert.equal(header, 'RIFF');
  assert.equal(waveTag, 'WAVE');
});

test('normalizeSoundRecipe clamps extreme values and falls back cleanly', () => {
  const normalized = normalizeSoundRecipe({
    durationSec: 99,
    masterGain: 5,
    noiseLevel: -2,
    noiseFilterHz: 20,
    oscillators: [
      { freq: 99999, type: 'sine', gain: 3, attackSec: 0, decaySec: 20 },
    ],
  });

  assert.equal(normalized.durationSec, 10);
  assert.equal(normalized.masterGain, 0.95);
  assert.equal(normalized.noiseLevel, 0);
  assert.equal(normalized.noiseFilterHz, 120);
  assert.equal(normalized.oscillators[0].freq, 4000);
  assert.equal(normalized.oscillators[0].gain, 0.7);
});

test('DEFAULT_SOUND_RECIPE produces valid multi-oscillator structure', () => {
  const normalized = normalizeSoundRecipe(DEFAULT_SOUND_RECIPE);
  assert.ok(normalized.oscillators.length >= 2);
  assert.ok(normalized.title.length > 0);
});
