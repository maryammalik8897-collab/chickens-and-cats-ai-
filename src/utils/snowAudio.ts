import { SNOW_PRESETS, SnowIntensity } from './snowPresets';

/**
 * Procedural Web Audio API winter snowfall & soft breeze ambience engine.
 * Generates velvety filtered pink noise with gentle slow breeze modulation.
 */
class SnowAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private isPlaying = false;
  private volume = 0.6;
  private intensity: SnowIntensity = 'steady';

  private ensureGraph() {
    if (this.ctx) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioCtx();

    const sampleRate = this.ctx.sampleRate;
    const bufferSize = sampleRate * 4;
    const buffer = this.ctx.createBuffer(2, bufferSize, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const output = buffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
        b6 = white * 0.115926;
        output[i] = Math.max(-0.85, Math.min(0.85, pink * 0.05));
      }
    }

    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = buffer;
    noiseSource.loop = true;

    this.filterNode = this.ctx.createBiquadFilter();
    this.filterNode.type = 'lowpass';
    this.filterNode.frequency.value = SNOW_PRESETS[this.intensity].filterFreq;
    this.filterNode.Q.value = 0.8;

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 95;
    lfo.connect(lfoGain);
    lfoGain.connect(this.filterNode.frequency);
    lfo.start(0);

    const highpass = this.ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 85;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0;

    noiseSource.connect(highpass);
    highpass.connect(this.filterNode);
    this.filterNode.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    noiseSource.start(0);
  }

  public async setEnabled(enabled: boolean): Promise<boolean> {
    if (enabled) {
      this.ensureGraph();
      if (this.ctx && this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      this.isPlaying = true;
      this.applyLevels();
      return true;
    }
    this.isPlaying = false;
    this.applyLevels();
    return false;
  }

  public setIntensity(intensity: SnowIntensity) {
    this.intensity = intensity;
    this.applyLevels();
  }

  public setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
    this.applyLevels();
  }

  private applyLevels() {
    if (!this.ctx || !this.masterGain || !this.filterNode) return;
    const preset = SNOW_PRESETS[this.intensity];
    const now = this.ctx.currentTime;
    const targetGain = this.isPlaying ? preset.audioGain * this.volume : 0;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(targetGain, now, 0.25);
    this.filterNode.frequency.setTargetAtTime(preset.filterFreq, now, 0.35);
  }
}

export const snowAudioEngine = new SnowAudioEngine();
