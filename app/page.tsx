'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import ConfirmDialog from '@/components/ConfirmDialog';
import HistoryList, { HISTORY_KEY, type HistoryEntry } from '@/components/HistoryList';
import LanguageToggle from '@/components/LanguageToggle';
import ManualEntryPanel, { type ManualEntryTab } from '@/components/ManualEntryPanel';
import MicButton from '@/components/MicButton';
import ScreenCaptureButton from '@/components/ScreenCaptureButton';
import VerdictCard from '@/components/VerdictCard';
import { detectLanguage, speechLanguageCode } from '@/lib/languageDetect';
import { isSpeechSupported, speak } from '@/lib/speech';
import type { MatchResult, Verdict } from '@/lib/types';

type Stage = 'ask' | 'confirm' | 'checking' | 'result';
type FactCheckResponse = MatchResult & { source: 'mock' };
type QueuedResult = { claim: string; result: FactCheckResponse; lang: string };
const PROMPT_MESSAGE = 'Mujhe woh khabar ya message bataiye jo aap check karna chahte hain.';
const OFFLINE_MESSAGE = 'Internet aate hi jawab denge.';
const QUEUE_KEY = 'satyavaani_pending';
const hindiVerdicts: Record<Verdict, string> = { true: 'सही', false: 'गलत', misleading: 'भ्रामक', unverified: 'अपुष्ट' };

function saveHistory(claim: string, verdict: Verdict) {
  const entry: HistoryEntry = { claim, verdict, checkedAt: new Date().toISOString() };
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    const previous: HistoryEntry[] = Array.isArray(saved) ? saved : [];
    localStorage.setItem(HISTORY_KEY, JSON.stringify([entry, ...previous].slice(0, 10)));
  } catch {
    localStorage.setItem(HISTORY_KEY, JSON.stringify([entry]));
  }
}

async function requestFactcheck(claim: string): Promise<FactCheckResponse> {
  const response = await fetch('/api/factcheck', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: claim }) });
  if (!response.ok) throw new Error('Jaanch abhi nahi ho saki. Dobara koshish karein.');
  return await response.json() as FactCheckResponse;
}

export default function Home() {
  const [stage, setStage] = useState<Stage>('ask');
  const [transcript, setTranscript] = useState('');
  const [lang, setLang] = useState('hi-IN');
  const [claimSpeechLang, setClaimSpeechLang] = useState('hi-IN');
  const [speechSupported, setSpeechSupported] = useState(false);
  const [screenCaptureSupported, setScreenCaptureSupported] = useState(false);
  const [manualTab, setManualTab] = useState<ManualEntryTab | null>(null);
  const [historyVersion, setHistoryVersion] = useState(0);
  const [result, setResult] = useState<FactCheckResponse | null>(null);
  const [checkError, setCheckError] = useState('');
  const [notice, setNotice] = useState('');
  const [isOnline, setIsOnline] = useState(true);
  const [queuedResults, setQueuedResults] = useState<QueuedResult[]>([]);
  const queueRunningRef = useRef(false);

  useEffect(() => {
    setSpeechSupported(isSpeechSupported());
    setScreenCaptureSupported(typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getDisplayMedia === 'function');
    setIsOnline(navigator.onLine);
    const online = () => setIsOnline(true);
    const offline = () => setIsOnline(false);
    window.addEventListener('online', online);
    window.addEventListener('offline', offline);
    return () => { window.removeEventListener('online', online); window.removeEventListener('offline', offline); };
  }, []);

  const processPendingQueue = useCallback(async () => {
    if (queueRunningRef.current || !navigator.onLine) return;
    queueRunningRef.current = true;
    try {
      let pending: string[];
      try {
        const saved: unknown = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
        pending = Array.isArray(saved) ? saved.filter((item): item is string => typeof item === 'string') : [];
      } catch { pending = []; }
      const remaining = [...pending];
      while (remaining.length && navigator.onLine) {
        const claim = remaining[0];
        try {
          const checked = await requestFactcheck(claim);
          const item = { claim, result: checked, lang: speechLanguageCode(detectLanguage(claim)) };
          saveHistory(claim, checked.verdict);
          setHistoryVersion((version) => version + 1);
          setQueuedResults((previous) => [...previous, item]);
          remaining.shift();
          localStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
        } catch { break; }
      }
      if (pending.length && remaining.length === 0) setNotice('Aapke internet par bheje gaye sawaalon ke jawab aa gaye hain.');
      if (remaining.length) localStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
    } finally { queueRunningRef.current = false; }
  }, []);

  useEffect(() => { if (isOnline) void processPendingQueue(); }, [isOnline, processPendingQueue]);

  function acceptClaim(claim: string) {
    const cleanClaim = claim.trim();
    if (!cleanClaim) return;
    setTranscript(cleanClaim);
    setClaimSpeechLang(speechLanguageCode(detectLanguage(cleanClaim)));
    setCheckError('');
    setNotice('');
    setManualTab(null);
    setStage('confirm');
  }

  async function checkClaim(confirmedClaim?: string) {
    const claim = (confirmedClaim ?? transcript).trim();
    if (!claim) return;
    const normalized = claim.toLocaleLowerCase().replace(/[.,!?।]/g, '').replace(/\s+/g, ' ').trim();
    const greetings = ['hello', 'namaste', 'kaise ho', 'thank you'];
    const words = normalized.split(' ').filter(Boolean);
    const looksLikeClaim = /\b(viral|claim|news|message|sarkar|government|scheme|vaccine|currency|note|rupee|whatsapp|video|sach|jhooth|kya|fact|check)\b/.test(normalized) || /[?？]/.test(claim);
    if (greetings.includes(normalized) || (words.length < 3 && !looksLikeClaim)) {
      setNotice(PROMPT_MESSAGE);
      speak(PROMPT_MESSAGE, 'hi-IN');
      setTranscript(''); setManualTab(null); setResult(null); setStage('ask');
      return;
    }

    setTranscript(claim);
    const resultLanguage = speechLanguageCode(detectLanguage(claim));
    setClaimSpeechLang(resultLanguage);
    setCheckError('');
    if (!navigator.onLine) {
      try {
        const saved: unknown = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
        const queue: string[] = Array.isArray(saved) ? saved.filter((item): item is string => typeof item === 'string') : [];
        queue.push(claim);
        localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
      } catch { localStorage.setItem(QUEUE_KEY, JSON.stringify([claim])); }
      setNotice(OFFLINE_MESSAGE); setStage('ask'); setManualTab(null);
      return;
    }

    setStage('checking');
    try {
      const checked = await requestFactcheck(claim);
      setResult(checked);
      saveHistory(claim, checked.verdict);
      setHistoryVersion((version) => version + 1);
      setStage('result');
      const sourceSentence = checked.sources[0] ? ` ${checked.sources[0].name} ne ${checked.sources[0].date} ko iski jaanch ki.` : '';
      // Speak the recognized claim verbatim so loanwords remain as the user said them.
      speak(`${claim}. ${hindiVerdicts[checked.verdict]}. ${checked.reason}${sourceSentence}`, resultLanguage);
    } catch (error) {
      setCheckError(error instanceof Error ? error.message : 'Jaanch nahi ho saki. Dobara koshish karein.');
      setStage('confirm');
    }
  }

  function restart() {
    setTranscript(''); setManualTab(null); setResult(null); setCheckError(''); setNotice(''); setStage('ask');
  }

  return (
    <main className="min-h-screen bg-[#f7faf7] px-4 pb-12 pt-4 text-slate-900 sm:px-6 sm:pt-6">
      <div className="mx-auto max-w-2xl">
        <header className="mb-8 flex items-center justify-between">
          <a href="#home" onClick={(event) => { event.preventDefault(); restart(); }} className="flex items-center gap-3" aria-label="SatyaVaani home"><Image src="/brand/satyavaani-mark.svg" alt="" width={44} height={44} priority className="h-11 w-11 shrink-0 rounded-2xl shadow-sm" /><span><span className="block text-lg font-extrabold tracking-tight">SatyaVaani</span><span className="block text-xs text-slate-500">Sach jaaniye, soch samajhkar share kijiye</span></span></a>
          <LanguageToggle onChange={setLang} />
        </header>
        <section id="home" className="mb-6 overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#eaf6e9] via-white to-[#fff8e7] px-5 py-8 text-center sm:px-10 sm:py-10">
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-[#138808] shadow-sm"><span className="h-2 w-2 rounded-full bg-[#138808]" /> Aapki apni fact-check saathi</div>
          <h1 className="mx-auto max-w-lg text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">Suna hua har message, pehle jaanchiye</h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-600 sm:text-base">Koi message ya daava bolkar batayein. Hum aapko iska jawab aasaan bhaasha mein denge.</p>
          {stage === 'ask' && <div className="mt-8 space-y-6"><MicButton lang={lang} onTranscript={setTranscript} onFinalTranscript={acceptClaim} /><div className={`mx-auto grid max-w-2xl gap-3 ${screenCaptureSupported ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2'}`}>
            <button onClick={() => setManualTab('paste')} className={`min-h-14 rounded-2xl border px-3 py-3 text-sm font-semibold transition ${manualTab === 'paste' ? 'border-emerald-700 bg-emerald-50 text-emerald-900' : 'border-slate-200 bg-white text-slate-800 hover:border-emerald-400'}`}><span className="mb-1 block text-lg" aria-hidden="true">▤</span>Paste message</button>
            <button onClick={() => setManualTab('upload')} className={`min-h-14 rounded-2xl border px-3 py-3 text-sm font-semibold transition ${manualTab === 'upload' ? 'border-emerald-700 bg-emerald-50 text-emerald-900' : 'border-slate-200 bg-white text-slate-800 hover:border-emerald-400'}`}><span className="mb-1 block text-lg" aria-hidden="true">⇧</span>Upload audio/video</button>
            {screenCaptureSupported && <ScreenCaptureButton onSubmitClaim={acceptClaim} onPasteMessage={() => setManualTab('paste')} />}
          </div></div>}
          {stage === 'ask' && notice && <p role="status" className="mx-auto mt-5 max-w-lg rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">{notice}</p>}
          {stage === 'ask' && !speechSupported && <p className="mx-auto mt-4 max-w-sm rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">Is browser mein voice input available nahi hai. Neeche apna sawaal type karke jaari rakhein.</p>}
          {stage === 'ask' && !isOnline && <p className="mt-3 text-xs text-slate-500">Offline mode</p>}
        </section>
        {stage === 'ask' && manualTab && <ManualEntryPanel key={manualTab} initialTab={manualTab} onSubmitClaim={acceptClaim} />}
        {stage === 'confirm' && <div className="mb-6 space-y-3"><ConfirmDialog key={transcript} transcript={transcript} lang={claimSpeechLang || lang} onConfirm={checkClaim} />{checkError && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{checkError}</p>}<button onClick={() => setStage('ask')} className="w-full py-2 text-sm text-slate-500 underline">Sawaal edit karein</button></div>}
        {stage === 'checking' && <section role="status" aria-live="polite" className="mb-6 flex flex-col items-center rounded-3xl border border-emerald-100 bg-white px-6 py-10 text-center shadow-sm"><span className="h-12 w-12 animate-spin rounded-full border-4 border-emerald-100 border-t-[#138808]" aria-hidden="true" /><h2 className="mt-5 text-xl font-bold">Jaanch ho rahi hai...</h2><p className="mt-2 text-sm text-slate-500">Message ko sample fact-check jaankari se mila rahe hain.</p></section>}
        {stage === 'result' && result && <div className="mb-6 space-y-4"><div className="rounded-2xl border border-slate-200 bg-white px-5 py-4"><p className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-500">Aapka sawaal</p><p className="font-medium leading-relaxed">{transcript}</p></div><VerdictCard claim={transcript} verdict={result.verdict} reason={result.reason} sources={result.sources} lang={claimSpeechLang} onNewQuestion={restart} /></div>}
        {queuedResults.map((item, index) => <div key={`${item.claim}-${index}`} className="mb-4 space-y-2"><p className="text-sm font-semibold text-slate-700">Offline sawaal ka jawab: {item.claim}</p><VerdictCard claim={item.claim} verdict={item.result.verdict} reason={item.result.reason} sources={item.result.sources} lang={item.lang} onNewQuestion={() => setQueuedResults([])} /></div>)}
        <HistoryList refreshKey={historyVersion} />
        <footer className="mt-6 text-center text-xs text-slate-400">Abhi offline sample data se jaanch hoti hai · Sources prototype ke placeholder hain</footer>
      </div>
    </main>
  );
}

