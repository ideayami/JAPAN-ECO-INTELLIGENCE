import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
const index = JSON.parse(readFileSync(new URL('../public/data/index.json', import.meta.url), 'utf8'));
const readData = (name) => JSON.parse(readFileSync(new URL(`../public/data/${name}`, import.meta.url), 'utf8'));
const statsChunks = index.stats.map(readData);
const stats = { meta: statsChunks[0].meta, prefectures: statsChunks[0].prefectures, indicators: statsChunks.flatMap((c) => c.indicators) };
const stationsChunks = index.stations.map(readData);
const stations = { meta: stationsChunks[0].meta, stations: stationsChunks.flatMap((c) => c.stations) };
const places = readData(index.places);
const protectedAreas = readData(index.protected);
const catalog = { meta: readData(index.catalog[0]).meta, datasets: index.catalog.flatMap((name) => readData(name).datasets) };

test('実測・算定・推計と未公表の表示がある', () => {
  assert.match(main, /実測値/);
  assert.match(main, /算定値/);
  assert.match(main, /推計値/);
  assert.match(main, /未公表/);
  assert.match(main, /未取得/);
});

test('出典と利用条件の表示がある', () => {
  assert.match(main, /統計ダッシュボードのAPI機能を使用しています/);
  assert.match(main, /OpenStreetMap contributors/);
  assert.match(main, /ODbL/);
  assert.match(stats.meta.license, /PDL1\.0/);
  assert.match(stations.meta.license, /公共データ利用規約/);
  assert.match(places.meta.license, /ODbL/);
});

test('環境統計の実データが入っている', () => {
  assert.ok(stats.indicators.length >= 55, `指標数 ${stats.indicators.length}`);
  assert.equal(stats.prefectures.length, 47);
  let records = 0;
  for (const indicator of stats.indicators) {
    assert.equal(indicator.values.length, 47, indicator.name);
    assert.ok(indicator.unit, indicator.name);
    assert.ok(indicator.statName, indicator.name);
    assert.ok(indicator.latestYear >= 2019, `${indicator.name} ${indicator.latestYear}`);
    for (const value of indicator.values) {
      if (!value) continue;
      records += 1;
      assert.equal(typeof value[1], 'number', indicator.name);
      assert.ok(value[2].length >= 1, indicator.name);
    }
  }
  assert.ok(records >= 2500, `最新値レコード ${records}`);
});

test('気象観測所の実データが入っている', () => {
  assert.ok(stations.stations.length >= 1000, `観測所 ${stations.stations.length}`);
  const codes = new Set(stations.stations.map((s) => s[0]));
  assert.equal(codes.size, stations.stations.length);
  for (const station of stations.stations) {
    assert.ok(station[1], '観測所名');
    assert.ok(station[3].endsWith('都') || station[3].endsWith('道') || station[3].endsWith('府') || station[3].endsWith('県'), station[3]);
    assert.ok(station[7] > 20 && station[7] < 46, `緯度 ${station[7]}`);
    assert.ok(station[8] > 122 && station[8] < 154, `経度 ${station[8]}`);
  }
});

test('自然・保護地域の実データが入っている', () => {
  assert.ok(places.places.length >= 200, `件数 ${places.places.length}`);
  for (const place of places.places) {
    assert.ok(place[0], '名称');
    assert.ok(place[2] > 20 && place[2] < 46, `緯度 ${place[2]}`);
    assert.ok(place[3] > 122 && place[3] < 154, `経度 ${place[3]}`);
  }
});

test('公開サイトにGit情報がない', () => {
  assert.doesNotMatch(main, /github/i);
});

test('環境分野ガイド14件が公式情報で確認済み', () => {
  assert.equal((main.match(/確認状態：公式情報で確認/g) || []).length >= 1, true);
  assert.equal((main.match(/field: '/g) || []).length, 14);
  assert.doesNotMatch(main, /実データ：未取得/);
});

test('保護地域区分の実データが入っている', () => {
  assert.ok(protectedAreas.areas.length >= 100, `件数 ${protectedAreas.areas.length}`);
  assert.match(protectedAreas.meta.license, /CC0/);
  const categories = new Set(protectedAreas.areas.map((a) => a.category));
  assert.ok(categories.has('国立公園'));
  for (const area of protectedAreas.areas) {
    assert.ok(area.name, '名称');
    assert.ok(area.category, '区分');
    if (area.lat !== null) assert.ok(area.lat > 20 && area.lat < 46, `緯度 ${area.lat}`);
    if (area.lon !== null) assert.ok(area.lon > 122 && area.lon < 154, `経度 ${area.lon}`);
  }
  assert.match(main, /renderProtected/);
});

test('環境データカタログの実データが入っている', () => {
  assert.ok(catalog.datasets.length >= 200, `件数 ${catalog.datasets.length}`);
  assert.match(catalog.meta.license, /PDL1\.0/);
  for (const dataset of catalog.datasets) {
    assert.ok(dataset.title, 'タイトル');
    assert.match(dataset.catalogUrl, /^https:\/\/data\.e-gov\.go\.jp\//);
    assert.ok(dataset.keywords.length >= 1, dataset.title);
  }
  assert.match(main, /renderCatalog/);
});

test('地域詳細プロファイルとCSV保存がある', () => {
  assert.match(main, /renderRegion/);
  assert.match(main, /詳細プロファイル/);
  assert.match(main, /大きい順の順位/);
  assert.match(main, /環境の良し悪しを示すものではありません/);
  assert.match(main, /絞り込み結果をCSVで保存/);
  assert.match(main, /japan-eco-intelligence-stats\.csv/);
  assert.doesNotMatch(main, /36指標/);
});

test('全国環境マップと都道府県比較がある', () => {
  assert.match(main, /renderMap/);
  assert.match(main, /全国環境マップ/);
  assert.match(main, /環境の良し悪し・安全性・健康影響を示すものではありません/);
  assert.match(main, /renderCompare/);
  assert.match(main, /都道府県比較/);
  assert.match(main, /japan-eco-intelligence-compare\.csv/);
});

test('指標ランキングと観測所の近い順がある', () => {
  assert.match(main, /renderRanking/);
  assert.match(main, /指標ランキング（全47都道府県）/);
  assert.match(main, /都道府県値の中央値/);
  assert.match(main, /単純平均（人口・面積で加重しない参考値）/);
  assert.match(main, /japan-eco-intelligence-ranking-/);
  assert.match(main, /現在地から近い順に並べる/);
  assert.match(main, /送信・保存しません/);
  assert.match(main, /直線距離の概算/);
});

test('地域環境レポート作成がある', () => {
  assert.match(main, /renderReport/);
  assert.match(main, /地域環境レポート作成/);
  assert.match(main, /公表済みデータの自動集計/);
  assert.match(main, /環境の良し悪し・汚染の有無・健康影響・災害の安全性を示すものではありません/);
  assert.match(main, /japan-eco-intelligence-report-/);
  assert.match(main, /レポート本文をコピー/);
  assert.match(main, /送信・保存されません/);
});
