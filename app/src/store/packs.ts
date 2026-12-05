// SPDX-License-Identifier: GPL-3.0-or-later
// Fetching the data packs from the app's own files (ARCHITECTURE.md section 4).
import type { GameTextsPack, LoadedPacks, PackManifest, ProjectPack, ThuumPack, WikiPack } from '../types';
import { PACK_FILES, PACK_FORMAT } from '../types';

async function getJson<T>(file: string): Promise<T> {
  // Relative to the page, so it works from a sub-path and inside a wrapped program.
  const url = new URL(`packs/${file}`, document.baseURI);
  let res: Response;
  try {
    res = await fetch(url);
  } catch {
    throw new Error(`The app could not read one of its own data files (${file}).`);
  }
  if (!res.ok) throw new Error(`One of the app's data files is missing (${file}).`);
  return (await res.json()) as T;
}

export async function loadPacks(): Promise<LoadedPacks> {
  const manifest = await getJson<PackManifest>(PACK_FILES.manifest);
  if (manifest.format !== PACK_FORMAT) {
    throw new Error('The data files are of a kind this version of the app cannot read. Reload the app to update it.');
  }
  const hasGameTexts = manifest.packs.some((p) => p.id === 'game-texts' && p.present);
  const [project, thuum, wiki, gameTexts] = await Promise.all([
    getJson<ProjectPack>(PACK_FILES.project),
    getJson<ThuumPack>(PACK_FILES.thuum),
    getJson<WikiPack>(PACK_FILES.wiki),
    hasGameTexts ? getJson<GameTextsPack>(PACK_FILES['game-texts']) : Promise.resolve(null),
  ]);
  return { manifest, project, thuum, wiki, gameTexts };
}
