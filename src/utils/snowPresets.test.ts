import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SNOW_PRESETS,
  VOICE_PERSONAS,
  DEFAULT_VOICE_NAME,
  getNextSnowIntensity,
  getVoiceStyleHint,
} from './snowPresets.ts';

test('getNextSnowIntensity cycles through all snow presets', () => {
  assert.equal(getNextSnowIntensity('flurries'), 'steady');
  assert.equal(getNextSnowIntensity('steady'), 'blizzard');
  assert.equal(getNextSnowIntensity('blizzard'), 'off');
  assert.equal(getNextSnowIntensity('off'), 'flurries');
});

test('SNOW_PRESETS scales flake counts and audio gains monotonically from off to blizzard', () => {
  assert.equal(SNOW_PRESETS.off.flakeCount, 0);
  assert.equal(SNOW_PRESETS.off.audioGain, 0);
  assert.ok(SNOW_PRESETS.flurries.flakeCount < SNOW_PRESETS.steady.flakeCount);
  assert.ok(SNOW_PRESETS.steady.flakeCount < SNOW_PRESETS.blizzard.flakeCount);
  assert.ok(SNOW_PRESETS.flurries.audioGain < SNOW_PRESETS.blizzard.audioGain);
});

test('DEFAULT_VOICE_NAME and VOICE_PERSONAS default to boy voice Puck', () => {
  assert.equal(DEFAULT_VOICE_NAME, 'Puck');
  assert.equal(VOICE_PERSONAS[0].id, 'Puck');
  assert.ok(getVoiceStyleHint('Puck').toLowerCase().includes('boy'));
  assert.ok(getVoiceStyleHint('UnknownVoice').length > 0);
});
