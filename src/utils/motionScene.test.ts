import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_VIDEO_SECONDS,
  formatDurationLabel,
  getRenderLoopSeconds,
  getVideoDimensions,
  normalizeMotionSceneRecipe,
  parseDurationToSeconds,
} from './motionScene.ts';

test('parseDurationToSeconds and formatDurationLabel clamp video max to 1000 hours', () => {
  assert.equal(parseDurationToSeconds('1000h'), MAX_VIDEO_SECONDS);
  assert.equal(parseDurationToSeconds('5000hr'), MAX_VIDEO_SECONDS);
  assert.equal(parseDurationToSeconds('1s'), 3);
  assert.equal(parseDurationToSeconds('10m'), 600);
  assert.equal(formatDurationLabel(parseDurationToSeconds('1000h')), '1000h');
  assert.equal(formatDurationLabel(parseDurationToSeconds('5000h')), '1000h');
  assert.equal(getRenderLoopSeconds(parseDurationToSeconds('1000h')), 4);
  assert.equal(getRenderLoopSeconds(parseDurationToSeconds('5s')), 5);
});

test('getVideoDimensions computes even dimensions for 16:9 and 9:16', () => {
  assert.deepEqual(getVideoDimensions('16:9', '720p'), { width: 1280, height: 720 });
  assert.deepEqual(getVideoDimensions('9:16', '360p'), { width: 360, height: 640 });
});

test('normalizeMotionSceneRecipe sanitizes colors, weather, and element fallbacks', () => {
  const normalized = normalizeMotionSceneRecipe(
    {
      title: 'Winter Village',
      skyTop: '#0b1220',
      skyBottom: 'javascript:alert(1)',
      weather: 'snow',
      cameraMotion: 'pan-right',
      elements: [
        { kind: 'buildings', color: '#1e293b', secondaryColor: '#fbbf24', count: 50 },
      ],
    },
    '1000h'
  );
  assert.equal(normalized.title, 'Winter Village');
  assert.equal(normalized.skyTop, '#0b1220');
  assert.equal(normalized.skyBottom, '#1d3557');
  assert.equal(normalized.durationSec, 4);
  assert.equal(normalized.targetDurationLabel, '1000h');
  assert.equal(normalized.elements[0].count, 24);
});
