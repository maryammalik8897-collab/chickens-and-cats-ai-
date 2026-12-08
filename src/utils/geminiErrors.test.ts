import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractGeminiStatusCode,
  formatGeminiError,
  isTransientGeminiError,
  shouldFallbackFreeTierModel,
} from './geminiErrors.ts';

test('shouldFallbackFreeTierModel routes free-tier rate/load spikes to sibling free-tier model', () => {
  assert.equal(
    shouldFallbackFreeTierModel('gemini-4-hydrogen', { status: 429, message: 'Quota' }),
    'gemini-3.1-flash-lite'
  );
  assert.equal(
    shouldFallbackFreeTierModel('gemini-3.1-flash-lite', { status: 503, message: 'UNAVAILABLE' }),
    'gemini-4-hydrogen'
  );
  assert.equal(
    shouldFallbackFreeTierModel('custom-model', { status: 429, message: 'Quota' }),
    null
  );
});

test('extractGeminiStatusCode extracts status from SDK errors and embedded JSON', () => {
  assert.equal(extractGeminiStatusCode({ status: 503, message: 'Unavailable' }), 503);
  assert.equal(
    extractGeminiStatusCode({
      message: '{"error":{"code":429,"message":"You exceeded your current quota"}}',
    }),
    429
  );
  assert.equal(extractGeminiStatusCode(new Error('Unknown failure')), 500);
});

test('isTransientGeminiError detects 503 high demand and network spikes', () => {
  assert.equal(isTransientGeminiError({ status: 503, message: 'UNAVAILABLE' }), true);
  assert.equal(
    isTransientGeminiError(new Error('This model is currently experiencing high demand')),
    true
  );
  assert.equal(isTransientGeminiError({ status: 400, message: 'Bad prompt' }), false);
});

test('formatGeminiError turns raw SDK JSON errors into clear user-facing messages', () => {
  const quota = formatGeminiError({
    status: 429,
    message: '{"error":{"code":429,"message":"You exceeded your current quota"}}',
  });
  assert.equal(quota.status, 429);
  assert.match(quota.message, /free-tier rate limit/i);
  assert.equal(quota.message.includes('{"error"'), false);

  const busy = formatGeminiError({
    status: 503,
    message: '{"error":{"code":503,"message":"This model is currently experiencing high demand."}}',
  });
  assert.equal(busy.status, 503);
  assert.match(busy.message, /high demand/i);
  assert.equal(busy.message.includes('{"error"'), false);

  const denied = formatGeminiError({
    status: 403,
    message: '403 API error occurred: {"httpMeta":{"response":{}}}',
  });
  assert.equal(denied.status, 403);
  assert.match(denied.message, /Settings > Secrets/i);
});
