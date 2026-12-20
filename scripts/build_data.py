#!/usr/bin/env python3
"""公式・公開データを取得し、サイト用の静的JSON（public/data/*.json）を生成する。

データ源と利用条件:
- 統計ダッシュボード（総務省統計局）WebAPI: 公共データ利用規約（第1.0版）PDL1.0。
  出典表示とAPIクレジット表示をサイト側で行う。
- 気象庁「地域気象観測所一覧」CSV（ZIP）: 公共データ利用規約（第1.0版）準拠。
  出典表示をサイト側で行う。
- OpenStreetMap（Overpass API）: ODbL 1.0。© OpenStreetMap contributors を表示する。
- e-Govデータポータル（data.go.jp）CKAN API: ポータルのメタデータはPDL1.0。
  各データセット本体の利用条件は提供機関ごとに異なるため、リンク先確認を案内する。
- Wikidata（SPARQL）: CC0。公式一覧ではなく、指定区分の構造化データとして表示する。

数値は取得した値をそのまま使い、欠損は null とする（補完・推測はしない）。
"""
import csv
import io
import json
import os
import re
import time
import unicodedata
import urllib.request
import zipfile
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "data"
JST = timezone(timedelta(hours=9))
TODAY = datetime.now(JST).strftime("%Y-%m-%d")
UA = {"User-Agent": "japan-eco-intelligence data builder (public data, attribution on site)"}

PREFECTURES = [
    "北海道", "青森県", "岩手県", "宮城県", "秋田県", "山形県", "福島県", "茨城県",
    "栃木県", "群馬県", "埼玉県", "千葉県", "東京都", "神奈川県", "新潟県", "富山県",
    "石川県", "福井県", "山梨県", "長野県", "岐阜県", "静岡県", "愛知県", "三重県",
    "滋賀県", "京都府", "大阪府", "兵庫県", "奈良県", "和歌山県", "鳥取県", "島根県",
    "岡山県", "広島県", "山口県", "徳島県", "香川県", "愛媛県", "高知県", "福岡県",
    "佐賀県", "長崎県", "熊本県", "大分県", "宮崎県", "鹿児島県", "沖縄県",
]

# 系列コード -> (分野, 値の種別)
INDICATORS = {
    # 自然・森林
    "0101010200000010030": ("自然・森林", "公的統計値"),
    "0101010200000020030": ("自然・森林", "公的統計値"),
    "0101010200000010020": ("自然・森林", "公的統計値"),
    "0101010200000010050": ("自然・森林", "公的統計値"),
    "0101010200000010010": ("自然・森林", "公的統計値"),
    "0403100100000010010": ("自然・森林", "公的統計値"),
    # 自然公園
    "0101010600000010000": ("自然公園", "公的統計値"),
    "0101010600000010030": ("自然公園", "公的統計値"),
    "0101010600000010040": ("自然公園", "公的統計値"),
    "0101010600000010020": ("自然公園", "公的統計値"),
    "0101010600000010010": ("自然公園", "公的統計値"),
    "0101010600000020000": ("自然公園", "公的統計値"),
    # 気象・気候（都道府県庁所在地等の気象台の観測値。注記はAPIのものを表示）
    "0102010000000010010": ("気象・気候", "観測値"),
    "0102020300000010010": ("気象・気候", "観測値"),
    "0102020200000010010": ("気象・気候", "観測値"),
    "0102020100000010030": ("気象・気候", "観測値"),
    # 廃棄物・資源循環
    "1405050100000010010": ("廃棄物・資源循環", "公的統計値"),
    "1405050102000010010": ("廃棄物・資源循環", "公的統計値"),
    "1405050800000020010": ("廃棄物・資源循環", "公的統計値"),
    "1405050900000010010": ("廃棄物・資源循環", "公的統計値"),
    "1405050900000010030": ("廃棄物・資源循環", "公的統計値"),
    "1405051000000020010": ("廃棄物・資源循環", "公的統計値"),
    # 公害・大気・水質
    "1405070100000010010": ("公害・大気・水質", "公的統計値"),
    "1405070201000010010": ("公害・大気・水質", "公的統計値"),
    "1405070201000110010": ("公害・大気・水質", "公的統計値"),
    "1405080100000010010": ("公害・大気・水質", "公的統計値"),
    "1405080100000010020": ("公害・大気・水質", "公的統計値"),
    "1405090100000010010": ("公害・大気・水質", "公的統計値"),
    # 温室効果ガス・エネルギー
    "1405100300000010000": ("温室効果ガス・エネルギー", "算定値"),
    "0903030100000010000": ("温室効果ガス・エネルギー", "公的統計値"),
    "0903030101000010010": ("温室効果ガス・エネルギー", "公的統計値"),
    # 水・生活排水
    "1405030300000020010": ("水・生活排水", "公的統計値"),
    "1405040200000020010": ("水・生活排水", "公的統計値"),
    "0904010100000020010": ("水・生活排水", "公的統計値"),
    "0904020300000020010": ("水・生活排水", "公的統計値"),
    "0904020500000020000": ("水・生活排水", "公的統計値"),

    # 2026-12-20追加（最新年2018年以降の系列のみ。古い系列は誤認防止のため不採用）
    "0101010200000010040": ("自然・森林", "公的統計値"),  # 森林以外の草生地面積
    "0102010000000010020": ("気象・気候", "観測値"),  # 最高気温
    "0102010000000010030": ("気象・気候", "観測値"),  # 最低気温
    "0102020100000010010": ("気象・気候", "観測値"),  # 快晴日数
    "0102020100000010040": ("気象・気候", "観測値"),  # 雪日数
    "0102020500000020010": ("気象・気候", "観測値"),  # 年平均相対湿度
    "1405050100000010020": ("廃棄物・資源循環", "公的統計値"),  # 計画収集量
    "1405050100000010030": ("廃棄物・資源循環", "公的統計値"),  # 直接搬入量
    "1405050100000010040": ("廃棄物・資源循環", "公的統計値"),  # 自家処理量
    "1405050100000010050": ("廃棄物・資源循環", "公的統計値"),  # 集団回収量
    "1405050300000010010": ("廃棄物・資源循環", "公的統計値"),  # ごみ処理量（総量）
    "1405050300000010040": ("廃棄物・資源循環", "公的統計値"),  # 直接資源化
    "1405050800000010010": ("廃棄物・資源循環", "公的統計値"),  # 中間処理後再生利用量
    "1405050900000010020": ("廃棄物・資源循環", "公的統計値"),  # 最終処分場埋立容量
    "1405100300000020000": ("温室効果ガス・エネルギー", "算定値"),  # GHG算定排出量（率）
    "1405030200000010010": ("水・生活排水", "公的統計値"),  # 非水洗化人口
    "1405040300000010010": ("水・生活排水", "公的統計値"),  # し尿処理量
    "0904010300000010010": ("水・生活排水", "公的統計値"),  # 上水道年間給水量
    "0904020500000020010": ("水・生活排水", "公的統計値"),  # 下水道処理人口普及率
}
CATEGORIES = ["0101", "0102", "0403", "0903", "0904", "1405"]


def fetch(url: str, timeout: int = 120) -> bytes:
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as res:
        return res.read()


def num(text):
    if text is None:
        return None
    text = str(text).strip()
    if not re.fullmatch(r"-?\d+(\.\d+)?", text):
        return None
    value = float(text)
    return int(value) if value.is_integer() and "." not in text else value


def build_stats() -> dict:
    meta = {}
    for category in CATEGORIES:
        url = f"https://dashboard.e-stat.go.jp/api/1.0/Json/getIndicatorInfo?Lang=JP&Category={category}"
        data = json.loads(fetch(url))
        objs = data["GET_META_INDICATOR_INF"]["METADATA_INF"]["CLASS_INF"]["CLASS_OBJ"]
        if isinstance(objs, dict):
            objs = [objs]
        for obj in objs:
            meta[obj["@code"]] = obj
        time.sleep(1.0)

    codes = list(INDICATORS)
    values = {code: [] for code in codes}
    for rank in (3, 2):  # 3=都道府県, 2=全国
        for i in range(0, len(codes), 5):  # APIの上限は1回5系列
            chunk = codes[i:i + 5]
            url = ("https://dashboard.e-stat.go.jp/api/1.0/Json/getData?Lang=JP&IndicatorCode="
                   + ",".join(chunk) + f"&RegionalRank={rank}")
            data = json.loads(fetch(url))
            objs = data["GET_STATS"]["STATISTICAL_DATA"]["DATA_INF"]["DATA_OBJ"]
            if isinstance(objs, dict):
                objs = [objs]
            for obj in objs:
                v = obj["VALUE"]
                values[v["@indicator"]].append(v)
            time.sleep(1.0)

    indicators = []
    for code in codes:
        field, value_type = INDICATORS[code]
        obj = meta[code]
        classes = obj.get("CLASS", [])
        if isinstance(classes, dict):
            classes = [classes]
        pref_class = next((c for c in classes if c.get("RegionalRank", {}).get("@code") == "3"), classes[0])
        annotation = ""
        for ann in obj.get("annotations") or []:
            if ann.get("@regionalRank") == "3":
                annotation = ann.get("@annotation", "")
                break
        definition = ""
        details = (obj.get("details") or {}).get("detail") or []
        if details:
            definition = details[0].get("$", "")

        by_pref = {}
        national = {}
        for v in values[code]:
            year = int(v["@time"][:4])
            period = "年度" if "FY" in v["@time"] else "年"
            entry = (year, period, num(v["$"]))
            if v["@regionRank"] == "3":
                by_pref.setdefault(v["@regionCode"], []).append(entry)
            elif v["@regionRank"] == "2":
                national[year] = entry

        pref_values = []
        latest_year = 0
        period_label = "年"
        for idx in range(47):
            region = f"{idx + 1:02d}000"
            series = sorted(by_pref.get(region, []))
            series = [(y, val) for (y, _p, val) in series if val is not None]
            if not series:
                pref_values.append(None)
                continue
            period_label = sorted(by_pref[region])[-1][1]
            latest_year = max(latest_year, series[-1][0])
            # [最新年, 最新値, 直近12時点の推移 [[年, 値], ...]]
            pref_values.append([series[-1][0], series[-1][1], [[y, val] for y, val in series[-12:]]])

        national_latest = None
        if national:
            year = max(national)
            if national[year][2] is not None:
                national_latest = [year, national[year][2]]

        indicators.append({
            "code": code,
            "name": obj["@name"],
            "field": field,
            "valueType": value_type,
            "unit": pref_class.get("@unit", ""),
            "statName": pref_class.get("@statName", ""),
            "definition": definition,
            "annotation": annotation,
            "period": period_label,
            "latestYear": latest_year,
            "national": national_latest,
            "values": pref_values,
        })
        print("stats", code, obj["@name"], latest_year)

    return {
        "meta": {
            "source": "統計ダッシュボード（総務省統計局）WebAPI",
            "sourceUrl": "https://dashboard.e-stat.go.jp/",
            "license": "公共データ利用規約（第1.0版）（PDL1.0）",
            "retrievedAt": TODAY,
            "note": "統計ダッシュボードのデータを加工して作成。最新値は都道府県ごとに公表されている直近の年・年度の値で、指標により対象年が異なる。",
        },
        "prefectures": PREFECTURES,
        "indicators": indicators,
    }


HOKKAIDO_AREAS = {"宗谷", "留萌", "上川", "空知", "石狩", "後志", "渡島", "檜山",
                  "胆振", "日高", "十勝", "釧路", "根室", "ｵﾎｰﾂｸ"}
PREF_SUFFIX = {"東京": "東京都", "京都": "京都府", "大阪": "大阪府"}


def build_stations() -> dict:
    raw = fetch("https://www.jma.go.jp/jma/kishou/know/amedas/ame_master.zip")
    archive = zipfile.ZipFile(io.BytesIO(raw))
    name = archive.namelist()[0]
    match = re.search(r"(\d{8})", name)
    applied = match.group(1) if match else ""
    applied_label = f"{applied[:4]}-{applied[4:6]}-{applied[6:]}" if applied else "未確認"
    text = archive.read(name).decode("cp932")
    rows = list(csv.DictReader(io.StringIO(text)))

    stations = []
    seen = set()
    for row in rows:
        code = row["観測所番号"].strip()
        if code in seen:
            continue  # 観測要素ごとに所在地が分かれる地点は先頭行を代表とする
        seen.add(code)
        area = row["都府県振興局"].strip()
        if area in HOKKAIDO_AREAS:
            prefecture = "北海道"
        else:
            prefecture = PREF_SUFFIX.get(area, area + "県")
        lat = int(row["緯度(度)"]) + float(row["緯度(分)"]) / 60
        lon = int(row["経度(度)"]) + float(row["経度(分)"]) / 60
        stations.append([
            code,
            row["観測所名"].strip(),
            unicodedata.normalize("NFKC", row["ｶﾀｶﾅ名"].strip()),
            prefecture,
            unicodedata.normalize("NFKC", area),
            row["種類"].strip(),
            unicodedata.normalize("NFKC", row["所在地"].strip()).replace("\u3000", " "),
            round(lat, 5),
            round(lon, 5),
            num(row["海面上の高さ(ｍ)"]),
            row["観測開始年月日"].strip(),
            num(row["風速計の高さ(ｍ)"]),
            num(row["温度計の高さ(ｍ)"]),
        ])
    print("stations", len(stations), applied_label)
    return {
        "meta": {
            "source": "気象庁「地域気象観測所一覧」",
            "sourceUrl": "https://www.jma.go.jp/jma/kishou/know/amedas/kaisetsu.html",
            "license": "公共データ利用規約（第1.0版）に準拠（出典：気象庁ホームページ）",
            "retrievedAt": TODAY,
            "appliedAt": applied_label,
            "note": "緯度・経度は度分表記を十進度に換算して加工。観測要素ごとに所在地が分かれる地点（30地点）は一覧の先頭行を代表として1件にまとめた。",
        },
        "columns": ["code", "name", "kana", "prefecture", "area", "type", "location",
                    "lat", "lon", "altitude", "started", "windHeight", "tempHeight"],
        "stations": stations,
    }


MONITORING_LABELS = {
    "weather": "気象", "water_level": "水位", "precipitation": "降水", "ombrometer": "雨量",
    "temperature": "気温", "wind_direction": "風向", "wind_speed": "風速",
    "sunshine_duration": "日照", "radiation": "放射線", "seismic_activity": "地震",
    "tide_gauge": "潮位", "volcano": "火山", "gps": "GPS",
}

OVERPASS_QUERY = """
[out:json][timeout:90];
area["ISO3166-1"="JP"][admin_level=2]->.jp;
(
  relation["boundary"="national_park"]["name"](area.jp);
  relation["boundary"="protected_area"]["name"](area.jp);
  way["leisure"="nature_reserve"]["name"](area.jp);
  relation["leisure"="nature_reserve"]["name"](area.jp);
  node["man_made"="monitoring_station"]["name"](area.jp);
);
out center tags;
"""


def build_places() -> dict:
    cached = os.environ.get("ECO_OSM_PLACES_FILE")
    if cached:
        data = json.loads(Path(cached).read_text(encoding="utf-8"))
    else:
        data = None
        for attempt, wait in enumerate((0, 30, 60)):
            if wait:
                time.sleep(wait)
            try:
                body = urllib.parse.urlencode({"data": OVERPASS_QUERY}).encode()
                req = urllib.request.Request("https://overpass-api.de/api/interpreter", data=body, headers=UA)
                with urllib.request.urlopen(req, timeout=180) as res:
                    data = json.loads(res.read())
                if data.get("elements"):
                    break
            except Exception as error:  # 混雑時は待って再試行する
                print("overpass retry", attempt, error)
        if not data or not data.get("elements"):
            raise RuntimeError("Overpass APIからデータを取得できませんでした")

    places = []
    for element in data["elements"]:
        tags = element.get("tags", {})
        if tags.get("boundary") == "national_park":
            category = "自然公園（境界）"
        elif tags.get("boundary") == "protected_area":
            category = "保護地域"
        elif tags.get("leisure") == "nature_reserve":
            category = "自然保護区"
        else:
            category = "観測施設"
        center = element.get("center") or element
        monitoring = [MONITORING_LABELS.get(k.split(":", 1)[1], k.split(":", 1)[1])
                      for k in tags if k.startswith("monitoring:") and tags[k] == "yes"]
        places.append([
            tags.get("name", ""),
            category,
            round(center["lat"], 5),
            round(center["lon"], 5),
            element["type"],
            element["id"],
            tags.get("operator", ""),
            tags.get("protection_title", ""),
            "・".join(monitoring),
        ])
    places.sort(key=lambda p: (p[1], p[0]))
    base_time = data.get("osm3s", {}).get("timestamp_osm_base", "")
    print("places", len(places), base_time)
    return {
        "meta": {
            "source": "OpenStreetMap（Overpass APIで抽出）",
            "sourceUrl": "https://www.openstreetmap.org/copyright",
            "license": "ODbL 1.0（© OpenStreetMap contributors）",
            "retrievedAt": TODAY,
            "osmBaseAt": base_time,
            "note": "OpenStreetMapに登録されている分のみで、全国の自然公園・保護地域を網羅した公式一覧ではない。座標は区域の中心点（観測施設は地点そのもの）。",
        },
        "columns": ["name", "category", "lat", "lon", "osmType", "osmId", "operator", "protectionTitle", "monitoring"],
        "places": places,
    }


CATALOG_KEYWORDS = ["大気汚染", "水質", "温室効果ガス", "廃棄物", "生物多様性", "気候変動"]


def build_catalog() -> dict:
    """data.go.jp（e-Govデータポータル）の環境関連データセットのメタデータ。

    タイトルにキーワードを含むもののみ。メタデータはPDL1.0だが、
    データセット本体の利用条件は提供機関ごとに異なるため画面で明記する。
    """
    rows = {}
    for keyword in CATALOG_KEYWORDS:
        query = urllib.parse.urlencode({"q": f"title:{keyword}", "rows": 100})
        data = json.loads(fetch(f"https://data.e-gov.go.jp/data/api/3/action/package_search?{query}"))
        for pkg in data["result"]["results"]:
            if pkg["id"] in rows:
                if keyword not in rows[pkg["id"]]["keywords"]:
                    rows[pkg["id"]]["keywords"].append(keyword)
                continue
            resources = pkg.get("resources") or []
            rows[pkg["id"]] = {
                "title": pkg.get("title") or "",
                "organization": (pkg.get("organization") or {}).get("title") or "",
                "keywords": [keyword],
                "licenseId": pkg.get("license_id") or "",
                "metadataModified": (pkg.get("metadata_modified") or "")[:10],
                "resourceCount": len(resources),
                "resourceFormats": sorted({(r.get("format") or "").upper() for r in resources if r.get("format")}),
                "catalogUrl": f"https://data.e-gov.go.jp/data/dataset/{pkg.get('name') or ''}",
                "notes": re.sub(r"\s+", " ", pkg.get("notes") or "").strip()[:300],
            }
        time.sleep(1.0)
    items = sorted(rows.values(), key=lambda r: (r["organization"], r["title"]))
    print("catalog", len(items))
    return {
        "meta": {
            "source": "e-Govデータポータル（data.go.jp）カタログAPI",
            "sourceUrl": "https://www.data.go.jp/",
            "license": "ポータルのメタデータは公共データ利用規約（第1.0版）（PDL1.0）。各データセット本体の利用条件は提供機関ごとに異なるため、利用前にリンク先で個別確認が必要",
            "retrievedAt": TODAY,
            "note": "タイトルに「大気汚染」「水質」「温室効果ガス」「廃棄物」「生物多様性」「気候変動」を含むデータセットのメタデータのみ収録（重複は統合）。説明文は先頭300字まで。本サイトはデータセット本体を取り込んでいません。",
        },
        "datasets": items,
    }


PROTECTED_QUERY = """
SELECT ?item ?itemLabel ?category ?inception ?area ?coord ?website WHERE {
  {
    VALUES (?cls ?category) { (wd:Q1071482 "国立公園") (wd:Q11832860 "国定公園") }
    ?item wdt:P31/wdt:P279* ?cls.
  } UNION {
    VALUES (?desig ?category) { (wd:Q19683138 "ラムサール条約登録湿地") (wd:Q158454 "ユネスコエコパーク（生物圏保存地域）") }
    ?item wdt:P1435 ?desig.
  }
  ?item wdt:P17 wd:Q17.
  OPTIONAL { ?item wdt:P571 ?inception. }
  OPTIONAL { ?item wdt:P2046 ?area. }
  OPTIONAL { ?item wdt:P625 ?coord. }
  OPTIONAL { ?item wdt:P856 ?website. }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "ja,en". }
}
ORDER BY ?category ?itemLabel
"""


WIKIDATA_CATEGORIES = {
    "国立公園": "Category:日本の国立公園",
    "国定公園": "Category:国定公園",
    "ラムサール条約登録湿地": "Category:日本のラムサール条約登録地",
    "ユネスコエコパーク（生物圏保存地域）": "Category:日本のエコパーク",
}


def _wikidata_api(params: dict) -> dict:
    params = {**params, "format": "json"}
    url = "https://www.wikidata.org/w/api.php?" + urllib.parse.urlencode(params)
    return json.loads(fetch(url))


def _entity_batches(ids):
    for i in range(0, len(ids), 50):
        data = _wikidata_api({
            "action": "wbgetentities", "ids": "|".join(ids[i:i + 50]),
            "props": "labels|claims", "languages": "ja|en",
        })
        yield from data.get("entities", {}).values()
        time.sleep(0.5)


def _claim_ids(entity: dict, prop: str) -> list:
    out = []
    for claim in entity.get("claims", {}).get(prop, []):
        value = claim.get("mainsnak", {}).get("datavalue", {}).get("value", {})
        if isinstance(value, dict) and value.get("id"):
            out.append(value["id"])
    return out


def build_protected_via_api() -> list:
    """SPARQLがレート制限中の場合の代替取得（Wikipediaカテゴリ→Wikidata項目）。

    カテゴリは項目IDの特定にのみ使い、掲載データはWikidata（CC0）の登録値。
    """
    category_of = {}
    for category, title in WIKIDATA_CATEGORIES.items():
        params = {
            "action": "query", "generator": "categorymembers", "gcmtitle": title,
            "gcmtype": "page", "gcmlimit": "500", "prop": "pageprops",
            "ppprop": "wikibase_item",
        }
        url = "https://ja.wikipedia.org/w/api.php?" + urllib.parse.urlencode({**params, "format": "json"})
        data = json.loads(fetch(url))
        for page in (data.get("query", {}).get("pages", {}) or {}).values():
            qid = (page.get("pageprops") or {}).get("wikibase_item")
            if qid:
                category_of.setdefault(qid, []).append(category)
        time.sleep(0.5)

    entities = {e["id"]: e for e in _entity_batches(sorted(category_of))}
    # 所在地（P131）の都道府県名を解決する（市区町村の場合は1段たどる）
    located_ids = sorted({pid for e in entities.values() for pid in _claim_ids(e, "P131")})
    located = {e["id"]: e for e in _entity_batches(located_ids)}
    parent_ids = sorted({pid for e in located.values() for pid in _claim_ids(e, "P131")} - set(located))
    located.update({e["id"]: e for e in _entity_batches(parent_ids)})

    def label(entity):
        labels = entity.get("labels", {})
        return (labels.get("ja") or labels.get("en") or {}).get("value", "")

    def prefectures(entity):
        names = []
        for pid in _claim_ids(entity, "P131"):
            node = located.get(pid)
            if not node:
                continue
            name = label(node)
            if name.endswith(("都", "道", "府", "県")):
                names.append(name)
            else:
                for parent_id in _claim_ids(node, "P131"):
                    parent = located.get(parent_id)
                    parent_name = label(parent) if parent else ""
                    if parent_name.endswith(("都", "道", "府", "県")):
                        names.append(parent_name)
        return "・".join(sorted(set(names)))

    items = []
    for qid, categories in category_of.items():
        entity = entities.get(qid)
        if not entity or "Q17" not in _claim_ids(entity, "P17"):
            continue
        claims = entity.get("claims", {})

        def first_value(prop):
            for claim in claims.get(prop, []):
                value = claim.get("mainsnak", {}).get("datavalue", {}).get("value")
                if value is not None:
                    return value
            return None

        inception = first_value("P571") or {}
        area = first_value("P2046") or {}
        coord = first_value("P625") or {}
        website = first_value("P856") or ""
        for category in categories:
            items.append({
                "qid": qid,
                "name": label(entity),
                "category": category,
                "prefectures": prefectures(entity),
                "inception": str(inception.get("time", ""))[1:11],
                "areaKm2": num(str(area.get("amount", "")).lstrip("+")),
                "lat": round(coord["latitude"], 5) if coord.get("latitude") is not None else None,
                "lon": round(coord["longitude"], 5) if coord.get("longitude") is not None else None,
                "website": website if isinstance(website, str) else "",
            })
    items.sort(key=lambda i: (i["category"], i["name"]))
    return [i for i in items if i["name"]]


def build_protected() -> dict:
    """Wikidata（CC0）の日本の国立公園・国定公園・ラムサール湿地・エコパーク。

    公式一覧ではなく構造化データの登録分。希少種の生息地情報は含めない。
    面積はWikidata登録値（km²）で、公式値と異なる場合がある旨を画面に明記する。
    """
    query = urllib.parse.urlencode({"query": PROTECTED_QUERY, "format": "json"})
    req = urllib.request.Request(
        f"https://query.wikidata.org/sparql?{query}",
        headers={**UA, "Accept": "application/sparql-results+json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=120) as res:
            data = json.loads(res.read())
    except Exception as error:  # レート制限（429）等では公式API経由で取得する
        print("protected sparql fallback", error)
        items = build_protected_via_api()
        print("protected", len(items))
        return {
            "meta": {
                "source": "Wikidata（公式API経由で取得）",
                "sourceUrl": "https://www.wikidata.org/",
                "license": "CC0 1.0（パブリックドメイン）",
                "retrievedAt": TODAY,
                "note": "日本の国立公園・国定公園・ラムサール条約登録湿地・ユネスコエコパークとしてWikidataに登録されている分のみで、公式一覧ではありません。面積・指定日・所在地は登録値で、公式発表と異なる場合があります。公式の指定状況は環境省の公式ページでご確認ください。希少種の詳細な生息地点は掲載していません。",
            },
            "areas": items,
        }
    items = []
    seen = set()
    for binding in data["results"]["bindings"]:
        def val(key):
            return binding.get(key, {}).get("value", "")
        qid = val("item").rsplit("/", 1)[-1]
        category = val("category")
        if (qid, category) in seen:
            continue
        seen.add((qid, category))
        coord = val("coord")
        match = re.fullmatch(r"Point\((-?[\d.]+) (-?[\d.]+)\)", coord)
        items.append({
            "qid": qid,
            "name": val("itemLabel"),
            "category": category,
            "prefectures": "",
            "inception": val("inception")[:10],
            "areaKm2": num(val("area")),
            "lat": round(float(match.group(2)), 5) if match else None,
            "lon": round(float(match.group(1)), 5) if match else None,
            "website": val("website"),
        })
    items = [i for i in items if i["name"] and not re.fullmatch(r"Q\d+", i["name"])]
    # 都道府県は公式APIで所在地（P131）をたどって補完する（SPARQLの経路探索は重いため）
    try:
        entities = {e["id"]: e for e in _entity_batches(sorted({i["qid"] for i in items}))}
        located_ids = sorted({pid for e in entities.values() for pid in _claim_ids(e, "P131")})
        located = {e["id"]: e for e in _entity_batches(located_ids)}
        parent_ids = sorted({pid for e in located.values() for pid in _claim_ids(e, "P131")} - set(located))
        located.update({e["id"]: e for e in _entity_batches(parent_ids)})
        grand_ids = sorted({pid for e in located.values() for pid in _claim_ids(e, "P131")} - set(located))
        located.update({e["id"]: e for e in _entity_batches(grand_ids)})

        def pref_names(entity):
            names, seen_ids, frontier = [], set(), _claim_ids(entity, "P131")
            for _ in range(4):
                nxt = []
                for pid in frontier:
                    if pid in seen_ids:
                        continue
                    seen_ids.add(pid)
                    node = located.get(pid)
                    if not node:
                        continue
                    labels = node.get("labels", {})
                    name = (labels.get("ja") or labels.get("en") or {}).get("value", "")
                    if name.endswith(("都", "道", "府", "県")):
                        names.append(name)
                    else:
                        nxt.extend(_claim_ids(node, "P131"))
                frontier = nxt
            return "・".join(sorted(set(names)))

        for item in items:
            entity = entities.get(item["qid"])
            if entity:
                item["prefectures"] = pref_names(entity)
    except Exception as error:
        print("protected prefecture enrich skipped", error)
    print("protected", len(items))
    return {
        "meta": {
            "source": "Wikidata（SPARQL Query Service）",
            "sourceUrl": "https://www.wikidata.org/",
            "license": "CC0 1.0（パブリックドメイン）",
            "retrievedAt": TODAY,
            "note": "日本の国立公園・国定公園・ラムサール条約登録湿地・ユネスコエコパークとしてWikidataに登録されている分のみで、公式一覧ではありません。面積・指定日・所在地は登録値で、公式発表と異なる場合があります。公式の指定状況は環境省の公式ページでご確認ください。希少種の詳細な生息地点は掲載していません。",
        },
        "areas": items,
    }


def write_json(filename: str, data: dict) -> None:
    path = OUT / filename
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(filename, path.stat().st_size)


def write_chunked(prefix: str, data: dict, key: str, chunk_size: int) -> list:
    """大きなデータは分割して書き出す（1ファイル100KB未満を目安）。"""
    items = data[key]
    filenames = []
    for i in range(0, len(items), chunk_size):
        filename = f"{prefix}-{len(filenames) + 1}.json"
        chunk = {"meta": data["meta"], key: items[i:i + chunk_size]}
        if "prefectures" in data:
            chunk["prefectures"] = data["prefectures"]
        if "columns" in data:
            chunk["columns"] = data["columns"]
        write_json(filename, chunk)
        filenames.append(filename)
    return filenames


def main() -> None:
    import sys
    only = set(sys.argv[1].split(",")) if len(sys.argv) > 1 else {"stats", "stations", "places", "catalog", "protected"}
    OUT.mkdir(parents=True, exist_ok=True)
    index_path = OUT / "index.json"
    index = json.loads(index_path.read_text(encoding="utf-8")) if index_path.exists() else {}
    if "stats" in only:
        index["stats"] = write_chunked("stats", build_stats(), "indicators", 12)
    if "stations" in only:
        index["stations"] = write_chunked("stations", build_stations(), "stations", 450)
    if "places" in only:
        write_json("places.json", build_places())
        index["places"] = "places.json"
    if "catalog" in only:
        index["catalog"] = write_chunked("catalog", build_catalog(), "datasets", 80)
    if "protected" in only:
        write_json("protected.json", build_protected())
        index["protected"] = "protected.json"
    index["retrievedAt"] = TODAY
    write_json("index.json", index)

if __name__ == "__main__":
    import urllib.parse
    main()
