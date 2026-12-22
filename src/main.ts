import './style.css';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('#app が見つかりません');

const PREFECTURES = ['北海道','青森県','岩手県','宮城県','秋田県','山形県','福島県','茨城県','栃木県','群馬県','埼玉県','千葉県','東京都','神奈川県','新潟県','富山県','石川県','福井県','山梨県','長野県','岐阜県','静岡県','愛知県','三重県','滋賀県','京都府','大阪府','兵庫県','奈良県','和歌山県','鳥取県','島根県','岡山県','広島県','山口県','徳島県','香川県','愛媛県','高知県','福岡県','佐賀県','長崎県','熊本県','大分県','宮崎県','鹿児島県','沖縄県'];
const FIELDS = ['気候変動','温室効果ガス・脱炭素','大気環境','河川・湖沼・海洋','水質','森林・緑地','生物多様性','自然公園・保護区域','土壌環境','廃棄物・資源循環','環境政策・補助金','企業環境情報','環境研究・イベント','環境活動・ボランティア'];
const PAGE_SIZE = 100;

// 2026-12-20に各公式ページで確認した分野ガイド。確認できた内容だけを書き、数値には対象年・時点を付ける。
interface FieldGuide { field: string; overview: string; confirmed: string; sourceName: string; sourceUrl: string }
const FIELD_GUIDES: FieldGuide[] = [
  { field: '気候変動', overview: '地球温暖化対策計画に基づく排出削減と、観測・科学的知見の充実を扱う分野です。', confirmed: '環境白書で、温室効果ガスを2013年度比で2030年度46％、2035年度60％、2040年度73％削減する目標と、2050年ネット・ゼロを目指す方針を確認。本サイトでは年平均気温・降水量などの気象統計（2024年）を掲載しています。', sourceName: '環境省 環境・循環型社会・生物多様性白書「地球温暖化対策」', sourceUrl: 'https://www.env.go.jp/policy/hakusyo/r08/html/hj26030101.html' },
  { field: '温室効果ガス・脱炭素', overview: '国全体の排出量・吸収量の算定と、事業者の排出量の算定・報告・公表を扱う分野です。', confirmed: '環境省が我が国の温室効果ガス排出量及び吸収量を毎年公表し、最新は2024年度分（2026年4月発表）であること、多量排出事業者には算定・国への報告が義務付けられ国が集計・公表する制度があることを確認。本サイトでは都道府県別算定排出量（2022年度）を掲載しています。', sourceName: '環境省「温室効果ガス排出量及び吸収量算定結果」', sourceUrl: 'https://www.env.go.jp/earth/ondanka/ghg-mrv/emissions/index.html' },
  { field: '大気環境', overview: '大気汚染防止法に基づく常時監視と、光化学オキシダント注意報等の発令状況を扱う分野です。', confirmed: '環境省の大気汚染物質広域監視システム（そらまめくん）が、地方公共団体の常時監視測定局の1時間ごとの速報値（PM2.5・二酸化窒素・光化学オキシダント等）を公開していることを確認。本サイトでは公害苦情件数・ばい煙発生施設数などの統計を掲載しています。健康影響は本サイトでは診断・断定しません。', sourceName: '環境省 大気汚染物質広域監視システム（そらまめくん）', sourceUrl: 'https://soramame.env.go.jp/preview/table/21201030/7day/PM25/-' },
  { field: '河川・湖沼・海洋', overview: '河川・湖沼・海域の水質調査と水環境の現況を扱う分野です。', confirmed: '国土交通省が全国109の一級水系で約1,000地点の水質調査（原則月1回）を実施し、観測データを水文水質データベースで公開していること、水質自動監視装置のリアルタイムデータ（水温・pH・DO等）も提供されていることを確認。本サイトでは主要湖沼面積などの統計を掲載しています。', sourceName: '国土交通省 川の防災情報「水質」', sourceUrl: 'https://city.river.go.jp/kawabou/reference/index11.html' },
  { field: '水質', overview: '公共用水域と地下水の水質測定結果、環境基準の達成状況を扱う分野です。', confirmed: '環境省の令和6年度測定結果で、健康項目27項目の環境基準達成率は99.1％、河川のBOD達成率は93.9％、湖沼のCOD達成率は50.8％と公表されていることを確認（2026年3月27日発表）。本サイトでは水質汚濁防止法上の特定事業場数などの統計を掲載しています。', sourceName: '環境省「令和6年度公共用水域水質測定結果及び地下水質測定結果について」', sourceUrl: 'https://www.env.go.jp/press/press_03588.html' },
  { field: '森林・緑地', overview: '森林面積・蓄積、人工林と天然林、水源涵養や炭素吸収などの多面的機能を扱う分野です。', confirmed: '林野庁の資料で、森林面積は2022年3月末現在2,502万haで国土面積の約3分の2、人工林は約4割の1,009万ha、森林蓄積は約56億m³とされていることを確認。本サイトでは都道府県別森林面積・森林面積割合（2019年）を掲載しています。', sourceName: '林野庁 森林・林業白書「森林の適正な整備・保全の推進」', sourceUrl: 'https://www.rinya.maff.go.jp/j/kikaku/hakusyo/r5hakusyo_h/all/chap1_1_1.html' },
  { field: '生物多様性', overview: '生態系・種・遺伝子の多様性の保全と、自然を回復軌道に乗せる取組を扱う分野です。', confirmed: '生物多様性国家戦略2023-2030が、2030年のネイチャーポジティブ（自然再興）実現を目指し、陸域・海域の30％以上を保護地域等で保全する30by30目標などを掲げていることを確認。希少種の詳細な生息地点は保護上の理由から本サイトでは公開しません。', sourceName: '環境省「生物多様性国家戦略2023-2030の概要」', sourceUrl: 'https://www.env.go.jp/content/000124382.pdf' },
  { field: '自然公園・保護区域', overview: '自然公園法に基づく国立公園・国定公園・都道府県立自然公園と保護地域を扱う分野です。', confirmed: '環境省の公式一覧で国立公園は全国35か所（2024年に日高山脈襟裳十勝国立公園が35番目として指定）、国土の約6.5％を占めるとされていることを確認。本サイトでは都道府県別自然公園面積（2025年）と、OpenStreetMap登録分の保護地域一覧を掲載しています。', sourceName: '環境省「国立公園一覧」', sourceUrl: 'https://www.env.go.jp/nature/nationalparks/list/' },
  { field: '土壌環境', overview: '土壌・地下水汚染の調査・対策と、土壌環境基準・地下水環境基準を扱う分野です。', confirmed: '環境省の指針運用基準が、土壌環境基準と地下水環境基準に基づく調査・対策の進め方（資料等調査から詳細調査、応急対策と恒久対策）を示していることを確認。個別地点の汚染の有無は本サイトでは断定せず、都道府県等の公式発表で確認してください。', sourceName: '環境省「土壌・地下水汚染に係る調査・対策指針運用基準」', sourceUrl: 'https://www.env.go.jp/hourei/06/000019.html' },
  { field: '廃棄物・資源循環', overview: '一般廃棄物・産業廃棄物の排出・処理・資源化と循環型社会の形成を扱う分野です。', confirmed: '環境省の令和6年度調査で、ごみ総排出量は3,811万トン、1人1日当たり839グラム、リサイクル率は19.3％、最終処分量は306万トンと公表されていることを確認。本サイトでは都道府県別ごみ総排出量・リサイクル率など（2023年度）を掲載しています。', sourceName: '環境省「一般廃棄物の排出及び処理状況等（令和6年度）について」', sourceUrl: 'https://www.env.go.jp/recycle/waste_tech/ippan/r6/data/env_press.pdf' },
  { field: '環境政策・補助金', overview: '脱炭素・資源循環などを支援する国の補助事業と公募情報を扱う分野です。', confirmed: '環境省の二酸化炭素排出抑制対策事業費等補助金では事業ごとに執行団体が公募を行い、例えばプラスチック・金属資源の高度化設備導入事業は2026年12月15日から2027年2月15日まで公募し、導入費用の1/2を上限に補助すると公表されていることを確認。対象・補助率・期限は事業ごとに異なるため、申請前に公式の公募要領で確認してください。', sourceName: '環境省 報道発表「二酸化炭素排出抑制対策事業費等補助金の令和8年度4次公募」', sourceUrl: 'https://www.env.go.jp/press/press_05917.html' },
  { field: '企業環境情報', overview: '事業者の環境配慮の方針・計画・取組状況などを報告する環境報告書を扱う分野です。', confirmed: '環境配慮促進法により特定事業者（国立研究開発法人・独立行政法人・国立大学法人等）は環境報告書を毎年度作成・公表することが求められ、記載事項として方針・事業内容・計画・体制・取組状況など7項目が定められていることを確認。個別企業の数値は各社の報告書で確認してください。', sourceName: '環境省「もっと知りたい環境報告書」', sourceUrl: 'https://www.env.go.jp/policy/hairyo_law/post_160.html' },
  { field: '環境研究・イベント', overview: '環境分野の研究成果、共同研究、シンポジウムや施設公開などの催しを扱う分野です。', confirmed: '国立環境研究所が研究成果の報道発表と、地方公共団体環境研究機関との共同研究課題（2026年度分）を公式ページで公表していることを確認。イベントの日時・申込方法は変更される場合があるため、参加前に公式発表で確認してください。', sourceName: '国立環境研究所「2026年度 報道発表」', sourceUrl: 'https://www.nies.go.jp/pr/news-and-updates/press_fy2026.html' },
  { field: '環境活動・ボランティア', overview: '国立公園の保護管理への協力など、市民参加型の環境保全活動を扱う分野です。', confirmed: '環境省のパークボランティアは、国立公園で自然解説・美化清掃・利用施設の維持修理などに自発的に協力する登録制度で、地区ごとに活動計画に沿って活動し、募集時に研修を受けることが登録要件とされていることを確認。募集の有無・時期は地区ごとに異なるため、各国立公園管理事務所の公式案内で確認してください。', sourceName: '環境省 関東地方環境事務所「日光パークボランティア募集」', sourceUrl: 'https://kanto.env.go.jp/topics_00101.html' },
];

interface SourceMeta {
  source: string;
  sourceUrl: string;
  license: string;
  retrievedAt: string;
  note: string;
  appliedAt?: string;
  osmBaseAt?: string;
}
interface Indicator {
  code: string;
  name: string;
  field: string;
  valueType: string;
  unit: string;
  statName: string;
  definition: string;
  annotation: string;
  period: string;
  latestYear: number;
  national: [number, number] | null;
  values: Array<[number, number, Array<[number, number]>] | null>;
}
interface StatsData { meta: SourceMeta; prefectures: string[]; indicators: Indicator[] }
type StationRow = [string, string, string, string, string, string, string, number, number, number | null, string, number | null, number | null];
interface StationsData { meta: SourceMeta; columns: string[]; stations: StationRow[] }
type PlaceRow = [string, string, number, number, string, number, string, string, string];
interface PlacesData { meta: SourceMeta; columns: string[]; places: PlaceRow[] }
interface ProtectedArea { qid: string; name: string; category: string; prefectures: string; inception: string; areaKm2: number | null; lat: number | null; lon: number | null; website: string }
interface ProtectedData { meta: SourceMeta; areas: ProtectedArea[] }
interface CatalogDataset { title: string; organization: string; keywords: string[]; licenseId: string; metadataModified: string; resourceCount: number; resourceFormats: string[]; catalogUrl: string; notes: string }
interface CatalogData { meta: SourceMeta; datasets: CatalogDataset[] }
interface Bookmark { title: string; field: string; note: string }

const STATION_TYPES: Record<string, { label: string; elements: string }> = {
  '官': { label: '地上気象観測装置（気象官署等）', elements: '降水量・気温・風向風速・日照時間・湿度・気圧など（一部地点を除く）' },
  '四': { label: '四要素観測所', elements: '降水量・気温・風向風速・湿度（日照時間は推計値が提供される）' },
  '雨': { label: '雨量観測所', elements: '降水量のみ' },
};

const cache = new Map<string, Promise<unknown>>();
function loadData<T>(name: string): Promise<T> {
  if (!cache.has(name)) {
    cache.set(name, fetch(`./data/${name}`).then((res) => {
      if (!res.ok) throw new Error(`データの読み込みに失敗しました（${res.status}）`);
      return res.json() as Promise<unknown>;
    }));
  }
  return cache.get(name) as Promise<T>;
}
interface DataIndex { retrievedAt: string; stats: string[]; stations: string[]; places: string; catalog?: string[]; protected?: string }
const loadIndex = () => loadData<DataIndex>('index.json');
async function loadStats(): Promise<StatsData> {
  const index = await loadIndex();
  const chunks = await Promise.all(index.stats.map((name) => loadData<StatsData>(name)));
  const first = chunks[0];
  if (!first) throw new Error('環境統計データがありません');
  return { meta: first.meta, prefectures: first.prefectures, indicators: chunks.flatMap((c) => c.indicators) };
}
async function loadStations(): Promise<StationsData> {
  const index = await loadIndex();
  const chunks = await Promise.all(index.stations.map((name) => loadData<StationsData>(name)));
  const first = chunks[0];
  if (!first) throw new Error('観測所データがありません');
  return { meta: first.meta, columns: first.columns, stations: chunks.flatMap((c) => c.stations) };
}
async function loadPlaces(): Promise<PlacesData> {
  const index = await loadIndex();
  return loadData<PlacesData>(index.places);
}
async function loadProtected(): Promise<ProtectedData> {
  const index = await loadIndex();
  if (!index.protected) throw new Error('保護地域区分データがありません');
  return loadData<ProtectedData>(index.protected);
}
async function loadCatalog(): Promise<CatalogData> {
  const index = await loadIndex();
  const chunks = await Promise.all((index.catalog ?? []).map((name) => loadData<CatalogData>(name)));
  const first = chunks[0];
  if (!first) throw new Error('データカタログがありません');
  return { meta: first.meta, datasets: chunks.flatMap((c) => c.datasets) };
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function fmt(value: number | null | undefined): string {
  if (value === null || value === undefined) return '未公表';
  return value.toLocaleString('ja-JP', { maximumFractionDigits: 2 });
}

function externalLink(href: string, text: string, className = 'button secondary'): HTMLAnchorElement {
  const link = el('a', className, text);
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

app.innerHTML = `
  <header class="site-header">
    <div class="site-header-inner">
      <a class="site-logo" href="#/">JAPAN ECO INTELLIGENCE</a>
      <nav class="site-nav" aria-label="メインナビゲーション">
        <a href="#/">トップ</a>
        <a href="#/search">全国環境検索</a>
        <a href="#/stats">環境統計</a>
        <a href="#/stations">気象観測所</a>
        <a href="#/places">自然・保護地域</a>
        <a href="#/protected">保護地域区分</a>
        <a href="#/catalog">環境データカタログ</a>
        <a href="#/fields">環境分野</a>
        <a href="#/regions">地域別</a>
        <a href="#/map">全国環境マップ</a>
        <a href="#/compare">都道府県比較</a>
        <a href="#/ranking">指標ランキング</a>
        <a href="#/report">レポート作成</a>
        <a href="#/bookmarks">ブックマーク</a>
        <a href="#/sources">データソース</a>
        <a href="#/about">運用方針</a>
      </nav>
    </div>
  </header>
  <main id="page-root" class="site-main"></main>
  <footer class="site-footer">
    <p>JAPAN ECO INTELLIGENCE — 全国環境・気候変動・自然資源情報ネットワーク</p>
    <p>開発・運用は完全無料です。実測値・算定値・推計値を区別し、出典・取得日・対象期間・利用条件を表示します。予測値は掲載していません。</p>
    <p>出典：統計ダッシュボード（総務省統計局）のデータを加工して作成／気象庁ホームページ「地域気象観測所一覧」を加工して作成／© OpenStreetMap contributors（ODbL 1.0）／Wikidata（CC0）／e-Govデータポータル（data.go.jp）のメタデータを加工して作成</p>
  </footer>`;
const rootElement = app.querySelector<HTMLElement>('#page-root');
if (!rootElement) throw new Error('#page-root が見つかりません');
const root: HTMLElement = rootElement;

function notice(): HTMLElement {
  return el('p', 'lead', '公開環境データを中心に扱います。希少種の詳細な生息地点は保護上の理由から一般公開せず、健康への影響をAIが独自に診断・断定しません。未取得・未公表の項目は数値を補わず、そのまま表示します。');
}

function loading(page: HTMLElement): void {
  page.append(el('p', 'meta', '実データを読み込んでいます…'));
  root.replaceChildren(page);
}

function loadError(page: HTMLElement, error: unknown): void {
  page.append(el('p', 'notice card', `実データの読み込みに失敗しました。時間をおいて再読み込みしてください。（${error instanceof Error ? error.message : '不明なエラー'}）`));
  root.replaceChildren(page);
}

function sourceLine(meta: SourceMeta, extra = ''): HTMLElement {
  const p = el('p', 'meta');
  p.append(
    document.createTextNode(`出典：${meta.source}（取得日：${meta.retrievedAt}${extra}／利用条件：${meta.license}） `),
    externalLink(meta.sourceUrl, '公式ページ', 'inline-link'),
  );
  return p;
}

function statCard(value: string, label: string): HTMLElement {
  const card = el('article', 'card stat-card');
  card.append(el('p', 'stat-value', value), el('p', 'stat-label', label));
  return card;
}

function tableWrap(headers: string[]): { wrap: HTMLElement; tbody: HTMLElement } {
  const wrap = el('div', 'table-wrap');
  const table = el('table', 'data-table');
  const thead = el('thead');
  const headRow = el('tr');
  for (const header of headers) headRow.append(el('th', '', header));
  thead.append(headRow);
  const tbody = el('tbody');
  table.append(thead, tbody);
  wrap.append(table);
  return { wrap, tbody };
}

function sparkline(history: Array<[number, number]>): HTMLElement {
  const box = el('div', 'spark');
  const values = history.map(([, v]) => v);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  for (const [year, value] of history) {
    const bar = el('span', 'spark-bar');
    bar.style.height = `${20 + ((value - min) / range) * 80}%`;
    bar.title = `${year}年：${fmt(value)}`;
    box.append(bar);
  }
  const label = el('span', 'spark-label', history.length ? `${history[0]?.[0]}→${history[history.length - 1]?.[0]}` : '');
  const wrap = el('div', 'spark-wrap');
  wrap.append(box, label);
  return wrap;
}

async function renderHome(): Promise<void> {
  const page = el('section', '');
  page.append(el('h1', '', '日本の環境を、データで理解し、未来につなぐ'), notice());
  loading(page);
  try {
    const [stats, stations, places, protectedAreas, catalog] = await Promise.all([loadStats(), loadStations(), loadPlaces(), loadProtected(), loadCatalog()]);
    const latestRecords = stats.indicators.reduce((sum, ind) => sum + ind.values.filter(Boolean).length, 0);
    const historyPoints = stats.indicators.reduce(
      (sum, ind) => sum + ind.values.reduce((s, v) => s + (v ? v[2].length : 0), 0), 0);
    const grid = el('div', 'card-grid');
    grid.append(
      statCard(`${stats.indicators.length}指標`, `都道府県別環境統計（最新値${latestRecords.toLocaleString('ja-JP')}件・推移${historyPoints.toLocaleString('ja-JP')}時点）`),
      statCard(`${stations.stations.length.toLocaleString('ja-JP')}地点`, `気象庁アメダス等の観測所（適用日：${stations.meta.appliedAt ?? '未確認'}）`),
      statCard(`${places.places.length.toLocaleString('ja-JP')}件`, '自然公園・保護地域・観測施設（OpenStreetMap登録分）'),
      statCard(`${protectedAreas.areas.length.toLocaleString('ja-JP')}件`, '国立公園・国定公園・ラムサール湿地等（Wikidata登録分）'),
      statCard(`${catalog.datasets.length.toLocaleString('ja-JP')}件`, '環境関連オープンデータのカタログ（data.go.jpメタデータ）'),
    );
    page.append(grid);

    page.append(el('h2', '', '全国の最新値（公的統計）'));
    const highlightNames = ['自然公園面積', '森林面積割合', 'ごみのリサイクル率', '温室効果ガス算定排出量（実数）', '公害苦情取扱件数', '汚水処理人口普及率'];
    const { wrap, tbody } = tableWrap(['指標', '分野', '種別', '対象年', '全国値', '出典統計']);
    for (const name of highlightNames) {
      const ind = stats.indicators.find((i) => i.name === name);
      if (!ind) continue;
      const row = el('tr');
      const nameCell = el('td');
      const link = el('a', 'inline-link', ind.name);
      link.href = `#/stats?indicator=${encodeURIComponent(ind.code)}`;
      nameCell.append(link);
      row.append(
        nameCell,
        el('td', '', ind.field),
        el('td', '', ind.valueType),
        el('td', '', ind.national ? `${ind.national[0]}${ind.period}` : '未公表'),
        el('td', 'num', ind.national ? `${fmt(ind.national[1])} ${ind.unit}` : '未公表'),
        el('td', '', ind.statName),
      );
      tbody.append(row);
    }
    page.append(wrap, sourceLine(stats.meta));

    const navGrid = el('div', 'card-grid');
    const cards: Array<[string, string, string]> = [
      ['環境統計を探す', `${stats.indicators.length}指標×47都道府県の最新値と推移を検索・絞り込み・並び替え`, '#/stats'],
      ['気象観測所を探す', '全国の観測所を都道府県・種類・名称で検索', '#/stations'],
      ['自然・保護地域を探す', '自然公園・保護地域・観測施設の一覧（登録分）', '#/places'],
      ['保護地域区分を探す', '国立公園・国定公園・ラムサール条約登録湿地・ユネスコエコパークの一覧（登録分）', '#/protected'],
      ['環境データカタログ', '大気・水質・廃棄物・生物多様性などの公式オープンデータへの案内', '#/catalog'],
      ['地域別プロファイル', '都道府県ごとの主要指標と観測所数', '#/regions'],
      ['全国環境マップ', '指標ごとの都道府県別最新値をタイルマップで表示', '#/map'],
      ['都道府県比較', '2つの都道府県の全指標を並べて比較・CSV保存', '#/compare'],
      ['指標ランキング', '指標ごとに全47都道府県を順位表示し、中央値・単純平均とCSV保存', '#/ranking'],
      ['地域環境レポート作成', '都道府県を選ぶと主要指標・順位・観測所・保護地域を出典付きテキストに自動集計し、コピー・保存・印刷', '#/report'],
      ['環境分野ガイド', '14分野の概要と公式情報で確認した内容・出典', '#/fields'],
      ['全国環境検索', '指標・観測所・保護地域を横断検索', '#/search'],
      ['データソース', '出典・取得日・利用条件・未取り込み項目', '#/sources'],
    ];
    for (const [title, text, href] of cards) {
      const card = el('article', 'card');
      const link = el('a', 'button secondary', '開く');
      link.href = href;
      card.append(el('h3', '', title), el('p', '', text), link);
      navGrid.append(card);
    }
    page.append(navGrid);
    root.replaceChildren(page);
  } catch (error) {
    loadError(page, error);
  }
}

interface StatRow {
  indicator: Indicator;
  prefecture: string;
  year: number;
  value: number;
  history: Array<[number, number]>;
}

async function renderStats(params: URLSearchParams): Promise<void> {
  const page = el('section', '');
  page.append(el('h1', '', '都道府県別 環境統計'), notice());
  loading(page);
  try {
    const stats = await loadStats();
    const fields = [...new Set(stats.indicators.map((i) => i.field))];

    const controls = el('div', 'controls');
    const keyword = el('input', 'input');
    keyword.placeholder = '指標名・分野・出典統計で検索（例：リサイクル、森林）';
    keyword.setAttribute('aria-label', '指標を検索');
    keyword.value = params.get('q') ?? '';
    const fieldSelect = el('select', 'input');
    fieldSelect.setAttribute('aria-label', '分野で絞り込み');
    fieldSelect.append(new Option('すべての分野', ''));
    for (const field of fields) fieldSelect.append(new Option(field, field));
    fieldSelect.value = params.get('field') ?? '';
    const indicatorSelect = el('select', 'input');
    indicatorSelect.setAttribute('aria-label', '指標で絞り込み');
    indicatorSelect.append(new Option('すべての指標', ''));
    for (const ind of stats.indicators) indicatorSelect.append(new Option(`${ind.name}（${ind.latestYear}${ind.period}）`, ind.code));
    indicatorSelect.value = params.get('indicator') ?? '';
    const prefSelect = el('select', 'input');
    prefSelect.setAttribute('aria-label', '都道府県で絞り込み');
    prefSelect.append(new Option('すべての都道府県', ''));
    for (const pref of PREFECTURES) prefSelect.append(new Option(pref, pref));
    prefSelect.value = params.get('pref') ?? '';
    const sortSelect = el('select', 'input');
    sortSelect.setAttribute('aria-label', '並び替え');
    sortSelect.append(
      new Option('指標順', 'indicator'),
      new Option('値の大きい順（指標ごと）', 'value-desc'),
      new Option('値の小さい順（指標ごと）', 'value-asc'),
      new Option('都道府県順', 'prefecture'),
    );
    controls.append(keyword, fieldSelect, indicatorSelect, prefSelect, sortSelect);

    const info = el('div', '');
    const count = el('p', 'meta');
    const { wrap, tbody } = tableWrap(['指標', '都道府県', '対象年', '最新値', '全国値', '推移（直近12時点）', '出典統計']);
    const more = el('button', 'button secondary', 'さらに表示');
    more.type = 'button';
    const csvButton = el('button', 'button secondary', '絞り込み結果をCSVで保存');
    csvButton.type = 'button';
    let shown = PAGE_SIZE;
    let currentRows: StatRow[] = [];

    const draw = () => {
      const q = keyword.value.trim();
      const selected = stats.indicators.find((i) => i.code === indicatorSelect.value);
      info.replaceChildren();
      if (selected) {
        const card = el('article', 'card notice');
        card.append(
          el('h3', '', `${selected.name}（${selected.field}／${selected.valueType}）`),
          el('p', '', selected.definition || '定義：公式メタ情報に定義文の記載なし（指標名・出典統計・単位・対象期間は本ページの表示どおり）'),
          el('p', 'meta', `単位：${selected.unit}／対象：${selected.period}／最新年：${selected.latestYear}${selected.period}／出典統計：${selected.statName}${selected.annotation ? `／注記：${selected.annotation}` : ''}`),
          el('p', 'meta', selected.national
            ? `全国値：${fmt(selected.national[1])} ${selected.unit}（${selected.national[0]}${selected.period}）`
            : '全国値：未公表（統計ダッシュボードに全国値の掲載なし）'),
        );
        info.append(card);
      }
      const rows: StatRow[] = [];
      for (const ind of stats.indicators) {
        if (fieldSelect.value && ind.field !== fieldSelect.value) continue;
        if (indicatorSelect.value && ind.code !== indicatorSelect.value) continue;
        if (q && !`${ind.name} ${ind.field} ${ind.statName}`.includes(q)) continue;
        ind.values.forEach((value, idx) => {
          if (!value) return;
          const prefecture = stats.prefectures[idx] ?? '';
          if (prefSelect.value && prefecture !== prefSelect.value) return;
          rows.push({ indicator: ind, prefecture, year: value[0], value: value[1], history: value[2] });
        });
      }
      if (sortSelect.value === 'value-desc' || sortSelect.value === 'value-asc') {
        const dir = sortSelect.value === 'value-desc' ? -1 : 1;
        rows.sort((a, b) => a.indicator.code.localeCompare(b.indicator.code) || dir * (a.value - b.value));
      } else if (sortSelect.value === 'prefecture') {
        rows.sort((a, b) => PREFECTURES.indexOf(a.prefecture) - PREFECTURES.indexOf(b.prefecture)
          || a.indicator.code.localeCompare(b.indicator.code));
      }
      currentRows = rows;
      csvButton.disabled = !rows.length;
      count.textContent = `該当 ${rows.length.toLocaleString('ja-JP')}件（${Math.min(shown, rows.length).toLocaleString('ja-JP')}件を表示）／指標により対象年が異なります。各行の対象年をご確認ください。`;
      tbody.replaceChildren();
      for (const rowData of rows.slice(0, shown)) {
        const ind = rowData.indicator;
        const row = el('tr');
        const nameCell = el('td');
        nameCell.append(el('strong', '', ind.name), el('div', 'meta', `${ind.field}／${ind.valueType}`));
        const historyCell = el('td');
        historyCell.append(sparkline(rowData.history));
        row.append(
          nameCell,
          el('td', '', rowData.prefecture),
          el('td', '', `${rowData.year}${ind.period}`),
          el('td', 'num', `${fmt(rowData.value)} ${ind.unit}`),
          el('td', 'num', ind.national ? `${fmt(ind.national[1])} ${ind.unit}（${ind.national[0]}${ind.period}）` : '未公表'),
          historyCell,
          el('td', '', ind.statName),
        );
        tbody.append(row);
      }
      if (!rows.length) {
        const row = el('tr');
        const cell = el('td', '', '該当する統計がありません。条件を変えてください。');
        cell.colSpan = 7;
        row.append(cell);
        tbody.append(row);
      }
      more.style.display = rows.length > shown ? '' : 'none';
    };
    for (const control of [keyword, fieldSelect, indicatorSelect, prefSelect, sortSelect]) {
      control.addEventListener('input', () => { shown = PAGE_SIZE; draw(); });
    }
    more.addEventListener('click', () => { shown += PAGE_SIZE; draw(); });
    csvButton.addEventListener('click', () => {
      const esc = (v: string | number) => `"${String(v).replaceAll('"', '""')}"`;
      const lines = [['指標', '分野', '種別', '都道府県', '対象年', '対象期間', '最新値', '単位', '全国値', '全国値対象年', '出典統計', '出典', '取得日', '利用条件'].map(esc).join(',')];
      for (const r of currentRows) {
        lines.push([r.indicator.name, r.indicator.field, r.indicator.valueType, r.prefecture, r.year, r.indicator.period, r.value, r.indicator.unit,
          r.indicator.national ? r.indicator.national[1] : '未公表', r.indicator.national ? r.indicator.national[0] : '',
          r.indicator.statName, stats.meta.source, stats.meta.retrievedAt, stats.meta.license].map(esc).join(','));
      }
      const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'japan-eco-intelligence-stats.csv';
      a.click();
      URL.revokeObjectURL(url);
    });
    draw();

    page.append(
      el('p', '', `統計ダッシュボード（総務省統計局）の公的統計から、環境に関わる${stats.indicators.length}指標の都道府県別最新値と直近の推移を掲載しています。気象指標は都道府県庁所在地等の気象台の観測値、温室効果ガスは算定値です。予測値は含みません。`),
      controls, info, count, csvButton, wrap, more, sourceLine(stats.meta),
      el('p', 'meta', 'このサービスは、統計ダッシュボードのAPI機能を使用していますが、サービスの内容は国によって保証されたものではありません。'),
    );
    root.replaceChildren(page);
  } catch (error) {
    loadError(page, error);
  }
}

async function renderStations(params: URLSearchParams): Promise<void> {
  const page = el('section', '');
  page.append(el('h1', '', '気象観測所一覧（アメダス等）'), notice());
  loading(page);
  try {
    const data = await loadStations();
    const legend = el('div', 'card-grid');
    for (const [key, info] of Object.entries(STATION_TYPES)) {
      const count = data.stations.filter((s) => s[5] === key).length;
      const card = el('article', 'card');
      card.append(el('h3', '', `種類「${key}」 ${info.label}`),
        el('p', '', info.elements), el('p', 'meta', `${count.toLocaleString('ja-JP')}地点`));
      legend.append(card);
    }

    const controls = el('div', 'controls');
    const keyword = el('input', 'input');
    keyword.placeholder = '観測所名・カナ・所在地・番号で検索';
    keyword.setAttribute('aria-label', '観測所を検索');
    keyword.value = params.get('q') ?? '';
    const prefSelect = el('select', 'input');
    prefSelect.setAttribute('aria-label', '都道府県で絞り込み');
    prefSelect.append(new Option('すべての都道府県', ''));
    for (const pref of PREFECTURES) prefSelect.append(new Option(pref, pref));
    prefSelect.value = params.get('pref') ?? '';
    const typeSelect = el('select', 'input');
    typeSelect.setAttribute('aria-label', '種類で絞り込み');
    typeSelect.append(new Option('すべての種類', ''));
    for (const [key, info] of Object.entries(STATION_TYPES)) typeSelect.append(new Option(`${key}：${info.label}`, key));
    controls.append(keyword, prefSelect, typeSelect);

    const count = el('p', 'meta');
    const { wrap, tbody } = tableWrap(['観測所', '都道府県・所在地', '種類・観測要素', '緯度・経度・標高', '観測開始', '地図']);
    const more = el('button', 'button secondary', 'さらに表示');
    more.type = 'button';
    let shown = PAGE_SIZE;
    // 現在地はブラウザ内での距離計算にだけ使い、送信・保存しない。
    let origin: { lat: number; lon: number } | null = null;
    const distanceKm = (lat: number, lon: number): number => {
      if (!origin) return Number.POSITIVE_INFINITY;
      const rad = Math.PI / 180;
      const dLat = (lat - origin.lat) * rad;
      const dLon = (lon - origin.lon) * rad;
      const a = Math.sin(dLat / 2) ** 2
        + Math.cos(origin.lat * rad) * Math.cos(lat * rad) * Math.sin(dLon / 2) ** 2;
      return 6371 * 2 * Math.asin(Math.sqrt(a));
    };
    const nearButton = el('button', 'button secondary', '現在地から近い順に並べる');
    nearButton.type = 'button';
    const nearStatus = el('p', 'meta', '現在地はこの端末のブラウザ内での距離計算にだけ使い、送信・保存しません。距離は観測所の緯度・経度との直線距離の概算です。');
    nearButton.addEventListener('click', () => {
      if (!navigator.geolocation) {
        nearStatus.textContent = 'このブラウザでは現在地を取得できません。都道府県・名称で検索してください。';
        return;
      }
      nearButton.disabled = true;
      nearStatus.textContent = '現在地を取得しています…';
      navigator.geolocation.getCurrentPosition(
        (position) => {
          origin = { lat: position.coords.latitude, lon: position.coords.longitude };
          shown = PAGE_SIZE;
          nearButton.disabled = false;
          nearButton.textContent = '現在地から近い順（取得済み）';
          nearStatus.textContent = '現在地から直線距離の近い順に表示しています。現在地は送信・保存していません。絞り込み条件はそのまま適用されます。';
          draw();
        },
        () => {
          nearButton.disabled = false;
          nearStatus.textContent = '現在地を取得できませんでした（許可されなかったか、取得に失敗しました）。都道府県・名称で検索してください。';
        },
        { timeout: 10000 },
      );
    });

    const draw = () => {
      const q = keyword.value.trim();
      const rows = data.stations.filter((s) => {
        if (prefSelect.value && s[3] !== prefSelect.value) return false;
        if (typeSelect.value && s[5] !== typeSelect.value) return false;
        if (q && !`${s[0]} ${s[1]} ${s[2]} ${s[3]} ${s[6]}`.includes(q)) return false;
        return true;
      });
      if (origin) rows.sort((a, b) => distanceKm(a[7], a[8]) - distanceKm(b[7], b[8]));
      count.textContent = `該当 ${rows.length.toLocaleString('ja-JP')}地点（${Math.min(shown, rows.length).toLocaleString('ja-JP')}地点を表示）${origin ? '／現在地から近い順' : ''}`;
      tbody.replaceChildren();
      for (const s of rows.slice(0, shown)) {
        const row = el('tr');
        const nameCell = el('td');
        nameCell.append(el('strong', '', s[1]),
          el('div', 'meta', `${s[2]}／番号 ${s[0]}${origin ? `／現在地から直線で約${fmt(Math.round(distanceKm(s[7], s[8]) * 10) / 10)} km` : ''}`));
        const typeInfo = STATION_TYPES[s[5]];
        const mapCell = el('td');
        mapCell.append(externalLink(`https://www.openstreetmap.org/?mlat=${s[7]}&mlon=${s[8]}#map=13/${s[7]}/${s[8]}`, '地図で見る', 'inline-link'));
        row.append(
          nameCell,
          el('td', '', `${s[3]}（${s[4]}） ${s[6]}`),
          el('td', '', typeInfo ? `${s[5]}：${typeInfo.elements}` : s[5]),
          el('td', '', `${s[7].toFixed(4)}, ${s[8].toFixed(4)}／標高 ${s[9] === null ? '未掲載' : `${fmt(s[9])} m`}`),
          el('td', '', s[10]),
          mapCell,
        );
        tbody.append(row);
      }
      if (!rows.length) {
        const row = el('tr');
        const cell = el('td', '', '該当する観測所がありません。');
        cell.colSpan = 6;
        row.append(cell);
        tbody.append(row);
      }
      more.style.display = rows.length > shown ? '' : 'none';
    };
    for (const control of [keyword, prefSelect, typeSelect]) {
      control.addEventListener('input', () => { shown = PAGE_SIZE; draw(); });
    }
    more.addEventListener('click', () => { shown += PAGE_SIZE; draw(); });
    draw();

    page.append(
      el('p', '', `気象庁「地域気象観測所一覧」（適用日：${data.meta.appliedAt ?? '未確認'}）の全${data.stations.length.toLocaleString('ja-JP')}地点です。観測値そのものではなく観測所の所在地・種類の一覧で、四要素観測所の日照時間は推計値が提供される点にご注意ください。観測開始年月日は公式一覧の元号表記のまま掲載しています。`),
      legend, controls, nearButton, nearStatus, count, wrap, more,
      sourceLine(data.meta, `／適用日：${data.meta.appliedAt ?? '未確認'}`),
      el('p', 'meta', data.meta.note),
    );
    root.replaceChildren(page);
  } catch (error) {
    loadError(page, error);
  }
}

async function renderPlaces(params: URLSearchParams): Promise<void> {
  const page = el('section', '');
  page.append(el('h1', '', '自然公園・保護地域・観測施設'), notice());
  loading(page);
  try {
    const data = await loadPlaces();
    const categories = [...new Set(data.places.map((p) => p[1]))];
    const controls = el('div', 'controls');
    const keyword = el('input', 'input');
    keyword.placeholder = '名称・運営者・保護区分で検索';
    keyword.setAttribute('aria-label', '名称で検索');
    keyword.value = params.get('q') ?? '';
    const categorySelect = el('select', 'input');
    categorySelect.setAttribute('aria-label', '区分で絞り込み');
    categorySelect.append(new Option('すべての区分', ''));
    for (const category of categories) {
      const count = data.places.filter((p) => p[1] === category).length;
      categorySelect.append(new Option(`${category}（${count}件）`, category));
    }
    controls.append(keyword, categorySelect);

    const count = el('p', 'meta');
    const { wrap, tbody } = tableWrap(['名称', '区分', '保護区分・運営者', '観測種別', '中心座標', '詳細']);
    const more = el('button', 'button secondary', 'さらに表示');
    more.type = 'button';
    let shown = PAGE_SIZE;

    const draw = () => {
      const q = keyword.value.trim();
      const rows = data.places.filter((p) => {
        if (categorySelect.value && p[1] !== categorySelect.value) return false;
        if (q && !`${p[0]} ${p[6]} ${p[7]} ${p[8]}`.includes(q)) return false;
        return true;
      });
      count.textContent = `該当 ${rows.length.toLocaleString('ja-JP')}件（${Math.min(shown, rows.length).toLocaleString('ja-JP')}件を表示）`;
      tbody.replaceChildren();
      for (const p of rows.slice(0, shown)) {
        const row = el('tr');
        const detail = el('td');
        detail.append(externalLink(`https://www.openstreetmap.org/${p[4]}/${p[5]}`, '地図・登録内容', 'inline-link'));
        row.append(
          el('td', '', p[0]),
          el('td', '', p[1]),
          el('td', '', [p[7], p[6]].filter(Boolean).join('／') || '未登録'),
          el('td', '', p[8] || '—'),
          el('td', '', `${p[2].toFixed(4)}, ${p[3].toFixed(4)}`),
          detail,
        );
        tbody.append(row);
      }
      if (!rows.length) {
        const row = el('tr');
        const cell = el('td', '', '該当する登録がありません。');
        cell.colSpan = 6;
        row.append(cell);
        tbody.append(row);
      }
      more.style.display = rows.length > shown ? '' : 'none';
    };
    for (const control of [keyword, categorySelect]) {
      control.addEventListener('input', () => { shown = PAGE_SIZE; draw(); });
    }
    more.addEventListener('click', () => { shown += PAGE_SIZE; draw(); });
    draw();

    page.append(
      el('p', 'notice card', 'この一覧はOpenStreetMapに登録されている分のみで、全国の自然公園・保護地域を網羅した公式一覧ではありません（例：国立公園の境界登録は一部のみ）。公式の面積・指定状況は「環境統計」の自然公園指標と環境省の公式ページでご確認ください。座標は区域の中心点です。'),
      controls, count, wrap, more,
      sourceLine(data.meta, `／OSMデータ時点：${data.meta.osmBaseAt ?? '未確認'}（UTC）`),
      el('p', 'meta', data.meta.note),
    );
    root.replaceChildren(page);
  } catch (error) {
    loadError(page, error);
  }
}

async function renderProtected(params: URLSearchParams): Promise<void> {
  const page = el('section', '');
  page.append(el('h1', '', '保護地域区分（国立公園・国定公園・ラムサール湿地等）'), notice());
  loading(page);
  try {
    const data = await loadProtected();
    const categories = [...new Set(data.areas.map((a) => a.category))];
    const controls = el('div', 'controls');
    const keyword = el('input', 'input');
    keyword.placeholder = '名称・都道府県で検索';
    keyword.setAttribute('aria-label', '名称で検索');
    keyword.value = params.get('q') ?? '';
    const categorySelect = el('select', 'input');
    categorySelect.setAttribute('aria-label', '区分で絞り込み');
    categorySelect.append(new Option('すべての区分', ''));
    for (const category of categories) {
      const count = data.areas.filter((a) => a.category === category).length;
      categorySelect.append(new Option(`${category}（${count}件）`, category));
    }
    const prefSelect = el('select', 'input');
    prefSelect.setAttribute('aria-label', '都道府県で絞り込み');
    prefSelect.append(new Option('すべての都道府県', ''));
    for (const pref of PREFECTURES) prefSelect.append(new Option(pref, pref));
    controls.append(keyword, categorySelect, prefSelect);

    const count = el('p', 'meta');
    const { wrap, tbody } = tableWrap(['名称', '区分', '都道府県', '指定日（登録値）', '面積（登録値）', '座標', '詳細']);
    const more = el('button', 'button secondary', 'さらに表示');
    more.type = 'button';
    let shown = PAGE_SIZE;
    const draw = () => {
      const q = keyword.value.trim();
      const rows = data.areas.filter((a) => {
        if (categorySelect.value && a.category !== categorySelect.value) return false;
        if (prefSelect.value && !a.prefectures.split('・').includes(prefSelect.value)) return false;
        if (q && !`${a.name} ${a.prefectures}`.includes(q)) return false;
        return true;
      });
      count.textContent = `該当 ${rows.length.toLocaleString('ja-JP')}件（${Math.min(shown, rows.length).toLocaleString('ja-JP')}件を表示）`;
      tbody.replaceChildren();
      for (const a of rows.slice(0, shown)) {
        const row = el('tr');
        const detail = el('td');
        detail.append(externalLink(`https://www.wikidata.org/wiki/${a.qid}`, '登録内容', 'inline-link'));
        if (a.website) detail.append(document.createTextNode('／'), externalLink(a.website, '公式サイト', 'inline-link'));
        row.append(
          el('td', '', a.name),
          el('td', '', a.category),
          el('td', '', a.prefectures || '未登録'),
          el('td', '', a.inception || '未登録'),
          el('td', 'num', a.areaKm2 === null ? '未登録' : `${fmt(a.areaKm2)} km²`),
          el('td', '', a.lat === null || a.lon === null ? '未登録' : `${a.lat.toFixed(4)}, ${a.lon.toFixed(4)}`),
          detail,
        );
        tbody.append(row);
      }
      if (!rows.length) {
        const row = el('tr');
        const cell = el('td', '', '該当する登録がありません。');
        cell.colSpan = 7;
        row.append(cell);
        tbody.append(row);
      }
      more.style.display = rows.length > shown ? '' : 'none';
    };
    for (const control of [keyword, categorySelect, prefSelect]) {
      control.addEventListener('input', () => { shown = PAGE_SIZE; draw(); });
    }
    more.addEventListener('click', () => { shown += PAGE_SIZE; draw(); });
    draw();
    page.append(
      el('p', 'notice card', 'Wikidataに登録されている分のみで、公式一覧ではありません。面積・指定日・都道府県は登録値で、公式発表と異なる場合があります。未登録の項目は補わず「未登録」と表示します。公式の指定状況は環境省の公式ページでご確認ください。'),
      controls, count, wrap, more,
      sourceLine(data.meta),
      el('p', 'meta', data.meta.note),
    );
    root.replaceChildren(page);
  } catch (error) {
    loadError(page, error);
  }
}

async function renderCatalog(params: URLSearchParams): Promise<void> {
  const page = el('section', '');
  page.append(el('h1', '', '環境データカタログ（公式オープンデータ案内）'), notice());
  loading(page);
  try {
    const data = await loadCatalog();
    const keywords = [...new Set(data.datasets.flatMap((d) => d.keywords))];
    const organizations = [...new Set(data.datasets.map((d) => d.organization).filter(Boolean))].sort();
    const controls = el('div', 'controls');
    const keyword = el('input', 'input');
    keyword.placeholder = 'データセット名・提供機関で検索';
    keyword.setAttribute('aria-label', 'データセット名で検索');
    keyword.value = params.get('q') ?? '';
    const keywordSelect = el('select', 'input');
    keywordSelect.setAttribute('aria-label', 'テーマで絞り込み');
    keywordSelect.append(new Option('すべてのテーマ', ''));
    for (const k of keywords) {
      const count = data.datasets.filter((d) => d.keywords.includes(k)).length;
      keywordSelect.append(new Option(`${k}（${count}件）`, k));
    }
    const orgSelect = el('select', 'input');
    orgSelect.setAttribute('aria-label', '提供機関で絞り込み');
    orgSelect.append(new Option('すべての提供機関', ''));
    for (const org of organizations) orgSelect.append(new Option(org, org));
    controls.append(keyword, keywordSelect, orgSelect);

    const count = el('p', 'meta');
    const list = el('div', 'card-grid');
    const more = el('button', 'button secondary', 'さらに表示');
    more.type = 'button';
    let shown = 50;
    const draw = () => {
      const q = keyword.value.trim();
      const rows = data.datasets.filter((d) => {
        if (keywordSelect.value && !d.keywords.includes(keywordSelect.value)) return false;
        if (orgSelect.value && d.organization !== orgSelect.value) return false;
        if (q && !`${d.title} ${d.organization}`.includes(q)) return false;
        return true;
      });
      count.textContent = `該当 ${rows.length.toLocaleString('ja-JP')}件（${Math.min(shown, rows.length).toLocaleString('ja-JP')}件を表示）`;
      list.replaceChildren();
      for (const d of rows.slice(0, shown)) {
        const card = el('article', 'card');
        card.append(
          el('h3', '', d.title),
          el('p', 'meta', `提供機関：${d.organization || '未登録'}／テーマ：${d.keywords.join('・')}／メタデータ更新日：${d.metadataModified || '未登録'}`),
          el('p', 'meta', `リソース：${d.resourceCount}件${d.resourceFormats.length ? `（${d.resourceFormats.join('・')}）` : ''}／ライセンス表示：${d.licenseId || 'ポータル上に表示なし（リンク先で要確認）'}`),
        );
        if (d.notes) card.append(el('p', '', d.notes));
        card.append(externalLink(d.catalogUrl, 'カタログで開く'));
        list.append(card);
      }
      if (!rows.length) list.append(el('p', '', '該当するデータセットがありません。'));
      more.style.display = rows.length > shown ? '' : 'none';
    };
    for (const control of [keyword, keywordSelect, orgSelect]) {
      control.addEventListener('input', () => { shown = 50; draw(); });
    }
    more.addEventListener('click', () => { shown += 50; draw(); });
    draw();
    page.append(
      el('p', 'notice card', 'e-Govデータポータル（data.go.jp）で、タイトルに「大気汚染」「水質」「温室効果ガス」「廃棄物」「生物多様性」「気候変動」を含むデータセットのメタデータ一覧です。データセット本体は取り込んでおらず、利用条件は提供機関ごとに異なるため、利用前にリンク先で必ず確認してください。'),
      controls, count, list, more,
      sourceLine(data.meta),
      el('p', 'meta', data.meta.note),
    );
    root.replaceChildren(page);
  } catch (error) {
    loadError(page, error);
  }
}

async function renderSearch(): Promise<void> {
  const page = el('section', '');
  page.append(el('h1', '', '全国環境情報検索'), notice());
  loading(page);
  try {
    const [stats, stations, places, protectedAreas, catalog] = await Promise.all([loadStats(), loadStations(), loadPlaces(), loadProtected(), loadCatalog()]);
    const search = el('input', 'input');
    search.placeholder = 'キーワードで横断検索（例：森林、リサイクル、札幌、湿原）';
    search.setAttribute('aria-label', 'キーワードで横断検索');
    const results = el('div', '');
    const draw = () => {
      const q = search.value.trim();
      results.replaceChildren();
      if (!q) {
        results.append(el('p', 'meta',
          `環境統計${stats.indicators.length}指標（都道府県別最新値${stats.indicators.reduce((s, i) => s + i.values.filter(Boolean).length, 0).toLocaleString('ja-JP')}件）・気象観測所${stations.stations.length.toLocaleString('ja-JP')}地点・自然/保護地域等${places.places.length.toLocaleString('ja-JP')}件・保護地域区分${protectedAreas.areas.length.toLocaleString('ja-JP')}件・環境データカタログ${catalog.datasets.length.toLocaleString('ja-JP')}件から検索できます。`));
        return;
      }
      const matchedIndicators = stats.indicators.filter((i) => `${i.name} ${i.field} ${i.statName}`.includes(q));
      const matchedStations = stations.stations.filter((s) => `${s[0]} ${s[1]} ${s[2]} ${s[3]} ${s[6]}`.includes(q));
      const matchedPlaces = places.places.filter((p) => `${p[0]} ${p[1]} ${p[6]} ${p[7]}`.includes(q));

      results.append(el('h2', '', `環境統計の指標（${matchedIndicators.length}件）`));
      if (!matchedIndicators.length) results.append(el('p', '', '該当なし'));
      for (const ind of matchedIndicators.slice(0, 20)) {
        const p = el('p', '');
        const link = el('a', 'inline-link', ind.name);
        link.href = `#/stats?indicator=${encodeURIComponent(ind.code)}`;
        p.append(link, document.createTextNode(`（${ind.field}／最新${ind.latestYear}${ind.period}／単位：${ind.unit}）`));
        results.append(p);
      }
      results.append(el('h2', '', `気象観測所（${matchedStations.length.toLocaleString('ja-JP')}地点）`));
      if (!matchedStations.length) results.append(el('p', '', '該当なし'));
      for (const s of matchedStations.slice(0, 20)) {
        const p = el('p', '');
        const link = el('a', 'inline-link', s[1]);
        link.href = `#/stations?q=${encodeURIComponent(s[1])}`;
        p.append(link, document.createTextNode(`（${s[3]} ${s[6]}／種類「${s[5]}」）`));
        results.append(p);
      }
      if (matchedStations.length > 20) {
        const p = el('p', '');
        const link = el('a', 'inline-link', '観測所一覧で全件を見る');
        link.href = `#/stations?q=${encodeURIComponent(q)}`;
        p.append(link);
        results.append(p);
      }
      results.append(el('h2', '', `自然・保護地域・観測施設（${matchedPlaces.length}件）`));
      if (!matchedPlaces.length) results.append(el('p', '', '該当なし'));
      for (const place of matchedPlaces.slice(0, 20)) {
        const p = el('p', '');
        const link = el('a', 'inline-link', place[0]);
        link.href = `#/places?q=${encodeURIComponent(place[0])}`;
        p.append(link, document.createTextNode(`（${place[1]}）`));
        results.append(p);
      }
      const matchedAreas = protectedAreas.areas.filter((a) => `${a.name} ${a.category} ${a.prefectures}`.includes(q));
      results.append(el('h2', '', `保護地域区分（${matchedAreas.length}件）`));
      if (!matchedAreas.length) results.append(el('p', '', '該当なし'));
      for (const area of matchedAreas.slice(0, 20)) {
        const p = el('p', '');
        const link = el('a', 'inline-link', area.name);
        link.href = `#/protected?q=${encodeURIComponent(area.name)}`;
        p.append(link, document.createTextNode(`（${area.category}${area.prefectures ? `／${area.prefectures}` : ''}）`));
        results.append(p);
      }
      const matchedDatasets = catalog.datasets.filter((d) => `${d.title} ${d.organization} ${d.keywords.join(' ')}`.includes(q));
      results.append(el('h2', '', `環境データカタログ（${matchedDatasets.length}件）`));
      if (!matchedDatasets.length) results.append(el('p', '', '該当なし'));
      for (const dataset of matchedDatasets.slice(0, 20)) {
        const p = el('p', '');
        const link = el('a', 'inline-link', dataset.title);
        link.href = `#/catalog?q=${encodeURIComponent(dataset.title)}`;
        p.append(link, document.createTextNode(`（${dataset.organization}）`));
        results.append(p);
      }
    };
    search.addEventListener('input', draw);
    draw();
    page.append(search, results);
    root.replaceChildren(page);
  } catch (error) {
    loadError(page, error);
  }
}

async function renderFields(): Promise<void> {
  const page = el('section', '');
  page.append(el('h1', '', '環境分野一覧'), notice());
  loading(page);
  try {
    const stats = await loadStats();
    const grid = el('div', 'card-grid');
    for (const field of [...new Set(stats.indicators.map((i) => i.field))]) {
      const indicators = stats.indicators.filter((i) => i.field === field);
      const card = el('article', 'card');
      card.append(el('h3', '', field), el('p', 'meta', `実データ指標 ${indicators.length}件`));
      for (const ind of indicators) {
        const p = el('p', '');
        const link = el('a', 'inline-link', ind.name);
        link.href = `#/stats?indicator=${encodeURIComponent(ind.code)}`;
        p.append(link, document.createTextNode(`（${ind.latestYear}${ind.period}）`));
        card.append(p);
      }
      grid.append(card);
    }
    page.append(grid, el('h2', '', '環境分野ガイド（公式情報で確認）'),
      el('p', '', '各分野の概要と、公式ページで確認した内容をまとめています。数値には対象年・時点を付け、確認できていない事項は書きません。'));
    const otherGrid = el('div', 'card-grid');
    for (const guide of FIELD_GUIDES) {
      const card = el('article', 'card');
      card.append(
        el('h3', '', guide.field),
        el('p', '', `概要：${guide.overview}`),
        el('p', '', `確認した内容：${guide.confirmed}`),
        el('p', 'meta', `出典：${guide.sourceName}／確認日：2026-12-20／確認状態：公式情報で確認`),
        externalLink(guide.sourceUrl, '公式ページを開く'),
      );
      otherGrid.append(card);
    }
    page.append(otherGrid, sourceLine(stats.meta));
    root.replaceChildren(page);
  } catch (error) {
    loadError(page, error);
  }
}

function loadBookmarks(): Bookmark[] {
  try {
    const parsed = JSON.parse(localStorage.getItem('japan-eco-intelligence:bookmarks') ?? '[]') as Bookmark[];
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

function renderBookmarks(): void {
  const page = el('section', '');
  page.append(el('h1', '', 'ブックマーク・環境課題メモ'), notice(),
    el('p', '', 'ブックマークはこのブラウザ内にのみ保存されます。投稿情報は未確認情報として扱い、管理者による確認を経て公開する設計です。危険な場所への立ち入りや個人への直接的な非難を促しません。'));
  const key = 'japan-eco-intelligence:bookmarks';
  let items = loadBookmarks();
  const card = el('div', 'card');
  const draw = () => {
    card.replaceChildren();
    if (!items.length) card.append(el('p', '', 'ブックマークはまだありません。'));
    for (const item of items) {
      const row = el('div', 'row task-row');
      const del = el('button', 'button secondary', '削除');
      del.type = 'button';
      del.addEventListener('click', () => {
        if (!window.confirm(`「${item.title}」を削除しますか？`)) return;
        items = items.filter((x) => x !== item);
        localStorage.setItem(key, JSON.stringify(items));
        draw();
      });
      row.append(el('span', '', `${item.title}／分野：${item.field}／メモ：${item.note || '未入力'}`), del);
      card.append(row);
    }
  };
  draw();
  const form = el('form', 'form');
  const title = el('input', 'input'); title.required = true; title.placeholder = '地域・活動・課題の名称';
  const field = el('select', 'input');
  for (const f of FIELDS) { const opt = el('option', '', f); opt.value = f; field.append(opt); }
  const note = el('input', 'input'); note.placeholder = 'メモ・出典URL';
  const add = el('button', 'button', '保存する'); add.type = 'submit';
  form.append(title, field, note, add);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    items.unshift({ title: title.value.trim(), field: field.value, note: note.value.trim() });
    localStorage.setItem(key, JSON.stringify(items));
    draw();
    form.reset();
  });
  page.append(card, form);
  root.replaceChildren(page);
}

async function renderRegions(): Promise<void> {
  const page = el('section', '');
  page.append(el('h1', '', '地域別環境プロファイル'), notice());
  loading(page);
  try {
    const [stats, stations] = await Promise.all([loadStats(), loadStations()]);
    const keyNames = ['森林面積割合', '自然公園面積割合', '年平均気温', '降水量（年間）', 'ごみのリサイクル率', '温室効果ガス算定排出量（実数）'];
    const keyIndicators = keyNames
      .map((name) => stats.indicators.find((i) => i.name === name))
      .filter((i): i is Indicator => Boolean(i));
    const search = el('input', 'input');
    search.placeholder = '都道府県名で検索';
    search.setAttribute('aria-label', '都道府県名で検索');
    const list = el('div', 'card-grid');
    const draw = () => {
      list.replaceChildren();
      PREFECTURES.forEach((pref, idx) => {
        if (!pref.includes(search.value.trim())) return;
        const card = el('article', 'card');
        card.append(el('h3', '', pref));
        for (const ind of keyIndicators) {
          const value = ind.values[idx];
          card.append(el('p', '', value
            ? `${ind.name}：${fmt(value[1])} ${ind.unit}（${value[0]}${ind.period}）`
            : `${ind.name}：未公表`));
        }
        const stationCount = stations.stations.filter((s) => s[3] === pref).length;
        card.append(el('p', '', `気象観測所：${stationCount}地点`));
        const statsLink = el('a', 'button secondary', 'この県の統計');
        statsLink.href = `#/stats?pref=${encodeURIComponent(pref)}`;
        const stationsLink = el('a', 'button secondary', '観測所一覧');
        stationsLink.href = `#/stations?pref=${encodeURIComponent(pref)}`;
        const detailLink = el('a', 'button', '詳細プロファイル');
        detailLink.href = `#/region?pref=${encodeURIComponent(pref)}`;
        const row = el('div', 'row');
        row.append(detailLink, statsLink, stationsLink);
        card.append(row);
        list.append(card);
      });
      if (!list.children.length) list.append(el('p', '', '該当する都道府県がありません。'));
    };
    search.addEventListener('input', draw);
    draw();
    page.append(
      el('p', '', '主要指標の最新値（指標ごとに対象年が異なります）と気象観測所数を都道府県ごとに表示します。年平均気温・降水量は都道府県庁所在地等の気象台の観測値です。'),
      search, list, sourceLine(stats.meta), sourceLine(stations.meta),
    );
    root.replaceChildren(page);
  } catch (error) {
    loadError(page, error);
  }
}


async function renderRegion(params: URLSearchParams): Promise<void> {
  const pref = params.get('pref') ?? '';
  const page = el('section', '');
  if (!PREFECTURES.includes(pref)) {
    page.append(el('h1', '', '地域別環境プロファイル'), notice(),
      el('p', '', '都道府県が指定されていないか、該当する都道府県がありません。地域別一覧から選んでください。'));
    const link = el('a', 'button secondary', '地域別一覧へ');
    link.href = '#/regions';
    page.append(link);
    root.replaceChildren(page);
    return;
  }
  const idx = PREFECTURES.indexOf(pref);
  page.append(el('h1', '', `${pref} 環境プロファイル`), notice());
  loading(page);
  try {
    const [stats, stations, protectedAreas] = await Promise.all([loadStats(), loadStations(), loadProtected()]);
    const prefStations = stations.stations.filter((s) => s[3] === pref);
    const prefAreas = protectedAreas.areas.filter((a) => a.prefectures.split('・').includes(pref));
    const withValues = stats.indicators.filter((ind) => ind.values[idx]).length;

    const navRow = el('div', 'row');
    const prev = PREFECTURES[idx - 1];
    const next = PREFECTURES[idx + 1];
    if (prev) { const a = el('a', 'button secondary', `← ${prev}`); a.href = `#/region?pref=${encodeURIComponent(prev)}`; navRow.append(a); }
    const listLink = el('a', 'button secondary', '地域別一覧'); listLink.href = '#/regions'; navRow.append(listLink);
    const reportLink = el('a', 'button secondary', 'この県のレポートを作成'); reportLink.href = `#/report?pref=${encodeURIComponent(pref)}`; navRow.append(reportLink);
    if (next) { const a = el('a', 'button secondary', `${next} →`); a.href = `#/region?pref=${encodeURIComponent(next)}`; navRow.append(a); }
    page.append(navRow);

    const grid = el('div', 'card-grid');
    grid.append(
      statCard(`${withValues} / ${stats.indicators.length}指標`, 'この都道府県の最新値が公表されている環境統計'),
      statCard(`${prefStations.length}地点`, `気象観測所（適用日：${stations.meta.appliedAt ?? '未確認'}）`),
      statCard(`${prefAreas.length}件`, '保護地域区分の登録（登録分のみ・公式一覧ではありません）'),
    );
    page.append(grid,
      el('p', 'meta', '順位は公表値の大きい順の位置で、環境の良し悪しを示すものではありません。指標ごとに対象年が異なります。「直近2時点の差」は推移データの最後の2時点の差で、時点の間隔は指標ごとに異なります。'));

    for (const field of [...new Set(stats.indicators.map((i) => i.field))]) {
      page.append(el('h2', '', field));
      const { wrap, tbody } = tableWrap(['指標', '対象年', '最新値', '全国値', '大きい順の順位', '直近2時点の差', '出典統計']);
      for (const ind of stats.indicators.filter((i) => i.field === field)) {
        const value = ind.values[idx];
        const row = el('tr');
        const nameCell = el('td');
        const link = el('a', 'inline-link', ind.name);
        link.href = `#/stats?indicator=${encodeURIComponent(ind.code)}`;
        nameCell.append(link, el('div', 'meta', ind.valueType));
        let rankText = '未公表';
        let diffText = '—';
        if (value) {
          const peers = ind.values.filter((v): v is [number, number, Array<[number, number]>] => Boolean(v));
          const rank = peers.filter((v) => v[1] > value[1]).length + 1;
          rankText = `${rank}位 / ${peers.length}都道府県`;
          const hist = value[2];
          if (hist.length >= 2) {
            const last = hist[hist.length - 1];
            const before = hist[hist.length - 2];
            if (last && before) {
              const diff = last[1] - before[1];
              diffText = `${diff > 0 ? '+' : ''}${fmt(diff)} ${ind.unit}（${before[0]}→${last[0]}）`;
            }
          }
        }
        row.append(
          nameCell,
          el('td', '', value ? `${value[0]}${ind.period}` : '未公表'),
          el('td', 'num', value ? `${fmt(value[1])} ${ind.unit}` : '未公表'),
          el('td', 'num', ind.national ? `${fmt(ind.national[1])} ${ind.unit}（${ind.national[0]}${ind.period}）` : '未公表'),
          el('td', '', rankText),
          el('td', 'num', diffText),
          el('td', '', ind.statName),
        );
        tbody.append(row);
      }
      page.append(wrap);
    }
    page.append(sourceLine(stats.meta));

    page.append(el('h2', '', '気象観測所'));
    const typeCounts = Object.entries(STATION_TYPES).map(([key, info]) =>
      `${key}（${info.label}）：${prefStations.filter((s) => s[5] === key).length}地点`).join('／');
    const stationsLink = el('a', 'button secondary', `${pref}の観測所一覧`);
    stationsLink.href = `#/stations?pref=${encodeURIComponent(pref)}`;
    page.append(el('p', '', typeCounts), stationsLink, sourceLine(stations.meta));

    page.append(el('h2', '', '保護地域区分（登録分）'));
    if (!prefAreas.length) {
      page.append(el('p', '', 'この都道府県に該当する登録はありません（公式一覧ではないため、実際の指定がないことを示すものではありません）。'));
    } else {
      const { wrap, tbody } = tableWrap(['名称', '区分', '指定日（登録値）', '面積（登録値）']);
      for (const area of prefAreas) {
        const row = el('tr');
        const nameCell = el('td');
        const link = el('a', 'inline-link', area.name);
        link.href = `#/protected?q=${encodeURIComponent(area.name)}`;
        nameCell.append(link);
        row.append(nameCell, el('td', '', area.category),
          el('td', '', area.inception || '未登録'),
          el('td', 'num', area.areaKm2 === null ? '未登録' : `${fmt(area.areaKm2)} km²`));
        tbody.append(row);
      }
      page.append(wrap);
    }
    page.append(sourceLine(protectedAreas.meta));
    root.replaceChildren(page);
  } catch (error) {
    loadError(page, error);
  }
}

async function renderSources(): Promise<void> {
  const page = el('section', '');
  page.append(el('h1', '', 'データソース・更新状況'), notice());
  loading(page);
  try {
    const [stats, stations, places, protectedAreas, catalog] = await Promise.all([loadStats(), loadStations(), loadPlaces(), loadProtected(), loadCatalog()]);
    const years = stats.indicators.map((i) => i.latestYear);
    const grid = el('div', 'card-grid');
    const cards: Array<{ title: string; body: string[]; url: string }> = [
      {
        title: '統計ダッシュボード（総務省統計局）— 取り込み済み',
        body: [
          `環境統計${stats.indicators.length}指標×47都道府県の最新値と直近12時点の推移。指標ごとの最新年は${Math.min(...years)}年〜${Math.max(...years)}年（年度を含む）。`,
          `取得日：${stats.meta.retrievedAt}／利用条件：${stats.meta.license}`,
          stats.meta.note,
          'このサービスは、統計ダッシュボードのAPI機能を使用していますが、サービスの内容は国によって保証されたものではありません。',
        ],
        url: stats.meta.sourceUrl,
      },
      {
        title: '気象庁「地域気象観測所一覧」— 取り込み済み',
        body: [
          `アメダス等の観測所${stations.stations.length.toLocaleString('ja-JP')}地点（所在地・種類・緯度経度・標高・観測開始年月日）。`,
          `適用日：${stations.meta.appliedAt ?? '未確認'}／取得日：${stations.meta.retrievedAt}／利用条件：${stations.meta.license}`,
          stations.meta.note,
        ],
        url: stations.meta.sourceUrl,
      },
      {
        title: 'OpenStreetMap — 取り込み済み（登録分のみ）',
        body: [
          `自然公園の境界・保護地域・自然保護区・観測施設${places.places.length.toLocaleString('ja-JP')}件。公式一覧ではなく、登録されている分のみです。`,
          `取得日：${places.meta.retrievedAt}／OSMデータ時点：${places.meta.osmBaseAt ?? '未確認'}（UTC）／利用条件：${places.meta.license}`,
          places.meta.note,
        ],
        url: places.meta.sourceUrl,
      },
      {
        title: '環境省 — 分野ガイドで公式情報を確認（2026-12-20）',
        body: [
          '気候変動・温室効果ガス・大気・水質・生物多様性・自然公園・廃棄物・補助金など14分野について、環境省等の公式ページで確認した内容と出典を「環境分野」ページに掲載しています。',
          '大気汚染・水質の観測地点一覧そのものの取り込みは行わず、公式システム（そらまめくん等）へのリンクで案内します。',
          '利用条件：環境省ホームページは公共データ利用規約（第1.0版）が適用されます（出典表示が必要）。',
        ],
        url: 'https://www.env.go.jp/',
      },
      {
        title: 'Wikidata — 保護地域区分を取り込み済み（登録分のみ）',
        body: [
          `国立公園・国定公園・ラムサール条約登録湿地・ユネスコエコパーク${protectedAreas.areas.length.toLocaleString('ja-JP')}件（名称・区分・都道府県・指定日・面積・座標）。公式一覧ではなく登録分のみです。`,
          `取得日：${protectedAreas.meta.retrievedAt}／利用条件：${protectedAreas.meta.license}`,
          protectedAreas.meta.note,
        ],
        url: protectedAreas.meta.sourceUrl,
      },
      {
        title: 'e-Govデータポータル（data.go.jp）— 環境データカタログを取り込み済み',
        body: [
          `大気汚染・水質・温室効果ガス・廃棄物・生物多様性・気候変動に関するデータセットのメタデータ${catalog.datasets.length.toLocaleString('ja-JP')}件。データセット本体は取り込んでいません。`,
          `取得日：${catalog.meta.retrievedAt}／利用条件：${catalog.meta.license}`,
          catalog.meta.note,
        ],
        url: catalog.meta.sourceUrl,
      },
    ];
    for (const item of cards) {
      const card = el('article', 'card');
      card.append(el('h3', '', item.title));
      for (const line of item.body) card.append(el('p', '', line));
      card.append(externalLink(item.url, '公式ページを開く'));
      grid.append(card);
    }
    page.append(
      el('p', '', '利用条件を確認できないデータは取得・公開しません。無断スクレイピングは行わず、公式API・公式公開ファイル・オープンデータのみを使います。'),
      grid,
    );
    root.replaceChildren(page);
  } catch (error) {
    loadError(page, error);
  }
}

// ---- 全国環境マップ・都道府県比較（2026-12-21追加） ----
// 公表済みの都道府県別最新値を表示するだけで、環境の良し悪しや安全性を判定しない。
const TILE_POS: Record<string, [number, number]> = {
  '北海道':[13,0],'青森県':[13,1],'岩手県':[13,2],'宮城県':[13,3],'秋田県':[12,2],'山形県':[12,3],'福島県':[13,4],
  '茨城県':[13,5],'栃木県':[12,5],'群馬県':[11,5],'埼玉県':[12,6],'千葉県':[13,6],'東京都':[12,7],'神奈川県':[12,8],
  '新潟県':[11,4],'富山県':[10,4],'石川県':[9,4],'福井県':[9,5],'山梨県':[11,6],'長野県':[10,5],'岐阜県':[10,6],
  '静岡県':[11,7],'愛知県':[10,7],'三重県':[10,8],'滋賀県':[9,6],'京都府':[8,6],'大阪府':[8,7],'兵庫県':[7,6],
  '奈良県':[9,7],'和歌山県':[8,8],'鳥取県':[6,6],'島根県':[5,6],'岡山県':[6,7],'広島県':[5,7],'山口県':[4,7],
  '徳島県':[7,9],'香川県':[7,8],'愛媛県':[6,8],'高知県':[6,9],'福岡県':[3,7],'佐賀県':[2,7],'長崎県':[2,8],
  '熊本県':[3,8],'大分県':[4,8],'宮崎県':[4,9],'鹿児島県':[3,9],'沖縄県':[2,10],
};
const MAP_COLORS = ['#dbeafe', '#93c5fd', '#3b82f6', '#1d4ed8', '#172554'];

async function renderMap(params: URLSearchParams): Promise<void> {
  const page = el('section', '');
  page.append(el('h1', '', '全国環境マップ'), notice());
  loading(page);
  try {
    const stats = await loadStats();
    const select = el('select', 'input');
    select.setAttribute('aria-label', 'マップに表示する指標');
    for (const ind of stats.indicators) {
      select.append(new Option(`${ind.name}（${ind.field}／${ind.latestYear}${ind.period}）`, ind.code));
    }
    const requested = params.get('indicator') ?? '';
    const fallback = stats.indicators.find((i) => i.name === '森林面積割合') ?? stats.indicators[0];
    select.value = stats.indicators.some((i) => i.code === requested) ? requested : (fallback?.code ?? '');
    const info = el('div', '');
    const mapBox = el('div', 'tile-map');
    const legend = el('div', 'row');
    const rankingBox = el('div', '');

    const draw = () => {
      const ind = stats.indicators.find((i) => i.code === select.value) ?? fallback;
      if (!ind) return;
      const entries = PREFECTURES.map((pref, idx) => ({ pref, value: ind.values[idx] ?? null }));
      const published = entries.filter((e) => e.value).map((e) => e.value?.[1] ?? 0).sort((a, b) => a - b);
      const quantile = (q: number) => published[Math.min(published.length - 1, Math.floor(q * published.length))] ?? 0;
      const breaks = [quantile(0.2), quantile(0.4), quantile(0.6), quantile(0.8)];
      const colorFor = (value: number) => MAP_COLORS[breaks.filter((b) => value > b).length] ?? '#dbeafe';

      info.replaceChildren(el('p', '',
        `${ind.name}（${ind.field}／${ind.valueType}）の都道府県別最新値を、公表値の分布で5段階に色分けしたタイルマップです。色の濃さは値の大きさだけを示し、環境の良し悪し・安全性・健康影響を示すものではありません。対象年は都道府県ごとに異なる場合があります。未公表は灰色です。タイルを押すとその都道府県の詳細プロファイルを開きます。`));
      mapBox.replaceChildren();
      for (const { pref, value } of entries) {
        const [x, y] = TILE_POS[pref] ?? [0, 0];
        const tile = el('a', 'tile');
        tile.href = `#/region?pref=${encodeURIComponent(pref)}`;
        tile.style.gridColumn = String(x + 1);
        tile.style.gridRow = String(y + 1);
        tile.style.background = value ? colorFor(value[1]) : '#e5e7eb';
        tile.style.color = value && breaks.filter((b) => value[1] > b).length >= 2 ? '#fff' : '#17202a';
        tile.title = value ? `${pref}：${fmt(value[1])} ${ind.unit}（${value[0]}${ind.period}）` : `${pref}：未公表`;
        tile.append(el('span', 'tile-name', pref.replace(/[都道府県]$/, '')),
          el('span', 'tile-value', value ? fmt(value[1]) : '未公表'));
        mapBox.append(tile);
      }
      legend.replaceChildren(el('span', 'meta', '小さい'));
      MAP_COLORS.forEach((color, i) => {
        const swatch = el('span', 'legend-swatch');
        swatch.style.background = color;
        const label = i === 0 ? `〜${fmt(breaks[0])}` : i === 4 ? `${fmt(breaks[3])}超` : `${fmt(breaks[i - 1])}超〜${fmt(breaks[i])}`;
        legend.append(swatch, el('span', 'meta', label));
      });
      const gray = el('span', 'legend-swatch');
      gray.style.background = '#e5e7eb';
      legend.append(gray, el('span', 'meta', `未公表（${entries.length - published.length}都道府県）／単位：${ind.unit}`));

      const ranked = entries.filter((e) => e.value)
        .sort((a, b) => (b.value?.[1] ?? 0) - (a.value?.[1] ?? 0));
      const { wrap, tbody } = tableWrap(['大きい順', '都道府県', '対象年', '最新値']);
      ranked.slice(0, 10).forEach((e, i) => {
        const row = el('tr');
        const cell = el('td');
        const link = el('a', 'inline-link', e.pref);
        link.href = `#/region?pref=${encodeURIComponent(e.pref)}`;
        cell.append(link);
        row.append(el('td', '', `${i + 1}位`), cell,
          el('td', '', e.value ? `${e.value[0]}${ind.period}` : '未公表'),
          el('td', 'num', e.value ? `${fmt(e.value[1])} ${ind.unit}` : '未公表'));
        tbody.append(row);
      });
      rankingBox.replaceChildren(el('h2', '', '大きい順 上位10都道府県'), wrap);
    };
    select.addEventListener('input', draw);
    draw();
    page.append(select, info, mapBox, legend, rankingBox, sourceLine(stats.meta));
    root.replaceChildren(page);
  } catch (error) {
    loadError(page, error);
  }
}

async function renderCompare(params: URLSearchParams): Promise<void> {
  const page = el('section', '');
  page.append(el('h1', '', '都道府県比較'), notice());
  loading(page);
  try {
    const [stats, stations, protectedAreas] = await Promise.all([loadStats(), loadStations(), loadProtected()]);
    const makeSelect = (label: string, fallback: string) => {
      const select = el('select', 'input');
      select.setAttribute('aria-label', label);
      for (const pref of PREFECTURES) select.append(new Option(pref, pref));
      select.value = PREFECTURES.includes(params.get(label) ?? '') ? (params.get(label) as string) : fallback;
      return select;
    };
    const selectA = makeSelect('a', '東京都');
    const selectB = makeSelect('b', '大阪府');
    const controls = el('div', 'controls');
    controls.append(selectA, selectB);
    const summary = el('div', 'card-grid');
    const tableBox = el('div', '');
    const csvButton = el('button', 'button secondary', '比較結果をCSVで保存');
    csvButton.type = 'button';
    let csvLines: string[] = [];

    const draw = () => {
      const a = selectA.value;
      const b = selectB.value;
      const idxA = PREFECTURES.indexOf(a);
      const idxB = PREFECTURES.indexOf(b);
      summary.replaceChildren();
      for (const [pref, idx] of [[a, idxA], [b, idxB]] as Array<[string, number]>) {
        const card = el('article', 'card');
        const link = el('a', 'button secondary', '詳細プロファイル');
        link.href = `#/region?pref=${encodeURIComponent(pref)}`;
        card.append(el('h3', '', pref),
          el('p', '', `最新値が公表されている指標：${stats.indicators.filter((ind) => ind.values[idx]).length} / ${stats.indicators.length}指標`),
          el('p', '', `気象観測所：${stations.stations.filter((s) => s[3] === pref).length}地点`),
          el('p', '', `保護地域区分の登録：${protectedAreas.areas.filter((x) => x.prefectures.split('・').includes(pref)).length}件（登録分のみ）`),
          link);
        summary.append(card);
      }
      const { wrap, tbody } = tableWrap(['指標', '分野・種別', a, b, '差（A−B）', '全国値']);
      const esc = (v: string | number) => `"${String(v).replaceAll('"', '""')}"`;
      csvLines = [['指標', '分野', '種別', '単位', `${a}対象年`, `${a}最新値`, `${b}対象年`, `${b}最新値`, '差（A-B）', '全国値', '出典統計', '出典', '取得日', '利用条件'].map(esc).join(',')];
      for (const ind of stats.indicators) {
        const va = ind.values[idxA] ?? null;
        const vb = ind.values[idxB] ?? null;
        const diff = va && vb ? va[1] - vb[1] : null;
        const row = el('tr');
        const nameCell = el('td');
        const link = el('a', 'inline-link', ind.name);
        link.href = `#/map?indicator=${encodeURIComponent(ind.code)}`;
        nameCell.append(link);
        row.append(nameCell,
          el('td', '', `${ind.field}／${ind.valueType}`),
          el('td', 'num', va ? `${fmt(va[1])} ${ind.unit}（${va[0]}${ind.period}）` : '未公表'),
          el('td', 'num', vb ? `${fmt(vb[1])} ${ind.unit}（${vb[0]}${ind.period}）` : '未公表'),
          el('td', 'num', diff === null ? '—' : `${diff > 0 ? '+' : ''}${fmt(diff)} ${ind.unit}`),
          el('td', 'num', ind.national ? `${fmt(ind.national[1])} ${ind.unit}（${ind.national[0]}${ind.period}）` : '未公表'));
        tbody.append(row);
        csvLines.push([ind.name, ind.field, ind.valueType, ind.unit,
          va ? va[0] : '未公表', va ? va[1] : '未公表', vb ? vb[0] : '未公表', vb ? vb[1] : '未公表',
          diff === null ? '' : diff, ind.national ? ind.national[1] : '未公表',
          ind.statName, stats.meta.source, stats.meta.retrievedAt, stats.meta.license].map(esc).join(','));
      }
      tableBox.replaceChildren(wrap);
    };
    selectA.addEventListener('input', draw);
    selectB.addEventListener('input', draw);
    csvButton.addEventListener('click', () => {
      const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'japan-eco-intelligence-compare.csv';
      link.click();
      URL.revokeObjectURL(url);
    });
    draw();
    page.append(
      el('p', '', '2つの都道府県の環境統計の最新値を並べて比較します。指標ごとに対象年が異なる場合があり、差は対象年がそろっていない場合も含む単純な差です。値の大小は環境の良し悪しを示すものではありません。'),
      controls, summary, csvButton, tableBox, sourceLine(stats.meta), sourceLine(stations.meta), sourceLine(protectedAreas.meta),
    );
    root.replaceChildren(page);
  } catch (error) {
    loadError(page, error);
  }
}

// ---- 指標ランキング（2026-12-22追加） ----
// 公表値の順位・中央値・単純平均を表示するだけで、環境の良し悪しを判定しない。
async function renderRanking(params: URLSearchParams): Promise<void> {
  const page = el('section', '');
  page.append(el('h1', '', '指標ランキング（全47都道府県）'), notice());
  loading(page);
  try {
    const stats = await loadStats();
    const controls = el('div', 'controls');
    const select = el('select', 'input');
    select.setAttribute('aria-label', 'ランキングを表示する指標');
    for (const ind of stats.indicators) {
      select.append(new Option(`${ind.name}（${ind.field}／${ind.latestYear}${ind.period}）`, ind.code));
    }
    const requested = params.get('indicator') ?? '';
    const fallback = stats.indicators.find((i) => i.name === '森林面積割合') ?? stats.indicators[0];
    select.value = stats.indicators.some((i) => i.code === requested) ? requested : (fallback?.code ?? '');
    const orderSelect = el('select', 'input');
    orderSelect.setAttribute('aria-label', '並び順');
    orderSelect.append(new Option('大きい順', 'desc'), new Option('小さい順', 'asc'));
    orderSelect.value = params.get('order') === 'asc' ? 'asc' : 'desc';
    controls.append(select, orderSelect);
    const summary = el('div', 'card-grid');
    const tableBox = el('div', '');
    const csvButton = el('button', 'button secondary', 'ランキングをCSVで保存');
    csvButton.type = 'button';
    let csvLines: string[] = [];
    let csvName = 'japan-eco-intelligence-ranking.csv';

    const draw = () => {
      const ind = stats.indicators.find((i) => i.code === select.value) ?? fallback;
      if (!ind) return;
      const entries = PREFECTURES.map((pref, idx) => ({ pref, value: ind.values[idx] ?? null }));
      const published = entries.filter((e) => e.value);
      const sortedValues = published.map((e) => e.value?.[1] ?? 0).sort((a, b) => a - b);
      const mid = Math.floor(sortedValues.length / 2);
      const median = sortedValues.length % 2
        ? (sortedValues[mid] ?? null)
        : (sortedValues.length ? ((sortedValues[mid - 1] ?? 0) + (sortedValues[mid] ?? 0)) / 2 : null);
      const mean = sortedValues.length
        ? sortedValues.reduce((sum, v) => sum + v, 0) / sortedValues.length : null;
      summary.replaceChildren(
        statCard(ind.national ? `${fmt(ind.national[1])} ${ind.unit}` : '未公表',
          `全国値${ind.national ? `（${ind.national[0]}${ind.period}）` : ''}`),
        statCard(median === null ? '未公表' : `${fmt(median)} ${ind.unit}`,
          `都道府県値の中央値（公表${published.length}都道府県）`),
        statCard(mean === null ? '未公表' : `${fmt(mean)} ${ind.unit}`,
          '都道府県値の単純平均（人口・面積で加重しない参考値）'),
        statCard(`${published.length} / 47都道府県`, '最新値が公表されている都道府県'),
      );
      const dir = orderSelect.value === 'asc' ? 1 : -1;
      const ranked = [...published].sort((a, b) => dir * ((a.value?.[1] ?? 0) - (b.value?.[1] ?? 0)));
      const unpublished = entries.filter((e) => !e.value);
      const { wrap, tbody } = tableWrap(['順位', '都道府県', '対象年', '最新値', '直近2時点の差', '推移（直近12時点）']);
      const esc = (v: string | number) => `"${String(v).replaceAll('"', '""')}"`;
      csvLines = [['順位', '並び順', '指標', '分野', '種別', '都道府県', '対象年', '対象期間', '最新値', '単位', '直近2時点の差', '全国値', '中央値', '単純平均', '出典統計', '出典', '取得日', '利用条件'].map(esc).join(',')];
      csvName = `japan-eco-intelligence-ranking-${ind.code}.csv`;
      let lastValue: number | null = null;
      let lastRank = 0;
      ranked.forEach((entry, i) => {
        const value = entry.value;
        if (!value) return;
        const rank = value[1] === lastValue ? lastRank : i + 1;
        lastValue = value[1];
        lastRank = rank;
        const hist = value[2];
        let diff: number | null = null;
        let diffText = '—';
        if (hist.length >= 2) {
          const last = hist[hist.length - 1];
          const before = hist[hist.length - 2];
          if (last && before) {
            diff = last[1] - before[1];
            diffText = `${diff > 0 ? '+' : ''}${fmt(diff)} ${ind.unit}（${before[0]}→${last[0]}）`;
          }
        }
        const row = el('tr');
        const cell = el('td');
        const link = el('a', 'inline-link', entry.pref);
        link.href = `#/region?pref=${encodeURIComponent(entry.pref)}`;
        cell.append(link);
        const historyCell = el('td');
        historyCell.append(sparkline(hist));
        row.append(el('td', '', `${rank}位`), cell,
          el('td', '', `${value[0]}${ind.period}`),
          el('td', 'num', `${fmt(value[1])} ${ind.unit}`),
          el('td', 'num', diffText), historyCell);
        tbody.append(row);
        csvLines.push([rank, orderSelect.value === 'asc' ? '小さい順' : '大きい順', ind.name, ind.field, ind.valueType,
          entry.pref, value[0], ind.period, value[1], ind.unit, diff === null ? '' : diff,
          ind.national ? ind.national[1] : '未公表', median === null ? '未公表' : median,
          mean === null ? '未公表' : mean, ind.statName, stats.meta.source, stats.meta.retrievedAt, stats.meta.license].map(esc).join(','));
      });
      for (const entry of unpublished) {
        const row = el('tr');
        const cell = el('td');
        const link = el('a', 'inline-link', entry.pref);
        link.href = `#/region?pref=${encodeURIComponent(entry.pref)}`;
        cell.append(link);
        row.append(el('td', '', '未公表'), cell, el('td', '', '未公表'),
          el('td', 'num', '未公表'), el('td', 'num', '—'), el('td', '', '—'));
        tbody.append(row);
        csvLines.push(['未公表', orderSelect.value === 'asc' ? '小さい順' : '大きい順', ind.name, ind.field, ind.valueType,
          entry.pref, '未公表', ind.period, '未公表', ind.unit, '',
          ind.national ? ind.national[1] : '未公表', median === null ? '未公表' : median,
          mean === null ? '未公表' : mean, ind.statName, stats.meta.source, stats.meta.retrievedAt, stats.meta.license].map(esc).join(','));
      }
      tableBox.replaceChildren(wrap);
    };
    select.addEventListener('input', draw);
    orderSelect.addEventListener('input', draw);
    csvButton.addEventListener('click', () => {
      const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = csvName;
      link.click();
      URL.revokeObjectURL(url);
    });
    draw();
    const mapLink = el('a', 'button secondary', '全国環境マップで見る');
    mapLink.href = '#/map';
    page.append(
      el('p', '', '指標ごとに全47都道府県の最新値を順位表示します。同値の都道府県は同じ順位です。順位は公表値の大小の位置だけで、環境の良し悪し・安全性・健康影響を示すものではありません。対象年は都道府県ごとに異なる場合があり、「直近2時点の差」は推移データの最後の2時点の差で、時点の間隔は指標ごとに異なります。中央値・単純平均は公表値からこのページで計算した参考値です。'),
      controls, summary, csvButton, mapLink, tableBox, sourceLine(stats.meta),
      el('p', 'meta', 'このサービスは、統計ダッシュボードのAPI機能を使用していますが、サービスの内容は国によって保証されたものではありません。'),
    );
    root.replaceChildren(page);
  } catch (error) {
    loadError(page, error);
  }
}


// ---- 地域環境レポート作成（2026-12-23追加） ----
// 公表済みデータの自動集計のみ。環境の良し悪し・汚染・健康影響・安全性は判定しない。
async function renderReport(params: URLSearchParams): Promise<void> {
  const page = el('section', '');
  page.append(el('h1', '', '地域環境レポート作成'), notice());
  loading(page);
  try {
    const [stats, stations, protectedAreas] = await Promise.all([loadStats(), loadStations(), loadProtected()]);
    const keyNames = ['森林面積割合', '自然公園面積割合', '年平均気温', '降水量（年間）',
      '温室効果ガス算定排出量（実数）', '１人１日当たりのごみ排出量', 'ごみのリサイクル率',
      '汚水処理人口普及率', '公害苦情受付件数（人口10万人当たり）', '1人当たり最終エネルギー消費量'];
    const keyIndicators = keyNames
      .map((name) => stats.indicators.find((i) => i.name === name))
      .filter((i): i is Indicator => Boolean(i));

    const controls = el('div', 'controls no-print');
    const prefSelect = el('select', 'input');
    prefSelect.setAttribute('aria-label', 'レポートを作成する都道府県');
    for (const pref of PREFECTURES) prefSelect.append(new Option(pref, pref));
    const requested = params.get('pref') ?? '';
    prefSelect.value = PREFECTURES.includes(requested) ? requested : '東京都';
    controls.append(prefSelect);

    const summary = el('div', 'card-grid');
    const tableBox = el('div', '');
    const textArea = el('textarea', 'input report-text');
    textArea.readOnly = true;
    textArea.setAttribute('aria-label', '作成されたレポート本文');
    const status = el('p', 'meta no-print');
    const copyButton = el('button', 'button secondary no-print', 'レポート本文をコピー');
    copyButton.type = 'button';
    const downloadButton = el('button', 'button secondary no-print', 'テキストファイルで保存');
    downloadButton.type = 'button';
    const printButton = el('button', 'button secondary no-print', '印刷する');
    printButton.type = 'button';
    const buttonRow = el('div', 'row no-print');
    buttonRow.append(copyButton, downloadButton, printButton);

    const medianOf = (values: number[]): number | null => {
      if (!values.length) return null;
      const sorted = [...values].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      return sorted.length % 2 ? (sorted[mid] ?? null)
        : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
    };

    const draw = () => {
      const pref = prefSelect.value;
      const idx = PREFECTURES.indexOf(pref);
      const prefStations = stations.stations.filter((s) => s[3] === pref);
      const prefAreas = protectedAreas.areas.filter((a) => a.prefectures.split('・').includes(pref));
      const withValues = stats.indicators.filter((ind) => ind.values[idx]).length;
      summary.replaceChildren(
        statCard(`${withValues} / ${stats.indicators.length}指標`, `${pref}の最新値が公表されている環境統計`),
        statCard(`${prefStations.length}地点`, `気象観測所（適用日：${stations.meta.appliedAt ?? '未確認'}）`),
        statCard(`${prefAreas.length}件`, '保護地域区分の登録（登録分のみ・公式一覧ではありません）'),
      );
      const { wrap, tbody } = tableWrap(['主要指標', '対象年', `${pref}の最新値`, '全国値', '都道府県中央値', '大きい順の順位', '直近2時点の差']);
      const lines: string[] = [
        `${pref} 環境レポート（JAPAN ECO INTELLIGENCE）`,
        '',
        `公表されている環境統計：${withValues} / ${stats.indicators.length}指標`,
        `気象観測所：${prefStations.length}地点（適用日：${stations.meta.appliedAt ?? '未確認'}）`,
        `保護地域区分の登録：${prefAreas.length}件（登録分のみで、公式一覧ではありません）`,
        '',
        '【主要指標】',
      ];
      for (const ind of keyIndicators) {
        const value = ind.values[idx];
        const peers = ind.values.filter((v): v is [number, number, Array<[number, number]>] => Boolean(v));
        const median = medianOf(peers.map((v) => v[1]));
        let rankText = '未公表';
        let diffText = '—';
        if (value) {
          const rank = peers.filter((v) => v[1] > value[1]).length + 1;
          rankText = `${rank}位 / ${peers.length}都道府県`;
          const hist = value[2];
          if (hist.length >= 2) {
            const last = hist[hist.length - 1];
            const before = hist[hist.length - 2];
            if (last && before) {
              const diff = last[1] - before[1];
              diffText = `${diff > 0 ? '+' : ''}${fmt(diff)} ${ind.unit}（${before[0]}→${last[0]}）`;
            }
          }
        }
        const row = el('tr');
        const nameCell = el('td');
        const link = el('a', 'inline-link', ind.name);
        link.href = `#/stats?indicator=${encodeURIComponent(ind.code)}`;
        nameCell.append(link, el('div', 'meta', `${ind.field}／${ind.valueType}／出典統計：${ind.statName}`));
        row.append(nameCell,
          el('td', '', value ? `${value[0]}${ind.period}` : '未公表'),
          el('td', 'num', value ? `${fmt(value[1])} ${ind.unit}` : '未公表'),
          el('td', 'num', ind.national ? `${fmt(ind.national[1])} ${ind.unit}（${ind.national[0]}${ind.period}）` : '未公表'),
          el('td', 'num', median === null ? '未公表' : `${fmt(median)} ${ind.unit}`),
          el('td', '', rankText),
          el('td', 'num', diffText));
        tbody.append(row);
        lines.push(`・${ind.name}（${ind.valueType}）：${value ? `${fmt(value[1])} ${ind.unit}（${value[0]}${ind.period}）` : '未公表'}`
          + `／全国値 ${ind.national ? `${fmt(ind.national[1])} ${ind.unit}（${ind.national[0]}${ind.period}）` : '未公表'}`
          + `／都道府県中央値 ${median === null ? '未公表' : `${fmt(median)} ${ind.unit}`}`
          + `／大きい順の順位 ${rankText}／直近2時点の差 ${diffText}／出典統計：${ind.statName}`);
      }
      tableBox.replaceChildren(wrap);
      const typeCounts = Object.entries(STATION_TYPES).map(([key, info]) =>
        `${key}（${info.label}）：${prefStations.filter((s) => s[5] === key).length}地点`).join('／');
      lines.push('', '【気象観測所】', typeCounts, '',
        '【保護地域区分（登録分）】',
        ...(prefAreas.length
          ? prefAreas.map((a) => `・${a.name}（${a.category}／指定日（登録値）：${a.inception || '未登録'}／面積（登録値）：${a.areaKm2 === null ? '未登録' : `${fmt(a.areaKm2)} km²`}）`)
          : ['該当する登録はありません（公式一覧ではないため、実際の指定がないことを示すものではありません）。']),
        '',
        '【出典・利用条件】',
        `環境統計：${stats.meta.source}（取得日：${stats.meta.retrievedAt}／利用条件：${stats.meta.license}）${stats.meta.sourceUrl}`,
        `気象観測所：${stations.meta.source}（取得日：${stations.meta.retrievedAt}／利用条件：${stations.meta.license}）${stations.meta.sourceUrl}`,
        `保護地域区分：${protectedAreas.meta.source}（取得日：${protectedAreas.meta.retrievedAt}／利用条件：${protectedAreas.meta.license}）${protectedAreas.meta.sourceUrl}`,
        'このサービスは、統計ダッシュボードのAPI機能を使用していますが、サービスの内容は国によって保証されたものではありません。',
        '',
        '【読み方・注意】',
        '本レポートは公表済みデータの自動集計です。指標ごとに対象年が異なります。順位は公表値の大きい順の位置だけで、環境の良し悪し・汚染の有無・健康影響・災害の安全性を示すものではありません。中央値は公表値からこのページで計算した参考値です。未公表の項目は数値を補っていません。予測値は含みません。希少種の詳細な生息地点は掲載していません。');
      textArea.value = lines.join('\n');
      status.textContent = `${pref}のレポートを作成しました。本文はこの端末のブラウザ内で作成され、送信・保存されません。`;
    };
    prefSelect.addEventListener('input', draw);
    copyButton.addEventListener('click', () => {
      const done = () => { status.textContent = 'レポート本文をコピーしました。'; };
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(textArea.value).then(done, () => {
          textArea.select();
          status.textContent = '自動コピーできませんでした。本文を選択したので、手動でコピーしてください。';
        });
      } else {
        textArea.select();
        status.textContent = '本文を選択したので、手動でコピーしてください。';
      }
    });
    downloadButton.addEventListener('click', () => {
      const blob = new Blob([textArea.value], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `japan-eco-intelligence-report-${prefSelect.value}.txt`;
      a.click();
      URL.revokeObjectURL(url);
    });
    printButton.addEventListener('click', () => window.print());
    draw();
    page.append(
      el('p', '', '都道府県を選ぶと、主要指標の最新値・全国値・都道府県中央値・順位・推移の差、気象観測所数、保護地域区分の登録を、出典・取得日・利用条件付きのテキストに自動集計します。作成はこの端末のブラウザ内だけで行われ、入力内容は送信・保存されません。'),
      controls, summary, tableBox,
      el('h2', '', 'レポート本文（コピー・保存・印刷用）'),
      textArea, buttonRow, status,
      sourceLine(stats.meta), sourceLine(stations.meta), sourceLine(protectedAreas.meta),
    );
    root.replaceChildren(page);
  } catch (error) {
    loadError(page, error);
  }
}

function renderAbout(): void {
  const page = el('section', '');
  page.append(el('h1', '', '運用方針'),
    el('p', 'lead', '開発・運用は完全無料です。有料API・従量課金・自動アップグレード・自動チャージ・クレジットカード登録が必要な構成は採用しません。無料枠を超えた場合は処理を停止・制限します。'),
    el('h2', '', '数値の種別'),
    el('p', '', '実測値（気象統計の観測値など）・算定値（温室効果ガス算定排出量）・公的統計値を区別して表示します。四要素観測所の日照時間は推計値が提供されるため、その旨を観測所一覧に明記しています。予測値は掲載していません。未公表・未取得の項目は数値を補わず「未公表」「未取得」と表示します。'),
    el('h2', '', 'AIの役割'),
    el('p', '', 'AIは検索・要約・分析の補助に限定します。汚染の有無を根拠なく断定せず、健康被害を診断せず、災害の安全性を保証しません。公式発表とAIの説明を明確に区別します。'),
    el('p', '', '災害時は自治体・気象庁などの公式情報を優先します。'));
  root.replaceChildren(page);
}

function route(): void {
  const hash = location.hash || '#/';
  const [path = '#/', query = ''] = hash.split('?');
  const params = new URLSearchParams(query);
  if (path.startsWith('#/search')) void renderSearch();
  else if (path.startsWith('#/stats')) void renderStats(params);
  else if (path.startsWith('#/stations')) void renderStations(params);
  else if (path.startsWith('#/places')) void renderPlaces(params);
  else if (path.startsWith('#/protected')) void renderProtected(params);
  else if (path.startsWith('#/catalog')) void renderCatalog(params);
  else if (path.startsWith('#/fields')) void renderFields();
  else if (path.startsWith('#/bookmarks')) renderBookmarks();
  else if (path === '#/region') void renderRegion(params);
  else if (path.startsWith('#/regions')) void renderRegions();
  else if (path.startsWith('#/map')) void renderMap(params);
  else if (path.startsWith('#/compare')) void renderCompare(params);
  else if (path.startsWith('#/ranking')) void renderRanking(params);
  else if (path.startsWith('#/report')) void renderReport(params);
  else if (path.startsWith('#/sources')) void renderSources();
  else if (path.startsWith('#/about')) renderAbout();
  else void renderHome();
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
route();
