import React, { useState } from 'react';
import type { MusicProject } from '../types/music';

/** The cover, with the back cover peeking out from behind; tapping swaps the two. */
export const DiscCover: React.FC<{ project: MusicProject }> = ({ project }) => {
  const [showBack, setShowBack] = useState(false);
  const backCover = project.artwork?.backCover;

  if (!backCover) {
    return (
      <img
        src={project.coverArt}
        alt={`Capa de ${project.title}`}
        className="w-full aspect-square object-cover rounded-3xl bg-control"
      />
    );
  }
  return (
    <button
      onClick={() => setShowBack((v) => !v)}
      aria-label={showBack ? 'Ver a capa' : 'Ver a contracapa'}
      className="relative block w-full aspect-[100/92] rounded-3xl"
    >
      {[
        { src: project.coverArt, alt: `Capa de ${project.title}`, front: !showBack },
        { src: backCover, alt: `Contracapa de ${project.title}`, front: showBack },
      ].map(({ src, alt, front }) => (
        <img
          key={src}
          src={src}
          alt={front ? alt : ''}
          className={`absolute left-0 top-0 h-full aspect-square object-cover rounded-3xl transition-[translate,scale,filter] duration-500 ease-[cubic-bezier(0.77,0,0.175,1)] ${
            front ? 'z-10 shadow-[6px_0_24px_rgba(0,0,0,0.6)]' : 'translate-x-[12%] scale-[0.93] brightness-75'
          }`}
        />
      ))}
    </button>
  );
};
