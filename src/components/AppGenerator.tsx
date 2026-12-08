import React, { useState } from 'react';
import { Code2, Sparkles, Loader2, AlertCircle } from 'lucide-react';
import { GeneratedApp } from '../types';
import { readJsonSafely } from '../utils/apiClient';

const DEFAULT_APP_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; }
  body { margin: 0; padding: 24px; background: #0b111c; color: #f1f5f9; }
  .card { max-width: 480px; margin: 0 auto; background: #101724; border: 1px solid #233046; border-radius: 16px; padding: 24px; }
  .title { font-size: 16px; font-weight: 700; margin: 0 0 4px; }
  .sub { font-size: 12px; color: #94a3b8; margin: 0 0 20px; }
  .timer { font-family: monospace; font-size: 48px; font-weight: 700; color: #38bdf8; text-align: center; margin: 16px 0; }
  .row { display: flex; gap: 10px; justify-content: center; margin-bottom: 24px; }
  button { cursor: pointer; border: 0; border-radius: 10px; padding: 10px 18px; font-size: 12px; font-weight: 600; }
  .primary { background: #0284c7; color: #fff; }
  .secondary { background: #182234; color: #cbd5e1; border: 1px solid #233046; }
  .task { display: flex; justify-content: space-between; align-items: center; padding: 10px 12px; background: #0b111c; border: 1px solid #233046; border-radius: 10px; margin-bottom: 8px; font-size: 12px; }
  .done { text-decoration: line-through; color: #64748b; }
</style>
</head>
<body>
  <div class="card">
    <h2 class="title">Snowy Focus Timer</h2>
    <p class="sub">Interactive timer and session checklist</p>
    <div id="clock" class="timer">25:00</div>
    <div class="row">
      <button id="toggle" class="primary">Start Focus</button>
      <button id="reset" class="secondary">Reset</button>
    </div>
    <div id="tasks"></div>
  </div>
  <script>
    let seconds = 25 * 60;
    let running = false;
    let interval = null;
    const tasks = [
      { id: 1, text: 'Test Ask AI & sound controls', done: true },
      { id: 2, text: 'Review generated audio clarity', done: false }
    ];
    const clock = document.getElementById('clock');
    const toggle = document.getElementById('toggle');
    const reset = document.getElementById('reset');
    const tasksEl = document.getElementById('tasks');
    function renderClock() {
      const m = String(Math.floor(seconds / 60)).padStart(2, '0');
      const s = String(seconds % 60).padStart(2, '0');
      clock.textContent = m + ':' + s;
    }
    function renderTasks() {
      tasksEl.innerHTML = '';
      tasks.forEach(t => {
        const div = document.createElement('div');
        div.className = 'task';
        const span = document.createElement('span');
        span.textContent = t.text;
        if (t.done) span.className = 'done';
        const btn = document.createElement('button');
        btn.className = 'secondary';
        btn.textContent = t.done ? 'Completed' : 'Mark Done';
        btn.onclick = () => { t.done = !t.done; renderTasks(); };
        div.appendChild(span);
        div.appendChild(btn);
        tasksEl.appendChild(div);
      });
    }
    toggle.onclick = () => {
      running = !running;
      toggle.textContent = running ? 'Pause' : 'Start Focus';
      if (running) {
        interval = setInterval(() => {
          if (seconds > 0) { seconds--; renderClock(); }
        }, 1000);
      } else {
        clearInterval(interval);
      }
    };
    reset.onclick = () => {
      running = false;
      clearInterval(interval);
      seconds = 25 * 60;
      toggle.textContent = 'Start Focus';
      renderClock();
    };
    renderClock();
    renderTasks();
  </script>
</body>
</html>`;

export const AppGenerator: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [editPrompt, setEditPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [currentApp, setCurrentApp] = useState<GeneratedApp>({
    id: 'default-focus-app',
    title: 'Interactive Snowy Focus Timer',
    description: 'A live sandboxed focus timer and task checklist generated inside the studio.',
    html: DEFAULT_APP_HTML,
    createdAt: 'Ready',
  });
  const [activeTab, setActiveTab] = useState<'preview' | 'code'>('preview');

  const handleGenerateApp = async () => {
    if (!prompt.trim() || loading) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      const response = await fetch('/api/app-gen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });
      const data = await readJsonSafely<{ title?: string; description?: string; html?: string; error?: string }>(response);
      if (!response.ok || data.error) {
        throw new Error(data.error || 'App generation failed');
      }
      setCurrentApp({
        id: Date.now().toString(),
        title: data.title || 'Generated Application',
        description: data.description || prompt,
        html: data.html || DEFAULT_APP_HTML,
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
      setPrompt('');
      setActiveTab('preview');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Unable to generate application');
    } finally {
      setLoading(false);
    }
  };

  const handleEditApp = async () => {
    if (!editPrompt.trim() || loading) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      const response = await fetch('/api/app-gen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: editPrompt.trim(),
          existingHtml: currentApp.html,
        }),
      });
      const data = await readJsonSafely<{ title?: string; description?: string; html?: string; error?: string }>(response);
      if (!response.ok || data.error) {
        throw new Error(data.error || 'App edit failed');
      }
      setCurrentApp({
        id: Date.now().toString(),
        title: data.title || currentApp.title,
        description: data.description || editPrompt,
        html: data.html || currentApp.html,
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
      setEditPrompt('');
      setActiveTab('preview');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Unable to edit application');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0a0f18]/88 overflow-hidden">
      {/* Header */}
      <div className="h-14 px-4 sm:px-6 border-b border-[#233046] flex items-center justify-between gap-3 bg-[#101724]/85 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Code2 className="w-4 h-4 text-sky-400 shrink-0" />
          <h2 className="text-xs font-semibold tracking-wide text-slate-200 truncate">
            App Generator & AI Editor
          </h2>
        </div>
        <div className="flex items-center gap-1 bg-[#0b111c] p-1 rounded-xl border border-[#233046]">
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'preview' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Live Preview
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('code')}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'code' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Source Code
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left Input & AI Editor */}
        <div className="w-full lg:w-96 bg-[#101724]/85 border-b lg:border-b-0 lg:border-r border-[#233046] p-6 flex flex-col gap-6 overflow-y-auto shrink-0">
          <div className="space-y-2">
            <label htmlFor="app-gen-prompt" className="text-xs font-semibold text-slate-300 block">
              Generate New App
            </label>
            <textarea
              id="app-gen-prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe the app you want to build (e.g. A minimalist ambient sound mixer or a unit converter dashboard...)"
              rows={4}
              className="w-full bg-[#0b111c] border border-[#233046] focus:border-sky-500 rounded-xl p-3 text-xs text-slate-200 outline-none resize-none"
            />
          </div>

          <button
            type="button"
            onClick={handleGenerateApp}
            disabled={loading || !prompt.trim()}
            className="w-full py-2.5 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 shadow-lg shadow-sky-500/20 transition-colors cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Building App with Gemini...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate New App</span>
              </>
            )}
          </button>

          <div className="pt-4 border-t border-[#233046] space-y-3">
            <label htmlFor="app-edit-prompt" className="text-xs font-semibold text-slate-300 block flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-sky-400" />
              <span>Edit Current App with AI</span>
            </label>
            <textarea
              id="app-edit-prompt"
              value={editPrompt}
              onChange={(e) => setEditPrompt(e.target.value)}
              placeholder="Tell AI what to change, add, or edit in this app (e.g. change colors, add sound toggles, modify layout)..."
              rows={4}
              className="w-full bg-[#0b111c] border border-[#233046] focus:border-sky-500 rounded-xl p-3 text-xs text-slate-200 outline-none resize-none"
            />
            <button
              type="button"
              onClick={handleEditApp}
              disabled={loading || !editPrompt.trim()}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>AI Editing App...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Apply AI Edit</span>
                </>
              )}
            </button>
          </div>

          {errorMessage && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {/* Right Preview / Code */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col">
          <div className="space-y-4 max-w-4xl mx-auto w-full flex-1 flex flex-col">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-100">{currentApp.title}</h3>
                <p className="text-xs text-slate-400 mt-0.5">{currentApp.description}</p>
              </div>
              <span className="text-xs text-slate-400 whitespace-nowrap shrink-0">
                {currentApp.createdAt}
              </span>
            </div>

            {activeTab === 'preview' ? (
              <iframe
                title={currentApp.title}
                srcDoc={currentApp.html}
                sandbox="allow-scripts"
                className="w-full flex-1 min-h-[420px] rounded-2xl border border-[#233046] bg-[#0b111c]"
              />
            ) : (
              <pre className="p-6 bg-[#101724]/90 border border-[#233046] rounded-2xl text-xs font-mono text-sky-300 overflow-x-auto leading-relaxed flex-1">
                {currentApp.html}
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
