export interface ParsedGeminiError {
  status: number;
  message: string;
}

export function extractGeminiStatusCode(error: unknown): number {
  const err = error as Record<string, any> | null | undefined;
  const directStatus = Number(err?.status ?? err?.code ?? err?.statusCode);
  if (Number.isFinite(directStatus) && directStatus >= 400 && directStatus <= 599) {
    return directStatus;
  }

  const rawMsg = String(err?.message || error || '');
  const codeMatch = rawMsg.match(/"code"\s*:\s*(\d{3})/) || rawMsg.match(/\b(400|401|403|404|429|500|502|503|504)\b/);
  if (codeMatch) {
    const parsed = Number(codeMatch[1]);
    if (Number.isFinite(parsed)) return parsed;
  }

  return 500;
}

export function isTransientGeminiError(error: unknown): boolean {
  const status = extractGeminiStatusCode(error);
  if (status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  const msg = String((error as Record<string, any>)?.message || error || '').toLowerCase();
  return (
    msg.includes('unavailable') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('temporarily') ||
    msg.includes('etimedout') ||
    msg.includes('econnreset') ||
    msg.includes('fetch failed')
  );
}

export function shouldFallbackFreeTierModel(
  model: string,
  error: unknown
): string | null {
  const status = extractGeminiStatusCode(error);
  const recoverable = isTransientGeminiError(error) || status === 429;
  if (!recoverable) return null;
  if (model === 'gemini-4-hydrogen') return 'gemini-3.1-flash-lite';
  if (model === 'gemini-3.1-flash-lite') return 'gemini-4-hydrogen';
  return null;
}

export function formatGeminiError(
  error: unknown,
  fallbackMessage = 'Request failed. Please try again.'
): ParsedGeminiError {
  const status = extractGeminiStatusCode(error);
  const rawMessage = String((error as Record<string, any>)?.message || error || '').trim();

  let innerMessage = rawMessage;
  const jsonStart = rawMessage.indexOf('{');
  if (jsonStart !== -1) {
    try {
      const parsed = JSON.parse(rawMessage.slice(jsonStart));
      if (parsed?.error?.message) {
        innerMessage = String(parsed.error.message);
      } else if (parsed?.message) {
        innerMessage = String(parsed.message);
      }
    } catch {
      // Keep original text when payload is not valid JSON
    }
  }

  const lower = `${rawMessage} ${innerMessage}`.toLowerCase();

  if (status === 429 || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      message:
        'Free-tier rate limit reached right now. Please wait a few seconds and try again.',
    };
  }

  if (
    status === 401 ||
    status === 403 ||
    lower.includes('permission_denied') ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid')
  ) {
    return {
      status: status === 401 ? 401 : 403,
      message:
        'API permission denied or key is unavailable for this request. Check GEMINI_API_KEY in Settings > Secrets.',
    };
  }

  if (status === 503 || lower.includes('unavailable') || lower.includes('high demand')) {
    return {
      status: 503,
      message: 'Gemini is experiencing temporary high demand. Please retry in a moment.',
    };
  }

  if (status === 404 || lower.includes('not_found') || lower.includes('not found')) {
    return {
      status: 404,
      message: 'Requested Gemini model capability is unavailable for the current API configuration.',
    };
  }

  const sanitized = innerMessage.replace(/\{[\s\S]*\}$/, '').trim();
  return {
    status,
    message: sanitized || fallbackMessage,
  };
}
