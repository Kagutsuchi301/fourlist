import type { Playlist, Track } from '@/types';

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function parseM3U(content: string, name = 'Imported playlist'): Playlist {
  const lines = content.split(/\r?\n/).map((l) => l.trim());
  const tracks: Track[] = [];
  let pendingTitle: string | null = null;
  let pendingArtist: string | null = null;
  let pendingDuration = 0;

  for (const line of lines) {
    if (!line) continue;
    if (line.startsWith('#EXTINF:')) {
      // #EXTINF:duration,Artist - Title
      const meta = line.slice(8);
      const comma = meta.indexOf(',');
      if (comma !== -1) {
        const dur = parseInt(meta.slice(0, comma), 10);
        pendingDuration = Number.isFinite(dur) && dur > 0 ? dur : 0;
        const display = meta.slice(comma + 1).trim();
        const dash = display.indexOf(' - ');
        if (dash !== -1) {
          pendingArtist = display.slice(0, dash).trim();
          pendingTitle = display.slice(dash + 3).trim();
        } else {
          pendingTitle = display || null;
          pendingArtist = null;
        }
      }
      continue;
    }
    if (line.startsWith('#')) continue;
    // path/uri line
    const uri = line;
    const filename = uri.split('/').pop()?.split('?')[0] ?? uri;
    tracks.push({
      id: makeId(),
      uri,
      title: pendingTitle || filename.replace(/\.[^/.]+$/, '') || 'Unknown title',
      artist: pendingArtist || 'Unknown artist',
      duration: pendingDuration,
    });
    pendingTitle = null;
    pendingArtist = null;
    pendingDuration = 0;
  }

  return {
    id: makeId(),
    name,
    createdAt: Date.now(),
    trackUris: tracks.map((t) => t.uri),
    tracks,
    source: 'm3u',
  };
}
