import React, { useEffect, useState } from 'react';
import { AudioLines, Sparkles, Loader2, Download, AlertCircle, Volume2 } from 'lucide-react';
import { GeneratedSound } from '../types';
import { VOICE_PERSONAS, getVoiceStyleHint } from '../utils/snowPresets';
import {
  DEFAULT_SOUND_RECIPE,
  normalizeSoundRecipe,
  renderSoundRecipeToWavUrl,
} from '../utils/soundSynth';
import { readJsonSafely } from '../utils/apiClient';

interface SoundStudioProps {
  selectedVoice: string;
  setSelectedVoice: (voice: string) => void;
}

const SFX_QUICK_IDEAS = [
  'Gentle winter snowfall wind with warm crystal chime chord',
  'Crisp footsteps crunching on fresh powder snow',
  'Crisp futuristic glass UI notification chime',
  'Deep calm midnight alpine ambient drone pad',
];

const VOICE_QUICK_SCRIPTS = [
  'Snow drifts gently past the window while we build something new.',
  'Hey there! Welcome back to the snowy studio workspace.',
  'Focus timer starting now—twenty-five minutes of calm deep work.',
];

export const SoundStudio: React.FC<SoundStudioProps> = ({
  selectedVoice,
  setSelectedVoice,
}) => {
  const [mode, setMode] = useState<'sfx' | 'voice'>('sfx');
  const [sfxPrompt, setSfxPrompt] = useState('');
  const [duration, setDuration] = useState('4s');
  const [voiceScript, setVoiceScript] = useState('');
  const [voiceStyle, setVoiceStyle] = useState(() => getVoiceStyleHint(selectedVoice));
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sounds, setSounds] = useState<GeneratedSound[]>([]);

  useEffect(() => {
    setVoiceStyle(getVoiceStyleHint(selectedVoice));
  }, [selectedVoice]);

  useEffect(() => {
    let active = true;
    renderSoundRecipeToWavUrl(DEFAULT_SOUND_RECIPE)
      .then((audioUrl) => {
        if (!active) return;
        setSounds((prev) =>
          prev.length > 0
            ? prev
            : [
                {
                  id: 'seed-sound-1',
                  mode: 'sfx',
                  title: DEFAULT_SOUND_RECIPE.title,
                  description: DEFAULT_SOUND_RECIPE.description,
                  audioUrl,
                  durationLabel: `${DEFAULT_SOUND_RECIPE.durationSec.toFixed(1)}s`,
                  createdAt: 'Studio Seed',
                },
              ]
        );
      })
      .catch(() => {
        // Ignore if browser environment has no OfflineAudioContext
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCreateSfx = async () => {
    if (!sfxPrompt.trim() || loading) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      const response = await fetch('/api/sound-design', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: sfxPrompt.trim(), duration }),
      });
      const data = await readJsonSafely<{ recipe?: any; duration?: string; error?: string }>(response);
      if (!response.ok || data.error || !data.recipe) {
        throw new Error(data.error || 'Sound creation failed');
      }

      const recipe = normalizeSoundRecipe(data.recipe, 4);
      const audioUrl = await renderSoundRecipeToWavUrl(recipe);
      const item: GeneratedSound = {
        id: Date.now().toString(),
        mode: 'sfx',
        title: recipe.title,
        description: recipe.description || sfxPrompt.trim(),
        audioUrl,
        durationLabel: data.duration || duration,
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setSounds((prev) => [item, ...prev]);
      setSfxPrompt('');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Unable to create synthesized sound');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateVoiceSound = async () => {
    if (!voiceScript.trim() || loading) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: voiceScript.trim(),
          voiceName: selectedVoice,
          style: voiceStyle.trim() || getVoiceStyleHint(selectedVoice),
        }),
      });
      const data = await readJsonSafely<{ audioDataUrl?: string; error?: string }>(response);
      if (!response.ok || data.error || !data.audioDataUrl) {
        throw new Error(data.error || 'Voice sound generation failed');
      }

      const persona = VOICE_PERSONAS.find((v) => v.id === selectedVoice);
      const item: GeneratedSound = {
        id: Date.now().toString(),
        mode: 'voice',
        title: `Voice Clip · ${persona ? persona.name : selectedVoice}`,
        description: voiceScript.trim(),
        audioUrl: data.audioDataUrl,
        durationLabel: 'WAV Speech',
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setSounds((prev) => [item, ...prev]);
      setVoiceScript('');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Unable to create AI voice sound');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0a0f18]/88 overflow-hidden">
      {/* Header */}
      <div className="min-h-14 px-4 sm:px-6 py-2 border-b border-[#233046] flex flex-wrap items-center justify-between gap-2 bg-[#101724]/85 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <AudioLines className="w-4 h-4 text-sky-400 shrink-0" />
          <h2 className="text-xs font-semibold tracking-wide text-slate-200 whitespace-nowrap">
            Create Sound
          </h2>
        </div>

        <div className="flex items-center gap-1 bg-[#0b111c] p-1 rounded-xl border border-[#233046]">
          <button
            type="button"
            onClick={() => {
              setMode('sfx');
              setErrorMessage(null);
            }}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'sfx' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Sound & Ambient
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('voice');
              setErrorMessage(null);
            }}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'voice' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            AI Voice Clip
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Controls Panel */}
        <div className="w-full lg:w-96 bg-[#101724]/85 border-b lg:border-b-0 lg:border-r border-[#233046] p-6 flex flex-col gap-5 overflow-y-auto shrink-0">
          {mode === 'sfx' ? (
            <>
              <div className="space-y-2">
                <label htmlFor="sound-sfx-prompt" className="text-xs font-semibold text-slate-300 block">
                  Sound Effect or Ambient Prompt
                </label>
                <textarea
                  id="sound-sfx-prompt"
                  value={sfxPrompt}
                  onChange={(e) => setSfxPrompt(e.target.value)}
                  placeholder="Describe any sound to synthesize (e.g. Soft snowfall breeze with warm crystal chime...)"
                  rows={4}
                  className="w-full bg-[#0b111c] border border-[#233046] focus:border-sky-500 rounded-xl p-3 text-xs text-slate-200 outline-none resize-none"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <label htmlFor="sound-duration-input" className="font-semibold">
                    Clip Duration (up to 1000 hr)
                  </label>
                  <span className="font-mono tabular-nums text-sky-400">{duration}</span>
                </div>
                <input
                  id="sound-duration-input"
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="e.g. 10s, 30s, 5m, 1h, 1000h"
                  className="w-full bg-[#0b111c] border border-[#233046] focus:border-sky-500 rounded-xl px-3 py-2.5 text-xs text-slate-200 outline-none"
                />
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-medium text-slate-400 block">Quick sound ideas</span>
                <div className="flex flex-wrap gap-2">
                  {SFX_QUICK_IDEAS.map((idea) => (
                    <button
                      key={idea}
                      type="button"
                      onClick={() => setSfxPrompt(idea)}
                      className="text-left px-3 py-1.5 rounded-lg bg-[#162033] hover:bg-[#1e2c45] border border-[#26354d] text-[11px] text-slate-300 transition-colors cursor-pointer"
                    >
                      {idea}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <label htmlFor="sound-voice-select" className="text-xs font-semibold text-slate-300 block">
                  Voice Persona
                </label>
                <select
                  id="sound-voice-select"
                  value={selectedVoice}
                  onChange={(e) => setSelectedVoice(e.target.value)}
                  className="w-full bg-[#0b111c] border border-[#233046] focus:border-sky-500 rounded-xl px-3 py-2.5 text-xs text-slate-200 outline-none cursor-pointer"
                >
                  {VOICE_PERSONAS.map((v) => (
                    <option key={v.id} value={v.id} className="bg-[#101724]">
                      {v.name} — {v.tone}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label htmlFor="sound-voice-style" className="text-xs font-semibold text-slate-300 block">
                  Delivery Style
                </label>
                <input
                  id="sound-voice-style"
                  type="text"
                  value={voiceStyle}
                  onChange={(e) => setVoiceStyle(e.target.value)}
                  placeholder="e.g. Youthful, cheerful boy narrator"
                  className="w-full bg-[#0b111c] border border-[#233046] focus:border-sky-500 rounded-xl px-3 py-2.5 text-xs text-slate-200 outline-none"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="sound-voice-script" className="text-xs font-semibold text-slate-300 block">
                  Speech Script
                </label>
                <textarea
                  id="sound-voice-script"
                  value={voiceScript}
                  onChange={(e) => setVoiceScript(e.target.value)}
                  placeholder="Enter words to turn into an audio clip..."
                  rows={4}
                  className="w-full bg-[#0b111c] border border-[#233046] focus:border-sky-500 rounded-xl p-3 text-xs text-slate-200 outline-none resize-none"
                />
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-medium text-slate-400 block">Quick voice lines</span>
                <div className="flex flex-wrap gap-2">
                  {VOICE_QUICK_SCRIPTS.map((line) => (
                    <button
                      key={line}
                      type="button"
                      onClick={() => setVoiceScript(line)}
                      className="text-left px-3 py-1.5 rounded-lg bg-[#162033] hover:bg-[#1e2c45] border border-[#26354d] text-[11px] text-slate-300 transition-colors cursor-pointer"
                    >
                      {line}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {errorMessage && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <button
            type="button"
            onClick={mode === 'sfx' ? handleCreateSfx : handleCreateVoiceSound}
            disabled={loading || (mode === 'sfx' ? !sfxPrompt.trim() : !voiceScript.trim())}
            className="w-full py-3 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 shadow-lg shadow-sky-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{mode === 'sfx' ? 'Creating Sound...' : 'Creating Voice Clip...'}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>{mode === 'sfx' ? 'Create Sound' : 'Create Voice Sound'}</span>
              </>
            )}
          </button>
        </div>

        {/* Created Sounds List */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-4xl mx-auto space-y-4">
            <div className="flex items-center justify-between border-b border-[#233046] pb-3">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-sky-400" />
                <span>Created Sounds</span>
              </h3>
              <span className="text-xs text-slate-400 tabular-nums">
                {sounds.length} {sounds.length === 1 ? 'clip' : 'clips'}
              </span>
            </div>

            {sounds.length === 0 ? (
              <div className="bg-[#101724]/90 border border-[#233046] rounded-2xl p-8 text-center text-xs text-slate-400">
                Describe a sound effect or write a voice script on the left and click Create Sound.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sounds.map((item) => (
                  <div
                    key={item.id}
                    className="bg-[#101724]/90 border border-[#233046] rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-lg"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-[11px] text-slate-400">
                        <span className="text-sky-400 font-medium">
                          {item.mode === 'sfx' ? 'Synthesized SFX' : 'AI Voice Clip'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{item.durationLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.createdAt}</span>
                      </div>
                      <h4 className="text-sm font-bold text-slate-100">{item.title}</h4>
                      <p className="text-xs text-slate-400 line-clamp-2">{item.description}</p>
                    </div>

                    <audio controls src={item.audioUrl} className="w-full h-9" />

                    <div className="flex items-center justify-end pt-2 border-t border-[#233046]">
                      <a
                        href={item.audioUrl}
                        download={`${item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.wav`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-400 hover:underline"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download WAV</span>
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
