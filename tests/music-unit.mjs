import test from "node:test";
import assert from "node:assert/strict";
import {
  defaultPlaylist,
  hindiClassicsPlaylist,
  musicStation,
  stationPlaylistId,
} from "../app/music.ts";

test("Punjabi station preserves the owner-configured playlist and safe default", () => {
  assert.equal(stationPlaylistId("punjabi"), defaultPlaylist);
  assert.equal(
    stationPlaylistId(
      "punjabi",
      "https://open.spotify.com/playlist/0123456789abcdefghijKL",
    ),
    "0123456789abcdefghijKL",
  );
  assert.equal(
    stationPlaylistId(
      "punjabi",
      "https://evil.example/playlist/0123456789abcdefghijKL",
    ),
    defaultPlaylist,
  );
});

test("Hindi station uses a separate classic playlist regardless of Punjabi settings", () => {
  assert.equal(
    stationPlaylistId("hindi", "https://open.spotify.com/playlist/0123456789abcdefghijKL"),
    hindiClassicsPlaylist,
  );
  assert.notEqual(hindiClassicsPlaylist, defaultPlaylist);
  assert.equal(musicStation("hindi"), "hindi");
  assert.equal(musicStation("punjabi"), "punjabi");
  assert.equal(musicStation("unknown"), "punjabi");
});
