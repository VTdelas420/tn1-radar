import React from 'react';
import { artistInfo, shownName } from '../data/artists';

/** The artist's face in a circle: their photo, or the initial while there is none. */
export const ArtistFace: React.FC<{ name: string; className: string }> = ({ name, className }) => {
  const photo = artistInfo(name)?.photo;
  return photo ? (
    <img src={photo} alt="" className={`${className} rounded-full object-cover bg-control shrink-0`} />
  ) : (
    <span aria-hidden="true" className={`${className} rounded-full bg-athos-600 text-white font-bold flex items-center justify-center shrink-0`}>
      {shownName(name).charAt(0).toUpperCase()}
    </span>
  );
};
