import React, { useEffect, useRef, useState } from 'react';
import { useDialog } from '../lib/useDialog';
import { MAX_ZOOM, dragPhoto, wholePhoto, zoomOf, zoomPhoto, type PhotoCrop } from '../utils/photoCrop';

const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-0.03, 0], ArrowRight: [0.03, 0], ArrowUp: [0, -0.03], ArrowDown: [0, 0.03] };

interface PhotoFrameProps {
  file: Blob;
  /** How it was left the last time */
  start?: PhotoCrop;
  onUse: (crop: PhotoCrop) => void;
  onCancel: () => void;
  onFail: () => void;
}

/** Fits a photo in the circle: drag to move it, two fingers, the wheel or the bar to change its size. */
export const PhotoFrame: React.FC<PhotoFrameProps> = ({ file, start, onUse, onCancel, onFail }) => {
  const frameRef = useRef<HTMLDivElement>(null);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const [src, setSrc] = useState<string>();
  const [photo, setPhoto] = useState<{ width: number; height: number }>();
  const [crop, setCrop] = useState<PhotoCrop>();
  const box = useDialog(onCancel);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const change = (next: (photo: { width: number; height: number }, crop: PhotoCrop) => PhotoCrop) => {
    if (photo) setCrop((now) => now && next(photo, now));
  };
  /** A point of the screen in parts of the frame, from its middle */
  const inFrame = (x: number, y: number): [number, number] => {
    const box = frameRef.current!.getBoundingClientRect();
    return [(x - box.left) / box.width - 0.5, (y - box.top) / box.height - 0.5];
  };

  // React listens to the wheel without being able to stop the page from scrolling
  useEffect(() => {
    const frame = frameRef.current!;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const at = inFrame(e.clientX, e.clientY);
      change((p, c) => zoomPhoto(p, c, zoomOf(p, c) * Math.exp(-e.deltaY / 500), ...at));
    };
    frame.addEventListener('wheel', onWheel, { passive: false });
    return () => frame.removeEventListener('wheel', onWheel);
  }, [photo]);

  const onMove = (e: React.PointerEvent) => {
    const before = fingers.current.get(e.pointerId);
    if (!before) return;
    const other = [...fingers.current].find(([id]) => id !== e.pointerId)?.[1];
    const now = { x: e.clientX, y: e.clientY };
    fingers.current.set(e.pointerId, now);
    const width = frameRef.current!.offsetWidth;
    // With two fingers, each one moves the middle between them by half
    const part = other ? width * 2 : width;
    const stretch = other ? Math.hypot(now.x - other.x, now.y - other.y) / Math.max(1, Math.hypot(before.x - other.x, before.y - other.y)) : 1;
    const at = other ? inFrame((now.x + other.x) / 2, (now.y + other.y) / 2) : ([0, 0] as [number, number]);
    change((p, c) => {
      const moved = dragPhoto(p, c, (now.x - before.x) / part, (now.y - before.y) / part);
      return zoomPhoto(p, moved, zoomOf(p, moved) * stretch, ...at);
    });
  };
  const lift = (e: React.PointerEvent) => fingers.current.delete(e.pointerId);

  return (
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Ajustar a foto" className="fixed inset-0 z-50 bg-page overflow-y-auto flex">
      <div className="m-auto w-[min(86vw,24rem,56dvh)] min-w-64 py-6">
        <div
          ref={frameRef}
          tabIndex={0}
          role="group"
          aria-label="Foto. Arraste, ou use as setas, para mover"
          onPointerDown={(e) => {
            // A third finger would only confuse the other two
            if (fingers.current.size > 1) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          }}
          onPointerMove={onMove}
          onPointerUp={lift}
          onPointerCancel={lift}
          onKeyDown={(e) => {
            const step = ARROWS[e.key];
            if (!step) return;
            e.preventDefault();
            change((p, c) => dragPhoto(p, c, ...step));
          }}
          className="relative w-full aspect-square overflow-hidden rounded-3xl bg-panel touch-none select-none cursor-grab active:cursor-grabbing"
        >
          {src && (
            <img
              src={src}
              alt=""
              draggable={false}
              onLoad={(e) => {
                const size = { width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight };
                setPhoto(size);
                setCrop(start ?? wholePhoto(size));
              }}
              onError={onFail}
              className="absolute max-w-none"
              style={
                photo && crop
                  ? {
                      width: `${(photo.width / crop.side) * 100}%`,
                      left: `${(0.5 - crop.x / crop.side) * 100}%`,
                      top: `${(0.5 - crop.y / crop.side) * 100}%`,
                    }
                  : { opacity: 0 }
              }
            />
          )}
          {/* What stays out of the circle is dimmed */}
          <span aria-hidden="true" className="absolute inset-0 rounded-full shadow-[0_0_0_100vmax_rgb(0_0_0/0.65)] pointer-events-none" />
        </div>
        <label className="mt-4 min-h-[48px] flex items-center gap-4 text-muted">
          Tamanho
          <input
            type="range"
            min={1}
            max={MAX_ZOOM}
            step={0.01}
            value={photo && crop ? zoomOf(photo, crop) : 1}
            onChange={(e) => {
              const zoom = Number(e.target.value);
              change((p, c) => zoomPhoto(p, c, zoom));
            }}
            className="flex-1 min-w-0 h-11 accent-action"
          />
        </label>
        <button
          type="button"
          disabled={!crop}
          onClick={() => onUse(crop!)}
          className="mt-4 w-full min-h-[56px] rounded-2xl bg-action hover:bg-action-hover text-white font-bold disabled:opacity-40"
        >
          Usar foto
        </button>
        <button type="button" onClick={onCancel} className="mt-1 w-full min-h-[48px] text-muted hover:text-ink">
          Cancelar
        </button>
      </div>
    </div>
  );
};
