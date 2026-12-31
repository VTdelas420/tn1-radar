import React, { useState } from 'react';
import { Search, X } from 'lucide-react';
import { shownName } from '../data/artists';
import { useDialog } from '../lib/useDialog';
import type { MusicProject } from '../types/music';
import { searchDiscs } from '../utils/mapSearch';

interface DiscSearchProps {
  discs: MusicProject[];
  isMine: (disc: MusicProject) => boolean;
  onPick: (disc: MusicProject) => void;
  onClose: () => void;
}

/** The list goes out and there is only this: a field, and the discs by their covers, which are easier to know than to remember. */
export const DiscSearch: React.FC<DiscSearchProps> = ({ discs, isMine, onPick, onClose }) => {
  const box = useDialog(onClose);
  const [query, setQuery] = useState('');
  const found = searchDiscs(query, discs);

  return (
    <div className="disc-search lights-out">
      <div ref={box} role="dialog" aria-modal="true" aria-label="Pesquisar discos" tabIndex={-1} className="mx-auto max-w-lg px-6 pb-16 outline-none">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            if (found[0]) onPick(found[0]);
          }}
          className="disc-search__field"
        >
          <Search className="w-5 h-5 shrink-0 text-muted" aria-hidden="true" />
          <input
            autoFocus
            type="text"
            name="busca"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Artista ou disco"
            aria-label="Artista ou disco"
            className="min-w-0 flex-1 h-14 bg-transparent text-lg text-ink placeholder:text-muted outline-none"
          />
          <button type="button" onClick={onClose} aria-label="Fechar a pesquisa" className="-mr-2.5 w-11 h-11 flex items-center justify-center text-muted hover:text-ink">
            <X className="w-5 h-5" />
          </button>
        </form>

        <p role="status" className={found.length > 0 ? 'sr-only' : 'py-16 text-center text-muted'}>
          {found.length > 0 ? `${found.length} na lista` : 'Nenhum artista ou disco com esse nome.'}
        </p>
        <ul className="mt-3">
          {found.map((disc) => (
            <li key={disc.id}>
              <button onClick={() => onPick(disc)} className="disc-search__disc">
                <img src={disc.coverArt} alt="" className="w-14 h-14 shrink-0 object-cover" loading="lazy" decoding="async" />
                <span className="min-w-0">
                  <span className="block truncate text-lg text-ink">{shownName(disc.artistName)}</span>
                  <span className="block truncate text-muted">
                    {disc.title}
                    {isMine(disc) && ' · já é seu'}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
