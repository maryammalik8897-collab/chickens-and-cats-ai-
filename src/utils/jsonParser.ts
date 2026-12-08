export function extractJsonFromModelText<T = Record<string, any>>(rawText?: string): T {
  const trimmed = (rawText || '').trim();
  if (!trimmed) {
    throw new Error('Model returned an empty JSON response.');
  }

  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fencedMatch && fencedMatch[1]) {
      return JSON.parse(fencedMatch[1].trim()) as T;
    }

    const objectMatch = trimmed.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
    if (objectMatch && objectMatch[1]) {
      return JSON.parse(objectMatch[1].trim()) as T;
    }

    throw new Error('Unable to parse structured JSON from model output.');
  }
}

export function normalizeAudioMimeType(rawMime?: string): string {
  const base = String(rawMime || 'audio/webm').split(';')[0].trim().toLowerCase();
  if (!base) return 'audio/webm';
  if (base === 'video/webm') return 'audio/webm';
  if (base === 'audio/x-m4a' || base === 'video/mp4') return 'audio/mp4';
  if (!base.startsWith('audio/')) return 'audio/webm';
  return base;
}

export function stripDataUrlPrefix(base64OrDataUrl: string): string {
  const idx = base64OrDataUrl.indexOf(',');
  if (base64OrDataUrl.startsWith('data:') && idx !== -1) {
    return base64OrDataUrl.slice(idx + 1).trim();
  }
  return base64OrDataUrl.trim();
}
