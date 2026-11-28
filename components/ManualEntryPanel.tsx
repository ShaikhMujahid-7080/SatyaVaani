'use client';

import { FormEvent, useState } from 'react';
import { transcribeAudioFile } from '@/lib/whisper';

export type ManualEntryTab = 'paste' | 'upload';

type Props = {
  initialTab?: ManualEntryTab;
  onSubmitClaim: (text: string) => void;
};

const EMPTY_AUDIO_MESSAGE = 'Is file mein koi saaf aawaz nahi mili. Doosri file try karein.';

export default function ManualEntryPanel({ initialTab = 'paste', onSubmitClaim }: Props) {
  const [activeTab, setActiveTab] = useState<ManualEntryTab>(initialTab);
  const [pastedText, setPastedText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');

  function submitPaste(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = pastedText.trim();
    if (text) onSubmitClaim(text);
  }

  async function submitFile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || loading) return;
    setError('');
    setLoading(true);
    setProgress(-1);
    try {
      const transcript = await transcribeAudioFile(file, setProgress);
      if (transcript.trim().length < 3) {
        setError(EMPTY_AUDIO_MESSAGE);
        return;
      }
      onSubmitClaim(transcript.trim());
    } catch (transcriptionError) {
      setError(transcriptionError instanceof Error ? transcriptionError.message : 'File transcribe nahi ho saki. Doosri file try karein.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section aria-label="Manual message entry" className="mb-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div role="tablist" aria-label="Input ka tareeqa" className="mb-5 grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1">
        <button type="button" role="tab" aria-selected={activeTab === 'paste'} onClick={() => { setActiveTab('paste'); setError(''); }} className={`min-h-12 rounded-xl px-3 text-sm font-semibold transition ${activeTab === 'paste' ? 'bg-white text-[#138808] shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>Paste message</button>
        <button type="button" role="tab" aria-selected={activeTab === 'upload'} onClick={() => { setActiveTab('upload'); setError(''); }} className={`min-h-12 rounded-xl px-3 text-sm font-semibold transition ${activeTab === 'upload' ? 'bg-white text-[#138808] shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>Upload audio/video</button>
      </div>

      {activeTab === 'paste' ? <form role="tabpanel" onSubmit={submitPaste}>
        <label htmlFor="manual-message" className="mb-2 block text-sm font-semibold text-slate-700">WhatsApp message ya daava paste karein</label>
        <textarea id="manual-message" value={pastedText} onChange={(event) => setPastedText(event.target.value)} rows={4} placeholder="Message yahan paste karein…" className="w-full resize-y rounded-2xl border border-slate-200 px-4 py-3 text-base leading-relaxed outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
        <button type="submit" disabled={!pastedText.trim()} className="mt-3 min-h-14 w-full rounded-2xl bg-[#138808] px-5 py-3 font-semibold text-white transition hover:bg-[#0f7307] disabled:cursor-not-allowed disabled:opacity-40">Check this <span aria-hidden="true">→</span></button>
      </form> : <form role="tabpanel" onSubmit={submitFile}>
        <label htmlFor="media-file" className="mb-2 block text-sm font-semibold text-slate-700">Audio ya video file chuniye</label>
        <input id="media-file" type="file" accept="audio/*,video/*" onChange={(event) => { setFile(event.target.files?.[0] ?? null); setError(''); setProgress(0); }} className="block w-full cursor-pointer rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-100 file:px-3 file:py-2 file:font-semibold file:text-emerald-800 hover:border-emerald-500" />
        {file && <p className="mt-2 truncate text-sm text-slate-500">Selected: {file.name}</p>}
        <button type="submit" disabled={!file || loading} className="mt-3 min-h-14 w-full rounded-2xl bg-[#138808] px-5 py-3 font-semibold text-white transition hover:bg-[#0f7307] disabled:cursor-not-allowed disabled:opacity-40">{loading ? 'Transcribing…' : 'Check this'} <span aria-hidden="true">→</span></button>
        {loading && <div className="mt-5 rounded-2xl bg-emerald-50 p-4" role="status" aria-live="polite">
          <div className="mb-2 flex items-center justify-between gap-3 text-sm font-medium text-emerald-900">
            <span>{progress < 0 ? 'Audio/video file taiyar ho rahi hai…' : progress >= 85 ? 'Aawaz ko text mein badal rahe hain…' : 'Whisper model tayyar ho raha hai… pehli baar 40–75 MB download ho sakta hai.'}</span>
            <span className="shrink-0 tabular-nums">{Math.max(0, Math.min(100, Math.round(progress)))}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-emerald-100"><div className={`h-full rounded-full bg-[#138808] transition-[width] duration-300 ${progress >= 85 ? 'animate-pulse' : ''}`} style={{ width: `${Math.max(4, Math.min(100, progress))}%` }} /></div>
          <p className="mt-2 text-xs text-emerald-800">Transcription isi device par hogi.</p>
        </div>}
      </form>}

      {error && <p role="alert" className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">{error}</p>}
    </section>
  );
}
