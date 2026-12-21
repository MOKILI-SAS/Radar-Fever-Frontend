const demoSongs: Record<string, { oldTitle: string; title: string; artist: string }> = {
  'req-1': { oldTitle: 'Kinshasa Bounce (Afro Mix)', title: 'Lumières du Fleuve (Afro Mix)', artist: 'Nalo Kemba & DJ Kongo Pulse' },
  'req-2': { oldTitle: 'Gombe Nights', title: 'Rythmes de Gombe', artist: 'Lina Sombé · Remix' },
  'req-3': { oldTitle: 'Amapiano Moto', title: 'Piano des Rives', artist: 'Duo Sika & Maya Beya' }
};

export function refreshDemoSongs<T extends { id: string; title: string; artist: string }>(songs: T[]): T[] {
  return songs.map((song) => {
    const example = demoSongs[song.id];
    return example && song.title === example.oldTitle ? { ...song, title: example.title, artist: example.artist } : song;
  });
}
