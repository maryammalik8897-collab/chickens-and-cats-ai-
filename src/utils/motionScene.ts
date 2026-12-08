export type SceneWeather = 'snow' | 'stars' | 'aurora' | 'embers' | 'none';
export type CameraMotion = 'pan-right' | 'pan-left' | 'zoom-in' | 'float';
export type SceneLayerKind =
  | 'sun'
  | 'moon'
  | 'mountains'
  | 'trees'
  | 'buildings'
  | 'water'
  | 'glow-orb'
  | 'floating-lanterns'
  | 'waves';

export interface SceneElement {
  kind: SceneLayerKind;
  color: string;
  secondaryColor?: string;
  scale?: number;
  yRatio?: number;
  count?: number;
  speed?: number;
}

export interface MotionSceneRecipe {
  title: string;
  summary: string;
  skyTop: string;
  skyBottom: string;
  groundColor: string;
  accentColor: string;
  weather: SceneWeather;
  cameraMotion: CameraMotion;
  durationSec: number;
  targetDurationLabel: string;
  elements: SceneElement[];
}

export const MAX_VIDEO_HOURS = 1000;
export const MAX_VIDEO_SECONDS = MAX_VIDEO_HOURS * 3600;

const VALID_WEATHER = new Set<SceneWeather>(['snow', 'stars', 'aurora', 'embers', 'none']);
const VALID_CAMERA = new Set<CameraMotion>(['pan-right', 'pan-left', 'zoom-in', 'float']);
const VALID_KINDS = new Set<SceneLayerKind>([
  'sun',
  'moon',
  'mountains',
  'trees',
  'buildings',
  'water',
  'glow-orb',
  'floating-lanterns',
  'waves',
]);

function safeColor(val: unknown, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed) || /^rgba?\([^)]+\)$/i.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

function clamp(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function parseDurationToSeconds(duration: unknown): number {
  if (typeof duration === 'number' && Number.isFinite(duration)) {
    return Math.min(MAX_VIDEO_SECONDS, Math.max(3, Math.round(duration)));
  }
  const raw = String(duration ?? '4s').trim().toLowerCase();
  const match = raw.match(/^(\d+(?:\.\d+)?)\s*(hr|hrs|hour|hours|h|min|mins|minute|minutes|m|sec|secs|second|seconds|s)?$/);
  if (!match) return 4;
  const amount = Number(match[1]);
  if (!Number.isFinite(amount)) return 4;
  const unit = match[2] || 's';
  let seconds = amount;
  if (unit.startsWith('h')) {
    seconds = amount * 3600;
  } else if (unit.startsWith('m')) {
    seconds = amount * 60;
  }
  return Math.min(MAX_VIDEO_SECONDS, Math.max(3, Math.round(seconds)));
}

export function formatDurationLabel(totalSeconds: number): string {
  const clamped = Math.min(MAX_VIDEO_SECONDS, Math.max(3, Math.round(totalSeconds)));
  if (clamped >= 3600 && clamped % 3600 === 0) {
    return `${clamped / 3600}h`;
  }
  if (clamped >= 3600) {
    return `${Number((clamped / 3600).toFixed(1))}h`;
  }
  if (clamped >= 60 && clamped % 60 === 0) {
    return `${clamped / 60}m`;
  }
  return `${clamped}s`;
}

export function getRenderLoopSeconds(totalSeconds: number): number {
  if (totalSeconds <= 10) {
    return Math.max(3, Math.round(totalSeconds));
  }
  return 4;
}

export function normalizeVideoDurationSec(duration: unknown): number {
  return getRenderLoopSeconds(parseDurationToSeconds(duration));
}

export function getVideoDimensions(
  aspectRatio: string,
  resolution: string
): { width: number; height: number } {
  const shortSide = resolution === '1080p' ? 1080 : resolution === '360p' ? 360 : 720;
  if (aspectRatio === '9:16') {
    const w = shortSide;
    const h = Math.round((w * 16) / 9 / 2) * 2;
    return { width: w, height: h };
  }
  const h = shortSide;
  const w = Math.round((h * 16) / 9 / 2) * 2;
  return { width: w, height: h };
}

export function normalizeMotionSceneRecipe(
  raw: Record<string, any> | null | undefined,
  requestedDuration: unknown = '4s'
): MotionSceneRecipe {
  const input = raw && typeof raw === 'object' ? raw : {};
  const totalSeconds = parseDurationToSeconds(requestedDuration);
  const durationSec = getRenderLoopSeconds(totalSeconds);
  const targetDurationLabel = formatDurationLabel(totalSeconds);
  const weather = VALID_WEATHER.has(input.weather) ? input.weather : 'snow';
  const cameraMotion = VALID_CAMERA.has(input.cameraMotion) ? input.cameraMotion : 'zoom-in';

  const rawElements = Array.isArray(input.elements) ? input.elements : [];
  const elements: SceneElement[] = rawElements
    .filter((el: any) => el && typeof el === 'object')
    .slice(0, 8)
    .map((el: any) => ({
      kind: VALID_KINDS.has(el.kind) ? el.kind : 'mountains',
      color: safeColor(el.color, '#1e293b'),
      secondaryColor: el.secondaryColor ? safeColor(el.secondaryColor, '#38bdf8') : undefined,
      scale: clamp(el.scale, 0.3, 2.2, 1),
      yRatio: clamp(el.yRatio, 0.08, 0.96, 0.65),
      count: Math.round(clamp(el.count, 1, 24, 6)),
      speed: clamp(el.speed, 0.1, 3, 1),
    }));

  if (elements.length === 0) {
    elements.push(
      { kind: 'moon', color: '#e0f2fe', scale: 1, yRatio: 0.24 },
      { kind: 'mountains', color: '#16243b', secondaryColor: '#38bdf8', yRatio: 0.68, count: 5 },
      { kind: 'trees', color: '#0b1423', yRatio: 0.78, count: 10 }
    );
  }

  return {
    title: typeof input.title === 'string' && input.title.trim() ? input.title.trim() : 'Generated Motion Scene',
    summary: typeof input.summary === 'string' && input.summary.trim() ? input.summary.trim() : 'Animated scene choreography',
    skyTop: safeColor(input.skyTop, '#071124'),
    skyBottom: safeColor(input.skyBottom, '#1d3557'),
    groundColor: safeColor(input.groundColor, '#0b1322'),
    accentColor: safeColor(input.accentColor, '#38bdf8'),
    weather,
    cameraMotion,
    durationSec,
    targetDurationLabel,
    elements,
  };
}
