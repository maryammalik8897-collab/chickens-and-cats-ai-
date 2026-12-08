import React, { useEffect, useRef, useState } from 'react';
import {
  MessageSquare,
  Send,
  Bot,
  User,
  Loader2,
  RefreshCw,
  Volume2,
  Square,
  AlertCircle,
  Mic,
  Upload,
  X,
} from 'lucide-react';
import { ChatMessage } from '../types';
import { VOICE_PERSONAS } from '../utils/snowPresets';
import { speechPlayer } from '../utils/speechPlayer';
import { readJsonSafely } from '../utils/apiClient';
import { normalizeAudioMimeType } from '../utils/jsonParser';

interface ChatPlaygroundProps {
  selectedModel: string;
  selectedVoice: string;
  setSelectedVoice: (voice: string) => void;
}

export const ChatPlayground: React.FC<ChatPlaygroundProps> = ({
  selectedModel,
  selectedVoice,
  setSelectedVoice,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-ask',
      role: 'model',
      text: 'Welcome to Ask AI. Type a question, attach an image, or use your mic to ask—and click Listen or enable Auto-Speak to hear answers read aloud.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [attachedImages, setAttachedImages] = useState<
    { mimeType: string; data: string; name: string }[]
  >([]);
  const [loading, setLoading] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [speakingLoadingKey, setSpeakingLoadingKey] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [micPermission, setMicPermission] = useState<'unknown' | 'prompt' | 'granted' | 'denied'>('unknown');
  const [audioError, setAudioError] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    const unsub = speechPlayer.subscribe((key) => setPlayingKey(key));
    let permissionStatus: PermissionStatus | null = null;
    if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'microphone' as PermissionName })
        .then((status) => {
          permissionStatus = status;
          setMicPermission(status.state);
          status.onchange = () => setMicPermission(status.state);
        })
        .catch(() => {
          setMicPermission('prompt');
        });
    } else {
      setMicPermission('prompt');
    }

    return () => {
      unsub();
      if (permissionStatus) {
        permissionStatus.onchange = null;
      }
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const resultStr = typeof reader.result === 'string' ? reader.result : '';
        const base64String = resultStr.includes(',') ? resultStr.split(',')[1] : '';
        if (!base64String) return;
        setAttachedImages((prev) => [
          ...prev,
          { mimeType: file.type || 'image/png', data: base64String, name: file.name },
        ]);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleListen = async (id: string, text: string, isAuto = false) => {
    if (!isAuto) setAudioError(null);
    if (playingKey === id) {
      speechPlayer.stop();
      return;
    }
    setSpeakingLoadingKey(id);
    try {
      await speechPlayer.speak(id, text, selectedVoice, {
        silentOnAutoplayBlock: isAuto,
      });
    } catch (err: any) {
      if (!isAuto) {
        setAudioError(err?.message || 'Unable to play AI sound');
      }
    } finally {
      setSpeakingLoadingKey(null);
    }
  };

  const handleRequestMicPermission = async () => {
    setAudioError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setAudioError('Microphone access is not supported in this browser environment.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setMicPermission('granted');
    } catch (err: any) {
      if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
        setAudioError('No microphone hardware was detected on this device.');
      } else {
        setMicPermission('denied');
        setAudioError('Microphone permission was blocked. Please allow microphone access in your browser site settings.');
      }
    }
  };

  const handleToggleMic = async () => {
    setAudioError(null);
    if (isRecording) {
      recorderRef.current?.stop();
      setIsRecording(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setAudioError('Microphone recording is not available in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicPermission('granted');

      const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      const supportedType =
        typeof MediaRecorder.isTypeSupported === 'function'
          ? preferredTypes.find((t) => MediaRecorder.isTypeSupported(t))
          : undefined;
      const recorder = supportedType
        ? new MediaRecorder(stream, { mimeType: supportedType })
        : new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const rawMime = recorder.mimeType || supportedType || 'audio/webm';
        const cleanMime = normalizeAudioMimeType(rawMime);
        const blob = new Blob(chunksRef.current, { type: cleanMime });
        if (blob.size === 0) {
          setAudioError('No audio was captured. Speak briefly before stopping the microphone.');
          return;
        }

        setIsTranscribing(true);
        try {
          const reader = new FileReader();
          reader.onloadend = async () => {
            try {
              const base64 = (reader.result as string).split(',')[1];
              const res = await fetch('/api/transcribe', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  audioBase64: base64,
                  mimeType: cleanMime,
                }),
              });
              const data = await readJsonSafely<{ text?: string; error?: string }>(res);
              if (!res.ok || data.error) {
                throw new Error(data.error || 'Transcription failed');
              }
              if (data.text) {
                const transcribedText = data.text;
                setInput((prev) => (prev ? `${prev} ${transcribedText}` : transcribedText));
              }
            } catch (err: any) {
              setAudioError(err?.message || 'Unable to transcribe spoken question');
            } finally {
              setIsTranscribing(false);
            }
          };
          reader.onerror = () => {
            setIsTranscribing(false);
            setAudioError('Failed to read recorded audio.');
          };
          reader.readAsDataURL(blob);
        } catch {
          setIsTranscribing(false);
        }
      };

      recorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch (err: any) {
      if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
        setAudioError('No microphone device found. You can still type your question below.');
      } else {
        setMicPermission('denied');
        setAudioError('Microphone permission was denied. Click Allow Mic or enable microphone access in browser settings.');
      }
    }
  };

  const handleSend = async (overrideText?: string) => {
    const questionText = (overrideText ?? input).trim();
    if ((!questionText && attachedImages.length === 0) || loading) return;

    setAudioError(null);
    const displayLabel =
      questionText ||
      `Analyze ${attachedImages.map((img) => img.name).join(', ')}`;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: displayLabel,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const imagesPayload = attachedImages.map((img) => ({
      mimeType: img.mimeType,
      data: img.data,
    }));

    setMessages((prev) => [...prev, userMsg]);
    if (!overrideText) setInput('');
    setAttachedImages([]);
    setLoading(true);

    try {
      const historyForApi = messages
        .filter((m) => m.id !== 'welcome-ask' && m.id !== 'reset-ask')
        .map((m) => ({ role: m.role, text: m.text }));
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: questionText,
          history: historyForApi,
          model: selectedModel,
          images: imagesPayload,
        }),
      });
      const data = await readJsonSafely<{ text?: string; error?: string }>(response);
      if (!response.ok || data.error) {
        throw new Error(data.error || 'Unable to process your question right now.');
      }
      const replyId = (Date.now() + 1).toString();
      const replyText = data.text || '';
      if (!replyText.trim()) {
        throw new Error('Gemini returned an empty response. Please try again.');
      }
      const modelMsg: ChatMessage = {
        id: replyId,
        role: 'model',
        text: replyText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, modelMsg]);

      if (autoSpeak && replyText) {
        handleListen(replyId, replyText, true);
      }
    } catch (err: any) {
      setAudioError(err?.message || 'Unable to reach Gemini right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0a0f18]/88 overflow-hidden">
      {/* Header */}
      <div className="min-h-14 px-4 sm:px-6 py-2 border-b border-[#233046] flex flex-wrap items-center justify-between gap-3 bg-[#101724]/85 shrink-0">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-sky-400" />
          <h2 className="text-xs font-semibold tracking-wide text-slate-200">
            Ask AI & Sound
          </h2>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2 bg-[#0b111c] border border-[#233046] rounded-lg px-2.5 py-1">
            <label htmlFor="ask-voice-select" className="text-[11px] text-slate-400">
              Voice
            </label>
            <select
              id="ask-voice-select"
              value={selectedVoice}
              onChange={(e) => setSelectedVoice(e.target.value)}
              className="bg-transparent text-xs text-slate-200 outline-none cursor-pointer"
            >
              {VOICE_PERSONAS.map((v) => (
                <option key={v.id} value={v.id} className="bg-[#101724]">
                  {v.name} — {v.tone}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleRequestMicPermission}
            aria-label={micPermission === 'granted' ? 'Microphone allowed' : 'Allow microphone access'}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              micPermission === 'granted'
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : micPermission === 'denied'
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                : 'bg-[#182234] hover:bg-[#212e45] border-[#233046] text-slate-300'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            <span>
              {micPermission === 'granted'
                ? 'Mic Allowed'
                : micPermission === 'denied'
                ? 'Mic Blocked'
                : 'Allow Mic'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAutoSpeak((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              autoSpeak
                ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                : 'bg-[#182234] border-[#233046] text-slate-400 hover:text-slate-200'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>{autoSpeak ? 'Auto-Speak On' : 'Auto-Speak Off'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              speechPlayer.stop();
              setAudioError(null);
              if (recorderRef.current && recorderRef.current.state !== 'inactive') {
                recorderRef.current.stop();
                setIsRecording(false);
              }
              setMessages([
                {
                  id: 'reset-ask',
                  role: 'model',
                  text: 'Conversation cleared. Ask a new question or attach an image anytime.',
                  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                },
              ]);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#182234] hover:bg-[#212e45] border border-[#233046] rounded-lg text-xs text-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {audioError && (
        <div className="mx-6 mt-3 px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{audioError}</span>
          </div>
          <button
            type="button"
            onClick={() => setAudioError(null)}
            aria-label="Dismiss alert"
            className="text-amber-300 hover:text-white shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.map((msg) => {
          const isPlaying = playingKey === msg.id;
          const isLoadingAudio = speakingLoadingKey === msg.id;
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  msg.role === 'user'
                    ? 'bg-sky-600 text-white shadow-md shadow-sky-500/20'
                    : 'bg-[#182234] border border-[#233046] text-sky-400'
                }`}
              >
                {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              <div
                className={`max-w-2xl rounded-2xl p-4 text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-sky-600 text-white rounded-tr-none shadow-md'
                    : 'bg-[#101724]/90 border border-[#233046] text-slate-200 rounded-tl-none whitespace-pre-wrap'
                }`}
              >
                <div className={msg.role === 'model' ? 'font-sans leading-6' : ''}>{msg.text}</div>
                <div
                  className={`flex items-center justify-between gap-4 mt-3 pt-2 border-t ${
                    msg.role === 'user'
                      ? 'border-sky-500/40 text-sky-100 justify-end'
                      : 'border-[#233046] text-slate-400'
                  }`}
                >
                  {msg.role === 'model' && (
                    <button
                      type="button"
                      onClick={() => handleListen(msg.id, msg.text)}
                      disabled={isLoadingAudio}
                      aria-label={isPlaying ? 'Stop speaking answer' : 'Listen to answer'}
                      className="inline-flex items-center gap-1.5 text-[11px] font-medium text-sky-400 hover:text-sky-300 transition-colors cursor-pointer"
                    >
                      {isLoadingAudio ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Synthesizing...</span>
                        </>
                      ) : isPlaying ? (
                        <>
                          <Square className="w-3 h-3" />
                          <span>Stop Sound</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Listen</span>
                        </>
                      )}
                    </button>
                  )}
                  <span className="text-[10px] tabular-nums">{msg.timestamp}</span>
                </div>
              </div>
            </div>
          );
        })}
        {loading && (
          <div className="flex items-start gap-4">
            <div className="w-8 h-8 rounded-xl bg-[#182234] border border-[#233046] text-sky-400 flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-[#101724]/90 border border-[#233046] rounded-2xl p-4 flex items-center gap-3 text-xs text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
              <span>Gemini is answering...</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input Bar */}
      <div className="p-4 bg-[#101724]/85 border-t border-[#233046] shrink-0 space-y-2.5">
        {attachedImages.length > 0 && (
          <div className="flex flex-wrap gap-2 max-w-4xl mx-auto">
            {attachedImages.map((img, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 bg-[#182234] border border-[#233046] px-2.5 py-1 rounded-lg text-xs text-slate-300"
              >
                <span className="truncate max-w-[140px]">{img.name}</span>
                <button
                  type="button"
                  aria-label={`Remove ${img.name}`}
                  onClick={() => setAttachedImages((prev) => prev.filter((_, i) => i !== idx))}
                  className="text-slate-400 hover:text-red-400 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2.5 max-w-4xl mx-auto"
        >
          <label
            aria-label="Attach image to question"
            className="p-3 bg-[#0b111c] hover:bg-[#182234] border border-[#233046] rounded-xl text-slate-300 cursor-pointer transition-colors shrink-0"
          >
            <Upload className="w-4 h-4" />
            <input type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
          </label>

          <button
            type="button"
            onClick={handleToggleMic}
            disabled={isTranscribing}
            aria-label={isRecording ? 'Stop recording voice question' : 'Ask by microphone'}
            className={`p-3 border rounded-xl transition-colors shrink-0 cursor-pointer ${
              isRecording
                ? 'bg-rose-600/20 border-rose-500 text-rose-300'
                : 'bg-[#0b111c] hover:bg-[#182234] border-[#233046] text-slate-300'
            }`}
          >
            {isTranscribing ? (
              <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
            ) : isRecording ? (
              <Square className="w-4 h-4" />
            ) : (
              <Mic className="w-4 h-4" />
            )}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              isRecording
                ? 'Listening to your voice question...'
                : isTranscribing
                ? 'Transcribing voice question...'
                : 'Ask anything, attach an image, or tap the mic...'
            }
            aria-label="Ask AI question input"
            className="flex-1 bg-[#0b111c] border border-[#233046] focus:border-sky-500 rounded-xl px-4 py-3 text-xs text-slate-200 outline-none transition-colors min-w-0"
          />

          <button
            type="submit"
            disabled={loading || (!input.trim() && attachedImages.length === 0)}
            className="px-5 py-3 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-lg shadow-sky-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Ask</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
};
