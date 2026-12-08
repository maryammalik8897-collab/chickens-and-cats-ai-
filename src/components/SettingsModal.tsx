import React from 'react';
import { X, Key, ShieldCheck } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
    >
      <div className="bg-[#101724] border border-[#233046] rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
        <div className="h-14 px-6 border-b border-[#233046] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Key className="w-4 h-4 text-emerald-400" />
            <h3 id="settings-modal-title" className="text-xs font-semibold tracking-wide text-slate-100">
              System & API Configuration
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings modal"
            className="text-slate-400 hover:text-slate-200 p-1 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-300">Gemini API Key Integration</div>
            <div className="flex items-center justify-between p-3.5 bg-[#0b111c] border border-[#233046] rounded-xl">
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Server-Side Proxy Active</span>
              </div>
              <span className="text-[11px] font-medium text-emerald-400">Configured</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              API requests for Gemini reasoning, chat, media, and app generation run through the Express backend proxy using your configured Secrets key.
            </p>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-300">SDK Integration</div>
            <div className="p-3.5 bg-[#0b111c] border border-[#233046] rounded-xl font-mono text-xs text-sky-300">
              import &#123; GoogleGenAI &#125; from "@google/genai";
            </div>
          </div>
        </div>

        <div className="h-16 px-6 border-t border-[#233046] flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
