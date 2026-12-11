-- 小学校まで歩いて何分？（053）の出典。時間は手元の npm run school-walk で計算して public/data/school-walk.json に置くので、テーブルは足さない。
-- 校区は 008 の reinfolib_xkt004（国土数値情報の小学校区）をそのまま使う
insert into public.data_sources (id, name, publisher, source_url, license, credit_text, period_label, checked_on, is_published)
values
  (
    'gsi_vector_tile_buildings',
    'ベクトルタイル（建物）',
    '国土地理院',
    'https://maps.gsi.go.jp/development/vt.html',
    '国土地理院コンテンツ利用規約（CC BY 4.0 互換）',
    '出典：国土地理院ベクトルタイル提供実験（https://maps.gsi.go.jp/development/vt.html）の建物データを加工して作成（45㎡以上の壁のある建物を家とみなし、小学校まで歩く時間を計算した）',
    '2026年12月11日に取得',
    '2026-12-11'::date,
    true
  ),
  (
    'gsi_pale_map',
    '地理院タイル（淡色地図）',
    '国土地理院',
    'https://maps.gsi.go.jp/development/ichiran.html',
    '国土地理院コンテンツ利用規約（CC BY 4.0 互換）',
    '出典：国土地理院 地理院タイル（淡色地図）（https://maps.gsi.go.jp/development/ichiran.html）',
    null,
    '2026-12-11'::date,
    true
  ),
  (
    'osm_highways',
    'OpenStreetMap の道',
    'OpenStreetMap contributors',
    'https://www.openstreetmap.org/copyright',
    'ODbL 1.0',
    '© OpenStreetMap contributors（https://www.openstreetmap.org/copyright）。ODbL（https://opendatacommons.org/licenses/odbl/）。道のデータから、家から小学校までの道のりを計算して作成。計算した升目ごとの時間（/data/school-walk.json）も ODbL で提供します',
    '2026年12月11日に取得',
    '2026-12-11'::date,
    true
  );
