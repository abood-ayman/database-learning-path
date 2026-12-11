---
title: Level 4 - Design
---

# Level 4: Design — build tables that protect themselves

**Builds on:** [Level 3 - Reports](level-3.html)
**Time:** about 5-7 hours total, split over days.
**Next:** [Level 5 - Intermediate SQL](level-5.html)

## Goal

Anyone can query a good database. Fewer people can design one. After this level you can turn a real-world description into tables: primary and foreign keys, normalization to 3NF, an ERD, and constraints, triggers and views that make bad data impossible instead of merely noticed.

## 1. The disease: one wide table

A beginner stores everything in one grid:

```sql
CREATE TABLE reports_wide (
  id INTEGER PRIMARY KEY,
  site_name TEXT, site_city TEXT,
  report_date TEXT, units INTEGER,
  worker_name TEXT, worker_role TEXT
);
INSERT INTO reports_wide VALUES
  (1,'North Dock','Tanta','2025-10-01',12,'Omar Hassan','welder'),
  (2,'North Dock','Tanta','2025-10-02',15,'Omar Hassan','welder'),
  (3,'Canal Yard','Ismailia','2025-10-01',20,'Karim Nabil','welder');
```

"Tanta" and "Omar Hassan, welder" are stored again on every row. Three problems follow:

- **Update anomaly:** the site gets renamed → you must find and fix every row, and if you miss one the data disagrees with itself.
- **Insert anomaly:** a new site with no reports yet has nowhere to live.
- **Delete anomaly:** delete the last report of a site → the site itself vanishes.

**Normalization** is the cure, in three steps:

- **1NF — atomic values, no repeating groups:** one fact per cell (no "Omar, Sara" in one worker cell).
- **2NF — when the key has several columns, every non-key column depends on the whole key, not just part of it:** e.g. in a table keyed by (report_id, worker_id), a worker's role depends only on the worker → it moves to `workers`. (With a one-column key, 2NF holds automatically.)
- **3NF — no column depends on another non-key column:** city depends on site_name, not on the report id → it lives only in `sites`.

The result is exactly the design our seed data uses: `sites`, `workers`, `daily_reports`, `welding_records`, connected by keys. (Deep dive with before/after: `notes/database_design_basics.md`.)

<figure class="diagram">
<svg viewBox="0 0 560 190" role="img" aria-label="Normalization: one wide table with repeated site names is split into a sites table and a reports table linked by site_id" style="max-width:100%;height:auto;font-family:sans-serif;font-size:13px">
<text x="10" y="18" font-weight="bold">One wide table (site text repeated)</text>
<rect x="10" y="26" width="200" height="22" fill="#ffe3e3" stroke="#c0392b"/><text x="16" y="42">North Dock | zone A | 12</text>
<rect x="10" y="52" width="200" height="22" fill="#ffe3e3" stroke="#c0392b"/><text x="16" y="68">North Dock | zone A | 9</text>
<rect x="10" y="78" width="200" height="22" fill="#ffe3e3" stroke="#c0392b"/><text x="16" y="94">Canal Yard | zone B | 7</text>
<text x="10" y="125" fill="#c0392b">A typo in a name = edit many rows.</text>
<text x="235" y="68" font-size="22">&#8594;</text>
<text x="290" y="18" font-weight="bold">sites</text>
<rect x="290" y="26" width="110" height="22" fill="#ddf4e4" stroke="#2a7d46"/><text x="296" y="42">1 | North Dock</text>
<rect x="290" y="52" width="110" height="22" fill="#ddf4e4" stroke="#2a7d46"/><text x="296" y="68">2 | Canal Yard</text>
<text x="430" y="18" font-weight="bold">reports</text>
<rect x="430" y="26" width="120" height="22" fill="#e8f0fe" stroke="#2563eb"/><text x="436" y="42">site_id 1 | 12</text>
<rect x="430" y="52" width="120" height="22" fill="#e8f0fe" stroke="#2563eb"/><text x="436" y="68">site_id 1 | 9</text>
<rect x="430" y="78" width="120" height="22" fill="#e8f0fe" stroke="#2563eb"/><text x="436" y="94">site_id 2 | 7</text>
<text x="290" y="125" fill="#2a7d46">Fix a name once.</text>
<text x="10" y="170">Illustrative rows (not the exact site data). The reports point to a site by id.</text>
</svg>
<figcaption>Normalization: store each fact once and point to it with a key.</figcaption>
</figure>

## 2. Constraints — rules the database enforces forever

```sql
PRAGMA foreign_keys = ON;   -- SQLite only: foreign keys are OFF until you turn them on
CREATE TABLE courses_ok (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL UNIQUE,
  hours INTEGER CHECK (hours > 0),
  site_id INTEGER REFERENCES sites(id)
);
```

Now watch the database say no (these three errors are the point — real output):

```
INSERT ... VALUES (2, 'SQL', 5, 1);    → Error: UNIQUE constraint failed: courses_ok.title
INSERT ... VALUES (3, 'Bad', -2, 1);   → Error: CHECK constraint failed: hours > 0
INSERT ... VALUES (4, 'Ghost', 5, 999);→ Error: FOREIGN KEY constraint failed
```

Only the valid row survived:

```
id  title  hours  site_id
--  -----  -----  -------
1   SQL    10     1
```

Note: in SQLite, foreign key enforcement needs `PRAGMA foreign_keys = ON;` per connection (it is OFF by default, in the playground too, so the block above turns it on first; remember to do the same in your own files). SQL Server and PostgreSQL enforce by default. (Deep dive: exercises 03, 25, 49.)

## 3. Draw it first — the ERD

An ERD (entity-relationship diagram) is the design on one page. Ours:

```
sites ──< workers            (one site has many workers)
sites ──< daily_reports      (one site has many reports)
daily_reports ──< welding_records   (one report has many weld checks)
```

`──<` reads "one to many". Draw this on paper **before** writing CREATE TABLE. If you cannot draw the arrows, you do not understand the data yet. Level 0's spreadsheet task was practice for exactly this.

## 4. Views — a saved query that looks like a table

```sql
CREATE VIEW site_totals AS
SELECT s.name, SUM(r.units) AS units
FROM sites s JOIN daily_reports r ON r.site_id = s.id
GROUP BY s.name;

SELECT * FROM site_totals ORDER BY units DESC LIMIT 2;
```

```
name        units
----------  -----
Canal Yard  143
North Dock  111
```

A view stores no data — it re-runs its query every time, so it is always up to date. Use views to give people (and programs) a stable, simple shape over complicated joins. (Deep dive: exercise 06.)

## 5. Triggers — automatic reactions to changes

Log every change to a report's units, without anyone remembering to:

```sql
CREATE TABLE audit_log (
  id INTEGER PRIMARY KEY,
  report_id INTEGER, old_units INTEGER, new_units INTEGER, changed_at TEXT
);

CREATE TRIGGER log_units_change
AFTER UPDATE OF units ON daily_reports
WHEN OLD.units <> NEW.units
BEGIN
  INSERT INTO audit_log (report_id, old_units, new_units, changed_at)
  VALUES (OLD.id, OLD.units, NEW.units, datetime('now'));
END;
```

Real run: `UPDATE daily_reports SET units = 99 WHERE id = 1;` wrote this row by itself:

```
report_id  old_units  new_units
---------  ---------  ---------
1          12         99
```

The `WHEN OLD.units <> NEW.units` guard means a no-op update (setting units to the value it already has) logs nothing — verified: after a no-op UPDATE the audit table's row count did not change. (Deep dive: exercises 10, 55.)

## Practice (from sql-practice — every file run in SQLite with real output)

1. [`03_constraints_index_tx.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/03_constraints_index_tx.sql) — CHECK, FOREIGN KEY, a transaction.
2. [`10_triggers_generated.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/10_triggers_generated.sql) — triggers and a generated column.
3. [`25_foreign_keys_on_delete.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/25_foreign_keys_on_delete.sql) — RESTRICT vs CASCADE vs SET NULL.
4. [`49_unique_and_partial_index.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/49_unique_and_partial_index.sql) — UNIQUE, composite, partial.
5. [`64_soft_delete_pattern.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/64_soft_delete_pattern.sql) — soft delete with a view.
6. [`68_add_column_backfill.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/68_add_column_backfill.sql) — changing a live table safely.
7. [`notes/database_design_basics.md`](https://github.com/abood-ayman/sql-practice/blob/main/notes/database_design_basics.md) — keys and 1NF-3NF with a before/after.
8. Case study: [`records_db/`](https://github.com/abood-ayman/sql-practice/tree/main/records_db) — a full small designed database with its ERD.

## Practice challenges

Auto-checked challenges for this level, with hints and a solved counter: [Level 4 in the problem bank](bank.html#level=4). Or browse [all challenges](bank.html).

## Quiz

<div class="mcq" data-key="l4q1" data-answer="b">
<p class="mcq-q">1. "Every non-key column must depend on the whole key, not part of it" is...</p>
<button class="mcq-opt" data-opt="a">1NF</button>
<button class="mcq-opt" data-opt="b">2NF</button>
<button class="mcq-opt" data-opt="c">3NF</button>
<button class="mcq-opt" data-opt="d">a foreign key</button>
<p class="mcq-why" hidden>1NF = atomic values; 2NF = depend on the whole key; 3NF = depend on nothing but the key.</p>
</div>

<div class="mcq" data-key="l4q2" data-answer="c">
<p class="mcq-q">2. A site with no reports yet "has nowhere to live" in the wide table. That is...</p>
<button class="mcq-opt" data-opt="a">an update anomaly</button>
<button class="mcq-opt" data-opt="b">a delete anomaly</button>
<button class="mcq-opt" data-opt="c">an insert anomaly</button>
<button class="mcq-opt" data-opt="d">a fan-out</button>
<p class="mcq-why" hidden>Three anomalies: update (fix the same fact in many rows), insert (nowhere to put a thing with no partner rows), delete (losing a thing when its last partner row goes).</p>
</div>

<div class="mcq" data-key="l4q3" data-answer="c">
<p class="mcq-q">3. Which constraint rejects hours = -2?</p>
<button class="mcq-opt" data-opt="a">UNIQUE</button>
<button class="mcq-opt" data-opt="b">NOT NULL</button>
<button class="mcq-opt" data-opt="c">CHECK (hours &gt; 0)</button>
<button class="mcq-opt" data-opt="d">REFERENCES</button>
<p class="mcq-why" hidden>CHECK tests a rule on the row's values. UNIQUE stops repeats, REFERENCES stops pointing at missing rows.</p>
</div>

<div class="mcq" data-key="l4q4" data-answer="b">
<p class="mcq-q">4. A view...</p>
<button class="mcq-opt" data-opt="a">copies data into a faster table</button>
<button class="mcq-opt" data-opt="b">is a saved query that re-runs each time, so it is always current</button>
<button class="mcq-opt" data-opt="c">only works on one table</button>
<button class="mcq-opt" data-opt="d">cannot be filtered with WHERE</button>
<p class="mcq-why" hidden>No stored copy: query the view and the database runs its definition against live data.</p>
</div>

<div class="mcq" data-key="l4q5" data-answer="a">
<p class="mcq-q">5. In SQLite, foreign keys are enforced...</p>
<button class="mcq-opt" data-opt="a">only after PRAGMA foreign_keys = ON per connection</button>
<button class="mcq-opt" data-opt="b">always, like every database</button>
<button class="mcq-opt" data-opt="c">never</button>
<button class="mcq-opt" data-opt="d">only in STRICT tables</button>
<p class="mcq-why" hidden>A real SQLite gotcha. SQL Server and PostgreSQL enforce them by default.</p>
</div>

<div class="mcq" data-key="l4q6" data-answer="b">
<p class="mcq-q">6. You want every units change logged automatically. Use...</p>
<button class="mcq-opt" data-opt="a">a view</button>
<button class="mcq-opt" data-opt="b">a trigger on UPDATE OF units</button>
<button class="mcq-opt" data-opt="c">a CHECK constraint</button>
<button class="mcq-opt" data-opt="d">a UNIQUE index</button>
<p class="mcq-why" hidden>Triggers fire on INSERT/UPDATE/DELETE. The WHEN clause can skip no-op changes.</p>
</div>

## Level project: design a small real database

Pick one: a clinic (patients, visits, treatments), a small shop (products, orders, order lines), or a training center (students, courses, enrollments).

1. Draw the ERD on paper: at least 3 tables, one many-to-many.
2. Write the CREATE TABLE statements with: a primary key per table, at least two foreign keys, one UNIQUE, one CHECK, one NOT NULL beyond the keys.
3. Insert 3-5 made-up rows per table.
4. Prove the guards work: one INSERT that violates each constraint, each rejected, quoted in a comment.
5. Add one view (a useful join) and one trigger (an audit log or a rule).
6. Save as `my_design.sql`, runnable top to bottom, with the ERD described in a comment at the top.

## Done when

<label class="task"><input type="checkbox" class="save-check" data-key="l4-done-1"> I can explain 1NF, 2NF, 3NF and the three anomalies with my own example</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l4-done-2"> I can write CREATE TABLE with PRIMARY KEY, REFERENCES, UNIQUE, CHECK, NOT NULL from memory</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l4-done-3"> I can draw an ERD before building, and say when a junction table is needed</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l4-done-4"> I can write a view and a trigger and say what each is for</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l4-done-5"> I finished the design project and the 6 practice files, the design notes and the case study</label>

**Next:** [Level 5 - Intermediate SQL](level-5.html)

إعداد Abdullah Ayman بمساعدة رفيق، مساعدي.

<link rel="stylesheet" href="site.css">
<script src="learn.js"></script>
<script src="tryit.js"></script>
