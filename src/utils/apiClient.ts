export async function readJsonSafely<T = Record<string, any>>(response: Response): Promise<T> {
  const rawText = await response.text();
  if (!rawText) {
    if (!response.ok) {
      throw new Error(`Request failed (${response.status}). Please try again.`);
    }
    return {} as T;
  }

  try {
    return JSON.parse(rawText) as T;
  } catch {
    const trimmed = rawText.trim();
    const isHtml =
      trimmed.startsWith('<!') ||
      trimmed.startsWith('<html') ||
      trimmed.startsWith('<HTML');
    if (isHtml) {
      throw new Error('The workspace service is refreshing. Please wait a second and try again.');
    }
    if (!response.ok) {
      throw new Error(
        trimmed.slice(0, 140) || `Request failed (${response.status}). Please try again.`
      );
    }
    throw new Error('Unable to read the response right now. Please try again.');
  }
}
