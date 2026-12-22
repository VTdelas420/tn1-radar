import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, ImageUp } from 'lucide-react';

/** Reads a QR code from an image-like source, scaled down to keep it fast. */
function decode(source: CanvasImageSource, width: number, height: number, canvas: HTMLCanvasElement): string | null {
  const scale = Math.min(1, 800 / Math.max(width, height));
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(source, 0, 0, w, h);
  const found = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'attemptBoth' });
  return found?.data ?? null;
}

/**
 * Camera scanner for the QR code that comes with each CD. The camera only works
 * on https or localhost; elsewhere (e.g. testing on the phone over the home
 * network) the listener can take a photo of the code instead, or type it.
 */
export function CdScanner({ onResult }: { onResult: (text: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(document.createElement('canvas'));
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let frame = 0;
    let stopped = false;

    const start = async () => {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        setError('A câmera só abre em endereços seguros (https). Tire uma foto do código ou digite.');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      } catch {
        setError('Não foi possível abrir a câmera. Libere o acesso, tire uma foto do código ou digite.');
        return;
      }
      if (stopped) return stream.getTracks().forEach((t) => t.stop());
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play().catch(() => undefined);
      const tick = () => {
        if (stopped) return;
        if (video.readyState >= 2 && video.videoWidth) {
          const text = decode(video, video.videoWidth, video.videoHeight, canvasRef.current);
          if (text) {
            stopped = true;
            stream?.getTracks().forEach((t) => t.stop());
            onResult(text);
            return;
          }
        }
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };
    start();
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [onResult]);

  const readPhoto = async (file: File) => {
    setPhotoError(false);
    try {
      const bitmap = await createImageBitmap(file);
      const text = decode(bitmap, bitmap.width, bitmap.height, canvasRef.current);
      bitmap.close();
      if (text) onResult(text);
      else setPhotoError(true);
    } catch {
      setPhotoError(true);
    }
  };

  return (
    <div className="space-y-3">
      {error ? (
        <div className="aspect-square w-full rounded-3xl border border-neutral-200 bg-neutral-100 flex flex-col items-center justify-center gap-3 p-6 text-center">
          <Camera className="w-8 h-8 text-neutral-500" aria-hidden />
          <p className="text-sm text-neutral-500">{error}</p>
        </div>
      ) : (
        <div className="relative aspect-square w-full overflow-hidden rounded-3xl border border-neutral-200 bg-neutral-950">
          <video ref={videoRef} className="absolute inset-0 h-full w-full object-cover" playsInline muted />
          <div className="absolute inset-[18%] rounded-2xl border-2 border-neutral-900" aria-hidden />
          <p className="absolute bottom-3 inset-x-0 text-center text-xs text-white/80">Aponte para o QR code do CD</p>
        </div>
      )}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) readPhoto(file);
          e.target.value = '';
        }}
      />
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-2xl border border-neutral-300 bg-neutral-100 px-4 text-sm font-semibold text-neutral-900 hover:border-neutral-900"
      >
        <ImageUp className="w-4 h-4 text-athos-600" aria-hidden /> Ler de uma foto
      </button>
      {photoError && <p className="text-xs text-amber-800 text-center">Não achei um QR code nessa foto. Tente mais perto e com luz.</p>}
    </div>
  );
}
