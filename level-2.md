---
title: Level 2 - Many tables
---

# Level 2: Many tables — relationships in practice

**Builds on:** [Level 1 - SQL basics](level-1.html)
**Time:** about 5-7 hours total, split over days.
**Next:** [Level 3 - Reports](level-3.html)

## Goal

Real databases spread facts across connected tables. After this level you can pull answers from several tables at once: INNER and LEFT JOIN, anti-joins (what has no match), set operations, many-to-many with a junction table — and you can spot and fix the fan-out trap that silently doubles your totals.

## 1. INNER JOIN — connect the tables

```sql
SELECT w.name, s.name AS site
FROM workers w JOIN sites s ON s.id = w.site_id
ORDER BY w.id;
```

```
name           site
-------------  --------------
Omar Hassan    North Dock
Sara Adel      North Dock
Karim Nabil    Canal Yard
Mona Fathy     North Dock
Hassan Ali     South Terminal
Dina Samir     Canal Yard
Tarek Mostafa  South Terminal
Laila Gamal    West Depot
```

`JOIN sites s ON s.id = w.site_id` says how the rows match: the worker's `site_id` must equal the site's `id`. `w` and `s` are short aliases for the table names. INNER JOIN (the default) keeps only rows that have a match on both sides.

```sql
SELECT s.name AS site, r.report_date, r.units
FROM sites s JOIN daily_reports r ON r.site_id = s.id
WHERE r.units > 15
ORDER BY r.units DESC LIMIT 5;
```

```
site        report_date  units
----------  -----------  -----
Canal Yard  2025-10-09   23
Canal Yard  2025-10-06   22
Canal Yard  2025-10-08   21
Canal Yard  2025-10-01   20
Canal Yard  2025-10-10   20
```

### Coming from Excel? This is VLOOKUP

In Excel you might have a `Workers` sheet with a `site_id` column and a `Sites` sheet with `id`, `name`, `city`. To pull each worker's city across you would write:

`=VLOOKUP(B2, Sites!A:C, 3, FALSE)`  (look up the id in B2, return column 3 = city)

The SQL version does the same for every worker at once:

```sql
SELECT w.name, s.city
FROM workers w
LEFT JOIN sites s ON s.id = w.site_id
ORDER BY w.id;
```

```
name           city
Omar Hassan    Tanta
Sara Adel      Tanta
Karim Nabil    Ismailia
Mona Fathy     Tanta
Hassan Ali     Tanta
Dina Samir     Ismailia
Tarek Mostafa  Tanta
Laila Gamal    Port Said
```

(Output from a real SQLite run on the practice data.) How the pieces map:

- `VLOOKUP(..., FALSE)` (exact match) is the `ON s.id = w.site_id` condition.
- A `#N/A` in Excel is a row with `NULL` in the looked-up column. That is why this uses `LEFT JOIN`: it keeps a worker even when no site matches, just like the row stays in Excel with `#N/A`. A plain `JOIN` would silently drop that worker.
- Excel copies the formula down by dragging; SQL needs no drag, the query covers every row.
- If the lookup table had two matching rows, `VLOOKUP` would return only the first, but `JOIN` returns both. Section 5 shows what that does to totals.

## 2. LEFT JOIN — keep the rows with no match

Reports 21-25 have no welding records yet. INNER JOIN would hide them; LEFT JOIN keeps them, with NULLs where the other table has nothing:

```sql
SELECT r.id, r.report_date, w.id AS weld_id
FROM daily_reports r LEFT JOIN welding_records w ON w.report_id = r.id
ORDER BY r.id DESC LIMIT 6;
```

```
id  report_date  weld_id
--  -----------  -------
25  2025-10-10
24  2025-10-10
23  2025-10-09
22  2025-10-09
21  2025-10-09
20  2025-10-09   20
```

**The anti-join** — "which reports have NO weld check?" — is a LEFT JOIN plus `IS NULL`:

<figure class="diagram">
<svg viewBox="0 0 560 250" role="img" aria-label="Anti-join diagram: report 20 has a weld check, reports 21 to 25 have none, so the LEFT JOIN gives NULL for them and the filter keeps those rows" style="max-width:100%;height:auto;font-family:sans-serif;font-size:13px">
<text x="20" y="20" font-weight="bold">daily_reports</text><text x="330" y="20" font-weight="bold">welding_records</text>
<rect x="20" y="30" width="110" height="26" fill="#ddf4e4" stroke="#2a7d46"/><text x="30" y="48">report 20</text>
<rect x="20" y="66" width="110" height="26" fill="#ffe3e3" stroke="#c0392b"/><text x="30" y="84">report 21</text>
<rect x="20" y="102" width="110" height="26" fill="#ffe3e3" stroke="#c0392b"/><text x="30" y="120">report 22</text>
<rect x="20" y="138" width="110" height="26" fill="#ffe3e3" stroke="#c0392b"/><text x="30" y="156">report 23</text>
<rect x="20" y="174" width="110" height="26" fill="#ffe3e3" stroke="#c0392b"/><text x="30" y="192">report 24</text>
<rect x="20" y="210" width="110" height="26" fill="#ffe3e3" stroke="#c0392b"/><text x="30" y="228">report 25</text>
<rect x="330" y="30" width="200" height="26" fill="#ddf4e4" stroke="#2a7d46"/><text x="340" y="48">weld check (report 20)</text>
<line x1="130" y1="43" x2="330" y2="43" stroke="#2a7d46" stroke-width="2"/>
<g stroke="#c0392b" stroke-dasharray="4 4"><line x1="130" y1="79" x2="250" y2="79"/><line x1="130" y1="115" x2="250" y2="115"/><line x1="130" y1="151" x2="250" y2="151"/><line x1="130" y1="187" x2="250" y2="187"/><line x1="130" y1="223" x2="250" y2="223"/></g>
<g fill="#c0392b"><text x="256" y="83">NULL</text><text x="256" y="119">NULL</text><text x="256" y="155">NULL</text><text x="256" y="191">NULL</text><text x="256" y="227">NULL</text></g>
<text x="310" y="120" fill="#333">WHERE w.id IS NULL</text><text x="310" y="138" fill="#333">keeps only the red rows:</text><text x="310" y="156" fill="#333">reports with no weld check.</text>
</svg>
<figcaption>Anti-join: green has a match, red has none (NULL on the right). Matches the output below (reports 21 to 25).</figcaption>
</figure>


```sql
SELECT r.id, r.report_date
FROM daily_reports r LEFT JOIN welding_records w ON w.report_id = r.id
WHERE w.id IS NULL
ORDER BY r.id;
```

```
id  report_date
--  -----------
21  2025-10-09
22  2025-10-09
23  2025-10-09
24  2025-10-10
25  2025-10-10
```

**Trap:** put that `w.id IS NULL` (or any filter on the right table) in the WHERE clause and unmatched rows behave differently than putting it in the ON clause — the WHERE version can silently turn your LEFT JOIN back into an INNER one. Deep dive: exercise 45 in sql-practice.

## 3. Set operations — stack and compare whole results

```sql
SELECT name FROM workers WHERE role = 'welder'
UNION
SELECT name FROM workers WHERE role = 'inspector'
ORDER BY name;
```

```
name
-----------
Dina Samir
Hassan Ali
Karim Nabil
Laila Gamal
Omar Hassan
Sara Adel
```

- `UNION` stacks two results and **removes duplicates** (`UNION ALL` keeps them, and is faster).
- `INTERSECT` keeps only what appears in both: `SELECT role FROM workers INTERSECT SELECT 'welder';` → `welder`.
- `EXCEPT` keeps what is in the first but not the second.

## 4. Many-to-many — the junction table

A student takes many courses; a course has many students. Neither table can hold the link — a third table does:

```sql
CREATE TEMP TABLE students (id INTEGER PRIMARY KEY, name TEXT);
CREATE TEMP TABLE courses (id INTEGER PRIMARY KEY, title TEXT);
CREATE TEMP TABLE enrolls (
  student_id INTEGER REFERENCES students(id),
  course_id  INTEGER REFERENCES courses(id),
  PRIMARY KEY (student_id, course_id)
);
INSERT INTO students VALUES (1,'Nour'),(2,'Ali'),(3,'Salma');
INSERT INTO courses VALUES (1,'SQL Basics'),(2,'Excel'),(3,'Design');
INSERT INTO enrolls VALUES (1,1),(1,2),(2,1),(3,3);

SELECT s.name, c.title
FROM enrolls e
JOIN students s ON s.id = e.student_id
JOIN courses  c ON c.id = e.course_id
ORDER BY s.name, c.title;
```

```
name   title
-----  ----------
Ali    SQL Basics
Nour   Excel
Nour   SQL Basics
Salma  Design
```

The junction table `enrolls` has one row per (student, course) pair, and its primary key is the pair itself — the same student cannot enroll twice. (Deep dive: exercise 36.)

## 5. The fan-out trap — the join that lies about totals

Join two one-to-many relationships at once and rows multiply. Sites have many reports AND many workers:

<figure class="diagram">
<svg viewBox="0 0 540 230" role="img" aria-label="Fan-out diagram: one report of 20 units joined to two workers becomes two rows, so SUM gives 40 instead of 20" style="max-width:100%;height:auto;font-family:sans-serif;font-size:13px">
<text x="10" y="20" font-weight="bold">Before the second join</text>
<rect x="10" y="30" width="170" height="26" fill="#e8f0fe" stroke="#2563eb"/><text x="20" y="48">report A: 20 units</text>
<text x="200" y="48">SUM = 20 (true)</text>
<text x="10" y="95" font-weight="bold">After JOIN workers (site has 2 workers)</text>
<rect x="10" y="105" width="230" height="26" fill="#ffe3e3" stroke="#c0392b"/><text x="20" y="123">report A: 20 units + worker 1</text>
<rect x="10" y="137" width="230" height="26" fill="#ffe3e3" stroke="#c0392b"/><text x="20" y="155">report A: 20 units + worker 2</text>
<text x="260" y="135" fill="#c0392b" font-weight="bold">SUM = 40 (wrong, doubled)</text>
<text x="10" y="200">Each report is copied once per worker. Simplified picture: the real Canal Yard</text>
<text x="10" y="218">has 7 reports and 2 workers, so its 143 units showed as 286 (7 x 2 = 14 rows).</text>
</svg>
<figcaption>Fan-out: joining two one-to-many tables multiplies rows before SUM or COUNT sees them.</figcaption>
</figure>


```sql
SELECT s.name, SUM(r.units) AS units, COUNT(w.id) AS workers
FROM sites s
JOIN daily_reports r ON r.site_id = s.id
JOIN workers w ON w.site_id = s.id
GROUP BY s.name ORDER BY s.name;
```

```
name            units  workers
--------------  -----  -------
Canal Yard      286    14
North Dock      333    24
South Terminal  136    12
West Depot      46     4
```

Those numbers are **wrong**. Canal Yard really has 143 units and 2 workers — but each of its reports got repeated once per worker, so the sum doubled and the count multiplied (7 reports × 2 workers = 14). The truth, without the second join:

```
name            units
--------------  -----
Canal Yard      143
North Dock      111
South Terminal  68
West Depot      46
```

**The fix: aggregate first, then join.** Sum and count separately, then join the small results:

```sql
SELECT s.name, ru.units, wc.workers
FROM sites s
JOIN (SELECT site_id, SUM(units) AS units FROM daily_reports GROUP BY site_id) ru
  ON ru.site_id = s.id
JOIN (SELECT site_id, COUNT(*) AS workers FROM workers GROUP BY site_id) wc
  ON wc.site_id = s.id
ORDER BY s.name;
```

```
name            units  workers
--------------  -----  -------
Canal Yard      143    2
North Dock      111    3
South Terminal  68     2
West Depot      46     1
```

Now the numbers are true. Rule of thumb: **when a SUM or COUNT looks too big after a JOIN, suspect fan-out.** (Deep dive: exercise 48 — the one where 180 becomes 410.)

## Practice (from sql-practice — every file run in SQLite with real output)

1. [`01_joins_subqueries.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/01_joins_subqueries.sql) — INNER/LEFT JOIN, IN, subqueries.
2. [`08_selfjoin_exists_sets.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/08_selfjoin_exists_sets.sql) — self join, EXISTS, INTERSECT/EXCEPT.
3. [`13_three_table_report.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/13_three_table_report.sql) — a three-table report done right.
4. [`24_reconcile_two_lists.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/24_reconcile_two_lists.sql) — comparing two lists without FULL JOIN.
5. [`27_in_exists_join_same_answer.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/27_in_exists_join_same_answer.sql) — IN vs EXISTS vs JOIN, and the NOT IN + NULL trap.
6. [`36_many_to_many.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/36_many_to_many.sql) — junction tables.
7. [`43_range_join.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/43_range_join.sql) — joining on ranges, not just equality.
8. [`45_left_join_on_vs_where.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/45_left_join_on_vs_where.sql) — the ON vs WHERE trap.
9. [`48_join_fan_out.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/48_join_fan_out.sql) — fan-out, with two fixes.
10. [`notes/joins_cheat_sheet.md`](https://github.com/abood-ayman/sql-practice/blob/main/notes/joins_cheat_sheet.md) — keep this open while you practice.

## Practice challenges

Auto-checked challenges for this level, with hints and a solved counter: [Level 2 in the problem bank](bank.html#level=2). Or browse [all challenges](bank.html).

## Quiz

<div class="mcq" data-key="l2q1" data-answer="b">
<p class="mcq-q">1. LEFT JOIN keeps...</p>
<button class="mcq-opt" data-opt="a">only rows with a match on both sides</button>
<button class="mcq-opt" data-opt="b">all rows from the left table, with NULLs where the right side has no match</button>
<button class="mcq-opt" data-opt="c">all rows from the right table only</button>
<button class="mcq-opt" data-opt="d">only rows with NULLs</button>
<p class="mcq-why" hidden>LEFT JOIN never drops a left-side row; missing right-side columns come back as NULL.</p>
</div>

<div class="mcq" data-key="l2q2" data-answer="a">
<p class="mcq-q">2. The clean way to find reports with NO welding record is...</p>
<button class="mcq-opt" data-opt="a">LEFT JOIN welding_records then WHERE w.id IS NULL</button>
<button class="mcq-opt" data-opt="b">INNER JOIN then WHERE weld_id = NULL</button>
<button class="mcq-opt" data-opt="c">WHERE report_id NOT IN (SELECT id FROM welding_records)</button>
<button class="mcq-opt" data-opt="d">COUNT the welding_records table</button>
<p class="mcq-why" hidden>The anti-join: LEFT JOIN + IS NULL. (= NULL never matches anything, and NOT IN breaks if the subquery contains a NULL — exercise 27 shows it.)</p>
</div>

<div class="mcq" data-key="l2q3" data-answer="b">
<p class="mcq-q">3. UNION (without ALL) between two SELECTs...</p>
<button class="mcq-opt" data-opt="a">stacks the results and keeps duplicates</button>
<button class="mcq-opt" data-opt="b">stacks the results and removes duplicate rows</button>
<button class="mcq-opt" data-opt="c">keeps only rows appearing in both</button>
<button class="mcq-opt" data-opt="d">joins the two tables on their keys</button>
<p class="mcq-why" hidden>UNION dedupes; UNION ALL keeps everything and is faster; INTERSECT is "in both".</p>
</div>

<div class="mcq" data-key="l2q4" data-answer="d">
<p class="mcq-q">4. Students take many courses and courses have many students. The link lives in...</p>
<button class="mcq-opt" data-opt="a">a column on students listing course ids</button>
<button class="mcq-opt" data-opt="b">a column on courses with the main student</button>
<button class="mcq-opt" data-opt="c">a text field with comma-separated names</button>
<button class="mcq-opt" data-opt="d">a junction table with one row per (student, course) pair</button>
<p class="mcq-why" hidden>Many-to-many needs a third table. A list stuffed in one cell cannot be joined or checked (exercise 26 shows why that is a trap).</p>
</div>

<div class="mcq" data-key="l2q5" data-answer="d">
<p class="mcq-q">5. After joining sites to reports AND workers, SUM(units) doubled. Why?</p>
<button class="mcq-opt" data-opt="a">SQLite summed wrong</button>
<button class="mcq-opt" data-opt="b">The units column has duplicates in storage</button>
<button class="mcq-opt" data-opt="c">GROUP BY grouped wrongly</button>
<button class="mcq-opt" data-opt="d">Each report row repeated once per worker, so the sum counted reports multiple times</button>
<p class="mcq-why" hidden>Fan-out: two one-to-many joins multiply rows. Fix: aggregate each side first, then join the small results.</p>
</div>

<div class="mcq" data-key="l2q6" data-answer="b">
<p class="mcq-q">6. In ON vs WHERE for a LEFT JOIN: a filter on the right table placed in WHERE...</p>
<button class="mcq-opt" data-opt="a">is always identical to placing it in ON</button>
<button class="mcq-opt" data-opt="b">can silently drop the unmatched rows, acting like an INNER JOIN</button>
<button class="mcq-opt" data-opt="c">is a syntax error</button>
<button class="mcq-opt" data-opt="d">makes the query slower but identical</button>
<p class="mcq-why" hidden>WHERE runs after the join, so it throws away the NULL rows the LEFT JOIN kept. Filters that should keep unmatched rows belong in ON. Exercise 45 proves it with output.</p>
</div>

## Level project: give your tracker a second table

Continue the Level 1 tracker (or rebuild it quickly — the project file from Level 1 tells you how):

1. Create a `subjects` table: id (primary key), name, target_minutes_per_week.
2. Change `study_sessions` so it stores `subject_id` referencing `subjects`, not a text subject. (Easiest: drop and recreate with the new column, then re-insert the made-up rows.)
3. INSERT 3 subjects and re-link your 10 sessions to them.
4. Write and run: sessions with their subject names (INNER JOIN); minutes per subject (JOIN + GROUP BY — a preview of Level 3); all subjects with their session counts, **including subjects with zero sessions** (LEFT JOIN).
5. Save as `my_tracker_v2.sql`, runnable top to bottom.

The third query is the interview favorite: "show everything, even what has no match."

## Done when

<label class="task"><input type="checkbox" class="save-check" data-key="l2-done-1"> I can write an INNER JOIN and a LEFT JOIN from memory and say what each keeps</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l2-done-2"> I can find rows with no match (anti-join) two ways</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l2-done-3"> I can explain UNION vs UNION ALL vs INTERSECT vs EXCEPT</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l2-done-4"> I can spot fan-out and fix it by aggregating before joining</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l2-done-5"> I finished the tracker v2 project and the 9 practice files</label>

**Next:** [Level 3 - Reports](level-3.html)

إعداد Abdullah Ayman بمساعدة رفيق، مساعدي.

<link rel="stylesheet" href="site.css">
<script src="learn.js"></script>
<script src="tryit.js"></script>
