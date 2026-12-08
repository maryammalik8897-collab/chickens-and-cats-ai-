import { DEFAULT_VOICE_NAME, getVoiceStyleHint } from './snowPresets';
import { readJsonSafely } from './apiClient';

/**
 * Manages Gemini TTS WAV audio playback in the browser with client-side caching
 * and reactive play/stop notifications.
 */
class SpeechPlayer {
  private audio: HTMLAudioElement | null = null;
  private cache = new Map<string, string>();
  private currentKey: string | null = null;
  private listeners = new Set<(playingKey: string | null) => void>();

  public subscribe(listener: (playingKey: string | null) => void): () => void {
    this.listeners.add(listener);
    listener(this.currentKey);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    for (const listener of this.listeners) {
      listener(this.currentKey);
    }
  }

  public stop() {
    if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
      this.audio = null;
    }
    this.currentKey = null;
    this.notify();
  }

  public async speak(
    key: string,
    text: string,
    voiceName = DEFAULT_VOICE_NAME,
    options?: { silentOnAutoplayBlock?: boolean }
  ): Promise<void> {
    if (this.currentKey === key) {
      this.stop();
      return;
    }

    this.stop();
    const cacheKey = `${voiceName}:${text.slice(0, 400)}`;
    let audioDataUrl = this.cache.get(cacheKey);

    if (!audioDataUrl) {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: text.slice(0, 1800),
          voiceName,
          style: getVoiceStyleHint(voiceName),
        }),
      });
      const data = await readJsonSafely<{ audioDataUrl?: string; error?: string }>(response);
      if (!response.ok || data.error || !data.audioDataUrl) {
        throw new Error(data.error || 'Unable to synthesize AI speech');
      }
      const resolvedUrl: string = data.audioDataUrl;
      audioDataUrl = resolvedUrl;
      this.cache.set(cacheKey, resolvedUrl);
    }

    const audio = new Audio(audioDataUrl);
    this.audio = audio;
    this.currentKey = key;
    this.notify();

    audio.onended = () => {
      if (this.currentKey === key) {
        this.currentKey = null;
        this.audio = null;
        this.notify();
      }
    };
    audio.onerror = () => {
      if (this.currentKey === key) {
        this.currentKey = null;
        this.audio = null;
        this.notify();
      }
    };

    try {
      await audio.play();
    } catch (err: any) {
      if (
        options?.silentOnAutoplayBlock &&
        (err?.name === 'NotAllowedError' || err?.name === 'AbortError')
      ) {
        this.stop();
        return;
      }
      this.stop();
      throw err;
    }
  }
}

export const speechPlayer = new SpeechPlayer();
