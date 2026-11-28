'use client';

import { useEffect, useRef, useState } from 'react';
import { speak, startListening } from '@/lib/speech';

type Props = {
  transcript: string;
  lang: string;
  onConfirm: (claim?: string) => void;
};

export default function ConfirmDialog({ transcript, lang, onConfirm }: Props) {
  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState('');
  const [attempt, setAttempt] = useState(1);
  const [fallback, setFallback] = useState(false);
  const [typedClaim, setTypedClaim] = useState('');
  const recognitionRef = useRef<ReturnType<typeof startListening>>(null);
  const currentTranscriptRef = useRef(transcript);
  const question = `Aap pooch rahe hain: ${currentTranscriptRef.current}. Sahi?`;

  useEffect(() => {
    speak(question, lang);
    return () => {
      recognitionRef.current?.stop();
      window.speechSynthesis?.cancel();
    };
  }, [question, lang]);

  function enterFallback() {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setListening(false);
    setFallback(true);
    setMessage('');
  }

  function rejectOrRetry() {
    setMessage('');
    if (attempt >= 2) {
      enterFallback();
      return;
    }
    setAttempt(2);
    setMessage('Dobara bolkar sawaal batayein.');
    listenForRetry();
  }

  function listenForRetry() {
    setListening(true);
    recognitionRef.current = startListening((answer, isFinal, confidence) => {
      if (!isFinal) return;
      recognitionRef.current?.stop();
      setListening(false);
      if (confidence < 0.5 || !answer) {
        enterFallback();
        return;
      }
      const normalized = answer.toLocaleLowerCase().trim();
      if (/^(haan|han|yes|yeah)(\s|$)/.test(normalized) || normalized.startsWith('हाँ') || normalized.startsWith('हां')) {
        onConfirm(currentTranscriptRef.current);
      } else if (/^(nahi|nahin|no)(\s|$)/.test(normalized) || normalized.startsWith('नहीं') || normalized.startsWith('नही')) {
        enterFallback();
      } else {
        currentTranscriptRef.current = answer;
        setMessage('');
        // The second capture is treated as the corrected claim and confirmed on screen.
      }
    }, () => {
      setListening(false);
      enterFallback();
    }, lang);
    if (!recognitionRef.current) enterFallback();
    else recognitionRef.current.onend = () => setListening(false);
  }

  function listenForAnswer() {
    setMessage('');
    setListening(true);
    recognitionRef.current = startListening((answer, isFinal, confidence) => {
      if (!isFinal) return;
      recognitionRef.current?.stop();
      setListening(false);
      const normalized = answer.toLocaleLowerCase().trim();
      if (confidence < 0.5) {
        setMessage('Aawaz saaf nahi aayi.');
      } else if (/^(haan|han|yes|yeah)(\s|$)/.test(normalized) || normalized.startsWith('हाँ') || normalized.startsWith('हां')) {
        onConfirm(currentTranscriptRef.current);
      } else if (/^(nahi|nahin|no)(\s|$)/.test(normalized) || normalized.startsWith('नहीं') || normalized.startsWith('नही')) {
        rejectOrRetry();
      } else setMessage('Bas “haan” ya “nahi” boliye, ya neeche button chuniye.');
    }, (error) => {
      setMessage(error);
      setListening(false);
    }, lang);
    if (!recognitionRef.current) setListening(false);
    else recognitionRef.current.onend = () => setListening(false);
  }

  const words = transcript.trim().split(/\s+/);
  const topic = words.length > 5 ? `${words.slice(0, 5).join(' ')}…` : transcript;

  return (
    <section aria-labelledby="confirm-title" className="w-full rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-[#138808]"><span className="grid h-7 w-7 place-items-center rounded-full bg-emerald-50">2</span>Sawaal confirm karein</div>
      <h2 id="confirm-title" className="text-xl font-bold leading-relaxed text-slate-900 sm:text-2xl">{question}</h2>
      {fallback && <div className="mt-5 space-y-3">
        <p className="rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-900">Kya aap “{topic}” ke baare mein pooch rahe hain?</p>
        <div className="grid grid-cols-2 gap-3">
          <button onClick={() => onConfirm(transcript)} className="rounded-xl bg-[#138808] px-4 py-3 font-semibold text-white">Haan</button>
          <button onClick={() => document.getElementById('typed-claim')?.focus()} className="rounded-xl border px-4 py-3 font-semibold">Nahi</button>
        </div>
        <label htmlFor="typed-claim" className="block text-sm font-semibold">Likhkar bhejiye</label>
        <textarea id="typed-claim" value={typedClaim} onChange={(event) => setTypedClaim(event.target.value)} className="min-h-24 w-full rounded-xl border border-slate-300 p-3" placeholder="Apna sawaal likhein" />
        <button disabled={!typedClaim.trim()} onClick={() => onConfirm(typedClaim.trim())} className="w-full rounded-xl bg-[#138808] px-4 py-3 font-semibold text-white disabled:opacity-50">Is sawaal ko check karein</button>
      </div>}
      {!fallback && <>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <button onClick={() => onConfirm(currentTranscriptRef.current)} className="min-h-14 rounded-2xl bg-[#138808] px-5 py-3 font-semibold text-white">Haan, check karo</button>
          <button onClick={rejectOrRetry} className="min-h-14 rounded-2xl border border-slate-200 bg-white px-5 py-3 font-semibold text-slate-700">Nahi, dobara bolo</button>
        </div>
        <button onClick={listenForAnswer} disabled={listening} className="mt-4 w-full py-2 text-sm font-medium text-slate-600 underline disabled:opacity-60">{listening ? 'Sunn rahe hain… “haan” ya “nahi” boliye' : '🎙 Bolkar haan ya nahi kahiye'}</button>
      </>}
      {message && <p role="status" className="mt-2 text-center text-sm text-amber-800">{message}</p>}
    </section>
  );
}
