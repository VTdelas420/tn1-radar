import React, { Suspense } from 'react';

/** What every box of the team screen is made of (TeamTools): fields together in one panel, each with its name at the left, and switches. */
export const FieldGroup: React.FC<{ className?: string; children: React.ReactNode }> = ({ className = '', children }) => (
  <div className={`field-group bg-control overflow-hidden divide-y divide-line ${className}`}>{children}</div>
);

/** One line of the panel. The whole line is the label: touching the name goes to the field. */
export const FieldRow: React.FC<{ name: string; children: React.ReactNode }> = ({ name, children }) => (
  <label>
    <span className="field-key">{name}</span>
    {children}
  </label>
);

/** What opens in the page and may still be on its way: it waits in its own place, already tall, instead of blanking the whole screen and losing where the person was. */
export const InPlace: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Suspense fallback={<p className="min-h-[60dvh] text-muted">Carregando…</p>}>{children}</Suspense>
);

/** On or off, right away. */
export const Switch: React.FC<{ on: boolean; onChange: (on: boolean) => void; label?: string; disabled?: boolean }> = ({ on, onChange, label, disabled }) => (
  <input type="checkbox" role="switch" checked={on} disabled={disabled} onChange={(e) => onChange(e.target.checked)} aria-label={label} className="switch" />
);
