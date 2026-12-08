import React from 'react';
import { ActiveTab } from '../types';
import {
  Sparkles,
  MessageSquare,
  Image as ImageIcon,
  Code2,
  Cpu,
  Settings,
  Palette,
  Snowflake,
  Volume2,
  VolumeX,
  AudioLines,
  Video,
  X,
} from 'lucide-react';
import { SNOW_PRESETS, SnowIntensity } from '../utils/snowPresets';

interface SidebarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  onOpenSettings: () => void;
  snowIntensity: SnowIntensity;
  setSnowIntensity: (intensity: SnowIntensity) => void;
  snowSoundEnabled: boolean;
  onToggleSnowSound: () => void;
  snowVolume: number;
  onChangeSnowVolume: (vol: number) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  onOpenSettings,
  snowIntensity,
  setSnowIntensity,
  snowSoundEnabled,
  onToggleSnowSound,
  snowVolume,
  onChangeSnowVolume,
  mobileOpen,
  onCloseMobile,
}) => {
  const navItems = [
    { id: 'chat' as ActiveTab, label: 'Ask AI', icon: MessageSquare },
    { id: 'sound' as ActiveTab, label: 'Create Sound', icon: AudioLines },
    { id: 'video' as ActiveTab, label: 'Create Video', icon: Video },
    { id: 'apps' as ActiveTab, label: 'App Builder', icon: Code2 },
    { id: 'media' as ActiveTab, label: 'Image Studio', icon: ImageIcon },
    { id: 'workbench' as ActiveTab, label: 'Prompt Workbench', icon: Sparkles },
    { id: 'models' as ActiveTab, label: 'Model Hub', icon: Cpu },
    { id: 'design' as ActiveTab, label: 'Design System', icon: Palette },
  ];

  const handleSelectTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
          aria-hidden="true"
        />
      )}
      <aside
        aria-label="Primary Workspace Navigation"
        className={`fixed md:static inset-y-0 left-0 z-50 w-64 bg-[#101724]/95 border-r border-[#233046] flex flex-col shrink-0 select-none transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Brand */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#233046]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-600 via-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-sky-500/20">
              <Snowflake className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-sm tracking-tight text-slate-100 whitespace-nowrap">
                AI Studio Pro
              </h1>
              <p className="text-[11px] text-slate-400 whitespace-nowrap">Snow & Sound Studio</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-[#192335]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="p-3 flex-1 space-y-1 overflow-y-auto">
          <div className="px-3 py-2 text-[11px] font-semibold tracking-wide text-slate-500">
            Workspaces
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-[#182234]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-sky-400' : 'text-slate-500'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Snowfall & Ambient Sound Controls */}
        <div className="p-3 border-t border-[#233046] space-y-3">
          <div className="bg-[#0b111c]/90 border border-[#233046] rounded-xl p-3 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5 whitespace-nowrap">
                <Snowflake className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                <span>Snow Sound</span>
              </span>
              <button
                type="button"
                onClick={onToggleSnowSound}
                aria-label={snowSoundEnabled ? 'Mute snow sound' : 'Play snow sound'}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  snowSoundEnabled
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                    : 'bg-[#182234] text-slate-400 hover:text-slate-200 border border-[#25334a]'
                }`}
              >
                {snowSoundEnabled ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
                <span>{snowSoundEnabled ? 'On' : 'Off'}</span>
              </button>
            </div>

            <div className="grid grid-cols-4 gap-1 bg-[#101724] p-1 rounded-lg border border-[#233046]">
              {(['off', 'flurries', 'steady', 'blizzard'] as SnowIntensity[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setSnowIntensity(mode)}
                  className={`py-1 rounded-md text-[10px] font-medium transition-colors cursor-pointer ${
                    snowIntensity === mode
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {mode === 'off' ? 'Off' : mode === 'flurries' ? 'Light' : mode === 'steady' ? 'Steady' : 'Heavy'}
                </button>
              ))}
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <label htmlFor="snow-volume-slider">Snow Volume</label>
                <span className="font-mono tabular-nums">{Math.round(snowVolume * 100)}%</span>
              </div>
              <input
                id="snow-volume-slider"
                type="range"
                min={0}
                max={100}
                value={Math.round(snowVolume * 100)}
                onChange={(e) => onChangeSnowVolume(Number(e.target.value) / 100)}
                className="w-full accent-sky-500 h-1.5 bg-[#182234] rounded-lg cursor-pointer"
              />
            </div>

            <div className="text-[11px] text-slate-500">
              Mode: {SNOW_PRESETS[snowIntensity].label}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onOpenSettings();
              onCloseMobile();
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-[#182234] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Settings className="w-4 h-4 text-slate-500" />
            <span>System Settings</span>
          </button>
        </div>
      </aside>
    </>
  );
};
