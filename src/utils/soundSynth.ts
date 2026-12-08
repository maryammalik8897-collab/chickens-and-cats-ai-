export type SoundWaveform = 'sine' | 'triangle' | 'sawtooth' | 'square';

export interface SoundOscillatorSpec {
  freq: number;
  endFreq?: number;
  type: SoundWaveform;
  gain: number;
  attackSec: number;
  decaySec: number;
  delaySec?: number;
}

export interface SoundRecipe {
  title: string;
  description: string;
  durationSec: number;
  masterGain: number;
  noiseLevel: number;
  noiseFilterHz: number;
  lfoHz?: number;
  oscillators: SoundOscillatorSpec[];
}

export const DEFAULT_SOUND_RECIPE: SoundRecipe = {
  title: 'Winter Snowfall & Warm Chime',
  description: 'Soft winter snowfall breeze layered with warm bell harmonics.',
  durationSec: 3.5,
  masterGain: 0.72,
  noiseLevel: 0.32,
  noiseFilterHz: 1150,
  lfoHz: 0.45,
  oscillators: [
    { freq: 392, type: 'sine', gain: 0.24, attackSec: 0.04, decaySec: 1.8, delaySec: 0.05 },
    { freq: 587.33, type: 'triangle', gain: 0.16, attackSec: 0.03, decaySec: 2.1, delaySec: 0.32 },
    { freq: 783.99, type: 'sine', gain: 0.12, attackSec: 0.02, decaySec: 2.4, delaySec: 0.65 },
  ],
};

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function normalizeSoundRecipe(raw: Partial<SoundRecipe>, fallbackDuration = 3.5): SoundRecipe {
  const durationSec = clampNumber(Number(raw.durationSec ?? fallbackDuration), 1.5, 1000 * 3600);
  const oscillators = Array.isArray(raw.oscillators) && raw.oscillators.length > 0
    ? raw.oscillators.slice(0, 8).map((osc) => {
        const validType: SoundWaveform =
          osc.type === 'triangle' || osc.type === 'sawtooth' || osc.type === 'square'
            ? osc.type
            : 'sine';
        return {
          freq: clampNumber(Number(osc.freq ?? 440), 40, 4000),
          endFreq:
            osc.endFreq !== undefined ? clampNumber(Number(osc.endFreq), 40, 4000) : undefined,
          type: validType,
          gain: clampNumber(Number(osc.gain ?? 0.2), 0.02, 0.7),
          attackSec: clampNumber(Number(osc.attackSec ?? 0.04), 0.005, durationSec),
          decaySec: clampNumber(Number(osc.decaySec ?? 1.2), 0.08, durationSec),
          delaySec: clampNumber(Number(osc.delaySec ?? 0), 0, Math.max(0, durationSec - 0.15)),
        };
      })
    : DEFAULT_SOUND_RECIPE.oscillators;

  return {
    title: String(raw.title || 'Custom Synthesized Sound').slice(0, 80),
    description: String(raw.description || 'Synthesized multi-layer sound clip').slice(0, 180),
    durationSec,
    masterGain: clampNumber(Number(raw.masterGain ?? 0.7), 0.2, 0.95),
    noiseLevel: clampNumber(Number(raw.noiseLevel ?? 0.2), 0, 0.8),
    noiseFilterHz: clampNumber(Number(raw.noiseFilterHz ?? 1200), 120, 6500),
    lfoHz: raw.lfoHz !== undefined ? clampNumber(Number(raw.lfoHz), 0.1, 14) : undefined,
    oscillators,
  };
}

export function encodeWavFromFloat32(samples: Float32Array, sampleRate = 44100): Uint8Array {
  const bytesPerSample = 2;
  const dataByteLength = samples.length * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataByteLength, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono channel
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * bytesPerSample, true);
  view.setUint16(32, bytesPerSample, true);
  view.setUint16(34, 16, true); // Bits per sample
  writeString(36, 'data');
  view.setUint32(40, dataByteLength, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Uint8Array(buffer);
}

export async function renderSoundRecipeToWavUrl(recipe: SoundRecipe): Promise<string> {
  const sampleRate = 44100;
  const normalized = normalizeSoundRecipe(recipe);
  const frameCount = Math.floor(normalized.durationSec * sampleRate);

  const OfflineCtx =
    window.OfflineAudioContext ||
    (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext })
      .webkitOfflineAudioContext;

  if (!OfflineCtx) {
    throw new Error('Offline audio synthesis is not supported in this browser.');
  }

  const ctx = new OfflineCtx(1, frameCount, sampleRate);
  const master = ctx.createGain();
  master.gain.setValueAtTime(normalized.masterGain, 0);
  master.gain.setValueAtTime(normalized.masterGain, Math.max(0, normalized.durationSec - 0.12));
  master.gain.linearRampToValueAtTime(0.0001, normalized.durationSec);
  master.connect(ctx.destination);

  if (normalized.noiseLevel > 0.01) {
    const noiseBuffer = ctx.createBuffer(1, frameCount, sampleRate);
    const channelData = noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < frameCount; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      channelData[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.06) * 1.4));
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(normalized.noiseFilterHz, 0);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, 0);
    noiseGain.gain.linearRampToValueAtTime(normalized.noiseLevel, 0.25);

    if (normalized.lfoHz) {
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = normalized.lfoHz;
      lfoGain.gain.value = normalized.noiseFilterHz * 0.25;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start(0);
      lfo.stop(normalized.durationSec);
    }

    noiseSrc.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(master);
    noiseSrc.start(0);
    noiseSrc.stop(normalized.durationSec);
  }

  for (const oscSpec of normalized.oscillators) {
    const startAt = oscSpec.delaySec ?? 0;
    const stopAt = Math.min(normalized.durationSec, startAt + oscSpec.attackSec + oscSpec.decaySec);
    if (startAt >= normalized.durationSec || stopAt <= startAt) continue;

    const osc = ctx.createOscillator();
    osc.type = oscSpec.type;
    osc.frequency.setValueAtTime(oscSpec.freq, startAt);
    if (oscSpec.endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, oscSpec.endFreq), stopAt);
    }

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(0.0001, startAt);
    oscGain.gain.linearRampToValueAtTime(oscSpec.gain, Math.min(stopAt, startAt + oscSpec.attackSec));
    oscGain.gain.exponentialRampToValueAtTime(0.0001, stopAt);

    osc.connect(oscGain);
    oscGain.connect(master);
    osc.start(startAt);
    osc.stop(stopAt);
  }

  const rendered = await ctx.startRendering();
  const wavBytes = encodeWavFromFloat32(rendered.getChannelData(0), sampleRate);
  const blob = new Blob([wavBytes.buffer as ArrayBuffer], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}
