'use client';

import { useEffect, useState } from 'react';
import type { Verdict } from '@/components/VerdictCard';

export type HistoryEntry = { claim: string; verdict: Verdict; checkedAt: string };
export const HISTORY_KEY = 'satyavaani_history';

const badge: Record<Verdict, string> = {
  true: 'bg-emerald-100 text-emerald-800', false: 'bg-red-100 text-red-800',
  misleading: 'bg-orange-100 text-orange-800', unverified: 'bg-slate-100 text-slate-700',
};
const labels: Record<Verdict, string> = { true: 'Sach', false: 'Galat', misleading: 'Adhoora sach', unverified: 'Abhi pushti nahi' };

export default function HistoryList({ refreshKey = 0 }: { refreshKey?: number }) {
  const [items, setItems] = useState<HistoryEntry[]>([]);
  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
      setItems(Array.isArray(saved) ? saved.slice(0, 10) as HistoryEntry[] : []);
    } catch {
      setItems([]);
    }
  }, [refreshKey]);

  return (
    <section aria-labelledby="history-title" className="w-full rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-4 flex items-center justify-between"><h2 id="history-title" className="text-lg font-bold text-slate-900">Purane sawaal</h2><span className="text-xs text-slate-500">{items.length} checks</span></div>
      {items.length === 0 ? <p className="py-4 text-sm text-slate-500">Aapke sawaal yahan dikhai denge.</p> :
        <ol className="divide-y divide-slate-100">{items.map((item, index) => <li key={`${item.checkedAt}-${index}`} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
          <p className="line-clamp-2 min-w-0 text-sm leading-relaxed text-slate-700">{item.claim}</p>
          <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${badge[item.verdict]}`}>{labels[item.verdict]}</span>
        </li>)}</ol>}
    </section>
  );
}
