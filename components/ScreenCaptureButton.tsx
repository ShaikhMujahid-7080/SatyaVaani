'use client';

import { useEffect, useState } from 'react';
import { extractTextFromImage } from '@/lib/ocr';

const EMPTY_SCREEN_MESSAGE = 'Screen par koi padhने layak text nahi mila. Kripya message paste karein.';

type Props = {
  onSubmitClaim: (text: string) => void;
  onPasteMessage: () => void;
};

export default function ScreenCaptureButton({ onSubmitClaim, onPasteMessage }: Props) {
  const [supported, setSupported] = useState(false);
  const [status, setStatus] = useState<'choosing' | 'reading' | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    setSupported(typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getDisplayMedia === 'function');
  }, []);

  async function readScreen() {
    if (status) return;
    setError('');
    setProgress(0);
    let stream: MediaStream | null = null;
    let video: HTMLVideoElement | null = null;
    try {
      const captureRequest = navigator.mediaDevices.getDisplayMedia({ video: true });
      setStatus('choosing');
      stream = await captureRequest;
      setStatus('reading');

      const track = stream.getVideoTracks()[0];
      if (!track) throw new Error('Shared screen ka frame nahi mil saka.');
      video = document.createElement('video');
      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;
      const frameReady = video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA
        ? Promise.resolve()
        : new Promise<void>((resolve, reject) => {
          video!.addEventListener('loadeddata', () => resolve(), { once: true });
          video!.addEventListener('error', () => reject(new Error('Shared screen ka frame nahi mil saka.')), { once: true });
        });
      await video.play();
      await frameReady;

      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      if (!canvas.width || !canvas.height) throw new Error('Shared screen ka frame nahi mil saka.');
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Screen image taiyar nahi ho saki.');
      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      const blobPromise = new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      stream.getTracks().forEach((captureTrack) => captureTrack.stop());
      stream = null;
      const imageBlob = await blobPromise;
      if (!imageBlob) throw new Error('Screen image taiyar nahi ho saki.');

      const text = await extractTextFromImage(imageBlob, setProgress);
      if (text.trim().length < 3) {
        setError(EMPTY_SCREEN_MESSAGE);
        setStatus(null);
        return;
      }

      setStatus(null);
      onSubmitClaim(text.trim());
    } catch (captureError) {
      const errorName = captureError instanceof DOMException ? captureError.name : '';
      if (errorName !== 'NotAllowedError' && errorName !== 'AbortError') {
        setError(captureError instanceof Error ? captureError.message : 'Screen ko padha nahi ja saka.');
      }
      setStatus(null);
    } finally {
      stream?.getTracks().forEach((captureTrack) => captureTrack.stop());
      if (video) {
        video.pause();
        video.srcObject = null;
      }
    }
  }

  if (!supported) return null;

  return (
    <div className="flex flex-col items-center gap-2">
      <button type="button" onClick={readScreen} disabled={status !== null} className="min-h-14 w-full rounded-2xl border border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-slate-800 transition hover:border-emerald-400 hover:bg-emerald-50 disabled:cursor-wait disabled:opacity-70">
        <span className="mb-1 block text-lg" aria-hidden="true">▧</span>
        {status === 'choosing' ? 'Screen ya window chuniye…' : status === 'reading' ? 'Screen padh rahe hain…' : 'Screen se padhiye'}
      </button>
      {status === 'reading' && <div className="w-full rounded-xl bg-emerald-50 px-3 py-2" role="status" aria-live="polite">
        <div className="mb-1 flex justify-between gap-2 text-xs font-medium text-emerald-900"><span>Screen padh rahe hain…</span><span>{Math.round(progress)}%</span></div>
        <div className="h-1.5 overflow-hidden rounded-full bg-emerald-100"><div className="h-full rounded-full bg-[#138808] transition-[width] duration-300" style={{ width: `${Math.max(4, Math.min(100, progress))}%` }} /></div>
      </div>}
      {error && <div className="w-full rounded-xl bg-amber-50 px-3 py-3 text-left text-sm leading-relaxed text-amber-900" role="alert">
        <p>{error}</p>
        {error === EMPTY_SCREEN_MESSAGE && <button onClick={onPasteMessage} className="mt-2 font-semibold underline underline-offset-2">Paste message</button>}
      </div>}
    </div>
  );
}
