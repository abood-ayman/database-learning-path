-- seed.sql
-- Practice data for the Database Learning Path playground.
-- ALL DATA IS MADE UP. No real people, companies or projects.
-- Theme: a small construction-records tracker (sites, workers, daily reports,
-- welding checks), similar in spirit to the records_db project in the
-- sql-practice repo, but a separate, simpler dataset built for this program.
-- Runs in SQLite (and in the browser playground, which is SQLite compiled
-- to WebAssembly).

DROP TABLE IF EXISTS welding_records;
DROP TABLE IF EXISTS daily_reports;
DROP TABLE IF EXISTS workers;
DROP TABLE IF EXISTS sites;

CREATE TABLE sites (
  id          INTEGER PRIMARY KEY,
  name        TEXT NOT NULL,
  city        TEXT NOT NULL,
  opened_date TEXT NOT NULL           -- ISO date, YYYY-MM-DD
);

CREATE TABLE workers (
  id         INTEGER PRIMARY KEY,
  name       TEXT NOT NULL,
  role       TEXT NOT NULL,           -- e.g. 'welder', 'inspector', 'clerk'
  site_id    INTEGER REFERENCES sites(id),
  hired_date TEXT NOT NULL
);

CREATE TABLE daily_reports (
  id          INTEGER PRIMARY KEY,
  site_id     INTEGER NOT NULL REFERENCES sites(id),
  report_date TEXT NOT NULL,
  units       INTEGER NOT NULL CHECK (units >= 0),
  hours       REAL    NOT NULL CHECK (hours > 0),
  notes       TEXT
);

CREATE TABLE welding_records (
  id         INTEGER PRIMARY KEY,
  report_id  INTEGER NOT NULL REFERENCES daily_reports(id),
  weld_count INTEGER NOT NULL CHECK (weld_count >= 0),
  passed     INTEGER NOT NULL CHECK (passed IN (0, 1))
);

INSERT INTO sites (id, name, city, opened_date) VALUES
  (1, 'North Dock',      'Tanta',    '2025-01-15'),
  (2, 'Canal Yard',      'Ismailia', '2025-03-02'),
  (3, 'South Terminal',  'Tanta',    '2025-06-20'),
  (4, 'West Depot',      'Port Said','2025-09-10');

INSERT INTO workers (id, name, role, site_id, hired_date) VALUES
  (1, 'Omar Hassan',   'welder',    1, '2025-01-20'),
  (2, 'Sara Adel',     'inspector', 1, '2025-02-01'),
  (3, 'Karim Nabil',   'welder',    2, '2025-03-05'),
  (4, 'Mona Fathy',    'clerk',     1, '2025-01-25'),
  (5, 'Hassan Ali',    'welder',    3, '2025-06-25'),
  (6, 'Dina Samir',    'inspector', 2, '2025-04-10'),
  (7, 'Tarek Mostafa', 'clerk',     3, '2025-07-01'),
  (8, 'Laila Gamal',   'welder',    4, '2025-09-15');

INSERT INTO daily_reports (id, site_id, report_date, units, hours, notes) VALUES
  ( 1, 1, '2025-10-01', 12, 8.0, 'normal day'),
  ( 2, 1, '2025-10-02', 15, 8.5, NULL),
  ( 3, 1, '2025-10-03',  9, 7.0, 'rain delay'),
  ( 4, 2, '2025-10-01', 20, 9.0, NULL),
  ( 5, 2, '2025-10-02', 18, 8.0, 'normal day'),
  ( 6, 3, '2025-10-01',  7, 6.5, 'late start'),
  ( 7, 3, '2025-10-02', 11, 8.0, NULL),
  ( 8, 3, '2025-10-03', 13, 8.0, 'normal day'),
  ( 9, 1, '2025-10-06', 16, 9.0, NULL),
  (10, 1, '2025-10-07', 14, 8.0, 'normal day'),
  (11, 2, '2025-10-06', 22, 9.5, 'double shift'),
  (12, 2, '2025-10-07', 19, 8.0, NULL),
  (13, 4, '2025-10-05', 10, 7.5, 'first report'),
  (14, 4, '2025-10-06', 12, 8.0, NULL),
  (15, 3, '2025-10-06', 15, 8.5, 'normal day'),
  (16, 1, '2025-10-08', 13, 8.0, NULL),
  (17, 2, '2025-10-08', 21, 9.0, 'normal day'),
  (18, 3, '2025-10-08', 12, 8.0, NULL),
  (19, 4, '2025-10-08', 11, 7.5, NULL),
  (20, 1, '2025-10-09', 17, 8.5, 'good day'),
  (21, 2, '2025-10-09', 23, 9.0, NULL),
  (22, 3, '2025-10-09', 10, 7.0, 'equipment check'),
  (23, 4, '2025-10-09', 13, 8.0, 'normal day'),
  (24, 1, '2025-10-10', 15, 8.0, NULL),
  (25, 2, '2025-10-10', 20, 8.5, 'normal day');

INSERT INTO welding_records (id, report_id, weld_count, passed) VALUES
  ( 1,  1, 30, 1),
  ( 2,  2, 35, 1),
  ( 3,  3, 22, 0),
  ( 4,  4, 40, 1),
  ( 5,  5, 38, 1),
  ( 6,  6, 15, 1),
  ( 7,  7, 26, 1),
  ( 8,  8, 28, 1),
  ( 9,  9, 33, 1),
  (10, 10, 31, 0),
  (11, 11, 44, 1),
  (12, 12, 36, 1),
  (13, 13, 20, 1),
  (14, 14, 24, 1),
  (15, 15, 29, 1),
  (16, 16, 30, 1),
  (17, 17, 42, 1),
  (18, 18, 27, 0),
  (19, 19, 25, 1),
  (20, 20, 34, 1);

-- Messy supplier feed used in Level 6 (real-world data cleaning). Made up on purpose:
-- inconsistent site spellings, missing values, one duplicated row, four date formats.
CREATE TABLE supplier_feed (
  shipment_id INTEGER PRIMARY KEY,
  site        TEXT,
  qty         INTEGER,
  delivered_on TEXT,
  supplier    TEXT
);
INSERT INTO supplier_feed VALUES
  (1001, 'canal yard',     12,   '9/10/2025',   'Delta Mills'),
  (1002, 'NORTH DOCK',     20,   '2025-10-10',  'Delta Mills'),
  (1003, 'South Terminal', NULL, 'Oct 12 2025', 'Harbor Foods'),
  (1004, 'west depot',     8,    '13/10/2025',  'Harbor Foods'),
  (1005, 'Canal Yard',     15,   '2025-10-15',  'Delta Mills'),
  (1006, 'Canal Yard',     15,   '2025-10-15',  'Delta Mills'),
  (1007, 'North Dock',     NULL, '18/10/2025',  'Sunrise Grains'),
  (1008, 'SOUTH TERMINAL', 25,   '19/10/2025',  'Sunrise Grains'),
  (1009, 'West Depot',     11,   '2025/10/21',  'Delta Mills'),
  (1010, 'Canal Yard',     9,    NULL,          'Harbor Foods'),
  (1011, 'North Dock',     14,   '2025-10-24',  'Sunrise Grains'),
  (1012, 'South Terminal', 19,   '25/10/2025',  'Delta Mills'),
  (1013, 'west  depot',    7,    '2025-10-27',  'Harbor Foods'),
  (1014, 'Canal Yard',     18,   '28/10/2025',  'Sunrise Grains'),
  (1015, 'NORTH DOCK',     22,   '2025-10-30',  'Delta Mills'),
  (1016, 'South Terminal', 13,   '31/10/2025',  'Sunrise Grains');

-- Level 7 data: sensor readings (20,000 generated rows, deterministic), staff logins, maintenance windows.
CREATE TABLE readings (
  id         INTEGER PRIMARY KEY,
  machine_id INTEGER NOT NULL,
  ts         TEXT NOT NULL,   -- ISO datetime
  temp       REAL NOT NULL,
  rpm        INTEGER NOT NULL
);
INSERT INTO readings (machine_id, ts, temp, rpm)
WITH RECURSIVE g(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM g WHERE i < 20000)
SELECT
  1 + (i % 8),
  strftime('%Y-%m-%d %H:%M:%S', '2025-10-01 00:00:00', '+' || (i * 37) || ' seconds'),
  55.0 + (i % 40) + ((i * 7) % 10) / 10.0,
  1200 + (i % 400)
FROM g;

CREATE TABLE logins (
  id INTEGER PRIMARY KEY,
  user_name TEXT NOT NULL,
  login_ts  TEXT NOT NULL
);
INSERT INTO logins (user_name, login_ts) VALUES
  ('mariam', '2025-10-06 08:02:00'),
  ('mariam', '2025-10-06 08:19:00'),
  ('mariam', '2025-10-06 08:44:00'),
  ('mariam', '2025-10-06 11:10:00'),
  ('mariam', '2025-10-06 11:25:00'),
  ('omar',   '2025-10-06 09:00:00'),
  ('omar',   '2025-10-06 09:10:00'),
  ('omar',   '2025-10-06 14:00:00'),
  ('salma',  '2025-10-07 08:30:00'),
  ('salma',  '2025-10-07 08:50:00'),
  ('salma',  '2025-10-07 08:59:00'),
  ('salma',  '2025-10-07 09:40:00');

CREATE TABLE maintenance_windows (
  id INTEGER PRIMARY KEY,
  site_id  INTEGER NOT NULL REFERENCES sites(id),
  start_ts TEXT NOT NULL,
  end_ts   TEXT NOT NULL,
  job      TEXT NOT NULL
);
INSERT INTO maintenance_windows (site_id, start_ts, end_ts, job) VALUES
  (1, '2025-10-06 08:00:00', '2025-10-06 10:00:00', 'pump service'),
  (1, '2025-10-06 09:30:00', '2025-10-06 11:00:00', 'belt inspection'),
  (1, '2025-10-08 08:00:00', '2025-10-08 09:00:00', 'sensor swap'),
  (2, '2025-10-07 12:00:00', '2025-10-07 13:00:00', 'gate paint');
