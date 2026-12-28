export const trackPattern = /^[A-Za-z0-9]{22}$/;
export const invalidTrack = "Cole o link de uma faixa do Spotify, em vez de um álbum, artista ou playlist.";

export function spotifyTrackId(input: string): string | null {
  const match = /^https:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?(?:embed\/)?track\/([a-zA-Z0-9]{22})\/?(?:[?#][^\s]*)?$/.exec(input.trim());
  return match?.[1] ?? null;
}

export function spotifyTrackUrl(id: string) {
  return `https://open.spotify.com/track/${id}`;
}
