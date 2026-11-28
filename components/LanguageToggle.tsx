'use client';

import { useState } from 'react';

export const LANGUAGES = [
  { label: 'हिन्दी', name: 'Hindi', code: 'hi-IN' },
  { label: 'English', name: 'English', code: 'en-IN' },
  { label: 'Hinglish', name: 'Hinglish', code: 'hi-IN' },
  { label: 'मराठी', name: 'Marathi', code: 'mr-IN' },
  { label: 'தமிழ்', name: 'Tamil', code: 'ta-IN' },
] as const;

export default function LanguageToggle({ onChange }: { onChange?: (lang: string) => void }) {
  const [index, setIndex] = useState(0);
  const language = LANGUAGES[index];

  function cycle() {
    const nextIndex = (index + 1) % LANGUAGES.length;
    setIndex(nextIndex);
    onChange?.(LANGUAGES[nextIndex].code);
  }

  return <button type="button" onClick={cycle} aria-label={`Language: ${language.name}. Tap to change`} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:border-emerald-300 hover:text-[#138808]">
    <span aria-hidden="true">文</span><span>{language.label}</span><span className="text-slate-400" aria-hidden="true">⌄</span>
  </button>;
}
