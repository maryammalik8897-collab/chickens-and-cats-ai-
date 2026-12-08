import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  FileCode,
  CheckCircle,
  Copy,
  Loader2,
  Upload,
  X,
  Volume2,
  Square,
  AlertCircle,
} from 'lucide-react';
import { speechPlayer } from '../utils/speechPlayer';
import { readJsonSafely } from '../utils/apiClient';

interface PromptWorkbenchProps {
  selectedModel: string;
  selectedVoice: string;
}

export const PromptWorkbench: React.FC<PromptWorkbenchProps> = ({
  selectedModel,
  selectedVoice,
}) => {
  const [prompt, setPrompt] = useState('');
  const [systemInstruction, setSystemInstruction] = useState(
    'You are an expert AI software engineer and creative assistant.'
  );
  const [thinkingLevel, setThinkingLevel] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'XHIGH'>('HIGH');
  const [useJson, setUseJson] = useState(false);
  const [images, setImages] = useState<{ mimeType: string; data: string; name: string }[]>([]);
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [speakingLoading, setSpeakingLoading] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = speechPlayer.subscribe((key) => setPlayingKey(key));
    return () => unsub();
  }, []);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const resultStr = typeof reader.result === 'string' ? reader.result : '';
        const base64String = resultStr.includes(',') ? resultStr.split(',')[1] : '';
        if (!base64String) return;
        setImages((prev) => [
          ...prev,
          { mimeType: file.type || 'image/png', data: base64String, name: file.name },
        ]);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setOutput('');
    setAudioError(null);
    speechPlayer.stop();
    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          model: selectedModel,
          systemInstruction,
          thinkingLevel,
          images: images.map((img) => ({ mimeType: img.mimeType, data: img.data })),
          responseSchema: useJson
            ? {
                type: 'OBJECT',
                properties: {
                  result: { type: 'STRING' },
                  summary: { type: 'STRING' },
                  tags: { type: 'ARRAY', items: { type: 'STRING' } },
                },
                required: ['result', 'summary'],
              }
            : undefined,
        }),
      });
      const data = await readJsonSafely<{ text?: string; error?: string }>(response);
      if (!response.ok || data.error) {
        throw new Error(data.error || 'Failed to generate output');
      }
      setOutput(data.text || '');
    } catch (err: any) {
      setAudioError(err?.message || 'Unable to generate output');
    } finally {
      setLoading(false);
    }
  };

  const handleSpeakOutput = async () => {
    if (!output) return;
    setAudioError(null);
    if (playingKey === 'workbench-output') {
      speechPlayer.stop();
      return;
    }
    setSpeakingLoading(true);
    try {
      await speechPlayer.speak('workbench-output', output, selectedVoice);
    } catch (err: any) {
      setAudioError(err?.message || 'Unable to play AI sound');
    } finally {
      setSpeakingLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row h-full overflow-hidden bg-[#0a0f18]/88">
      {/* Left: Input & Config Workbench */}
      <div className="flex-1 flex flex-col border-b lg:border-b-0 lg:border-r border-[#233046] overflow-y-auto p-6 space-y-6">
        <div>
          <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-sky-400" />
            <span>Prompt Engineering Workbench</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Configure system instructions, reasoning depth, and multimodal inputs.
          </p>
        </div>

        {/* System Instruction */}
        <div className="space-y-2">
          <label htmlFor="workbench-system" className="text-xs font-semibold text-slate-300 block">
            System Instruction
          </label>
          <textarea
            id="workbench-system"
            value={systemInstruction}
            onChange={(e) => setSystemInstruction(e.target.value)}
            rows={3}
            className="w-full bg-[#101724]/90 border border-[#233046] focus:border-sky-500 rounded-xl p-3 text-xs text-slate-200 outline-none resize-none transition-colors"
          />
        </div>

        {/* Prompt Input */}
        <div className="space-y-2 flex-1 flex flex-col">
          <label htmlFor="workbench-prompt" className="text-xs font-semibold text-slate-300 block">
            User Prompt
          </label>
          <textarea
            id="workbench-prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Enter your prompt here (e.g. Design a high-performance database schema or summarize an architecture spec...)"
            rows={6}
            className="w-full flex-1 bg-[#101724]/90 border border-[#233046] focus:border-sky-500 rounded-xl p-3 text-xs text-slate-200 outline-none resize-none transition-colors"
          />
        </div>

        {/* Attached Images */}
        {images.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {images.map((img, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 bg-[#182234] border border-[#233046] px-2.5 py-1.5 rounded-lg text-xs text-slate-300"
              >
                <span className="truncate max-w-[120px]">{img.name}</span>
                <button
                  type="button"
                  aria-label={`Remove ${img.name}`}
                  onClick={() => setImages(images.filter((_, i) => i !== idx))}
                  className="text-slate-400 hover:text-red-400"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Configuration Options */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#233046]">
          <div className="space-y-1.5">
            <label htmlFor="workbench-thinking" className="text-[11px] font-semibold text-slate-400 block">
              Reasoning Depth
            </label>
            <select
              id="workbench-thinking"
              value={thinkingLevel}
              onChange={(e) => setThinkingLevel(e.target.value as any)}
              className="w-full bg-[#101724]/90 border border-[#233046] rounded-xl px-3 py-2 text-xs text-slate-200 outline-none"
            >
              <option value="LOW">Low (Fast)</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High (Default)</option>
              <option value="XHIGH">XHigh (Max Reasoning)</option>
            </select>
          </div>

          <div className="flex items-center justify-between pt-5 gap-3">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-300">
              <input
                type="checkbox"
                checked={useJson}
                onChange={(e) => setUseJson(e.target.checked)}
                className="rounded border-[#233046] text-sky-600 focus:ring-0 bg-[#101724]"
              />
              <span>JSON Schema</span>
            </label>

            <label className="cursor-pointer flex items-center gap-1.5 px-3 py-2 bg-[#182234] hover:bg-[#223047] border border-[#233046] rounded-xl text-xs font-medium text-slate-300 transition-colors whitespace-nowrap shrink-0">
              <Upload className="w-3.5 h-3.5" />
              <span>Attach Image</span>
              <input type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
            </label>
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="button"
          onClick={handleGenerate}
          disabled={loading || !prompt.trim()}
          className="w-full py-3 bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 disabled:opacity-50 text-white font-semibold rounded-xl text-xs shadow-lg shadow-sky-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Generating with Gemini...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Run Generation</span>
            </>
          )}
        </button>
      </div>

      {/* Right: Output Pane */}
      <div className="flex-1 flex flex-col bg-[#101724]/80 overflow-hidden p-6">
        <div className="flex items-center justify-between pb-4 border-b border-[#233046] gap-3">
          <span className="text-xs font-semibold tracking-wide text-slate-300">Generated Output</span>
          {output && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleSpeakOutput}
                disabled={speakingLoading}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#182234] hover:bg-[#223047] border border-[#233046] rounded-lg text-xs text-sky-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {speakingLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : playingKey === 'workbench-output' ? (
                  <Square className="w-3 h-3" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
                <span>{playingKey === 'workbench-output' ? 'Stop' : 'Listen'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(output);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#182234] hover:bg-[#223047] border border-[#233046] rounded-lg text-xs text-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? (
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copied ? 'Copied' : 'Copy Output'}</span>
              </button>
            </div>
          )}
        </div>

        {audioError && (
          <div className="mt-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{audioError}</span>
            </div>
            <button
              type="button"
              onClick={() => setAudioError(null)}
              aria-label="Dismiss error"
              className="text-amber-300 hover:text-white shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto pt-4 font-mono text-xs text-slate-200 whitespace-pre-wrap leading-relaxed select-text">
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-sky-400" />
              <span>Synthesizing response via Gemini AI...</span>
            </div>
          ) : output ? (
            output
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-500 text-center px-4">
              <FileCode className="w-12 h-12 stroke-1 text-slate-600 mb-2" />
              <p>
                Configure your prompt on the left and click Run Generation to view structured model output and listen aloud.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
