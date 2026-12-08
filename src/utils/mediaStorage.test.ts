import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isPersistableMediaUrl,
  isSeedAssetId,
  mergeUniqueMediaById,
} from './mediaStorage.ts';

test('mergeUniqueMediaById keeps order and deduplicates overlapping IDs', () => {
  const merged = mergeUniqueMediaById(
    [{ id: 'a' }, { id: 'b' }],
    [{ id: 'b' }, { id: 'c' }]
  );
  assert.deepEqual(
    merged.map((m) => m.id),
    ['a', 'b', 'c']
  );
});

test('isSeedAssetId distinguishes studio seed assets from saved items', () => {
  assert.equal(isSeedAssetId('seed-1'), true);
  assert.equal(isSeedAssetId('173339999'), false);
});

test('isPersistableMediaUrl rejects transient blob URLs and accepts data/relative URLs', () => {
  assert.equal(isPersistableMediaUrl('data:video/mp4;base64,AAAA'), true);
  assert.equal(isPersistableMediaUrl('/src/assets/images/demo.jpg'), true);
  assert.equal(isPersistableMediaUrl('blob:http://localhost:3000/123'), false);
  assert.equal(isPersistableMediaUrl(''), false);
});
