---
title: Level 3 - Reports
---

# Level 3: Reports — turn rows into answers

**Builds on:** [Level 2 - Many tables](level-2.html)
**Time:** about 5-7 hours total, split over days.
**Next:** [Level 4 - Design](level-4.html)

## Goal

This is the level where SQL becomes useful for reporting: GROUP BY and HAVING, conditional aggregation, pivots, monthly summaries — and the averaging traps that make reports quietly wrong.

## 1. GROUP BY — one row per group

```sql
SELECT s.name, COUNT(*) AS reports, SUM(r.units) AS units
FROM sites s JOIN daily_reports r ON r.site_id = s.id
GROUP BY s.name
ORDER BY units DESC;
```

```
name            reports  units
--------------  -------  -----
Canal Yard      7        143
North Dock      8        111
South Terminal  6        68
West Depot      4        46
```

GROUP BY collapses each site's rows into one. Every column you select is either the grouping key or an aggregate (`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`).

## 2. HAVING — filter groups, not rows

WHERE filters rows **before** grouping; HAVING filters the **groups after**. Sites with more than 5 reports:

```sql
SELECT s.name, COUNT(*) AS reports
FROM sites s JOIN daily_reports r ON r.site_id = s.id
GROUP BY s.name
HAVING COUNT(*) > 5
ORDER BY s.name;
```

```
name            reports
--------------  -------
Canal Yard      7
North Dock      8
South Terminal  6
```

You cannot write `WHERE COUNT(*) > 5` — aggregates do not exist yet at WHERE time. (Deep dive: `notes/clause_order_notes.md`.)

## 3. Conditional aggregation — several answers in one pass

Count only the days that meet a condition, per site:

```sql
SELECT s.name,
       SUM(CASE WHEN r.units >= 15 THEN 1 ELSE 0 END) AS busy_days,
       COUNT(*) AS days
FROM sites s JOIN daily_reports r ON r.site_id = s.id
GROUP BY s.name
ORDER BY s.name;
```

```
name            busy_days  days
--------------  ---------  ----
Canal Yard      7          7
North Dock      4          8
South Terminal  1          6
West Depot      0          4
```

`CASE WHEN ... THEN 1 ELSE 0 END` inside SUM is the workhorse of reporting: percent closed, pass rates, "how many of each kind" — all in one query. (Deep dive: exercises 33, 47.)

## 4. The average-of-averages trap

What is the overall average units per report? Two plausible answers:

```sql
SELECT ROUND(AVG(units), 2) AS true_overall_avg FROM daily_reports;   -- 14.72

SELECT ROUND(AVG(site_avg), 2) AS avg_of_avgs
FROM (SELECT AVG(units) AS site_avg FROM daily_reports GROUP BY site_id);  -- 14.28
```

Both run. Only the first is right: sites have different numbers of reports, so averaging the per-site averages gives small sites the same weight as big ones. The overall average is always **total / total** — `SUM(units) / SUM(count)` — never the average of averages. (Deep dive: exercise 69.)

## 5. Monthly summaries and pivots

(Setup for this example — run it in the playground first):

```sql
CREATE TEMP TABLE sales (seller TEXT, month TEXT, amount INTEGER);
INSERT INTO sales VALUES
  ('Nour','2025-10',100),('Nour','2025-11',150),('Nour','2025-12',120),
  ('Ali','2025-10',80),('Ali','2025-11',90),
  ('Salma','2025-11',200),('Salma','2025-12',180);
```

Monthly totals — rows:

```sql
SELECT month, SUM(amount) AS total FROM sales GROUP BY month ORDER BY month;
```

```
month    total
-------  -----
2025-10  180
2025-11  440
2025-12  300
```

The same data **pivoted** — months as columns:

```sql
SELECT seller,
       SUM(CASE WHEN month='2025-10' THEN amount ELSE 0 END) AS oct_total,
       SUM(CASE WHEN month='2025-11' THEN amount ELSE 0 END) AS nov_total,
       SUM(CASE WHEN month='2025-12' THEN amount ELSE 0 END) AS dec_total
FROM sales GROUP BY seller ORDER BY seller;
```

```
seller  oct_total  nov_total  dec_total
------  ---------  ---------  ---------
Ali     80         90         0
Nour    100        150       120
Salma   0          200       180
```

A pivot is conditional aggregation where each CASE is one column. (Deep dive: exercises 09, 47; monthly-report patterns with real date series: 28, 38, 60.)

## Practice (from sql-practice — every file run in SQLite with real output)

1. [`05_groupby_having_window.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/05_groupby_having_window.sql) — GROUP BY vs HAVING.
2. [`09_pivot_topn.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/09_pivot_topn.sql) — pivots, pass rates, top per group.
3. [`21_buckets_histogram.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/21_buckets_histogram.sql) — bands and histograms.
4. [`28_monthly_report.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/28_monthly_report.sql) — full monthly report, month-over-month.
5. [`32_new_vs_returning.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/32_new_vs_returning.sql) — new vs returning, COUNT(DISTINCT).
6. [`33_filter_conditional_counts.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/33_filter_conditional_counts.sql) — many rates in one query.
7. [`34_date_math_sqlite.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/34_date_math_sqlite.sql) — date math for reports.
8. [`37_pareto_cumulative_share.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/37_pareto_cumulative_share.sql) — the 80/20 check.
9. [`47_case_pivot.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/47_case_pivot.sql) — pivots with CASE.
10. [`53_cohort_retention.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/53_cohort_retention.sql) — cohorts and retention.
11. [`60_cross_join_missing_reports.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/60_cross_join_missing_reports.sql) — filling missing rows.
12. [`67_subtotals_grand_total.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/67_subtotals_grand_total.sql) — subtotals and grand totals.
13. [`69_weighted_average.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/69_weighted_average.sql) — the weighted average.

## Practice challenges

Auto-checked challenges for this level, with hints and a solved counter: [Level 3 in the problem bank](bank.html#level=3). Or browse [all challenges](bank.html).

## Quiz

<div class="mcq" data-key="l3q1" data-answer="b">
<p class="mcq-q">1. WHERE vs HAVING:</p>
<button class="mcq-opt" data-opt="a">They are interchangeable</button>
<button class="mcq-opt" data-opt="b">WHERE filters rows before grouping; HAVING filters groups after</button>
<button class="mcq-opt" data-opt="c">WHERE filters groups, HAVING filters rows</button>
<button class="mcq-opt" data-opt="d">HAVING is only for dates</button>
<p class="mcq-why" hidden>That is also why WHERE COUNT(*) &gt; 5 fails: the count does not exist yet at WHERE time.</p>
</div>

<div class="mcq" data-key="l3q2" data-answer="a">
<p class="mcq-q">2. To count, per site, only the reports with 15+ units:</p>
<button class="mcq-opt" data-opt="a">SUM(CASE WHEN units &gt;= 15 THEN 1 ELSE 0 END)</button>
<button class="mcq-opt" data-opt="b">COUNT(units &gt;= 15)</button>
<button class="mcq-opt" data-opt="c">WHERE units &gt;= 15 alone, no GROUP BY</button>
<button class="mcq-opt" data-opt="d">HAVING units &gt;= 15</button>
<p class="mcq-why" hidden>Conditional aggregation: the CASE turns each row into 1 or 0, and SUM adds them per group.</p>
</div>

<div class="mcq" data-key="l3q3" data-answer="c">
<p class="mcq-q">3. A pivot (rows to columns) in standard SQL is built with...</p>
<button class="mcq-opt" data-opt="a">the PIVOT keyword, which every database has</button>
<button class="mcq-opt" data-opt="b">UNION of columns</button>
<button class="mcq-opt" data-opt="c">SUM(CASE WHEN ...) - one CASE per new column</button>
<button class="mcq-opt" data-opt="d">ORDER BY sideways</button>
<p class="mcq-why" hidden>SQL Server has a PIVOT operator, but the CASE way works everywhere - including SQLite and PostgreSQL.</p>
</div>

<div class="mcq" data-key="l3q4" data-answer="d">
<p class="mcq-q">4. The overall average units per report is...</p>
<button class="mcq-opt" data-opt="a">the average of the per-site averages</button>
<button class="mcq-opt" data-opt="b">the biggest site average</button>
<button class="mcq-opt" data-opt="c">AVG(DISTINCT units)</button>
<button class="mcq-opt" data-opt="d">SUM(units) over all rows divided by the number of rows</button>
<p class="mcq-why" hidden>Groups have different sizes, so averaging averages weights them wrongly: 14.28 vs the true 14.72 in our data.</p>
</div>

<div class="mcq" data-key="l3q5" data-answer="b">
<p class="mcq-q">5. COUNT(DISTINCT site_id) on daily_reports counts...</p>
<button class="mcq-opt" data-opt="a">all reports</button>
<button class="mcq-opt" data-opt="b">how many different sites appear in the reports</button>
<button class="mcq-opt" data-opt="c">reports without a site</button>
<button class="mcq-opt" data-opt="d">duplicate site rows</button>
<p class="mcq-why" hidden>DISTINCT inside an aggregate collapses repeats first: here the answer is 4.</p>
</div>

<div class="mcq" data-key="l3q6" data-answer="d">
<p class="mcq-q">6. "Only sites whose average units exceed 13" needs...</p>
<button class="mcq-opt" data-opt="a">WHERE AVG(units) &gt; 13</button>
<button class="mcq-opt" data-opt="b">ORDER BY AVG(units)</button>
<button class="mcq-opt" data-opt="c">LIMIT 13</button>
<button class="mcq-opt" data-opt="d">GROUP BY site with HAVING AVG(units) &gt; 13</button>
<p class="mcq-why" hidden>Aggregate conditions on groups live in HAVING. In our data that keeps Canal Yard and North Dock.</p>
</div>

## Level project: the monthly report

Turn your tracker (Level 2 version) into a report:

1. One query: sessions and total minutes per subject, ordered by minutes descending.
2. One query: per subject, how many sessions were 45+ minutes (conditional aggregation) beside the total session count.
3. One query: a pivot — one row per subject, one column per week (or per month if your dates span months).
4. A totals check: does the pivot's grand total equal SUM(minutes) from the raw table? Write the query that proves it.
5. Save as `my_tracker_report.sql`, runnable top to bottom.

## Done when

<label class="task"><input type="checkbox" class="save-check" data-key="l3-done-1"> I can write GROUP BY with COUNT/SUM/AVG from memory</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l3-done-2"> I can explain WHERE vs HAVING with an example</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l3-done-3"> I can build conditional counts and a pivot with CASE</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l3-done-4"> I can explain the average-of-averages trap and the SUM/SUM fix</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l3-done-5"> I finished the monthly report project and the 13 practice files</label>

**Next:** [Level 4 - Design](level-4.html)

إعداد Abdullah Ayman بمساعدة رفيق، مساعدي.

<link rel="stylesheet" href="site.css">
<script src="learn.js"></script>
<script src="tryit.js"></script>
