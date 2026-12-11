---
title: Level 6 - Real-World Data
---

# Level 6: Real-World Data

**Builds on:** [Level 5 - Intermediate SQL](level-5.html)
**Time:** about 5-7 hours total, split over days.
**Next:** [Level 7 - Performance](level-7.html)

Everything so far used clean, made-up data. Real data is never like that: missing values, the same place spelled six ways, rows copied twice, dates in four formats. This level teaches you to find those problems and fix them in SQL, in small steps you can verify. This is what most database work actually looks like.

> **Practice data:** the [playground](playground.html) now includes a `supplier_feed` table: 16 shipment rows with deliberate problems (inconsistent site names, missing quantities, one duplicated row, mixed date formats). All of it is made up.

---

## NULL means unknown, not zero

`NULL` is the most misunderstood value in SQL. It does not mean 0, and it does not mean empty text. It means "we do not know." That changes how comparisons behave:

```sql
SELECT COUNT(*) AS total_rows,
       SUM(CASE WHEN qty > 10  THEN 1 ELSE 0 END) AS over_10,
       SUM(CASE WHEN qty <= 10 THEN 1 ELSE 0 END) AS not_over_10,
       SUM(CASE WHEN qty IS NULL THEN 1 ELSE 0 END) AS unknown
FROM supplier_feed;
```
```
total_rows  over_10  not_over_10  unknown
16          11       3            2
```

11 + 3 is 14, not 16. The two NULL-quantity rows fail **both** `qty > 10` and `qty <= 10`, because "we do not know" is not greater-than-10 and not less-or-equal-10 either. This is called three-valued logic: every comparison can be true, false, or unknown.

Rules that follow, and that will bite you if you forget them:

- `qty = NULL` is never true. Use `qty IS NULL` / `qty IS NOT NULL`.
- `COUNT(qty)` skips NULLs; `COUNT(*)` counts rows. On the raw feed: `COUNT(*)` = 16, `COUNT(qty)` = 14.
- `SUM` and `AVG` skip NULLs silently. Sometimes that is what you want; sometimes it quietly changes your answer.
- `NOT IN` with a NULL inside the subquery returns nothing at all. Prefer `NOT EXISTS` when NULLs are possible (Level 5 covered both).

Two helpers for working with NULLs:

```sql
-- COALESCE: first non-NULL value wins (great for display)
SELECT shipment_id, COALESCE(CAST(qty AS TEXT), 'unknown') AS qty_shown
FROM supplier_feed WHERE qty IS NULL;
```
```
shipment_id  qty_shown
1003         unknown
1007         unknown
```

```sql
-- NULLIF: turns a value into NULL when it matches (great for blank-ish data)
SELECT NULLIF('', '') IS NULL    AS blank_becomes_null,   -- 1
       NULLIF(' x ', ' ') IS NOT NULL AS x_survives;      -- 1
```

A classic pipeline pattern: `COALESCE(NULLIF(TRIM(col), ''), 'not provided')` — trim spaces, turn empty text into NULL, then label it for display.

---

## Duplicates

Real feeds resend rows. Find them by grouping on the columns that should be unique:

```sql
SELECT site, qty, delivered_on, COUNT(*) AS copies
FROM supplier_feed
GROUP BY site, qty, delivered_on
HAVING COUNT(*) > 1;
```
```
site        qty  delivered_on  copies
Canal Yard  15   2025-10-15    2
```

Shipment 1005 was sent twice (as 1006). To keep one copy of each row, delete everything except the lowest `rowid` per group (rowid is SQLite's built-in row number):

```sql
DELETE FROM supplier_feed
WHERE rowid NOT IN (
  SELECT MIN(rowid) FROM supplier_feed
  GROUP BY site, qty, delivered_on
);
```

Careful: duplicates are not always obvious. If the two copies had different quantities, grouping on quantity would miss them. Decide *which columns define "the same thing"* before you delete anything, and count first (`HAVING COUNT(*) > 1`) so you know how much you are about to remove.

---

## Cleaning in small, checkable steps

The feed has more problems. Look before you fix:

```sql
SELECT site, COUNT(*) FROM supplier_feed GROUP BY site ORDER BY site;
```
```
site            COUNT(*)
Canal Yard      4
NORTH DOCK      2
North Dock      2
SOUTH TERMINAL  1
South Terminal  3
West Depot      1
canal yard      1
west  depot     1
west depot      1
```

Four sites, nine spellings (note `west  depot` with a double space). `TRIM` only removes spaces at the **start and end** of the text, so it does not fix a double space in the **middle**. That needs `REPLACE(site, '  ', ' ')`, which swaps two spaces for one (the stage 1 query below uses both). And the dates:

```sql
SELECT DISTINCT
  CASE
    WHEN delivered_on IS NULL THEN 'missing'
    WHEN delivered_on LIKE '____-__-__' THEN 'ISO 2025-10-10'
    WHEN delivered_on LIKE '____/__/__' THEN 'ISO slashes 2025/10/21'
    WHEN delivered_on LIKE '% %' THEN 'month name Oct 12 2025'
    ELSE 'day/month/year 9/10/2025'
  END AS format,
  COUNT(*)
FROM supplier_feed GROUP BY 1 ORDER BY 1;
```
```
format                     COUNT(*)
ISO 2025-10-10             6
ISO slashes 2025/10/21     1
day/month/year 9/10/2025   7
missing                    1
month name Oct 12 2025     1
```

The cleaning habit that saves you: **do it in stages, one problem at a time, and verify after every stage.** Do not try to fix everything in one giant query you cannot check.

**Stage 1: copy into a working table with site names normalized.** `TRIM` removes edge spaces, `REPLACE(..., '  ', ' ')` fixes the double space, and a CASE maps every spelling to the official name:

```sql
CREATE TABLE shipments_clean AS
SELECT
  shipment_id,
  CASE
    WHEN UPPER(REPLACE(TRIM(site), '  ', ' ')) LIKE '%CANAL%' THEN 'Canal Yard'
    WHEN UPPER(REPLACE(TRIM(site), '  ', ' ')) LIKE '%NORTH%' THEN 'North Dock'
    WHEN UPPER(REPLACE(TRIM(site), '  ', ' ')) LIKE '%SOUTH%' THEN 'South Terminal'
    WHEN UPPER(REPLACE(TRIM(site), '  ', ' ')) LIKE '%WEST%'  THEN 'West Depot'
  END AS site,
  qty,
  delivered_on AS raw_date
FROM supplier_feed;
```

**Stage 2: dates, easiest format first.** Add an `iso_date` column and fill it in passes:

```sql
ALTER TABLE shipments_clean ADD COLUMN iso_date TEXT;

-- already ISO: copy as-is (6 rows)
UPDATE shipments_clean SET iso_date = raw_date
WHERE raw_date LIKE '____-__-__';

-- ISO with slashes: swap the separators (1 row)
UPDATE shipments_clean SET iso_date = REPLACE(raw_date, '/', '-')
WHERE raw_date LIKE '____/__/__';

-- month-name form 'Oct 12 2025': month is known, pull the day (1 row)
UPDATE shipments_clean
SET iso_date = '2025-10-' || printf('%02d', CAST(substr(raw_date, 5, 2) AS INT))
WHERE iso_date IS NULL AND raw_date LIKE '% %';
```

Each `WHERE iso_date IS NULL` in the later passes means "only rows not yet fixed", so passes never undo each other.

**Stage 3: the hard format, day/month/year.** Split on `/` with `instr`, then reassemble with `printf` so months and days are zero-padded:

```sql
UPDATE shipments_clean
SET iso_date =
  printf('%04d', CAST(substr(raw_date, instr(raw_date,'/') + instr(substr(raw_date, instr(raw_date,'/')+1), '/') + 1) AS INT)) || '-' ||
  printf('%02d', CAST(substr(substr(raw_date, instr(raw_date,'/')+1), 1, instr(substr(raw_date, instr(raw_date,'/')+1), '/')-1) AS INT)) || '-' ||
  printf('%02d', CAST(substr(raw_date, 1, instr(raw_date,'/')-1) AS INT))
WHERE iso_date IS NULL AND raw_date IS NOT NULL;
```

Ugly? Yes. That is the honest version of this work: text dates arrive in whatever shape the sender liked, and you parse them piece by piece. (In PostgreSQL or SQL Server you would use real date parsing instead of string surgery — Level 8 shows dialect differences.)

**Stage 4: verify before you trust it.**

```sql
SELECT shipment_id, raw_date, iso_date FROM shipments_clean ORDER BY shipment_id;
```
```
shipment_id  raw_date     iso_date
1001         9/10/2025    2025-10-09
1002         2025-10-10   2025-10-10
1003         Oct 12 2025  2025-10-12
1004         13/10/2025   2025-10-13
1005         2025-10-15   2025-10-15
1006         2025-10-15   2025-10-15
1007         18/10/2025   2025-10-18
1008         19/10/2025   2025-10-19
1009         2025/10/21   2025-10-21
1010                      (NULL)
1011         2025-10-24   2025-10-24
1012         25/10/2025   2025-10-25
1013         2025-10-27   2025-10-27
1014         28/10/2025   2025-10-28
1015         2025-10-30   2025-10-30
1016         31/10/2025   2025-10-31
```

And a machine check that catches anything the eye misses:

```sql
SELECT COUNT(*) FROM shipments_clean
WHERE iso_date IS NOT NULL AND iso_date NOT LIKE '____-__-__';
```
```
0
```

**Stage 5: dedupe and summarize.** The Stage 4 table above shows all 16 rows, including the duplicate (1005 and 1006). Remove the copy from `shipments_clean` the same way as in the duplicates section, now using the cleaned columns. This leaves 15 rows (1006 is gone):

```sql
DELETE FROM shipments_clean
WHERE rowid NOT IN (
  SELECT MIN(rowid) FROM shipments_clean GROUP BY site, qty, iso_date
);
```

Now the data is trustworthy enough to answer questions:

```sql
SELECT site, SUM(qty) AS total_qty
FROM shipments_clean
GROUP BY site
ORDER BY total_qty DESC;
```
```
site            total_qty
South Terminal  57
North Dock      56
Canal Yard      54
West Depot      26
```

Note what the cleaning decisions did to the answer: the duplicate Canal Yard row is gone (it would have added a phantom 15), and the two unknown quantities are skipped by SUM rather than treated as zero. `SELECT COUNT(qty), SUM(qty), COUNT(*) - COUNT(qty) FROM shipments_clean` returns 13, 193, 2: thirteen known quantities totaling 193, two unknown.

---

## Transactions and upserts

Cleaning steps change data, so wrap a batch of changes in a **transaction**: either every change lands, or none do. `BEGIN` starts one, `COMMIT` saves, `ROLLBACK` throws everything away.

```sql
BEGIN;
CREATE TABLE shipments_clean AS
  SELECT shipment_id, site, qty, delivered_on FROM supplier_feed;
DELETE FROM shipments_clean
WHERE rowid NOT IN (SELECT MIN(rowid) FROM shipments_clean GROUP BY site, qty, delivered_on);
SELECT COUNT(*) FROM shipments_clean;   -- 15, inside the transaction
ROLLBACK;                                -- changed my mind
SELECT COUNT(*) FROM sqlite_master WHERE name = 'shipments_clean';   -- 0: as if nothing happened
```

Run your checks *inside* the transaction (the COUNT above), and only COMMIT when they pass. If a cleaning step goes wrong, ROLLBACK and the database is untouched. This is how you experiment on real data without fear.

The other everyday write pattern is the **upsert**: insert a row, but update it if the key already exists.

```sql
CREATE TABLE stock_counts (site TEXT PRIMARY KEY, counted_units INTEGER);
INSERT INTO stock_counts VALUES ('Canal Yard', 100), ('North Dock', 80);

INSERT INTO stock_counts VALUES ('Canal Yard', 140)
ON CONFLICT(site) DO UPDATE SET counted_units = excluded.counted_units;

SELECT * FROM stock_counts ORDER BY site;
```
```
site        counted_units
Canal Yard  140
North Dock  80
```

`excluded` means "the row I tried to insert". Without the upsert, the second INSERT would fail with a uniqueness error (Level 4's constraints doing their job).

---

<figure class="diagram">
<svg viewBox="0 0 560 170" role="img" aria-label="Transaction: two updates inside BEGIN and COMMIT either both happen, or an error rolls both back" style="max-width:100%;height:auto;font-family:sans-serif;font-size:13px">
<text x="10" y="18" font-weight="bold">BEGIN; update A; update B; COMMIT;</text>
<rect x="10" y="30" width="120" height="30" fill="#e8f0fe" stroke="#2563eb"/><text x="20" y="50">update A</text>
<rect x="150" y="30" width="120" height="30" fill="#e8f0fe" stroke="#2563eb"/><text x="160" y="50">update B</text>
<line x1="130" y1="45" x2="150" y2="45" stroke="#555"/>
<line x1="270" y1="45" x2="320" y2="20" stroke="#2a7d46" stroke-width="2"/><rect x="320" y="6" width="220" height="26" fill="#ddf4e4" stroke="#2a7d46"/><text x="328" y="24">COMMIT: both changes saved</text>
<line x1="270" y1="45" x2="320" y2="85" stroke="#c0392b" stroke-width="2"/><rect x="320" y="72" width="220" height="26" fill="#ffe3e3" stroke="#c0392b"/><text x="328" y="90">error: ROLLBACK, neither saved</text>
<text x="10" y="135">Never one saved without the other. That is the whole point of a transaction.</text>
</svg>
<figcaption>Transactions: all or nothing.</figcaption>
</figure>

## Importing real files

The feed above ships inside the playground database so you can practice in the browser. When you have your own CSV file, `sqlite3` imports it directly:

```
sqlite3 mydata.db
sqlite> .mode csv
sqlite> .import shipments.csv raw_shipments
sqlite> SELECT COUNT(*) FROM raw_shipments;
```

Every column arrives as TEXT (that is normal — types come from *your* cleaning steps, not the file). Then the same staged routine applies: look, fix names, fix dates, dedupe, verify, summarize. The [sqlite3 docs](https://sqlite.org/cli.html#importing_csv_files) cover `.import` options like `--skip 1` for header rows.

---

## Quiz

Answers save on your device. Wrong answers let you retry.

<div class="mcq" data-key="l6q1" data-answer="a">
<p class="mcq-q">1. Why does COUNT(qty) return 14 on the 16-row supplier_feed?</p>
<button class="mcq-opt" data-opt="a">COUNT of a column skips NULL values; two quantities are NULL</button>
<button class="mcq-opt" data-opt="b">Two rows have quantity 0, and COUNT skips zeros</button>
<button class="mcq-opt" data-opt="c">COUNT stops counting when it hits a duplicate</button>
<button class="mcq-opt" data-opt="d">TEXT columns cannot be counted</button>
<p class="mcq-why" hidden>COUNT(column) counts non-NULL values only; COUNT(*) counts rows. The two NULL quantities are invisible to COUNT(qty).</p>
</div>
<div class="mcq" data-key="l6q2" data-answer="c">
<p class="mcq-q">2. qty = NULL returns...</p>
<button class="mcq-opt" data-opt="a">true for the two missing rows</button>
<button class="mcq-opt" data-opt="b">false for the two missing rows</button>
<button class="mcq-opt" data-opt="c">never true for any row - NULL only matches with IS NULL</button>
<button class="mcq-opt" data-opt="d">an error</button>
<p class="mcq-why" hidden>NULL never equals anything, not even NULL. Any comparison with NULL is unknown, and unknown is not true.</p>
</div>
<div class="mcq" data-key="l6q3" data-answer="c">
<p class="mcq-q">3. Why clean data in staged UPDATEs instead of one giant query?</p>
<button class="mcq-opt" data-opt="a">SQL does not allow more than one transformation per query</button>
<button class="mcq-opt" data-opt="b">UPDATE is always faster than SELECT</button>
<button class="mcq-opt" data-opt="c">You can verify each stage before trusting it, and stages never undo each other</button>
<button class="mcq-opt" data-opt="d">Staging is only a style preference with no practical effect</button>
<p class="mcq-why" hidden>Staged updates let you verify row counts and spot-check values after each pass. One giant query either works perfectly or leaves you guessing where it went wrong.</p>
</div>
<div class="mcq" data-key="l6q4" data-answer="d">
<p class="mcq-q">4. Before deleting duplicate rows you should first...</p>
<button class="mcq-opt" data-opt="a">Delete one row and see if anything breaks</button>
<button class="mcq-opt" data-opt="b">Export the table to CSV</button>
<button class="mcq-opt" data-opt="c">Add an index on every column</button>
<button class="mcq-opt" data-opt="d">Count them with GROUP BY + HAVING COUNT(*) > 1 and decide which columns define "the same thing"</button>
<p class="mcq-why" hidden>Counting first tells you how many rows you are about to remove, and choosing the grouping columns is choosing what "the same thing" means. DELETE without that decision removes data on a guess.</p>
</div>
<div class="mcq" data-key="l6q5" data-answer="c">
<p class="mcq-q">5. COALESCE(qty, 0) in a SUM has the same result as SUM(qty) alone because...</p>
<button class="mcq-opt" data-opt="a">COALESCE makes the query faster</button>
<button class="mcq-opt" data-opt="b">SUM ignores zeros</button>
<button class="mcq-opt" data-opt="c">SUM skips NULLs anyway, and adding 0 changes nothing - but for AVG the two versions differ</button>
<button class="mcq-opt" data-opt="d">NULLs are already zeros internally</button>
<p class="mcq-why" hidden>SUM ignores NULLs, so replacing them with 0 adds nothing. But AVG divides by the count of non-NULL values: turning NULLs into 0 adds rows to the divisor and lowers the average.</p>
</div>
<div class="mcq" data-key="l6q6" data-answer="c">
<p class="mcq-q">6. After importing a CSV into sqlite3, every column is TEXT. This is...</p>
<button class="mcq-opt" data-opt="a">A bug in .import</button>
<button class="mcq-opt" data-opt="b">A sign the file is corrupted</button>
<button class="mcq-opt" data-opt="c">Normal - types come from your cleaning steps, not from the file</button>
<button class="mcq-opt" data-opt="d">Only true for small files</button>
<p class="mcq-why" hidden>A CSV is just text; sqlite3 cannot guess your types. Declaring types and parsing values is part of your cleaning work.</p>
</div>

---

## Level project: clean the supplier feed yourself

Open the [playground](playground.html) and work the raw `supplier_feed` table until you can:

<label class="task"><input type="checkbox" class="save-check" data-key="l6-done-1"> Find every NULL quantity and NULL date in <code>supplier_feed</code> with IS NULL</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l6-done-2"> Find the duplicated shipment with GROUP BY + HAVING</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l6-done-3"> Normalize the nine site spellings into the four official names with TRIM + CASE</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l6-done-4"> Convert all four date formats to ISO (run the staged UPDATEs on your own copy)</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l6-done-5"> Produce the per-site totals after deduping, and say exactly what changed vs. the raw feed</label>

Challenges **c6-1** to **c6-3** in the playground check you automatically (cleaning in one query, without building the clean table first).

---

## Practice challenges

Auto-checked challenges for this level: [Level 6 in the problem bank](bank.html#level=6). Or browse [all challenges](bank.html).

## Go deeper (free)

- [sqlite3 command-line docs](https://sqlite.org/cli.html) - `.import`, `.mode`, `.dump`, and the other shell commands used here
- [Use the Index, Luke: NULL](https://use-the-index-luke.com/sql/where-clause/null) - the clearest short read on three-valued logic
- CS50 SQL [week 1 and 2](https://cs50.harvard.edu/sql/) - cleaning and relating real datasets
- [sql-practice exercises 40-49](https://github.com/abood-ayman/sql-practice) - filtering and aggregation drills, now with an eye for dirty data

**Next:** [Level 7 - Performance](level-7.html)

إعداد Abdullah Ayman بمساعدة رفيق، مساعدي.

<link rel="stylesheet" href="site.css">
<script src="learn.js"></script>
<script src="tryit.js"></script>
