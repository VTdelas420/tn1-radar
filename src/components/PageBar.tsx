import React, { useState } from 'react';
import { ArrowLeft, Check, Share2 } from 'lucide-react';

export const iconButton =
  'min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl text-neutral-900 hover:bg-neutral-100';

/** Top bar of an inner page (disc, artist): back on the left, the page's few actions on the right. */
export const PageBar: React.FC<{ onBack: () => void; children?: React.ReactNode }> = ({ onBack, children }) => (
  <div className="sticky top-0 z-30 -mx-2 h-[72px] flex items-center justify-between bg-white/95 backdrop-blur">
    <button onClick={onBack} aria-label="Voltar" className={iconButton}>
      <ArrowLeft className="w-6 h-6" />
    </button>
    <div className="flex items-center gap-1">{children}</div>
  </div>
);

/** Opens the phone's share sheet, or copies the text where there is none. */
export const ShareButton: React.FC<{ text: string }> = ({ text }) => {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.origin;
    try {
      if (navigator.share) {
        await navigator.share({ title: text, text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text}: ${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* share sheet closed */
    }
  };
  return (
    <button onClick={share} aria-label={copied ? 'Link copiado' : 'Compartilhar'} className={iconButton}>
      {copied ? <Check className="w-6 h-6" /> : <Share2 className="w-6 h-6" />}
    </button>
  );
};
