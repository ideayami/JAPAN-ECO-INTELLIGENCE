import './style.css';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('#app が見つかりません');

const PREFECTURES = ['北海道','青森県','岩手県','宮城県','秋田県','山形県','福島県','茨城県','栃木県','群馬県','埼玉県','千葉県','東京都','神奈川県','新潟県','富山県','石川県','福井県','山梨県','長野県','岐阜県','静岡県','愛知県','三重県','滋賀県','京都府','大阪府','兵庫県','奈良県','和歌山県','鳥取県','島根県','岡山県','広島県','山口県','徳島県','香川県','愛媛県','高知県','福岡県','佐賀県','長崎県','熊本県','大分県','宮崎県','鹿児島県','沖縄県'];
const FIELDS = ['気候変動','温室効果ガス・脱炭素','大気環境','河川・湖沼・海洋','水質','森林・緑地','生物多様性','自然公園・保護区域','土壌環境','廃棄物・資源循環','環境政策・補助金','企業環境情報','環境研究・イベント','環境活動・ボランティア'];
const PAGE_SIZE = 100;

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
interface DataIndex { retrievedAt: string; stats: string[]; stations: string[]; places: string }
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
        <a href="#/regions">地域別</a>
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
    <p>出典：統計ダッシュボード（総務省統計局）のデータを加工して作成／気象庁ホームページ「地域気象観測所一覧」を加工して作成／© OpenStreetMap contributors（ODbL 1.0）</p>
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
    const [stats, stations, places] = await Promise.all([loadStats(), loadStations(), loadPlaces()]);
    const latestRecords = stats.indicators.reduce((sum, ind) => sum + ind.values.filter(Boolean).length, 0);
    const historyPoints = stats.indicators.reduce(
      (sum, ind) => sum + ind.values.reduce((s, v) => s + (v ? v[2].length : 0), 0), 0);
    const grid = el('div', 'card-grid');
    grid.append(
      statCard(`${stats.indicators.length}指標`, `都道府県別環境統計（最新値${latestRecords.toLocaleString('ja-JP')}件・推移${historyPoints.toLocaleString('ja-JP')}時点）`),
      statCard(`${stations.stations.length.toLocaleString('ja-JP')}地点`, `気象庁アメダス等の観測所（適用日：${stations.meta.appliedAt ?? '未確認'}）`),
      statCard(`${places.places.length.toLocaleString('ja-JP')}件`, '自然公園・保護地域・観測施設（OpenStreetMap登録分）'),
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
      ['環境統計を探す', '36指標×47都道府県の最新値と推移を検索・絞り込み・並び替え', '#/stats'],
      ['気象観測所を探す', '全国の観測所を都道府県・種類・名称で検索', '#/stations'],
      ['自然・保護地域を探す', '自然公園・保護地域・観測施設の一覧（登録分）', '#/places'],
      ['地域別プロファイル', '都道府県ごとの主要指標と観測所数', '#/regions'],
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
    let shown = PAGE_SIZE;

    const draw = () => {
      const q = keyword.value.trim();
      const selected = stats.indicators.find((i) => i.code === indicatorSelect.value);
      info.replaceChildren();
      if (selected) {
        const card = el('article', 'card notice');
        card.append(
          el('h3', '', `${selected.name}（${selected.field}／${selected.valueType}）`),
          el('p', '', selected.definition || '定義：公式メタ情報に記載なし（未確認）'),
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
    draw();

    page.append(
      el('p', '', '統計ダッシュボード（総務省統計局）の公的統計から、環境に関わる36指標の都道府県別最新値と直近の推移を掲載しています。気象指標は都道府県庁所在地等の気象台の観測値、温室効果ガスは算定値です。予測値は含みません。'),
      controls, info, count, wrap, more, sourceLine(stats.meta),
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

    const draw = () => {
      const q = keyword.value.trim();
      const rows = data.stations.filter((s) => {
        if (prefSelect.value && s[3] !== prefSelect.value) return false;
        if (typeSelect.value && s[5] !== typeSelect.value) return false;
        if (q && !`${s[0]} ${s[1]} ${s[2]} ${s[3]} ${s[6]}`.includes(q)) return false;
        return true;
      });
      count.textContent = `該当 ${rows.length.toLocaleString('ja-JP')}地点（${Math.min(shown, rows.length).toLocaleString('ja-JP')}地点を表示）`;
      tbody.replaceChildren();
      for (const s of rows.slice(0, shown)) {
        const row = el('tr');
        const nameCell = el('td');
        nameCell.append(el('strong', '', s[1]), el('div', 'meta', `${s[2]}／番号 ${s[0]}`));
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
      legend, controls, count, wrap, more,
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

async function renderSearch(): Promise<void> {
  const page = el('section', '');
  page.append(el('h1', '', '全国環境情報検索'), notice());
  loading(page);
  try {
    const [stats, stations, places] = await Promise.all([loadStats(), loadStations(), loadPlaces()]);
    const search = el('input', 'input');
    search.placeholder = 'キーワードで横断検索（例：森林、リサイクル、札幌、湿原）';
    search.setAttribute('aria-label', 'キーワードで横断検索');
    const results = el('div', '');
    const draw = () => {
      const q = search.value.trim();
      results.replaceChildren();
      if (!q) {
        results.append(el('p', 'meta',
          `環境統計${stats.indicators.length}指標（都道府県別最新値${stats.indicators.reduce((s, i) => s + i.values.filter(Boolean).length, 0).toLocaleString('ja-JP')}件）・気象観測所${stations.stations.length.toLocaleString('ja-JP')}地点・自然/保護地域等${places.places.length.toLocaleString('ja-JP')}件から検索できます。`));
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
    page.append(grid, el('h2', '', 'その他の環境分野（実データ未取り込み）'),
      el('p', '', '次の分野は、利用条件と取得方法を確認できた公式データから順に取り込みます。現時点では数値を掲載せず、公式ページへのリンクのみとします。'));
    const otherGrid = el('div', 'card-grid');
    for (const field of FIELDS) {
      const card = el('article', 'card');
      card.append(el('h3', '', field), el('p', '', '実データ：未取得（公式ページで確認）'));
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
        const row = el('div', 'row');
        row.append(statsLink, stationsLink);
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

async function renderSources(): Promise<void> {
  const page = el('section', '');
  page.append(el('h1', '', 'データソース・更新状況'), notice());
  loading(page);
  try {
    const [stats, stations, places] = await Promise.all([loadStats(), loadStations(), loadPlaces()]);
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
        title: '環境省 — 公式リンクのみ（未取り込み）',
        body: [
          '大気汚染・水質の観測地点一覧や自然公園の公式一覧は、取得方法と利用条件の確認が済むまで取り込まず、公式ページへのリンクのみとします。数値は未取得として扱います。',
          '利用条件：環境省ホームページは公共データ利用規約（第1.0版）が適用されます（出典表示が必要）。',
        ],
        url: 'https://www.env.go.jp/',
      },
      {
        title: 'data.go.jp / e-Stat — 公式リンクのみ',
        body: [
          '個別データセットは利用条件（ライセンス）がデータセットごとに異なるため、確認できたものから順に取り込みます。現時点では公式ページへのリンクのみです。',
        ],
        url: 'https://www.data.go.jp/',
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
  else if (path.startsWith('#/fields')) void renderFields();
  else if (path.startsWith('#/bookmarks')) renderBookmarks();
  else if (path.startsWith('#/regions')) void renderRegions();
  else if (path.startsWith('#/sources')) void renderSources();
  else if (path.startsWith('#/about')) renderAbout();
  else void renderHome();
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
route();
