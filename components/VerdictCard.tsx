'use client';

import { useState } from 'react';
import { speak } from '@/lib/speech';
import type { Source, Verdict } from '@/lib/types';
export type { Source, Verdict } from '@/lib/types';

type Props = {
  claim: string;
  verdict: Verdict;
  reason: string;
  sources: Source[];
  lang: string;
  onNewQuestion: () => void;
};

const verdictStyles: Record<Verdict, { label: string; speechLabel: string; icon: string; color: string; bg: string }> = {
  true: { label: 'Sach', speechLabel: 'सही', icon: '✓', color: 'text-emerald-800', bg: 'bg-emerald-50 border-emerald-200' },
  false: { label: 'Galat', speechLabel: 'गलत', icon: '×', color: 'text-red-800', bg: 'bg-red-50 border-red-200' },
  misleading: { label: 'Adhoora sach', speechLabel: 'भ्रामक', icon: '⚠', color: 'text-orange-800', bg: 'bg-orange-50 border-orange-200' },
  unverified: { label: 'Abhi pushti nahi', speechLabel: 'अपुष्ट', icon: '?', color: 'text-slate-700', bg: 'bg-slate-100 border-slate-200' },
};

function spokenReply(verdict: Verdict, reason: string, sources: Source[]): string {
  const style = verdictStyles[verdict];
  const sourceSentence = sources[0] ? ` ${sources[0].name} ne ${sources[0].date} ko iski jaanch ki.` : '';
  return `${style.speechLabel}. ${reason}${sourceSentence}`;
}

export default function VerdictCard({ claim, verdict, reason, sources, lang, onNewQuestion }: Props) {
  const [showSources, setShowSources] = useState(false);
  const [shareStatus, setShareStatus] = useState('');
  const style = verdictStyles[verdict];

  async function shareResult() {
    const shareText = `SatyaVaani check: '${claim}' — ${verdict}. ${reason}`;
    let copied = false;
    try {
      await navigator.clipboard.writeText(shareText);
      copied = true;
    } catch {
      // Clipboard access may be unavailable outside a secure browser context.
    }

    if (navigator.share) {
      try {
        await navigator.share({ text: shareText });
        setShareStatus(copied ? 'Copy bhi hua, share bhi ho gaya.' : 'Share kiya gaya.');
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
          setShareStatus(copied ? 'Text copy ho gaya.' : 'Share cancel kiya gaya.');
        } else {
          setShareStatus(copied ? 'Text copy ho gaya.' : 'Share nahi ho saka.');
        }
      }
    } else {
      setShareStatus(copied ? 'Share text copy ho gaya.' : 'Clipboard is browser mein available nahi hai.');
    }
  }

  return (
    <article aria-label={`Verdict: ${style.label}`} className={`w-full rounded-3xl border p-6 shadow-sm sm:p-8 ${style.bg}`}>
      <div className="flex items-center justify-between gap-4">
        <div className={`flex items-center gap-3 ${style.color}`}>
          <span className="grid h-12 w-12 place-items-center rounded-full bg-white text-3xl font-bold" aria-hidden="true">{style.icon}</span>
          <div><p className="text-xs font-semibold uppercase tracking-[0.15em] opacity-70">Jaanch ka nateeja</p><h2 className="text-xl font-bold sm:text-2xl">{style.label}</h2></div>
        </div>
        <button onClick={() => speak(spokenReply(verdict, reason, sources), lang)} aria-label="Verdict dobara sunein" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/80 text-xl shadow-sm hover:bg-white">↻</button>
      </div>
      <p className="mt-6 text-xl font-medium leading-relaxed text-slate-900 sm:text-2xl">{reason}</p>

      <div className="mt-6 flex flex-col gap-2 border-t border-black/10 pt-5 sm:flex-row">
        <button onClick={() => setShowSources((value) => !value)} className="min-h-12 flex-1 rounded-xl border border-black/10 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-white/70">
          {showSources ? 'Sources chhupayein' : 'Aur batao'}
        </button>
        <button onClick={shareResult} className="min-h-12 flex-1 rounded-xl border border-black/10 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-white/70">Sach share karo</button>
        <button onClick={onNewQuestion} className="min-h-12 flex-1 rounded-xl bg-[#138808] px-3 py-2 text-sm font-semibold text-white hover:bg-[#0f7307]">Naya sawaal</button>
      </div>
      {shareStatus && <p role="status" className="mt-3 text-center text-sm text-slate-600">{shareStatus}</p>}

      {showSources && <div className="mt-5 border-t border-black/10 pt-4">
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-600">Jaanch ke sources</p>
        {sources.length > 0 ? <ul className="space-y-3">{sources.map((source) => <li key={`${source.name}-${source.date}`} className="rounded-xl bg-white/70 p-3 text-sm text-slate-700">
          <a href={source.url} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-2">{source.name}</a><span className="ml-2 text-slate-500">{source.date}</span>
        </li>)}</ul> : <p className="text-sm text-slate-600">Is daave ke liye abhi koi source nahi mila.</p>}
      </div>}
    </article>
  );
}
