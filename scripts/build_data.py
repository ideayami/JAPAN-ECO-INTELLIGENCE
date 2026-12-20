#!/usr/bin/env python3
"""公式・公開データを取得し、サイト用の静的JSON（public/data/*.json）を生成する。

データ源と利用条件:
- 統計ダッシュボード（総務省統計局）WebAPI: 公共データ利用規約（第1.0版）PDL1.0。
  出典表示とAPIクレジット表示をサイト側で行う。
- 気象庁「地域気象観測所一覧」CSV（ZIP）: 公共データ利用規約（第1.0版）準拠。
  出典表示をサイト側で行う。
- OpenStreetMap（Overpass API）: ODbL 1.0。© OpenStreetMap contributors を表示する。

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
    OUT.mkdir(parents=True, exist_ok=True)
    stats_files = write_chunked("stats", build_stats(), "indicators", 12)
    stations_files = write_chunked("stations", build_stations(), "stations", 450)
    write_json("places.json", build_places())
    write_json("index.json", {
        "retrievedAt": TODAY,
        "stats": stats_files,
        "stations": stations_files,
        "places": "places.json",
    })


if __name__ == "__main__":
    import urllib.parse
    main()
