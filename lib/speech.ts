'use client';

type SpeechRecognitionResultEvent = Event & {
  resultIndex: number;
  results: ArrayLike<ArrayLike<{ transcript: string; confidence: number }> & { isFinal: boolean }>;
};

type SpeechRecognitionErrorEvent = Event & { error: string };

type BrowserSpeechRecognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onspeechend: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechWindow = Window & {
  SpeechRecognition?: new () => BrowserSpeechRecognition;
  webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
};

function getRecognitionConstructor() {
  if (typeof window === 'undefined') return undefined;
  const speechWindow = window as SpeechWindow;
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
}

export const SPEECH_SUPPORTED = Boolean(getRecognitionConstructor());

export function isSpeechSupported(): boolean {
  return Boolean(getRecognitionConstructor());
}

export function startListening(
  onResult: (transcript: string, isFinal: boolean, confidence: number) => void,
  onError: (err: string) => void,
  lang: string,
): BrowserSpeechRecognition | null {
  const Recognition = getRecognitionConstructor();
  if (!Recognition) {
    onError('Voice input is not available in this browser.');
    return null;
  }

  const recognition = new Recognition();
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.lang = lang;
  recognition.onresult = (event) => {
    const result = event.results[event.resultIndex];
    if (result?.[0]) onResult(result[0].transcript.trim(), result.isFinal, result[0].confidence ?? 0);
  };
  recognition.onerror = (event) => onError(event.error || 'Voice input stopped.');
  recognition.onspeechend = () => recognition.stop();

  try {
    recognition.start();
  } catch {
    onError('Could not start the microphone. Please try again.');
    return null;
  }
  return recognition;
}

export function speak(text: string, lang: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = 0.9;
  window.speechSynthesis.speak(utterance);
}
