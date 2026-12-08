export type SnowIntensity = 'off' | 'flurries' | 'steady' | 'blizzard';

export interface SnowPreset {
  id: SnowIntensity;
  label: string;
  flakeCount: number;
  speedMin: number;
  speedMax: number;
  windDrift: number;
  audioGain: number;
  filterFreq: number;
}

export const SNOW_PRESETS: Record<SnowIntensity, SnowPreset> = {
  off: {
    id: 'off',
    label: 'Clear',
    flakeCount: 0,
    speedMin: 0,
    speedMax: 0,
    windDrift: 0,
    audioGain: 0,
    filterFreq: 320,
  },
  flurries: {
    id: 'flurries',
    label: 'Flurries',
    flakeCount: 65,
    speedMin: 0.45,
    speedMax: 1.05,
    windDrift: 0.18,
    audioGain: 0.16,
    filterFreq: 360,
  },
  steady: {
    id: 'steady',
    label: 'Steady Snow',
    flakeCount: 135,
    speedMin: 0.75,
    speedMax: 1.65,
    windDrift: 0.32,
    audioGain: 0.28,
    filterFreq: 460,
  },
  blizzard: {
    id: 'blizzard',
    label: 'Heavy Snow',
    flakeCount: 230,
    speedMin: 1.15,
    speedMax: 2.55,
    windDrift: 0.65,
    audioGain: 0.44,
    filterFreq: 620,
  },
};

export interface VoicePersona {
  id: string;
  name: string;
  tone: string;
  styleHint: string;
}

export const DEFAULT_VOICE_NAME = 'Puck';

export const VOICE_PERSONAS: VoicePersona[] = [
  {
    id: 'Puck',
    name: 'Puck',
    tone: 'Youthful Boy Voice',
    styleHint: 'Youthful, friendly, clear boy voice, natural conversational tone',
  },
  {
    id: 'Fenrir',
    name: 'Fenrir',
    tone: 'Deep Male Voice',
    styleHint: 'Deep, calm, grounded male voice',
  },
  {
    id: 'Charon',
    name: 'Charon',
    tone: 'Calm Male Voice',
    styleHint: 'Steady, clear, composed male narrator voice',
  },
  {
    id: 'Zephyr',
    name: 'Zephyr',
    tone: 'Warm & Natural',
    styleHint: 'Warm, clear, natural conversational voice',
  },
  {
    id: 'Kore',
    name: 'Kore',
    tone: 'Clear & Studio',
    styleHint: 'Crisp, articulate studio voice',
  },
];

export function getNextSnowIntensity(current: SnowIntensity): SnowIntensity {
  const order: SnowIntensity[] = ['flurries', 'steady', 'blizzard', 'off'];
  const idx = order.indexOf(current);
  return order[(idx + 1) % order.length];
}

export function getVoiceStyleHint(voiceId: string): string {
  const match = VOICE_PERSONAS.find((v) => v.id === voiceId);
  return match?.styleHint ?? VOICE_PERSONAS[0].styleHint;
}
