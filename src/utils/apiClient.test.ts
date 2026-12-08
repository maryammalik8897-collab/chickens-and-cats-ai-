import test from 'node:test';
import assert from 'node:assert/strict';
import { readJsonSafely } from './apiClient.ts';

test('readJsonSafely handles JSON, HTML, and non-JSON responses without unexpected non-JSON copy', async () => {
  const okJson = new Response(JSON.stringify({ text: 'hello' }), { status: 200 });
  assert.deepEqual(await readJsonSafely(okJson), { text: 'hello' });

  const htmlRes = new Response('<!doctype html><html><body>Wait</body></html>', { status: 502 });
  await assert.rejects(() => readJsonSafely(htmlRes), (err: Error) => {
    assert.equal(/non-JSON/i.test(err.message), false);
    assert.match(err.message, /refreshing/i);
    return true;
  });

  const nonJsonOk = new Response('plain-text', { status: 200 });
  await assert.rejects(() => readJsonSafely(nonJsonOk), (err: Error) => {
    assert.equal(/non-JSON/i.test(err.message), false);
    return true;
  });
});
