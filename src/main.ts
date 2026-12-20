import './style.css';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('#app が見つかりません');

const PREFECTURES = ['北海道','青森県','岩手県','宮城県','秋田県','山形県','福島県','茨城県','栃木県','群馬県','埼玉県','千葉県','東京都','神奈川県','新潟県','富山県','石川県','福井県','山梨県','長野県','岐阜県','静岡県','愛知県','三重県','滋賀県','京都府','大阪府','兵庫県','奈良県','和歌山県','鳥取県','島根県','岡山県','広島県','山口県','徳島県','香川県','愛媛県','高知県','福岡県','佐賀県','長崎県','熊本県','大分県','宮崎県','鹿児島県','沖縄県'];
const FIELDS = ['気候変動','温室効果ガス・脱炭素','大気環境','河川・湖沼・海洋','水質','森林・緑地','生物多様性','自然公園・保護区域','土壌環境','廃棄物・資源循環','環境政策・補助金','企業環境情報','環境研究・イベント','環境活動・ボランティア'];

const SOURCES = [
  { name: '環境省', url: 'https://www.env.go.jp/', note: '環境統計・自然環境・政策' },
  { name: '気象庁', url: 'https://www.jma.go.jp/', note: '気温・降水量・気候情報' },
  { name: '林野庁', url: 'https://www.rinya.maff.go.jp/', note: '森林・林業情報' },
  { name: 'e-Stat', url: 'https://www.e-stat.go.jp/', note: '公的統計' },
];

interface Bookmark { title: string; field: string; note: string }

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

app.innerHTML = `
  <header class="site-header">
    <div class="site-header-inner">
      <a class="site-logo" href="#/">JAPAN ECO INTELLIGENCE</a>
      <nav class="site-nav" aria-label="メインナビゲーション">
        <a href="#/">トップ</a>
        <a href="#/search">全国環境検索</a>
        <a href="#/fields">環境分野</a>
        <a href="#/bookmarks">ブックマーク</a>
        <a href="#/regions">地域別</a>
        <a href="#/sources">データソース</a>
        <a href="#/about">運用方針</a>
      </nav>
    </div>
  </header>
  <main id="page-root" class="site-main"></main>
  <footer class="site-footer">
    <p>JAPAN ECO INTELLIGENCE — 全国環境・気候変動・自然資源情報ネットワーク</p>
    <p>開発・運用は完全無料です。実測値・推計値・予測値を区別し、出典・更新日・利用条件を表示します。</p>
  </footer>`;
const rootElement = app.querySelector<HTMLElement>('#page-root');
if (!rootElement) throw new Error('#page-root が見つかりません');
const root: HTMLElement = rootElement;

function notice(): HTMLElement {
  return el('p', 'lead', '公開環境データを中心に扱います。希少種の詳細な生息地点は保護上の理由から一般公開せず、健康への影響をAIが独自に診断・断定しません。');
}

function loadBookmarks(): Bookmark[] {
  try {
    const parsed = JSON.parse(localStorage.getItem('japan-eco-intelligence:bookmarks') ?? '[]') as Bookmark[];
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

function sourceCards(): HTMLElement {
  const grid = el('div', 'card-grid');
  for (const source of SOURCES) {
    const card = el('article', 'card');
    const link = el('a', 'button secondary', '公式ページを開く');
    link.href = source.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
    card.append(el('h3', '', source.name), el('p', '', source.note), el('p', 'meta', '取得状況：公式ページへのリンク（自動取得は利用条件確認後に段階実装）'), link);
    grid.append(card);
  }
  return grid;
}

function renderHome(): void {
  const page = el('section', '');
  page.append(el('h1', '', '日本の環境を、データで理解し、未来につなぐ'), notice());
  const grid = el('div', 'card-grid');
  const cards: Array<[string, string, string]> = [
    ['全国環境情報検索', '環境分野・キーワードで検索', '#/search'],
    ['環境分野一覧', '気候・水・森林・生物多様性', '#/fields'],
    ['ブックマーク', '気になる地域・活動を保存（このブラウザ内）', '#/bookmarks'],
    ['地域別環境プロファイル', '47都道府県の環境情報', '#/regions'],
    ['データソース', '公的情報源と利用条件', '#/sources'],
    ['運用方針', '情報品質と無料運用', '#/about'],
  ];
  for (const [title, text, href] of cards) {
    const card = el('article', 'card');
    const link = el('a', 'button secondary', '開く');
    link.href = href;
    card.append(el('h3', '', title), el('p', '', text), link);
    grid.append(card);
  }
  page.append(grid);
  root.replaceChildren(page);
}

function renderSearch(): void {
  const page = el('section', '');
  page.append(el('h1', '', '全国環境情報検索'), notice(),
    el('p', '', '公的データの自動取得は利用条件確認後に段階実装します。現在は環境分野と公式情報へのリンクから探せます。データがない場合は「データなし」として扱います。'));
  const search = el('input', 'input');
  search.placeholder = '環境分野・キーワードで検索';
  search.setAttribute('aria-label', '環境分野・キーワードで検索');
  const list = el('div', 'card-grid');
  const draw = () => {
    list.replaceChildren();
    const q = search.value.trim();
    for (const field of FIELDS.filter((f) => !q || f.includes(q))) {
      const card = el('article', 'card');
      card.append(el('h3', '', field), el('p', '', '環境データ：未取得（公式ページで確認）'), el('p', 'meta', '出典・更新日・利用条件は公式情報で確認してください。'));
      list.append(card);
    }
    if (!list.children.length) list.append(el('p', '', '該当する環境分野がありません。'));
  };
  search.addEventListener('input', draw);
  draw();
  page.append(search, list, sourceCards());
  root.replaceChildren(page);
}

function renderFields(): void {
  const page = el('section', '');
  page.append(el('h1', '', '環境分野一覧'), notice());
  const grid = el('div', 'card-grid');
  for (const field of FIELDS) {
    const card = el('article', 'card');
    card.append(el('h3', '', field), el('p', '', '測定地点・測定日時・測定方法・出典を可能な範囲で表示します。'));
    grid.append(card);
  }
  page.append(grid);
  root.replaceChildren(page);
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

function renderRegions(): void {
  const page = el('section', '');
  page.append(el('h1', '', '地域別環境プロファイル'), notice());
  const search = el('input', 'input');
  search.placeholder = '都道府県名で検索';
  search.setAttribute('aria-label', '都道府県名で検索');
  const list = el('div', 'card-grid');
  const draw = () => {
    list.replaceChildren();
    for (const pref of PREFECTURES.filter((p) => p.includes(search.value.trim()))) {
      const card = el('article', 'card');
      card.append(el('h3', '', pref), el('p', '', '気候・森林・水環境・大気情報：未取得（公式ページで確認）'));
      list.append(card);
    }
    if (!list.children.length) list.append(el('p', '', '該当する都道府県がありません。'));
  };
  search.addEventListener('input', draw);
  draw();
  page.append(search, list);
  root.replaceChildren(page);
}

function renderSources(): void {
  const page = el('section', '');
  page.append(el('h1', '', 'データソース・更新状況'), notice(),
    el('p', '', '環境省、気象庁、国土交通省、林野庁、水産庁、国土地理院、e-Stat、data.go.jp、国立環境研究所、A-PLAT、自治体を優先して調査します。利用条件を確認できないデータは取得・公開しません。'),
    sourceCards());
  root.replaceChildren(page);
}

function renderAbout(): void {
  const page = el('section', '');
  page.append(el('h1', '', '運用方針'),
    el('p', 'lead', '開発・運用は完全無料です。有料API・従量課金・自動アップグレード・自動チャージ・クレジットカード登録が必要な構成は採用しません。無料枠を超えた場合は処理を停止・制限します。'),
    el('p', '', 'AIは検索・要約・分析の補助に限定します。汚染の有無を根拠なく断定せず、健康被害を診断せず、災害の安全性を保証しません。公式発表とAIの説明を明確に区別します。'),
    el('p', '', '災害時は自治体・気象庁などの公式情報を優先します。'));
  root.replaceChildren(page);
}

function route(): void {
  const hash = location.hash;
  if (hash.startsWith('#/search')) renderSearch();
  else if (hash.startsWith('#/fields')) renderFields();
  else if (hash.startsWith('#/bookmarks')) renderBookmarks();
  else if (hash.startsWith('#/regions')) renderRegions();
  else if (hash.startsWith('#/sources')) renderSources();
  else if (hash.startsWith('#/about')) renderAbout();
  else renderHome();
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
route();
