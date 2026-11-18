import React from 'react';
import { Disc3 } from 'lucide-react';
import { linkProps } from './router';
import { useBlobUrl } from './media';

export function Logo() {
  return (
    <a {...linkProps('/')} className="inline-flex items-baseline gap-2 select-none" aria-label="TN1, início">
      <span className="text-xl font-bold tracking-tight text-azulejo">TN1</span>
      <span className="hidden sm:inline text-xs text-concreto">a música que você pode segurar</span>
    </a>
  );
}

export function Cover({ blobId, title, className = '' }: { blobId?: string; title: string; className?: string }) {
  const url = useBlobUrl(blobId);
  return (
    <div className={`relative aspect-square overflow-hidden bg-athos-950 ${className}`}>
      {url ? (
        <img src={url} alt={`Capa de ${title}`} className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <Disc3 className="w-1/3 h-1/3 text-athos-700" aria-hidden />
        </div>
      )}
    </div>
  );
}

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger' }) {
  const styles = {
    primary: 'bg-athos-500 text-white hover:bg-athos-400 disabled:bg-athos-900 disabled:text-white/40',
    ghost: 'border border-white/15 text-azulejo hover:bg-white/5 disabled:opacity-40',
    danger: 'border border-terra/60 text-[#f1a58c] hover:bg-terra/20 disabled:opacity-40',
  }[variant];
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition-colors disabled:cursor-not-allowed ${styles} ${className}`}
    />
  );
}

export const inputClass =
  'w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-azulejo placeholder:text-white/30 focus:border-athos-400 focus:outline-none';

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium uppercase tracking-wider text-concreto">{label}</span>
      {children}
      {hint && <span className="block text-xs text-white/40">{hint}</span>}
    </label>
  );
}
