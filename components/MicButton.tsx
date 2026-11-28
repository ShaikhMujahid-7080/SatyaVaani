'use client';

import { useEffect, useRef, useState } from 'react';
import { startListening } from '@/lib/speech';

type MicButtonProps = {
  lang: string;
  onTranscript: (transcript: string) => void;
  onFinalTranscript?: (transcript: string) => void;
  onListeningChange?: (listening: boolean) => void;
};

const LOW_CONFIDENCE_MESSAGE = 'Aawaz saaf nahi aayi. Phone paas rakhkar dobara boliye.';
const SILENCE_MESSAGE = 'Kuch bhi sunayi nahi diya. Jab taiyar hon, mic dabayein.';

export default function MicButton({ lang, onTranscript, onFinalTranscript, onListeningChange }: MicButtonProps) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const [waveform, setWaveform] = useState<number[]>(Array(9).fill(0.16));
  const listeningRef = useRef(false);
  const receivedFinalRef = useRef(false);
  const sessionRef = useRef(0);
  const recognitionRef = useRef<ReturnType<typeof startListening>>(null);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  function clearSilenceTimer() {
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    silenceTimerRef.current = null;
  }

  function stopWaveform() {
    if (animationFrameRef.current !== null) cancelAnimationFrame(animationFrameRef.current);
    animationFrameRef.current = null;
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;
    const context = audioContextRef.current;
    audioContextRef.current = null;
    if (context && context.state !== 'closed') void context.close();
    setWaveform(Array(9).fill(0.16));
  }

  function finishListening() {
    clearSilenceTimer();
    listeningRef.current = false;
    setListening(false);
    onListeningChange?.(false);
    stopWaveform();
  }

  async function startWaveform(session: number) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!listeningRef.current || session !== sessionRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      mediaStreamRef.current = stream;
      const context = new AudioContext();
      audioContextRef.current = context;
      const analyser = context.createAnalyser();
      analyser.fftSize = 128;
      context.createMediaStreamSource(stream).connect(analyser);
      const silentOutput = context.createGain();
      silentOutput.gain.value = 0;
      analyser.connect(silentOutput);
      silentOutput.connect(context.destination);
      const values = new Uint8Array(analyser.frequencyBinCount);
      const animate = () => {
        if (session !== sessionRef.current) return;
        analyser.getByteFrequencyData(values);
        const bars = Array.from({ length: 9 }, (_, index) => {
          const bin = Math.floor(index * values.length / 9);
          return Math.max(0.12, values[bin] / 255);
        });
        setWaveform(bars);
        animationFrameRef.current = requestAnimationFrame(animate);
      };
      animate();
    } catch {
      // Speech recognition can still work if microphone metering is unavailable.
    }
  }

  function beginListening() {
    if (listeningRef.current) {
      recognitionRef.current?.stop();
      finishListening();
      return;
    }

    setError('');
    receivedFinalRef.current = false;
    listeningRef.current = true;
    setListening(true);
    onListeningChange?.(true);
    const session = ++sessionRef.current;
    recognitionRef.current = startListening(
      (transcript, isFinal, confidence) => {
        if (transcript) onTranscript(transcript);
        if (!isFinal) return;

        receivedFinalRef.current = true;
        recognitionRef.current?.stop();
        finishListening();
        if (confidence < 0.5) {
          onTranscript('');
          setError(LOW_CONFIDENCE_MESSAGE);
          return;
        }
        if (transcript) onFinalTranscript?.(transcript);
      },
      (recognitionError) => {
        if (recognitionError === 'no-speech') return;
        onTranscript('');
        setError('Mic se aawaz nahi mili. Dobara koshish karein.');
        finishListening();
      },
      lang,
    );

    if (!recognitionRef.current) {
      finishListening();
      return;
    }

    recognitionRef.current.onend = () => {
      if (!receivedFinalRef.current && listeningRef.current) stopWaveform();
    };
    silenceTimerRef.current = setTimeout(() => {
      if (receivedFinalRef.current) return;
      recognitionRef.current?.stop();
      finishListening();
      onTranscript('');
      setError(SILENCE_MESSAGE);
    }, 8_000);
    void startWaveform(session);
  }

  useEffect(() => () => {
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    recognitionRef.current?.stop();
    if (animationFrameRef.current !== null) cancelAnimationFrame(animationFrameRef.current);
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') void audioContextRef.current.close();
  }, []);

  return (
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        aria-label={listening ? 'Stop listening' : 'Start speaking'}
        aria-pressed={listening}
        onClick={beginListening}
        className={`relative grid h-32 w-32 place-items-center rounded-full bg-[#138808] text-white shadow-[0_14px_35px_rgba(19,136,8,0.25)] transition hover:scale-[1.03] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#138808] sm:h-36 sm:w-36 ${listening ? 'animate-pulse' : ''}`}
      >
        {listening && <span className="absolute inset-[-9px] animate-ping rounded-full border-2 border-[#138808]/35" />}
        <svg className="relative h-12 w-12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="9" y="3" width="6" height="12" rx="3" stroke="currentColor" strokeWidth="1.8" />
          <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3m-4 0h8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </button>
      {listening && <div className="flex h-8 items-center justify-center gap-1" role="img" aria-label="Microphone audio waveform">
        {waveform.map((height, index) => <span key={index} className="w-1.5 rounded-full bg-[#138808] transition-[height] duration-75" style={{ height: `${Math.max(5, height * 32)}px` }} />)}
      </div>}
      <div className="text-center">
        <p className="font-semibold text-slate-800">{listening ? 'Sun rahe hain…' : 'Bolkar poochhiye'}</p>
        <p className="mt-1 text-sm text-slate-500">Tap karke apna sawaal boliye</p>
      </div>
      {error && <p role="status" className="max-w-xs text-center text-sm text-amber-800">{error}</p>}
    </div>
  );
}
