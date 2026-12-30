import type { MusicProject, Track } from '../types/music';

type Extras = Pick<MusicProject, 'player' | 'tracks'>;

/** The songs the player can play: none unless the artist chose to have the music in the app. */
export const playableTracks = (project: Extras): Track[] =>
  project.player ? project.tracks.filter((t) => t.audio).sort((a, b) => a.trackNumber - b.trackNumber) : [];
