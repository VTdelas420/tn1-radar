/**
 * Cuts the map's outlines of the whole country down to what a screen can show: the camera never leaves
 * DF and Entorno (src/config/region.ts). Run again if the region grows: node scripts/region-map-data.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';

/** The region, plus what a very wide screen shows around it at the farthest zoom */
const [SOUTH, NORTH, WEST, EAST] = [-21, -11, -54, -42];
const read = (name) => JSON.parse(readFileSync(new URL(`../map-source/${name}`, import.meta.url), 'utf8'));

const near = (feature) => {
  const box = [Infinity, -Infinity, Infinity, -Infinity];
  const walk = (part) => {
    if (typeof part[0] !== 'number') return part.forEach(walk);
    const [lng, lat] = part;
    box[0] = Math.min(box[0], lat);
    box[1] = Math.max(box[1], lat);
    box[2] = Math.min(box[2], lng);
    box[3] = Math.max(box[3], lng);
  };
  walk(feature.geometry.coordinates);
  return box[1] >= SOUTH && box[0] <= NORTH && box[3] >= WEST && box[2] <= EAST;
};

const cut = (to, ...from) => {
  const all = from.flatMap((name) => read(name).features).filter((f) => f.geometry);
  const features = all.filter(near);
  const text = JSON.stringify({ type: 'FeatureCollection', features });
  writeFileSync(new URL(`../public/data/${to}`, import.meta.url), text);
  console.log(`${to}: ${features.length} de ${all.length}, ${Math.round(text.length / 1024)} KB`);
};

// Valparaíso de Goiás is missing from the national list (IBGE polygon)
cut('region-cities.json', 'brazil-cities.json', 'region-extra-cities.json');
cut('region-states.json', 'brazil-states.json');
