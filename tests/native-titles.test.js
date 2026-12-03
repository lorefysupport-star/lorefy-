'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const native = require('../tools/link-native-titles.cjs');

test('edition and volume markers are removed from native titles', () => {
  assert.deepEqual(native.base('愛蔵版 フルーツバスケット 4'), { title: 'フルーツバスケット', vol: 4 });
  assert.deepEqual(native.base('バガボンド(8)'), { title: 'バガボンド', vol: 8 });
  assert.deepEqual(native.base('魔探偵ロキ　６巻'), { title: '魔探偵ロキ', vol: 6 });
  assert.deepEqual(native.base('トーマの心臓'), { title: 'トーマの心臓', vol: 0 });
  assert.deepEqual(native.base('ゴルゴ13'), { title: 'ゴルゴ13', vol: 0 });
  assert.deepEqual(native.base('カ−ドキャプタ−さくら 11'), { title: 'カードキャプターさくら', vol: 11 });
});

test('a native-script edition is linked to one AniList manga series with a matching creator', () => {
  const candidate = (id, title, auth, type = 'مانجا') => Object.assign({ id, auth, type }, native.base(title));
  const series = (id, nativeTitle, extra) => Object.assign({ id, format: 'MANGA', country: 'JP', romaji: 'Romaji ' + id, english: 'English ' + id,
    native: nativeTitle, synonyms: [], staff: [['Natsuki Takaya', '高屋奈月']] }, extra);
  const links = native.plan({
    candidates: [candidate('a', 'フルーツバスケット 23', '高屋奈月'), candidate('b', 'らんま½ 26', ''), candidate('c', 'モンスター 1', 'Someone Else'),
      candidate('d', '涼宮ハルヒの憂鬱 2', ''), candidate('e', '스노우 드롭 12', 'Natsuki Takaya', 'كوميكس'), candidate('f', '同名 1', '')],
    searches: {
      'フルーツバスケット': [series(1, 'フルーツバスケット')],
      [native.base('らんま½').title]: [series(2, 'らんま1/2')],
      'モンスター': [series(3, 'モンスター')],
      '涼宮ハルヒの憂鬱': [series(4, '涼宮ハルヒの憂鬱', { format: 'NOVEL' })],
      '스노우 드롭': [series(5, '스노우 드롭', { country: 'KR', english: null })],
      '同名': [series(6, '同名'), series(7, '同名')]
    }
  });
  assert.deepEqual(links.map(l => [l.id, l.alt, l.to]), [
    ['a', ['English 1 23', 'Romaji 1 23'], 'مانجا'],
    ['b', ['English 2 26', 'Romaji 2 26'], 'مانجا'],
    ['e', ['Romaji 5 12'], 'مانهوا']
  ], 'a different creator, a light novel and two series with one title are not linked');
});
