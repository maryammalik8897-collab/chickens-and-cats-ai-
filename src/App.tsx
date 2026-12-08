import React, { useEffect, useState } from 'react';
import { ActiveTab, GeneratedAsset, GeneratedVideo } from './types';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { SnowCanvas } from './components/SnowCanvas';
import { PromptWorkbench } from './components/PromptWorkbench';
import { ChatPlayground } from './components/ChatPlayground';
import { SoundStudio } from './components/SoundStudio';
import { VideoStudio } from './components/VideoStudio';
import { MediaLab } from './components/MediaLab';
import { AppGenerator } from './components/AppGenerator';
import { ModelExplorer } from './components/ModelExplorer';
import { DesignSystemView } from './components/DesignSystemView';
import { SettingsModal } from './components/SettingsModal';
import { DEFAULT_VOICE_NAME, SnowIntensity, getNextSnowIntensity } from './utils/snowPresets';
import { snowAudioEngine } from './utils/snowAudio';
import {
  loadSavedImages,
  loadSavedVideos,
  mergeUniqueMediaById,
  removeSavedImageAsset,
  removeSavedVideoAsset,
  saveImageAsset,
  saveVideoAsset,
} from './utils/mediaStorage';

const INITIAL_SEED_ASSETS: GeneratedAsset[] = [
  {
    id: 'seed-1',
    type: 'image',
    url: '/src/assets/images/rain_tokyo_architecture_1796458136797.jpg',
    prompt: 'Minimalist modern glass architecture in snowy Tokyo at twilight, reflective pavement.',
    createdAt: 'Studio Seed',
  },
  {
    id: 'seed-2',
    type: 'image',
    url: '/src/assets/images/acoustic_wave_sculpture_1796458135374.jpg',
    prompt: 'Minimalist obsidian and brushed aluminum acoustic wave sculpture on a dark slate pedestal.',
    createdAt: 'Studio Seed',
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('chat');
  const [selectedModel, setSelectedModel] = useState('gemini-4-hydrogen');
  const [selectedVoice, setSelectedVoice] = useState(DEFAULT_VOICE_NAME);
  const [snowIntensity, setSnowIntensity] = useState<SnowIntensity>('steady');
  const [snowSoundEnabled, setSnowSoundEnabled] = useState(false);
  const [snowVolume, setSnowVolume] = useState(0.6);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [savedVideos, setSavedVideos] = useState<GeneratedVideo[]>([]);
  const [mediaAssets, setMediaAssets] = useState<GeneratedAsset[]>(INITIAL_SEED_ASSETS);

  useEffect(() => {
    let mounted = true;
    loadSavedVideos().then((loaded) => {
      if (mounted && loaded.length > 0) {
        setSavedVideos((prev) => mergeUniqueMediaById(loaded, prev));
      }
    });
    loadSavedImages().then((loaded) => {
      if (mounted && loaded.length > 0) {
        setMediaAssets((prev) => mergeUniqueMediaById(loaded, prev));
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    snowAudioEngine.setIntensity(snowIntensity);
  }, [snowIntensity]);

  useEffect(() => {
    snowAudioEngine.setVolume(snowVolume);
  }, [snowVolume]);

  const handleToggleSnowSound = async () => {
    const next = !snowSoundEnabled;
    if (next && snowIntensity === 'off') {
      setSnowIntensity('steady');
      snowAudioEngine.setIntensity('steady');
    }
    await snowAudioEngine.setEnabled(next);
    setSnowSoundEnabled(next);
  };

  const handleCycleSnow = () => {
    setSnowIntensity((prev) => getNextSnowIntensity(prev));
  };

  const handleAddVideo = (video: GeneratedVideo) => {
    setSavedVideos((prev) => mergeUniqueMediaById([video], prev));
    void saveVideoAsset(video);
  };

  const handleRemoveVideo = (id: string) => {
    setSavedVideos((prev) => prev.filter((v) => v.id !== id));
    void removeSavedVideoAsset(id);
  };

  const handleAddMediaAsset = (asset: GeneratedAsset) => {
    setMediaAssets((prev) => mergeUniqueMediaById([asset], prev));
    void saveImageAsset(asset);
  };

  const handleRemoveMediaAsset = (id: string) => {
    setMediaAssets((prev) => prev.filter((a) => a.id !== id));
    void removeSavedImageAsset(id);
  };

  return (
    <div className="relative flex h-screen w-screen overflow-hidden bg-gradient-to-b from-[#070b13] via-[#0a101b] to-[#080d16] text-slate-100 font-sans">
      {/* Atmospheric Snowfall Overlay */}
      <SnowCanvas intensity={snowIntensity} />

      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenSettings={() => setIsSettingsOpen(true)}
        snowIntensity={snowIntensity}
        setSnowIntensity={setSnowIntensity}
        snowSoundEnabled={snowSoundEnabled}
        onToggleSnowSound={handleToggleSnowSound}
        snowVolume={snowVolume}
        onChangeSnowVolume={setSnowVolume}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 flex flex-col h-full overflow-hidden min-w-0">
        <TopBar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          selectedModel={selectedModel}
          setSelectedModel={setSelectedModel}
          onOpenSettings={() => setIsSettingsOpen(true)}
          snowIntensity={snowIntensity}
          onCycleSnow={handleCycleSnow}
          snowSoundEnabled={snowSoundEnabled}
          onToggleSnowSound={handleToggleSnowSound}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 flex flex-col overflow-hidden min-h-0">
          {activeTab === 'chat' && (
            <ChatPlayground
              selectedModel={selectedModel}
              selectedVoice={selectedVoice}
              setSelectedVoice={setSelectedVoice}
            />
          )}
          {activeTab === 'sound' && (
            <SoundStudio
              selectedVoice={selectedVoice}
              setSelectedVoice={setSelectedVoice}
            />
          )}
          {activeTab === 'video' && (
            <VideoStudio
              videos={savedVideos}
              onAddVideo={handleAddVideo}
              onRemoveVideo={handleRemoveVideo}
            />
          )}
          {activeTab === 'apps' && <AppGenerator />}
          {activeTab === 'media' && (
            <MediaLab
              assets={mediaAssets}
              onAddAsset={handleAddMediaAsset}
              onRemoveAsset={handleRemoveMediaAsset}
            />
          )}
          {activeTab === 'workbench' && (
            <PromptWorkbench
              selectedModel={selectedModel}
              selectedVoice={selectedVoice}
            />
          )}
          {activeTab === 'models' && <ModelExplorer />}
          {activeTab === 'design' && <DesignSystemView />}
        </main>
      </div>

      {/* Settings Modal */}
      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
    </div>
  );
}
