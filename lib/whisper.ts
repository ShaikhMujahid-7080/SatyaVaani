'use client';

type ProgressInfo = { status?: string; progress?: number };
type Transcriber = (audio: Float32Array, options?: Record<string, unknown>) => Promise<{ text?: string }>;
type PipelineFactory = (task: string, model: string, options: Record<string, unknown>) => Promise<Transcriber>;

let transcriberPromise: Promise<Transcriber> | null = null;
const TARGET_SAMPLE_RATE = 16_000;

function isVideo(file: File): boolean {
  return file.type.startsWith('video/') || /\.(mp4|m4v|mov|webm|mkv|avi)$/i.test(file.name);
}

function waitForMetadata(video: HTMLVideoElement): Promise<void> {
  return new Promise((resolve, reject) => {
    video.onloadedmetadata = () => resolve();
    video.onerror = () => reject(new Error('Is video file ko browser mein khola nahi ja saka.'));
  });
}

async function extractVideoAudio(file: File): Promise<Blob | null> {
  const AudioContextConstructor = window.AudioContext;
  if (!AudioContextConstructor) throw new Error('Is browser mein video audio processing available nahi hai. Audio file upload karein.');
  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.preload = 'auto';
  video.playsInline = true;
  video.src = objectUrl;

  const audioContext = new AudioContextConstructor();
  let recorder: MediaRecorder | undefined;
  try {
    await audioContext.resume();
    await waitForMetadata(video);
    const source = audioContext.createMediaElementSource(video);
    const silentOutput = audioContext.createGain();
    silentOutput.gain.value = 0;
    source.connect(silentOutput);
    silentOutput.connect(audioContext.destination);
    const audioDestination = audioContext.createMediaStreamDestination();
    source.connect(audioDestination);
    const audioTracks = audioDestination.stream.getAudioTracks();
    if (!audioTracks.length) return null;
    const mimeType = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus'].find((type) => MediaRecorder.isTypeSupported(type));
    recorder = mimeType ? new MediaRecorder(audioDestination.stream, { mimeType }) : new MediaRecorder(audioDestination.stream);
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
    const recordingStopped = new Promise<void>((resolve) => { recorder!.onstop = () => resolve(); });
    const playbackEnded = new Promise<void>((resolve, reject) => {
      video.onended = () => resolve();
      video.onerror = () => reject(new Error('Video file ko padhte waqt dikkat aayi.'));
    });

    recorder.start();
    await video.play();
    await playbackEnded;
    recorder.stop();
    await recordingStopped;
    return new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
  } finally {
    video.pause();
    recorder?.stream.getTracks().forEach((track) => track.stop());
    await audioContext.close();
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(objectUrl);
  }
}

function toMono16k(buffer: AudioBuffer): Float32Array {
  const outputLength = Math.ceil(buffer.duration * TARGET_SAMPLE_RATE);
  const output = new Float32Array(outputLength);
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, index) => buffer.getChannelData(index));
  const ratio = buffer.sampleRate / TARGET_SAMPLE_RATE;

  for (let i = 0; i < outputLength; i += 1) {
    const sourcePosition = i * ratio;
    const left = Math.floor(sourcePosition);
    const right = Math.min(left + 1, buffer.length - 1);
    const fraction = sourcePosition - left;
    let sample = 0;
    for (const channel of channels) sample += channel[left] * (1 - fraction) + channel[right] * fraction;
    output[i] = sample / channels.length;
  }
  return output;
}

async function decodeAudio(blob: Blob): Promise<Float32Array> {
  const AudioContextConstructor = window.AudioContext;
  if (!AudioContextConstructor) throw new Error('Is browser mein audio decoding available nahi hai.');
  const context = new AudioContextConstructor();
  try {
    const buffer = await context.decodeAudioData(await blob.arrayBuffer());
    return toMono16k(buffer);
  } catch {
    throw new Error('Is file ka audio browser mein decode nahi ho saka. Doosri audio/video file try karein.');
  } finally {
    await context.close();
  }
}

async function getTranscriber(onProgress?: (pct: number) => void): Promise<Transcriber> {
  if (!transcriberPromise) {
    transcriberPromise = (async () => {
      const { pipeline } = await import('@xenova/transformers');
      const createPipeline = pipeline as unknown as PipelineFactory;
      return createPipeline('automatic-speech-recognition', 'Xenova/whisper-tiny', {
        quantized: true,
        progress_callback: (info: ProgressInfo) => {
          if (typeof info.progress === 'number') onProgress?.(Math.min(80, info.progress * 0.8));
        },
      });
    })().catch((error) => {
      transcriberPromise = null;
      throw error;
    });
  }
  return transcriberPromise;
}

export async function transcribeAudioFile(file: File, onProgress?: (pct: number) => void): Promise<string> {
  if (typeof window === 'undefined') throw new Error('Audio transcription browser mein hi available hai.');
  if (!file.size) return '';

  const audioBlob = isVideo(file) ? await extractVideoAudio(file) : file;
  if (!audioBlob || !audioBlob.size) return '';
  const audio = await decodeAudio(audioBlob);
  if (!audio.length || !audio.some((sample) => Math.abs(sample) > 0.0001)) return '';

  const transcriber = await getTranscriber(onProgress);
  onProgress?.(85);
  const output = await transcriber(audio, { chunk_length_s: 30, stride_length_s: 5 });
  onProgress?.(100);
  return typeof output.text === 'string' ? output.text.trim() : '';
}
