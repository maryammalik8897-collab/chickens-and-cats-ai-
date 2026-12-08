import { MotionSceneRecipe, getVideoDimensions } from './motionScene';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
}

function pickSupportedVideoMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return undefined;
  }
  const candidates = [
    'video/webm;codecs=vp8',
    'video/webm;codecs=vp9',
    'video/webm',
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type));
}

function loadImageElement(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode starting image frame'));
    img.src = dataUrl;
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to encode video clip'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read generated video data'));
    reader.readAsDataURL(blob);
  });
}

export async function renderMotionSceneToVideoUrl(
  recipe: MotionSceneRecipe,
  options: {
    aspectRatio: string;
    resolution: string;
    seedImageDataUrl?: string;
    onProgress?: (percent: number) => void;
  }
): Promise<string> {
  if (typeof document === 'undefined' || typeof MediaRecorder === 'undefined') {
    throw new Error('Video recording is not supported in this browser.');
  }

  const { width, height } = getVideoDimensions(options.aspectRatio, options.resolution);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.style.cssText =
    'position:fixed;left:0;top:0;width:2px;height:2px;pointer-events:none;opacity:0.01;z-index:-1;';
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    throw new Error('Could not initialize video canvas.');
  }

  let seedImg: HTMLImageElement | null = null;
  if (options.seedImageDataUrl) {
    try {
      seedImg = await loadImageElement(options.seedImageDataUrl);
    } catch (err) {
      canvas.remove();
      throw err;
    }
  }

  const stream =
    typeof canvas.captureStream === 'function' ? canvas.captureStream(24) : null;
  if (!stream) {
    canvas.remove();
    throw new Error('Canvas stream capture is not supported in this browser.');
  }

  const mimeType = pickSupportedVideoMimeType();
  const recorder = mimeType
    ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 1_500_000 })
    : new MediaRecorder(stream);

  const chunks: Blob[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const particles: Particle[] = Array.from({ length: 90 }, (_, i) => ({
    x: ((i * 97) % 1000) / 1000 * width,
    y: ((i * 193) % 1000) / 1000 * height,
    vx: (((i * 29) % 100) / 100 - 0.5) * 45,
    vy: recipe.weather === 'embers' ? -30 - ((i * 17) % 45) : 35 + ((i * 23) % 65),
    r: 1.5 + ((i * 13) % 4),
    alpha: 0.35 + ((i * 19) % 60) / 100,
    phase: i * 0.4,
  }));

  const durationMs = recipe.durationSec * 1000;

  return new Promise<string>((resolve, reject) => {
    let timerId: number | null = null;
    let stopped = false;

    const cleanup = () => {
      if (timerId !== null) {
        window.clearInterval(timerId);
        timerId = null;
      }
      stream.getTracks().forEach((t) => t.stop());
      canvas.remove();
    };

    recorder.onerror = () => {
      cleanup();
      reject(new Error('Failed while encoding WebM video clip.'));
    };

    recorder.onstop = async () => {
      cleanup();
      try {
        const finalType = mimeType || 'video/webm';
        const blob = new Blob(chunks, { type: finalType });
        if (blob.size === 0) {
          reject(new Error('Recorded video was empty. Please try again.'));
          return;
        }
        const dataUrl = await blobToDataUrl(blob);
        resolve(dataUrl);
      } catch (err) {
        reject(err);
      }
    };

    const drawFrame = (progress: number, elapsedSec: number) => {
      ctx.save();
      ctx.clearRect(0, 0, width, height);

      // Camera motion transform
      let zoom = 1;
      let panX = 0;
      let panY = 0;
      if (recipe.cameraMotion === 'zoom-in') {
        zoom = 1 + progress * 0.08;
      } else if (recipe.cameraMotion === 'pan-right') {
        zoom = 1.08;
        panX = -width * 0.04 + progress * width * 0.08;
      } else if (recipe.cameraMotion === 'pan-left') {
        zoom = 1.08;
        panX = width * 0.04 - progress * width * 0.08;
      } else {
        zoom = 1.05;
        panY = Math.sin(progress * Math.PI * 2) * (height * 0.015);
      }

      ctx.translate(width / 2 + panX, height / 2 + panY);
      ctx.scale(zoom, zoom);
      ctx.translate(-width / 2, -height / 2);

      if (seedImg) {
        const imgAspect = seedImg.width / Math.max(1, seedImg.height);
        const canvasAspect = width / height;
        let drawW = width;
        let drawH = height;
        if (imgAspect > canvasAspect) {
          drawH = height;
          drawW = height * imgAspect;
        } else {
          drawW = width;
          drawH = width / imgAspect;
        }
        ctx.drawImage(seedImg, (width - drawW) / 2, (height - drawH) / 2, drawW, drawH);
      } else {
        // Sky gradient
        const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
        skyGrad.addColorStop(0, recipe.skyTop);
        skyGrad.addColorStop(0.75, recipe.skyBottom);
        skyGrad.addColorStop(1, recipe.groundColor);
        ctx.fillStyle = skyGrad;
        ctx.fillRect(-width * 0.1, -height * 0.1, width * 1.2, height * 1.2);

        // Ambient stars / aurora glow
        if (recipe.weather === 'stars' || recipe.weather === 'snow') {
          for (let s = 0; s < 36; s++) {
            const sx = ((s * 173) % 1000) / 1000 * width;
            const sy = ((s * 97) % 520) / 1000 * height;
            const twinkle = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(elapsedSec * 2 + s));
            ctx.fillStyle = `rgba(226, 232, 240, ${twinkle.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(sx, sy, 1.3, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        if (recipe.weather === 'aurora') {
          const auroraGrad = ctx.createLinearGradient(0, height * 0.08, width, height * 0.45);
          auroraGrad.addColorStop(0, 'rgba(56, 189, 248, 0.0)');
          auroraGrad.addColorStop(0.5, `${recipe.accentColor}44`);
          auroraGrad.addColorStop(1, 'rgba(16, 185, 129, 0.0)');
          ctx.fillStyle = auroraGrad;
          ctx.beginPath();
          ctx.moveTo(0, height * 0.35);
          for (let x = 0; x <= width; x += 40) {
            const wave = Math.sin(x * 0.008 + elapsedSec * 1.4) * (height * 0.06);
            ctx.lineTo(x, height * 0.26 + wave);
          }
          ctx.lineTo(width, height * 0.5);
          ctx.lineTo(0, height * 0.5);
          ctx.closePath();
          ctx.fill();
        }

        // Scene elements
        for (const el of recipe.elements) {
          const baseY = height * (el.yRatio ?? 0.65);
          const count = el.count ?? 6;
          const scale = el.scale ?? 1;

          if (el.kind === 'moon' || el.kind === 'sun' || el.kind === 'glow-orb') {
            const cx = width * (el.kind === 'glow-orb' ? 0.5 + Math.sin(elapsedSec) * 0.12 : 0.75);
            const cy = baseY;
            const r = Math.min(width, height) * 0.08 * scale;
            const glow = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 2.5);
            glow.addColorStop(0, el.color);
            glow.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(cx, cy, r * 2.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = el.color;
            ctx.beginPath();
            ctx.arc(cx, cy, r * 0.65, 0, Math.PI * 2);
            ctx.fill();
          } else if (el.kind === 'mountains') {
            ctx.fillStyle = el.color;
            ctx.beginPath();
            ctx.moveTo(-width * 0.1, height);
            for (let i = 0; i <= count; i++) {
              const px = (i / count) * width * 1.15 - width * 0.05;
              const peak = i % 2 === 1 ? baseY - height * 0.18 * scale : baseY + height * 0.04;
              ctx.lineTo(px, peak);
            }
            ctx.lineTo(width * 1.1, height);
            ctx.closePath();
            ctx.fill();
          } else if (el.kind === 'water' || el.kind === 'waves') {
            ctx.fillStyle = el.color;
            ctx.fillRect(0, baseY, width, height - baseY);
            ctx.strokeStyle = el.secondaryColor || `${recipe.accentColor}66`;
            ctx.lineWidth = 2;
            for (let w = 0; w < 6; w++) {
              const wy = baseY + ((w + 1) / 7) * (height - baseY);
              ctx.beginPath();
              for (let x = 0; x <= width; x += 24) {
                const dy = Math.sin(x * 0.02 + elapsedSec * 2 + w) * 3;
                if (x === 0) ctx.moveTo(x, wy + dy);
                else ctx.lineTo(x, wy + dy);
              }
              ctx.stroke();
            }
          } else if (el.kind === 'buildings') {
            const slotW = width / Math.max(4, count);
            for (let b = 0; b < count; b++) {
              const bh = height * (0.14 + ((b * 37) % 100) / 500) * scale;
              const bx = b * slotW;
              const by = baseY - bh;
              ctx.fillStyle = el.color;
              ctx.fillRect(bx + 2, by, slotW - 4, bh + height * 0.25);

              // Glowing warm windows
              ctx.fillStyle = el.secondaryColor || '#fbbf24';
              for (let wy = by + 12; wy < baseY - 12; wy += 20) {
                for (let wx = bx + 10; wx < bx + slotW - 14; wx += 16) {
                  if ((wx + wy + b) % 3 !== 0) {
                    ctx.fillRect(wx, wy, 7, 10);
                  }
                }
              }
            }
          } else if (el.kind === 'trees') {
            const step = width / Math.max(5, count);
            ctx.fillStyle = el.color;
            for (let t = 0; t < count; t++) {
              const tx = t * step + step * 0.5;
              const th = height * (0.12 + ((t * 19) % 50) / 400) * scale;
              ctx.beginPath();
              ctx.moveTo(tx, baseY - th);
              ctx.lineTo(tx - step * 0.38, baseY + 18);
              ctx.lineTo(tx + step * 0.38, baseY + 18);
              ctx.closePath();
              ctx.fill();
            }
          } else if (el.kind === 'floating-lanterns') {
            const glowColor = el.secondaryColor || el.color || '#fbbf24';
            for (let l = 0; l < count; l++) {
              const lx =
                ((l / count) * width + elapsedSec * 22 * (el.speed ?? 1)) % (width + 40) - 20;
              const ly = baseY - Math.sin(elapsedSec * 1.3 + l) * 26 - (l % 3) * 28;
              ctx.fillStyle = glowColor;
              ctx.beginPath();
              ctx.arc(lx, ly, 5 * scale, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        // Foreground ground band
        ctx.fillStyle = recipe.groundColor;
        ctx.fillRect(-width * 0.1, height * 0.82, width * 1.2, height * 0.25);
      }

      ctx.restore();

      // Atmospheric particles (snow / embers)
      if (recipe.weather === 'snow' || recipe.weather === 'embers') {
        for (const p of particles) {
          const px = (p.x + elapsedSec * p.vx + Math.sin(elapsedSec + p.phase) * 18 + width * 2) % width;
          const py = (p.y + elapsedSec * p.vy + height * 2) % height;
          ctx.fillStyle =
            recipe.weather === 'embers'
              ? `rgba(251, 146, 60, ${p.alpha.toFixed(2)})`
              : `rgba(226, 242, 255, ${p.alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(px, py, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const startTime = performance.now();
    drawFrame(0, 0);
    recorder.start(100);

    timerId = window.setInterval(() => {
      const elapsedMs = performance.now() - startTime;
      const progress = Math.min(1, elapsedMs / durationMs);
      drawFrame(progress, elapsedMs / 1000);
      options.onProgress?.(Math.round(progress * 100));

      if (elapsedMs >= durationMs && !stopped) {
        stopped = true;
        if (timerId !== null) {
          window.clearInterval(timerId);
          timerId = null;
        }
        try {
          if (recorder.state === 'recording') {
            recorder.requestData();
          }
        } catch {
          // Ignore if requestData is unsupported
        }
        window.setTimeout(() => {
          if (recorder.state !== 'inactive') {
            recorder.stop();
          }
        }, 120);
      }
    }, 42);
  });
}
