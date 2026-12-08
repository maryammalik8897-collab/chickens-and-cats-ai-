import React, { useState } from 'react';
import {
  Video,
  Sparkles,
  Loader2,
  Download,
  AlertCircle,
  Upload,
  X,
  Film,
  Trash2,
} from 'lucide-react';
import { GeneratedVideo } from '../types';
import { readJsonSafely } from '../utils/apiClient';
import { MotionSceneRecipe } from '../utils/motionScene';
import { renderMotionSceneToVideoUrl } from '../utils/videoRenderer';

interface VideoStudioProps {
  videos: GeneratedVideo[];
  onAddVideo: (video: GeneratedVideo) => void;
  onRemoveVideo: (id: string) => void;
}

const VIDEO_QUICK_IDEAS = [
  'Snowflakes drifting across a lantern-lit Tokyo street at twilight, slow dolly shot',
  'Misty pine forest in quiet snowfall as aurora glows in the sky',
  'Warm glowing cabin windows at night with gentle falling snow',
];

export const VideoStudio: React.FC<VideoStudioProps> = ({
  videos,
  onAddVideo,
  onRemoveVideo,
}) => {
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [duration, setDuration] = useState<string>('4s');
  const [resolution, setResolution] = useState<'360p' | '720p' | '1080p'>('720p');
  const [seedImage, setSeedImage] = useState<{
    mimeType: string;
    data: string;
    dataUrl: string;
    name: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [renderProgress, setRenderProgress] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const resultStr = typeof reader.result === 'string' ? reader.result : '';
      const base64String = resultStr.includes(',') ? resultStr.split(',')[1] : '';
      if (!base64String) return;
      setSeedImage({
        mimeType: file.type || 'image/png',
        data: base64String,
        dataUrl: resultStr,
        name: file.name,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCreateVideo = async () => {
    if (!prompt.trim() || loading) return;
    setLoading(true);
    setRenderProgress(null);
    setErrorMessage(null);
    try {
      const response = await fetch('/api/video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          aspectRatio,
          duration,
          resolution,
          image: seedImage ? { mimeType: seedImage.mimeType, data: seedImage.data } : undefined,
        }),
      });
      const data = await readJsonSafely<{
        recipe?: MotionSceneRecipe;
        duration?: string;
        error?: string;
      }>(response);
      if (!response.ok || data.error || !data.recipe) {
        throw new Error(data.error || 'Unable to generate video scene.');
      }

      setRenderProgress(0);
      const videoUrl = await renderMotionSceneToVideoUrl(data.recipe, {
        aspectRatio,
        resolution,
        seedImageDataUrl: seedImage?.dataUrl,
        onProgress: (pct) => setRenderProgress(pct),
      });

      const item: GeneratedVideo = {
        id: Date.now().toString(),
        url: videoUrl,
        prompt: prompt.trim(),
        aspectRatio,
        duration: data.duration || duration,
        resolution,
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      onAddVideo(item);
      setPrompt('');
      setSeedImage(null);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Unable to create video');
    } finally {
      setLoading(false);
      setRenderProgress(null);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0a0f18]/88 overflow-hidden">
      {/* Header */}
      <div className="min-h-14 px-4 sm:px-6 py-2 border-b border-[#233046] flex flex-wrap items-center justify-between gap-2 bg-[#101724]/85 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Video className="w-4 h-4 text-sky-400 shrink-0" />
          <h2 className="text-xs font-semibold tracking-wide text-slate-200 whitespace-nowrap">
            Create Video
          </h2>
        </div>
        <span className="text-[11px] text-slate-400 whitespace-nowrap">
          Free Mode · Max 1000 hr Loop · Saved locally
        </span>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Controls Panel */}
        <div className="w-full lg:w-96 bg-[#101724]/85 border-b lg:border-b-0 lg:border-r border-[#233046] p-6 flex flex-col gap-5 overflow-y-auto shrink-0">
          <div className="space-y-2">
            <label htmlFor="video-create-prompt" className="text-xs font-semibold text-slate-300 block">
              Video Scene & Motion Prompt
            </label>
            <textarea
              id="video-create-prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe the scene, lighting, snow/particles, and camera motion..."
              rows={4}
              className="w-full bg-[#0b111c] border border-[#233046] focus:border-sky-500 rounded-xl p-3 text-xs text-slate-200 outline-none resize-none"
            />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-300 block">
              Starting Image Frame (Optional)
            </span>
            {seedImage ? (
              <div className="flex items-center justify-between gap-2 bg-[#0b111c] border border-[#233046] rounded-xl px-3 py-2 text-xs text-slate-300">
                <span className="truncate">{seedImage.name}</span>
                <button
                  type="button"
                  aria-label="Remove starting image"
                  onClick={() => setSeedImage(null)}
                  className="text-slate-400 hover:text-red-400 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <label className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-[#0b111c] hover:bg-[#182234] border border-dashed border-[#233046] rounded-xl text-xs text-slate-300 transition-colors cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-sky-400" />
                <span>Animate Starting Image</span>
                <input type="file" accept="image/*" onChange={handleUploadImage} className="hidden" />
              </label>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-slate-400 block">Aspect Ratio</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(['16:9', '9:16'] as const).map((ratio) => (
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

            <div className="space-y-1.5">
              <label htmlFor="video-duration-select" className="text-[11px] font-semibold text-slate-400 block">
                Duration (Max 1000 hr)
              </label>
              <select
                id="video-duration-select"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full bg-[#0b111c] border border-[#233046] rounded-xl px-3 py-2 text-xs text-slate-200 outline-none cursor-pointer"
              >
                <option value="3s">3 seconds</option>
                <option value="4s">4 seconds</option>
                <option value="8s">8 seconds</option>
                <option value="1m">1 minute</option>
                <option value="1h">1 hour</option>
                <option value="10h">10 hours</option>
                <option value="100h">100 hours</option>
                <option value="1000h">1000 hours (Max)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-slate-400 block">Resolution</span>
            <div className="grid grid-cols-3 gap-1.5">
              {(['360p', '720p', '1080p'] as const).map((res) => (
                <button
                  key={res}
                  type="button"
                  onClick={() => setResolution(res)}
                  className={`py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                    resolution === res
                      ? 'bg-sky-500/15 border-sky-500 text-sky-300'
                      : 'bg-[#0b111c] border-[#233046] text-slate-400 hover:border-slate-500'
                  }`}
                >
                  {res}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-[11px] font-medium text-slate-400 block">Quick video ideas</span>
            <div className="flex flex-wrap gap-2">
              {VIDEO_QUICK_IDEAS.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  onClick={() => setPrompt(idea)}
                  className="text-left px-3 py-1.5 rounded-lg bg-[#162033] hover:bg-[#1e2c45] border border-[#26354d] text-[11px] text-slate-300 transition-colors cursor-pointer"
                >
                  {idea}
                </button>
              ))}
            </div>
          </div>

          {errorMessage && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleCreateVideo}
            disabled={loading || !prompt.trim()}
            className="w-full py-3 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 shadow-lg shadow-sky-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>
                  {renderProgress !== null
                    ? `Rendering Video (${renderProgress}%)...`
                    : 'Designing Scene...'}
                </span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Create Video</span>
              </>
            )}
          </button>
        </div>

        {/* Created Videos Gallery */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-4xl mx-auto space-y-4">
            <div className="flex items-center justify-between border-b border-[#233046] pb-3">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Film className="w-4 h-4 text-sky-400" />
                <span>Saved Videos</span>
              </h3>
              <span className="text-xs text-slate-400 tabular-nums">
                {videos.length} {videos.length === 1 ? 'clip' : 'clips'}
              </span>
            </div>

            {videos.length === 0 ? (
              <div className="bg-[#101724]/90 border border-[#233046] rounded-2xl p-10 text-center space-y-2">
                <Video className="w-8 h-8 text-sky-400/70 mx-auto" />
                <p className="text-xs text-slate-300 font-medium">
                  Describe a scene on the left and click Create Video to generate a playable clip for free.
                </p>
                <p className="text-[11px] text-slate-400">
                  Generated videos stay saved across workspace switches and page reloads.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {videos.map((vid) => (
                  <div
                    key={vid.id}
                    className="bg-[#101724]/90 border border-[#233046] rounded-2xl overflow-hidden shadow-lg"
                  >
                    <div className="aspect-video bg-[#0b111c]">
                      <video
                        src={vid.url}
                        controls
                        loop
                        playsInline
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-4 space-y-2.5">
                      <p className="text-xs text-slate-200 line-clamp-2">{vid.prompt}</p>
                      <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-[#233046] gap-2">
                        <div className="flex items-center gap-2">
                          <span>{vid.aspectRatio}</span>
                          <span aria-hidden="true">·</span>
                          <span>{vid.duration}</span>
                          <span aria-hidden="true">·</span>
                          <span>{vid.resolution}</span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <a
                            href={vid.url}
                            download={`ai-studio-video-${vid.id}.webm`}
                            className="flex items-center gap-1 text-sky-400 hover:underline"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => onRemoveVideo(vid.id)}
                            aria-label="Delete saved video"
                            className="text-slate-400 hover:text-red-400 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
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
