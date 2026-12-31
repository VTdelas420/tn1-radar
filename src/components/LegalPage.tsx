import React from 'react';
import { PageBar } from './PageBar';

interface LegalPageProps {
  title: string;
  updated: string;
  onBack: () => void;
  sections: [heading: string, ...paragraphs: string[]][];
}

/** A page of plain text, opened in another tab: the privacy notice and the terms of sale. */
export const LegalPage: React.FC<LegalPageProps> = ({ title, updated, onBack, sections }) => (
  <article className="max-w-xl mx-auto">
    <PageBar onBack={onBack} />
    <h1 className="text-3xl font-bold text-ink">{title}</h1>
    <p className="mt-1 text-sm text-muted">Atualizado em {updated}</p>
    {sections.map(([heading, ...paragraphs]) => (
      <section key={heading} className="mt-8">
        <h2 className="text-lg font-bold text-ink">{heading}</h2>
        {paragraphs.map((p) => (
          <p key={p} className="mt-2 text-ink leading-relaxed">
            {p}
          </p>
        ))}
      </section>
    ))}
  </article>
);
