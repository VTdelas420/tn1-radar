import React from 'react';

/** Where the CDs are, the same two numbers in Estoque and in Códigos. */
export const WhereCds: React.FC<{ here: number; withArtist: number; many?: boolean }> = ({ here, withArtist, many }) => (
  <dl className="grid grid-cols-2 gap-2 text-center">
    {([['Com a TN1', here], [many ? 'Com artistas' : 'Com o artista', withArtist]] as const).map(([name, total]) => (
      <div key={name} className="flex flex-col-reverse">
        <dt className="text-sm text-muted">{name}</dt>
        <dd className="text-3xl font-bold tabular-nums text-ink">{total}</dd>
      </div>
    ))}
  </dl>
);
