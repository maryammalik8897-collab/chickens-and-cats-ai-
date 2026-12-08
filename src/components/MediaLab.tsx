import React, { useState } from 'react';
import { Image as ImageIcon, Sparkles, Loader2, Download, AlertCircle, Trash2 } from 'lucide-react';
import { GeneratedAsset } from '../types';
import { readJsonSafely } from '../utils/apiClient';
import { isSeedAssetId } from '../utils/mediaStorage';
import { MotionSceneRecipe } from '../utils/motionScene';
import { renderMotionSceneToVideoUrl } from '../utils/videoRenderer';

interface MediaLabProps {
  assets: GeneratedAsset[];
  onAddAsset: (asset: GeneratedAsset) => void;
  onRemoveAsset: (id: string) => void;
}

export const MediaLab: React.FC<MediaLabProps> = ({
  assets,
  onAddAsset,
  onRemoveAsset,
}) => {
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});

  const handleGenerate = async () => {
    if (!prompt.trim() || loading) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      if (mediaType === 'image') {
        const response = await fetch('/api/image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: prompt.trim(),
            aspectRatio,
          }),
        });
        const data = await readJsonSafely<{ imageUrl?: string; error?: string }>(response);
        if (!response.ok || data.error || !data.imageUrl) {
          throw new Error(data.error || 'Unable to generate image artwork right now.');
        }
        const newAsset: GeneratedAsset = {
          id: Date.now().toString(),
          type: 'image',
          url: data.imageUrl,
          prompt: prompt.trim(),
          createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        onAddAsset(newAsset);
      } else {
        const videoAspect = aspectRatio === '9:16' || aspectRatio === '3:4' ? '9:16' : '16:9';
        const response = await fetch('/api/video', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: prompt.trim(),
            aspectRatio: videoAspect,
            duration: '4s',
          }),
        });
        const data = await readJsonSafely<{ recipe?: MotionSceneRecipe; error?: string }>(response);
        if (!response.ok || data.error || !data.recipe) {
          throw new Error(data.error || 'Unable to generate video scene right now.');
        }
        const videoUrl = await renderMotionSceneToVideoUrl(data.recipe, {
          aspectRatio: videoAspect,
          resolution: '720p',
        });
        const newAsset: GeneratedAsset = {
          id: Date.now().toString(),
          type: 'video',
          url: videoUrl,
          prompt: prompt.trim(),
          createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        onAddAsset(newAsset);
      }
      setPrompt('');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Unable to generate media');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0a0f18]/88 overflow-hidden">
      {/* Header */}
      <div className="min-h-14 px-4 sm:px-6 py-2 border-b border-[#233046] flex flex-wrap items-center justify-between gap-2 bg-[#101724]/85 shrink-0">
        <div className="flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-sky-400" />
          <h2 className="text-xs font-semibold tracking-wide text-slate-200">Image & Video Lab</h2>
        </div>
        <div className="flex items-center gap-1 bg-[#0b111c] p-1 rounded-xl border border-[#233046]">
          <button
            type="button"
            onClick={() => setMediaType('image')}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mediaType === 'image' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Image Studio
          </button>
          <button
            type="button"
            onClick={() => setMediaType('video')}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mediaType === 'video' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Video Gen
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Controls Panel */}
        <div className="w-full lg:w-96 bg-[#101724]/85 border-b lg:border-b-0 lg:border-r border-[#233046] p-6 flex flex-col gap-6 overflow-y-auto shrink-0">
          <div className="space-y-2">
            <label htmlFor="media-prompt" className="text-xs font-semibold text-slate-300 block">
              {mediaType === 'image' ? 'Image Prompt' : 'Video Prompt & Motion'}
            </label>
            <textarea
              id="media-prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                mediaType === 'image'
                  ? 'Describe the image in detail...'
                  : 'Describe the video sequence and camera movement...'
              }
              rows={4}
              className="w-full bg-[#0b111c] border border-[#233046] focus:border-sky-500 rounded-xl p-3 text-xs text-slate-200 outline-none resize-none"
            />
          </div>

          {mediaType === 'image' && (
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-300 block">Aspect Ratio</span>
              <div className="grid grid-cols-3 gap-2">
                {['1:1', '16:9', '4:3', '3:4', '9:16'].map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => setAspectRatio(ratio)}
                    className={`py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                      aspectRatio === ratio
                        ? 'bg-sky-500/15 border-sky-500 text-sky-300'
                        : 'bg-[#0b111c] border-[#233046] text-slate-400 hover:border-slate-500'
                    }`}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
            </div>
          )}

          {errorMessage && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading || !prompt.trim()}
            className="w-full py-3 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 shadow-lg shadow-sky-500/20 transition-colors cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generating {mediaType}...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate {mediaType === 'image' ? 'Image' : 'Video'}</span>
              </>
            )}
          </button>
        </div>

        {/* Gallery Grid */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {assets.map((asset) => (
              <div
                key={asset.id}
                className="bg-[#101724]/90 border border-[#233046] rounded-2xl overflow-hidden group shadow-lg"
              >
                <div className="relative aspect-video overflow-hidden bg-[#0b111c]">
                  {asset.type === 'video' ? (
                    <video
                      src={asset.url}
                      controls
                      loop
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  ) : brokenIds[asset.id] ? (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0f172a] to-[#1e293b] text-slate-400 p-4 text-center">
                      <ImageIcon className="w-8 h-8 text-sky-400/70" />
                      <span className="text-xs font-medium text-slate-300 line-clamp-2">
                        {asset.prompt}
                      </span>
                    </div>
                  ) : (
                    <img
                      src={asset.url}
                      alt={asset.prompt}
                      onError={() => setBrokenIds((prev) => ({ ...prev, [asset.id]: true }))}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                  )}
                </div>
                <div className="p-4 space-y-2.5">
                  <p className="text-xs text-slate-200 line-clamp-2">{asset.prompt}</p>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-[#233046]">
                    <div className="flex items-center gap-2">
                      <span>{asset.type === 'image' ? 'Image' : 'Video'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{asset.createdAt}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <a
                        href={asset.url}
                        download={`ai-studio-${asset.id}.${
                          asset.type === 'video'
                            ? 'webm'
                            : asset.url.startsWith('data:image/svg+xml')
                            ? 'svg'
                            : 'jpg'
                        }`}
                        className="flex items-center gap-1 text-sky-400 hover:underline"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </a>
                      {!isSeedAssetId(asset.id) && (
                        <button
                          type="button"
                          onClick={() => onRemoveAsset(asset.id)}
                          aria-label="Delete saved asset"
                          className="text-slate-400 hover:text-red-400 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
