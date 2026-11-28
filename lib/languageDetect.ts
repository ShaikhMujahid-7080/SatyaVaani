export type DetectedLanguage = 'hi' | 'en' | 'mr' | 'ta' | 'mixed';

const romanized: Record<Exclude<DetectedLanguage, 'mixed'>, string[]> = {
  hi: ['hai', 'hain', 'kaise', 'kya', 'kyun', 'nahi', 'nahin', 'haan', 'mera', 'yeh', 'woh', 'kripya', 'sach'],
  en: ['the', 'is', 'are', 'was', 'what', 'why', 'please', 'news', 'claim', 'this'],
  mr: ['aahe', 'ahe', 'kay', 'kasa', 'kashi', 'nahi', 'majha', 'tumhi', 'kara', 'sanga'],
  ta: ['enna', 'epdi', 'irukku', 'illai', 'naan', 'ungal', 'sollunga', 'vanakkam', 'aama'],
};

export function detectLanguage(text: string): DetectedLanguage {
  const devanagari = (text.match(/[\u0900-\u097F]/g) || []).length;
  const tamil = (text.match(/[\u0B80-\u0BFF]/g) || []).length;
  if (tamil > 0 && tamil >= devanagari) return 'ta';
  if (devanagari > 0) return 'hi';

  const tokens = text.toLocaleLowerCase().match(/[a-z]+/g) || [];
  const scores = (Object.keys(romanized) as Array<keyof typeof romanized>).map((language) => ({
    language,
    score: tokens.filter((token) => romanized[language].includes(token)).length,
  })).sort((a, b) => b.score - a.score);
  const [first, second] = scores;
  if (first.score === 0) return 'en';
  if (second.score > 0 && first.score - second.score <= 1) return 'mixed';
  return first.language;
}

export function speechLanguageCode(language: DetectedLanguage): string {
  return language === 'mr' ? 'mr-IN' : language === 'ta' ? 'ta-IN' : language === 'en' ? 'en-IN' : 'hi-IN';
}
