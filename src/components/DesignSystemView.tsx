import React from 'react';
import { Palette, Type, Layout, Snowflake } from 'lucide-react';

export const DesignSystemView: React.FC = () => {
  return (
    <div className="flex-1 flex flex-col h-full bg-[#0a0f18]/88 overflow-y-auto p-6 md:p-8 space-y-10">
      {/* Header */}
      <div className="max-w-4xl">
        <div className="flex items-center gap-2 text-sky-400 text-xs font-semibold tracking-wide mb-2">
          <Snowflake className="w-4 h-4" />
          <span>Snowfall Obsidian Design System</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-100">
          Design System & Winter-Glass Tokens
        </h1>
        <p className="text-xs text-slate-400 mt-2 leading-relaxed">
          An atmospheric winter-glass interface engineered for calm focus and clear typographic hierarchy over a live animated snowfall canvas.
        </p>
      </div>

      {/* Color Palette Section */}
      <section className="space-y-4 max-w-4xl">
        <div className="flex items-center gap-2 text-slate-200 font-semibold text-sm border-b border-[#233046] pb-2">
          <Palette className="w-4 h-4 text-sky-400" />
          <span>Color Palette & Storm-Glass Tokens</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-[#101724]/90 border border-[#233046] p-4 rounded-2xl space-y-2">
            <div className="w-full h-12 rounded-xl bg-[#090d16] border border-[#233046]"></div>
            <div className="text-xs font-semibold text-slate-200">Night Canvas</div>
            <div className="text-[11px] font-mono text-slate-400">#090d16 · 60% Base</div>
          </div>
          <div className="bg-[#101724]/90 border border-[#233046] p-4 rounded-2xl space-y-2">
            <div className="w-full h-12 rounded-xl bg-[#101724] border border-[#233046]"></div>
            <div className="text-xs font-semibold text-slate-200">Storm Surface</div>
            <div className="text-[11px] font-mono text-slate-400">#101724 · 30% Panel</div>
          </div>
          <div className="bg-[#101724]/90 border border-[#233046] p-4 rounded-2xl space-y-2">
            <div className="w-full h-12 rounded-xl bg-sky-600"></div>
            <div className="text-xs font-semibold text-slate-200">Winter Accent</div>
            <div className="text-[11px] font-mono text-slate-400">#0284c7 · 10% Accent</div>
          </div>
          <div className="bg-[#101724]/90 border border-[#233046] p-4 rounded-2xl space-y-2">
            <div className="w-full h-12 rounded-xl bg-[#182234] border border-[#233046]"></div>
            <div className="text-xs font-semibold text-slate-200">Slate Hairline</div>
            <div className="text-[11px] font-mono text-slate-400">#233046 · Border</div>
          </div>
        </div>
      </section>

      {/* Typography Styles */}
      <section className="space-y-4 max-w-4xl">
        <div className="flex items-center gap-2 text-slate-200 font-semibold text-sm border-b border-[#233046] pb-2">
          <Type className="w-4 h-4 text-sky-400" />
          <span>Typographic Hierarchy & Fonts</span>
        </div>
        <div className="bg-[#101724]/90 border border-[#233046] p-6 rounded-2xl space-y-5">
          <div className="space-y-1">
            <div className="text-[11px] font-mono text-slate-400">Display & UI Sans: Plus Jakarta Sans</div>
            <h2 className="text-lg font-bold text-slate-100 tracking-tight">
              Serene Multimodal Engineering & Application Prototyping
            </h2>
          </div>
          <div className="space-y-1 border-t border-[#233046] pt-4">
            <div className="text-[11px] font-mono text-slate-400">
              Code & Telemetry Monospace: JetBrains Mono
            </div>
            <pre className="p-3 bg-[#0b111c] rounded-xl border border-[#233046] text-xs font-mono text-sky-300 overflow-x-auto">
              const response = await ai.models.generateContent(&#123; model: "gemini-4-hydrogen", contents: prompt &#125;);
            </pre>
          </div>
        </div>
      </section>

      {/* Snow Architecture */}
      <section className="space-y-4 max-w-4xl">
        <div className="flex items-center gap-2 text-slate-200 font-semibold text-sm border-b border-[#233046] pb-2">
          <Layout className="w-4 h-4 text-sky-400" />
          <span>Snow Motion & Layout Discipline</span>
        </div>
        <div className="bg-[#101724]/90 border border-[#233046] p-6 rounded-2xl space-y-2">
          <h3 className="text-xs font-semibold text-slate-200 flex items-center gap-2">
            <Snowflake className="w-4 h-4 text-sky-400" />
            <span>Layered Snowfall Canvas</span>
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Depth-sorted drifting snowflakes and gentle winter sway run at low opacity across the workspace, respecting reduced-motion preferences automatically.
          </p>
        </div>
      </section>
    </div>
  );
};
