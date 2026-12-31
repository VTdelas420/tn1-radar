import type { MusicProject, Track } from '../types/music';
import { firstOpening, isOpenSong } from './openSongs';

type Extras = Pick<MusicProject, 'player' | 'tracks'>;

/** The songs the player can play: none unless the artist chose to have the music in the app. */
export const playableTracks = (project: Extras): Track[] =>
  project.player ? project.tracks.filter((t) => t.audio).sort((a, b) => a.trackNumber - b.trackNumber) : [];

/** What a person without the CD hears, always whole songs, and what waits for the CD. */
export function songsBeforeBuying(project: Extras & Pick<MusicProject, 'opening' | 'listenUrl' | 'releaseDate'>, now = Date.now()) {
  const opening = project.opening ?? firstOpening(project, now);
  const isOpen = (t: Track) => isOpenSong(opening, t.trackNumber, now);
  return { open: playableTracks(project).filter(isOpen), locked: project.player ? project.tracks.filter((t) => !isOpen(t)) : [] };
}
