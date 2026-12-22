// Use the provider's official embed, never copied recordings.
export const defaultPlaylist = "37i9dQZF1DX5cZuAHLNjGz";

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
