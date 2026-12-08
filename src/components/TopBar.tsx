import React from 'react';
import {
  Cpu,
  Key,
  Snowflake,
  Volume2,
  VolumeX,
  Menu,
  MessageSquare,
  AudioLines,
  Video,
  Code2,
  Image as ImageIcon,
} from 'lucide-react';
import { ActiveTab } from '../types';
import { SNOW_PRESETS, SnowIntensity } from '../utils/snowPresets';

interface TopBarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  selectedModel: string;
  setSelectedModel: (model: string) => void;
  onOpenSettings: () => void;
  snowIntensity: SnowIntensity;
  onCycleSnow: () => void;
  snowSoundEnabled: boolean;
  onToggleSnowSound: () => void;
  onOpenMobileMenu: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  setActiveTab,
  selectedModel,
  setSelectedModel,
  onOpenSettings,
  snowIntensity,
  onCycleSnow,
  snowSoundEnabled,
  onToggleSnowSound,
  onOpenMobileMenu,
}) => {
  const models = [
    { id: 'gemini-4-hydrogen', name: 'Gemini 4 Hydrogen (Free Default)' },
    { id: 'gemini-4-carbon', name: 'Gemini 4 Carbon (Deep Reasoning)' },
    { id: 'gemini-4-neon', name: 'Gemini 4 Neon (High-Speed Agent)' },
    { id: 'gemini-3.1-flash-lite', name: 'Gemini 3.1 Flash Lite (Free Failover)' },
  ];

  const topTabs: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'sound', label: 'Create Sound', icon: AudioLines },
    { id: 'chat', label: 'Ask AI', icon: MessageSquare },
    { id: 'video', label: 'Create Video', icon: Video },
    { id: 'apps', label: 'App Builder', icon: Code2 },
    { id: 'media', label: 'Image Studio', icon: ImageIcon },
  ];

  return (
    <header className="px-3 sm:px-5 py-2.5 bg-[#101724]/92 border-b border-[#233046] flex flex-wrap items-center justify-between gap-2.5 shrink-0 z-10">
      {/* Left: Mobile Drawer Trigger & Model Selector */}
      <div className="flex items-center gap-2 min-w-0 order-1">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open workspace menu"
          className="md:hidden p-2 rounded-lg bg-[#0b111c] border border-[#233046] text-slate-300 hover:text-white shrink-0"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 bg-[#0b111c] border border-[#233046] rounded-xl px-2.5 py-1.5 min-w-0 max-w-[180px] sm:max-w-[225px] overflow-hidden">
          <Cpu className="w-4 h-4 text-sky-400 shrink-0" />
          <label htmlFor="topbar-model-select" className="sr-only">
            Active Gemini Model
          </label>
          <select
            id="topbar-model-select"
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            className="bg-transparent text-xs font-medium text-slate-200 outline-none cursor-pointer w-full min-w-0 truncate"
          >
            {models.map((m) => (
              <option key={m.id} value={m.id} className="bg-[#101724] text-slate-200">
                {m.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Center: Studio Switcher Tabs */}
      <nav
        aria-label="Top Studio Switcher"
        className="order-3 xl:order-2 w-full xl:w-auto flex items-center gap-1 bg-[#0b111c] p-1 rounded-xl border border-[#233046] overflow-x-auto"
      >
        {topTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-[#182234]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Right: Snow Mode, Snow Audio & Settings */}
      <div className="flex items-center gap-2 shrink-0 order-2 xl:order-3">
        <button
          type="button"
          onClick={onCycleSnow}
          aria-label={`Snow intensity: ${SNOW_PRESETS[snowIntensity].label}`}
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-[#0b111c] border border-[#233046] hover:border-sky-500/50 rounded-xl text-xs font-medium text-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Snowflake className="w-3.5 h-3.5 text-sky-300" />
          <span>{SNOW_PRESETS[snowIntensity].label}</span>
        </button>

        <button
          type="button"
          onClick={onToggleSnowSound}
          aria-label={snowSoundEnabled ? 'Turn off snow ambience' : 'Turn on snow ambience'}
          className={`flex items-center gap-1.5 px-3 py-1.5 border rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            snowSoundEnabled
              ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
              : 'bg-[#0b111c] border-[#233046] text-slate-300 hover:border-slate-500'
          }`}
        >
          {snowSoundEnabled ? (
            <Volume2 className="w-3.5 h-3.5 text-sky-300" />
          ) : (
            <VolumeX className="w-3.5 h-3.5 text-slate-400" />
          )}
          <span className="hidden md:inline">{snowSoundEnabled ? 'Snow Audio On' : 'Snow Audio'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Open secrets and system settings"
          className="flex items-center gap-2 px-3 py-1.5 bg-[#182234] border border-[#233046] hover:border-slate-500 rounded-xl text-xs font-medium text-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Key className="w-3.5 h-3.5 text-emerald-400" />
          <span className="hidden sm:inline">Settings</span>
        </button>
      </div>
    </header>
  );
};
