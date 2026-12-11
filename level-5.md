---
title: Level 5 - Intermediate SQL
---

# Level 5: Intermediate SQL — subqueries, CTEs and window functions

**Builds on:** [Level 4 - Design](level-4.html)
**Time:** about 6-8 hours total, split over days.
**Next:** [Level 6 - Real-world data](level-6.html)

## Goal

The tools that separate "can write a query" from "can answer any question": subqueries and correlated subqueries, CTEs (including recursive ones), and window functions — running totals, rankings, row-to-row comparisons, top-N per group.

## 1. Subqueries — a query inside a query

Reports above the **overall** average:

```sql
SELECT id, site_id, units FROM daily_reports
WHERE units > (SELECT AVG(units) FROM daily_reports)
ORDER BY units DESC LIMIT 5;
```

```
id  site_id  units
--  -------  -----
21  2        23
11  2        22
17  2        21
4   2        20
25  2        20
```

A **correlated** subquery re-runs once per outer row — reports above **their own site's** average:

```sql
SELECT r.id, r.site_id, r.units FROM daily_reports r
WHERE r.units > (SELECT AVG(r2.units) FROM daily_reports r2
                 WHERE r2.site_id = r.site_id)
ORDER BY r.id LIMIT 6;
```

```
id  site_id  units
--  -------  -----
2   1        15
8   3        13
9   1        16
10  1        14
11  2        22
14  4        12
```

The inner query mentions `r.site_id` from the outer row — that is the correlation. (Deep dive: exercise 19.)

### Anti-joins: NOT EXISTS, and the NOT IN trap

A very common question has the shape "rows with NO matching partner": reports with no welding records, customers with no orders. Two spellings:

```sql
-- reports with no welding records
SELECT COUNT(*) FROM daily_reports d
WHERE NOT EXISTS (SELECT 1 FROM welding_records r WHERE r.report_id = d.id);

SELECT COUNT(*) FROM daily_reports d
WHERE d.id NOT IN (SELECT r.report_id FROM welding_records r);
```
```
5
5
```

Both say 5 (the last five reports have no welding rows yet). They agree here because `report_id` is never NULL. Watch what happens when a NULL sneaks into the subquery:

```sql
WITH x(v) AS (VALUES (1), (2), (NULL))
SELECT COUNT(*) FROM workers WHERE id NOT IN (SELECT v FROM x);

WITH x(v) AS (VALUES (1), (2), (NULL))
SELECT COUNT(*) FROM workers w WHERE NOT EXISTS (SELECT 1 FROM x WHERE x.v = w.id);
```
```
0
6
```

The `NOT IN` version returns **zero rows** — not an error, just silently wrong. Reason: `id NOT IN (1, 2, NULL)` means `id <> 1 AND id <> 2 AND id <> NULL`, and the last comparison is unknown, which poisons the whole AND for every row (three-valued logic, Level 6). `NOT EXISTS` compares row-by-row and stays correct: 6 of the 8 workers are not in the list. Rule of thumb: for "rows with no partner", reach for `NOT EXISTS` first.

## 2. CTEs — name your steps with WITH

A CTE (common table expression) is a named, one-query temp result. Same answer as a nested subquery, but readable top to bottom:

```sql
WITH site_sums AS (
  SELECT site_id, SUM(units) AS total FROM daily_reports GROUP BY site_id
)
SELECT s.name, ss.total
FROM site_sums ss JOIN sites s ON s.id = ss.site_id
ORDER BY ss.total DESC LIMIT 2;
```

```
name        total
----------  -----
Canal Yard  143
North Dock  111
```

Habit: build hard queries in layers — one CTE per idea, each one testable alone. (Deep dive: exercise 06.)

**Recursive CTEs** generate rows from themselves — number series, calendars, org trees:

```sql
WITH RECURSIVE cnt(x) AS (
  SELECT 1
  UNION ALL SELECT x + 1 FROM cnt WHERE x < 5
)
SELECT * FROM cnt;
```

```
x
-
1
2
3
4
5
```

An anchor row (`SELECT 1`), a step (`x + 1`), a stop (`WHERE x < 5`). This is how "give me every date in October" is built without a dates table. (Deep dive: exercises 22, 38, 51.)

**Walking a hierarchy.** The same shape walks a boss-and-report chain. Here a tiny made-up team is written inline with `VALUES` (so you can run it without any table). The anchor is the person with no boss; each step adds the people who report to someone already found, and `depth` counts the levels:

```sql
WITH RECURSIVE
team(id, name, boss_id) AS (
  VALUES (1, 'Mona', NULL), (2, 'Omar', 1), (3, 'Sara', 2), (4, 'Ali', 2)
),
chain(id, name, depth) AS (
  SELECT id, name, 0 FROM team WHERE boss_id IS NULL
  UNION ALL
  SELECT t.id, t.name, chain.depth + 1
  FROM team t JOIN chain ON t.boss_id = chain.id
)
SELECT name, depth FROM chain ORDER BY depth, name;
```

```
name  depth
----  -----
Mona  0
Omar  1
Ali   2
Sara  2
```

Rules that keep a recursive CTE safe: the anchor goes first, the recursive part must refer to the CTE itself, and something must eventually stop it (here: nobody has a boss left to find). In SQLite the keyword is `WITH RECURSIVE`; the spelling differs between databases, so check the docs of the one you use.

## 3. Window functions — aggregates that keep the rows

GROUP BY collapses rows; a window function computes **across** rows while keeping every row. The top 3 reports, numbered:

```sql
SELECT s.name, r.report_date, r.units,
       ROW_NUMBER() OVER (ORDER BY r.units DESC) AS rn
FROM daily_reports r JOIN sites s ON s.id = r.site_id
ORDER BY rn LIMIT 3;
```

```
name        report_date  units  rn
----------  -----------  -----  --
Canal Yard  2025-10-09   23     1
Canal Yard  2025-10-06   22     2
Canal Yard  2025-10-08   21     3
```

`OVER (...)` is the window: `ORDER BY` inside it ranks; `PARTITION BY` restarts per group.

**Ties:** RANK shares a rank and skips; DENSE_RANK shares and does not skip; ROW_NUMBER never shares:

```sql
SELECT units, RANK() OVER (ORDER BY units DESC) AS rnk,
       DENSE_RANK() OVER (ORDER BY units DESC) AS drnk
FROM daily_reports ORDER BY units DESC LIMIT 6;
```

```
units  rnk  drnk
-----  ---  ----
23     1    1
22     2    2
21     3    3
20    4    4
20    4    4
19    6    5
```

(Deep dive: exercises 15, 23, 50.)

<figure class="diagram">
<svg viewBox="0 0 560 215" role="img" aria-label="GROUP BY collapses rows into one per group, a window function keeps every row and adds a column" style="max-width:100%;height:auto;font-family:sans-serif;font-size:13px">
<text x="10" y="18" font-weight="bold">GROUP BY: rows collapse</text>
<rect x="10" y="26" width="200" height="22" fill="#f6f8fa" stroke="#888"/><text x="16" y="42">North | 12</text>
<rect x="10" y="52" width="200" height="22" fill="#f6f8fa" stroke="#888"/><text x="16" y="68">North | 9</text>
<rect x="10" y="78" width="200" height="22" fill="#f6f8fa" stroke="#888"/><text x="16" y="94">Canal | 7</text>
<text x="225" y="68" font-size="22">&#8594;</text>
<rect x="270" y="26" width="140" height="22" fill="#ddf4e4" stroke="#2a7d46"/><text x="276" y="42">North | SUM 21</text>
<rect x="270" y="52" width="140" height="22" fill="#ddf4e4" stroke="#2a7d46"/><text x="276" y="68">Canal | SUM 7</text>
<text x="10" y="135" font-weight="bold">Window function: every row stays, a new column is added</text>
<rect x="10" y="143" width="400" height="22" fill="#e8f0fe" stroke="#2563eb"/><text x="16" y="159">North | 12 | SUM(units) OVER (PARTITION BY site) = 21</text>
<rect x="10" y="169" width="400" height="22" fill="#e8f0fe" stroke="#2563eb"/><text x="16" y="185">North | 9  | SUM(units) OVER (PARTITION BY site) = 21</text>
<text x="10" y="205">(the Canal row would stay too, with its own SUM of 7)</text>
</svg>
<figcaption>Window functions keep the rows. Illustrative numbers, not the site data.</figcaption>
</figure>

## 4. Running totals and row-to-row change

```sql
SELECT report_date, units,
       SUM(units) OVER (ORDER BY report_date, id) AS running_total
FROM daily_reports WHERE site_id = 1
ORDER BY report_date, id LIMIT 5;
```

```
report_date  units  running_total
-----------  -----  -------------
2025-10-01   12     12
2025-10-02   15     27
2025-10-03   9      36
2025-10-06   16     52
2025-10-07   14     66
```

### The frame: which rows the window actually sees

`OVER (ORDER BY ...)` has a hidden default: the **frame** is "from the start of the partition up to the current row". That is why the running total works. You can set the frame yourself with `ROWS BETWEEN`:

```sql
-- 3-report moving average for site 1
SELECT report_date, units,
       ROUND(AVG(units) OVER (
         ORDER BY report_date, id
         ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
       ), 1) AS moving_avg_3
FROM daily_reports WHERE site_id = 1
ORDER BY report_date, id;
```
```
report_date  units  moving_avg_3
2025-10-01   12     12.0
2025-10-02   15     13.5
2025-10-03   9      12.0
2025-10-06   16     13.3
2025-10-07   14     13.0
2025-10-08   13     14.3
2025-10-09   17     14.7
2025-10-10   15     15.0
```

Each average uses at most the current row plus the two before it — the first rows have fewer, which is why 12.0 and 13.5 are averages of 1 and 2 values. The other frame worth knowing is the whole partition: `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING` (a grand total repeated on every row, useful for "share of total"). Same query, both frames:

```sql
SELECT report_date, units,
       SUM(units) OVER (ORDER BY report_date, id) AS default_frame_total,
       SUM(units) OVER (ORDER BY report_date, id
         ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING) AS whole_window_total
FROM daily_reports WHERE site_id = 1
ORDER BY report_date, id LIMIT 3;
```
```
report_date  units  default_frame_total  whole_window_total
2025-10-01   12     12                   111
2025-10-02   15     27                   111
2025-10-03   9      36                   111
```

```sql
SELECT report_date, units,
       units - LAG(units) OVER (ORDER BY report_date, id) AS change
FROM daily_reports WHERE site_id = 1
ORDER BY report_date, id LIMIT 5;
```

```
report_date  units  change
-----------  -----  ------
2025-10-01   12
2025-10-02   15     3
2025-10-03   9      -6
2025-10-06   16     7
2025-10-07   14     -2
```

The first row's change is NULL — there is no previous row. Window **frames** (ROWS vs RANGE) decide exactly which rows a moving average sees; the defaults surprise people — exercise 44 shows it with output. (Deep dives: 17, 30, 35.)

## 5. Top-N per group — the pattern you will reuse forever

Best day **per site**: rank inside each site, keep rank 1:

```sql
WITH ranked AS (
  SELECT s.name, r.report_date, r.units,
         ROW_NUMBER() OVER (PARTITION BY s.name ORDER BY r.units DESC, r.id) AS rn
  FROM daily_reports r JOIN sites s ON s.id = r.site_id
)
SELECT name, report_date, units FROM ranked WHERE rn = 1 ORDER BY name;
```

```
name            report_date  units
--------------  -----------  -----
Canal Yard      2025-10-09   23
North Dock      2025-10-09   17
South Terminal  2025-10-06   15
West Depot      2025-10-09   13
```

The tie-breaker (`r.id`) inside OVER makes the answer stable. (Deep dive: exercise 20; paging results without duplicates or skips: exercise 62.)

## Practice (from sql-practice — every file run in SQLite with real output)

1. [`02_case_union_window.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/02_case_union_window.sql) — first windows: running total, RANK.
2. [`06_views_cte.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/06_views_cte.sql) — CTEs including recursive.
3. [`11_date_ranges_gaps.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/11_date_ranges_gaps.sql) — gaps with LAG.
4. [`15_nth_highest.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/15_nth_highest.sql) — second highest, three ways.
5. [`17_running_totals_moving_avg.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/17_running_totals_moving_avg.sql) — frames in action.
6. [`19_correlated_subqueries.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/19_correlated_subqueries.sql) — correlated vs window.
7. [`20_first_last_per_group.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/20_first_last_per_group.sql) — the whole latest row.
8. [`22_recursive_hierarchy.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/22_recursive_hierarchy.sql) — org trees.
9. [`23_ntile_percent_rank.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/23_ntile_percent_rank.sql) — quartiles.
10. [`26_group_concat_lists.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/26_group_concat_lists.sql) — one text list per group.
11. [`30_running_total_by_group.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/30_running_total_by_group.sql) — PARTITION BY totals.
12. [`35_lag_lead_change.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/35_lag_lead_change.sql) — LAG and LEAD.
13. [`38_date_series_fill_gaps.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/38_date_series_fill_gaps.sql) — recursive calendar.
14. [`44_window_frames_rows_range.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/44_window_frames_rows_range.sql) — ROWS vs RANGE traps.
15. [`50_top_n_with_ties.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/50_top_n_with_ties.sql) — top N with ties.
16. [`52_median_without_median.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/52_median_without_median.sql) — medians.
17. [`59_compare_to_group_average.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/59_compare_to_group_average.sql) — three ways, same answer.
18. [`61_relational_division.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/61_relational_division.sql) — "who did ALL of them".
19. [`62_keyset_pagination.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/62_keyset_pagination.sql) — pagination done right.

## Practice challenges

Auto-checked challenges for this level, with hints and a solved counter: [Level 5 in the problem bank](bank.html#level=5). Or browse [all challenges](bank.html).

## Quiz

<div class="mcq" data-key="l5q1" data-answer="a">
<p class="mcq-q">1. A correlated subquery...</p>
<button class="mcq-opt" data-opt="a">re-runs once per outer row, using values from that row</button>
<button class="mcq-opt" data-opt="b">runs once for the whole query</button>
<button class="mcq-opt" data-opt="c">cannot appear in WHERE</button>
<button class="mcq-opt" data-opt="d">is always faster</button>
<p class="mcq-why" hidden>The inner query references the outer row (r.site_id), so it is evaluated per row.</p>
</div>

<div class="mcq" data-key="l5q2" data-answer="c">
<p class="mcq-q">2. The practical difference between GROUP BY and a window function:</p>
<button class="mcq-opt" data-opt="a">windows cannot compute SUM</button>
<button class="mcq-opt" data-opt="b">GROUP BY keeps every row</button>
<button class="mcq-opt" data-opt="c">GROUP BY collapses each group to one row; a window computes across rows but keeps them all</button>
<button class="mcq-opt" data-opt="d">no difference</button>
<p class="mcq-why" hidden>That is why running totals and ranks need windows: every row stays visible next to the aggregate.</p>
</div>

<div class="mcq" data-key="l5q3" data-answer="d">
<p class="mcq-q">3. Two rows tie for 4th place. The next row is 6th under...</p>
<button class="mcq-opt" data-opt="a">DENSE_RANK</button>
<button class="mcq-opt" data-opt="b">ROW_NUMBER</button>
<button class="mcq-opt" data-opt="c">NTILE</button>
<button class="mcq-opt" data-opt="d">RANK</button>
<p class="mcq-why" hidden>RANK shares the rank and skips (4,4,6). DENSE_RANK shares without skipping (4,4,5). ROW_NUMBER never shares.</p>
</div>

<div class="mcq" data-key="l5q4" data-answer="d">
<p class="mcq-q">4. PARTITION BY inside OVER (...) does what?</p>
<button class="mcq-opt" data-opt="a">splits the table into new tables</button>
<button class="mcq-opt" data-opt="b">filters rows out</button>
<button class="mcq-opt" data-opt="c">sorts the final output</button>
<button class="mcq-opt" data-opt="d">restarts the window calculation for each group, like a per-group reset</button>
<p class="mcq-why" hidden>SUM OVER (PARTITION BY site ...) restarts the total per site; ORDER BY inside OVER orders within each partition.</p>
</div>

<div class="mcq" data-key="l5q5" data-answer="a">
<p class="mcq-q">5. A recursive CTE needs...</p>
<button class="mcq-opt" data-opt="a">an anchor row, a step that builds on the previous row, and a stop condition</button>
<button class="mcq-opt" data-opt="b">a trigger to stop it</button>
<button class="mcq-opt" data-opt="c">at least two tables</button>
<button class="mcq-opt" data-opt="d">a window function</button>
<p class="mcq-why" hidden>Without the stop condition (WHERE x &lt; 5) it would never end on its own. SQLite does not stop it for you (it runs until you add a LIMIT, a stop condition, or the program is killed), so always write the stop.</p>
</div>

<div class="mcq" data-key="l5q6" data-answer="d">
<p class="mcq-q">6. The stable way to get the single best day per site is...</p>
<button class="mcq-opt" data-opt="a">MAX(units) alone</button>
<button class="mcq-opt" data-opt="b">GROUP BY site with LIMIT 1</button>
<button class="mcq-opt" data-opt="c">ORDER BY units DESC without PARTITION</button>
<button class="mcq-opt" data-opt="d">ROW_NUMBER() OVER (PARTITION BY site ORDER BY units DESC, id) kept at 1</button>
<p class="mcq-why" hidden>MAX gives the value but not its row; ROW_NUMBER per partition picks the whole row, and the id tie-breaker makes it deterministic.</p>
</div>

## Level project: tracker analytics

Back to your tracker (Level 3 version):

1. Best session per subject (top-1 per group, with a tie-breaker).
2. Running total of minutes per subject, in date order.
3. Change in minutes from each session to the previous one (LAG), with the first session showing NULL.
4. Rank all sessions by length with RANK and DENSE_RANK side by side, and find one tie to show the difference (add two equal-length sessions if needed).
5. The same "longest session" answer written two ways: subquery and window. Comment which you find clearer and why.
6. Save as `my_tracker_analytics.sql`, runnable top to bottom.

## Done when

<label class="task"><input type="checkbox" class="save-check" data-key="l5-done-1"> I can write subqueries, including correlated ones, and say when each runs</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l5-done-2"> I can build a layered query with WITH, and a recursive CTE with anchor/step/stop</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l5-done-3"> I can use ROW_NUMBER / RANK / DENSE_RANK and say how each treats ties</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l5-done-4"> I can write running totals, LAG/LEAD, and top-N per group from memory</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l5-done-5"> I finished the analytics project and the 19 practice files</label>

**Next:** [Level 6 - Real-world data](level-6.html)

إعداد Abdullah Ayman بمساعدة رفيق، مساعدي.

<link rel="stylesheet" href="site.css">
<script src="learn.js"></script>
<script src="tryit.js"></script>
