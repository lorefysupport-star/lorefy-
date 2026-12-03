'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const covers = require('../tools/replace-mal-covers.cjs');

const art = id => `https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx${id}-abc.jpg`;

test('MyAnimeList covers are found by MyAnimeList or AniList id', () => {
  const mal = 'https://cdn.myanimelist.net/images/manga/1/1.jpg';
  assert.deepEqual(covers.candidates([
    { id: 'mal-manga-12-x', sourceCoverUrl: mal }, { id: 'anilist-30', sourceCoverUrl: mal },
    { id: 'md-1', malId: 5, sourceCoverUrl: mal }, { id: 'md-2', sourceCoverUrl: 'https://uploads.mangadex.org/covers/a/b.jpg', malId: 6 },
    { id: 'ol-1', sourceCoverUrl: mal }
  ]).map(c => [c.id, c.mal, c.anilist]), [['mal-manga-12-x', 12, 0], ['anilist-30', 0, 30], ['md-1', 5, 0]]);
});

test('only a real AniList cover of one matching entry replaces a MyAnimeList cover', () => {
  const replaced = covers.plan({
    candidates: [{ id: 'a', mal: 1, anilist: 0 }, { id: 'b', mal: 2, anilist: 0 }, { id: 'c', mal: 3, anilist: 0 }, { id: 'd', mal: 0, anilist: 40 }],
    media: [{ id: 10, idMal: 1, cover: art(10) }, { id: 20, idMal: 2, cover: 'https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/default.jpg' },
      { id: 30, idMal: 3, cover: art(30) }, { id: 31, idMal: 3, cover: art(31) }, { id: 40, idMal: null, cover: art(40) }]
  });
  assert.deepEqual(replaced.map(p => [p.id, p.anilist]), [['a', 10], ['d', 40]], 'a placeholder and a MyAnimeList id shared by two entries are skipped');
});
