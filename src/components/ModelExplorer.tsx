import React from 'react';
import { Cpu, AlertTriangle, Sparkles } from 'lucide-react';
import { ModelInfo } from '../types';

export const ModelExplorer: React.FC = () => {
  const models: ModelInfo[] = [
    {
      id: 'gemini-4-carbon',
      name: 'Gemini 4 Carbon',
      category: 'Gemini 4 Frontier',
      description: 'Frontier model built for deep, complex work in coding, finance, legal, cybersecurity, and science.',
      contextWindow: '2,000,000 tokens',
      speed: 'Deep Reasoning',
      cost: 'Google AI Studio · Enterprise',
      badge: 'Frontier',
    },
    {
      id: 'gemini-4-neon',
      name: 'Gemini 4 Neon',
      category: 'Gemini 4 Frontier',
      description: 'High-speed frontier model optimized for low-latency coding, multi-step reasoning, and agentic workflows.',
      contextWindow: '1,000,000 tokens',
      speed: 'Ultra Fast',
      cost: 'Google AI Studio',
      badge: 'High-Speed Agent',
    },
    {
      id: 'gemini-4-hydrogen',
      name: 'Gemini 4 Hydrogen',
      category: 'Gemini 4 Core',
      description: 'Fast, cost-efficient model for everyday coding, search, tool use, and agentic tasks. Primary active default in this workstation.',
      contextWindow: '1,000,000 tokens',
      speed: 'Extremely Fast',
      cost: 'Free Tier · Active Default',
      badge: 'Active Default',
    },
    {
      id: 'gemini-4-live',
      name: 'Gemini 4 Live & Live Translate',
      category: 'Gemini 4 Live',
      description: 'Real-time bidirectional audio streaming and instantaneous live translation models for voice workflows.',
      contextWindow: 'Real-Time Audio',
      speed: 'Zero Latency Stream',
      cost: 'Google AI Studio',
      badge: 'Real-Time',
    },
    {
      id: 'gemini-4-argon',
      name: 'Gemini 4 Argon (Deprecated)',
      category: 'Gemini 4 Core',
      description: 'Deprecated. Phasing out in AI Studio on December 15, 2026, with API traffic rerouting to Gemini 4 Carbon.',
      contextWindow: '1,000,000 tokens',
      speed: 'Standard',
      cost: 'Retiring Dec 15, 2026',
      badge: 'Deprecated',
    },
    {
      id: 'gemini-3.8-flash',
      name: 'Gemini 3.8 Flash Workhorse',
      category: 'Gemini 3 Family',
      description: 'Previous-generation Flash workhorse optimized for heavy coding sessions and autonomous agents.',
      contextWindow: '1,000,000 tokens',
      speed: 'Fast',
      cost: 'Previous Gen',
    },
    {
      id: 'gemini-3.5-flash',
      name: 'Gemini 3.5 Flash',
      category: 'Gemini 3 Family',
      description: 'Reliable workhorse model for fast content drafting, summarization, and lightweight analysis.',
      contextWindow: '1,000,000 tokens',
      speed: 'Fast',
      cost: 'Previous Gen',
    },
    {
      id: 'gemini-3.1-flash-lite',
      name: 'Gemini 3.1 Flash Lite',
      category: 'Gemini 3 Family',
      description: 'Ultra-fast lightweight model powering instant responses and free-tier automatic fallback.',
      contextWindow: '1,000,000 tokens',
      speed: 'Ultra Fast',
      cost: 'Free Failover',
      badge: 'Free Failover',
    },
    {
      id: 'gemini-3.1-pro',
      name: 'Gemini 3.1 Pro',
      category: 'Gemini 3 Family',
      description: 'Advanced reasoning model for difficult math, logic puzzles, and complex architectural design.',
      contextWindow: '2,000,000 tokens',
      speed: 'Advanced Reasoning',
      cost: 'Google AI Studio',
    },
    {
      id: 'gemini-2.5-pro',
      name: 'Gemini 2.5 Pro',
      category: 'Gemini 2.5 Family',
      description: 'Classic stable pro model with long context window support.',
      contextWindow: '1,000,000 tokens',
      speed: 'Standard',
      cost: 'Legacy Endpoint Rerouted',
    },
    {
      id: 'gemini-2.5-flash',
      name: 'Gemini 2.5 Flash',
      category: 'Gemini 2.5 Family',
      description: 'Classic legacy flash model.',
      contextWindow: '1,000,000 tokens',
      speed: 'Fast',
      cost: 'Legacy Endpoint Rerouted',
    },
    {
      id: 'gemini-omni-1.2-flash',
      name: 'Gemini Omni 1.2 Flash',
      category: 'Multimodal & Media',
      description: 'Advanced video generation, cinematic editing, and intelligent upscaling model.',
      contextWindow: 'Video Multimodal',
      speed: 'Real-Time Rendering',
      cost: 'Specialized Media',
      badge: 'Video Studio',
    },
    {
      id: 'gemini-3-pro-image',
      name: 'Gemini 3 Pro Image & SVG Studio',
      category: 'Multimodal & Media',
      description: 'High-fidelity generative image creator and vector SVG art generator for design systems.',
      contextWindow: 'Visual Output',
      speed: 'High Quality',
      cost: 'Image Studio',
      badge: 'Image Studio',
    },
    {
      id: 'gemini-3.8-flash-tts',
      name: 'Gemini 3.8 Flash TTS',
      category: 'Voice & Audio',
      description: 'Natural text-to-speech synthesis powering Ask AI voice playback and voice clips.',
      contextWindow: 'Audio Output',
      speed: 'Low Latency',
      cost: 'Sound Studio',
      badge: 'Sound Studio',
    },
    {
      id: 'gemini-3.5-transcribe',
      name: 'Gemini 3.5 Transcribe',
      category: 'Voice & Audio',
      description: 'Spoken microphone transcription that turns recorded voice into text instantaneously.',
      contextWindow: 'Audio Input',
      speed: 'Fast',
      cost: 'Microphone Input',
    },
    {
      id: 'lyria-3.5',
      name: 'Lyria 3.5 Music Studio',
      category: 'Multimodal & Media',
      description: 'Advanced generative music model for composing soundtracks, ambient soundscapes, and loops.',
      contextWindow: 'Audio Generation',
      speed: 'Real-Time Audio',
      cost: 'Sound Studio',
      badge: 'Sound Studio',
    },
    {
      id: 'veo',
      name: 'Veo Video Generator',
      category: 'Multimodal & Media',
      description: 'Cinematic video generation model for high-definition motion clips and visual effects.',
      contextWindow: 'Video Generation',
      speed: 'High-Def Render',
      cost: 'Video Studio',
      badge: 'Video Studio',
    },
    {
      id: 'gemini-decision-1',
      name: 'Gemini Decision 1',
      category: 'Domain & Utility',
      description: 'Specialized decision model for calibrated yes/no classification, choice evaluation, and rubric scoring.',
      contextWindow: 'Classification API',
      speed: 'Instant',
      cost: 'Utility',
    }
  ];

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0a0f18]/88 overflow-y-auto p-6 md:p-8 space-y-8">
      <div className="bg-[#101724]/90 border border-[#233046] rounded-2xl p-6 shadow-lg space-y-3">
        <div className="flex items-center gap-2">
          <Cpu className="w-6 h-6 text-sky-400" />
          <h2 className="text-xl font-bold text-slate-100">Google Gemini Model Catalog & Lineup</h2>
        </div>
        <p className="text-sm text-slate-300 leading-relaxed">
          Google’s current Gemini lineup centers on the Gemini 4 family—led by Gemini 4 Carbon, Gemini 4 Neon, and Gemini 4 Hydrogen—alongside older Gemini 3 and 2.5 models plus specialized multimodal tools.
        </p>
        <div className="flex items-center gap-2 px-3 py-2 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
          <span>Note: Gemini 4 Argon is deprecated and set to retire from Google AI Studio on December 15, 2026, with API traffic rerouting to Gemini 4 Carbon.</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {models.map((model) => (
          <div
            key={model.id}
            className="bg-[#101724]/90 border border-[#233046] rounded-2xl p-6 flex flex-col justify-between space-y-4 shadow-lg hover:border-sky-500/40 transition-colors"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-sky-400 font-medium">{model.category}</span>
                {model.badge && (
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                    model.badge === 'Deprecated' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' :
                    model.badge === 'Frontier' ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40' :
                    model.badge === 'Active Default' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' :
                    'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                  }`}>
                    {model.badge}
                  </span>
                )}
              </div>
              <h3 className="text-base font-bold text-slate-100">{model.name}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{model.description}</p>
            </div>

            <div className="pt-4 border-t border-[#233046] space-y-2 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Context / Mode</span>
                <span className="font-mono tabular-nums text-slate-200">{model.contextWindow}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Latency Profile</span>
                <span className="font-mono text-slate-200">{model.speed}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Status / Tier</span>
                <span className="font-mono text-emerald-400">{model.cost}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
