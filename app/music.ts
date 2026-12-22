// Use the provider's official embed, never copied recordings.
export const defaultPlaylist = "37i9dQZF1DX5cZuAHLNjGz";
// Public 70s and 80s Hindi classics: Kishore Kumar, Mohammed Rafi,
// Mukesh, Lata Mangeshkar and Asha Bhosle. A Spotify-hosted playlist,
// not recordings served by the website.
export const hindiClassicsPlaylist = "6an0hNyshVMWORG7qVNUbq";
export type MusicStation = "punjabi" | "hindi";
export const musicStationNames = {
  punjabi: "Punjabi",
  hindi: "Old Hindi classics",
} as const;

export function musicStation(value: unknown): MusicStation {
  return value === "hindi" ? "hindi" : "punjabi";
}

export function stationPlaylistId(
  value: MusicStation,
  punjabi?: string,
): string {
  return value === "hindi"
    ? hindiClassicsPlaylist
    : (spotifyPlaylistId(punjabi) ?? defaultPlaylist);
}

export function spotifyPlaylistId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value.trim());
    if (
      url.origin !== "https://open.spotify.com" ||
      url.username ||
      url.password
    )
      return null;
    return (
      url.pathname.match(/^\/playlist\/([a-zA-Z0-9]{22})\/?$/)?.[1] ?? null
    );
  } catch {
    return null;
  }
}
