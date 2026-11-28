'use client';

export async function extractTextFromImage(imageBlob: Blob, onProgress?: (pct: number) => void): Promise<string> {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng+hin', undefined, {
    logger: (message) => {
      if (!Number.isFinite(message.progress)) return;
      const progress = message.status === 'recognizing text'
        ? 70 + message.progress * 30
        : message.progress * 70;
      onProgress?.(Math.max(0, Math.min(99, Math.round(progress))));
    },
  });

  try {
    const { data } = await worker.recognize(imageBlob);
    onProgress?.(100);
    return data.text.trim();
  } finally {
    await worker.terminate();
  }
}
