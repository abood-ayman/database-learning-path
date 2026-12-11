---
title: Level 7 - Performance
---

# Level 7: Performance and Advanced Patterns

**Builds on:** [Level 6 - Real-world data](level-6.html)
**Time:** about 6-8 hours total, split over days.
**Next:** [Level 8 - Dialects and real database work](level-8.html)

A query that is correct can still be slow. This level teaches you to see *why*: how SQLite (and every other database) actually finds your rows, how indexes change that, and the advanced time patterns interviews love: streaks, sessions, and overlaps.

> **Practice data:** the [playground](playground.html) now has a `readings` table with **20,000 sensor rows** (8 machines, timestamps every ~37 seconds, made up), a small `logins` table (12 staff logins), and `maintenance_windows` (4 scheduled jobs). Small enough to run in your browser, big enough that indexes visibly change the plan.

---

## Read the plan before you tune

`EXPLAIN QUERY PLAN` shows *how* SQLite will execute your query. Put it in front of any SELECT:

```sql
EXPLAIN QUERY PLAN
SELECT COUNT(*) FROM readings
WHERE machine_id = 3
  AND ts BETWEEN '2025-10-03 00:00:00' AND '2025-10-04 00:00:00';
```
```
SCAN readings
```

One word matters here: **SCAN**. SQLite will read all 20,000 rows and check each one. The query returns 292.

Now add an index on exactly the columns in the WHERE clause, in the same order:

```sql
CREATE INDEX idx_readings_machine_ts ON readings(machine_id, ts);

EXPLAIN QUERY PLAN
SELECT COUNT(*) FROM readings
WHERE machine_id = 3
  AND ts BETWEEN '2025-10-03 00:00:00' AND '2025-10-04 00:00:00';
```
```
SEARCH readings USING COVERING INDEX idx_readings_machine_ts (machine_id=? AND ts>? AND ts<?)
```

**SEARCH** instead of SCAN: SQLite jumps straight to machine 3's slice of the index and walks only the matching entries. **COVERING** is a bonus: the index itself contains every column the query needs (machine_id and ts), so the table is never touched at all.

Honest note on timing: at 20,000 rows the difference is about half a millisecond vs. a hundredth of a millisecond on my machine (measured with sqlite3's `.timer on`). You will not feel that. Indexes matter at 200,000 or 20,000,000 rows, where SCAN reads everything and SEARCH still reads almost nothing. Learn to read the *plan* — it tells you the truth at any size, and it costs nothing to run.

---

<figure class="diagram">
<svg viewBox="0 0 560 190" role="img" aria-label="Without an index the database scans every row; with an index it jumps straight to the matching rows" style="max-width:100%;height:auto;font-family:sans-serif;font-size:13px">
<text x="10" y="18" font-weight="bold">SCAN: no index</text>
<g fill="#ffe3e3" stroke="#c0392b"><rect x="10" y="28" width="40" height="26"/><rect x="54" y="28" width="40" height="26"/><rect x="98" y="28" width="40" height="26"/><rect x="142" y="28" width="40" height="26"/><rect x="186" y="28" width="40" height="26"/><rect x="230" y="28" width="40" height="26"/><rect x="274" y="28" width="40" height="26"/><rect x="318" y="28" width="40" height="26"/></g>
<text x="370" y="46" fill="#c0392b">reads every row</text>
<text x="10" y="100" font-weight="bold">SEARCH: with an index</text>
<g fill="#f6f8fa" stroke="#888"><rect x="10" y="110" width="40" height="26"/><rect x="54" y="110" width="40" height="26"/><rect x="142" y="110" width="40" height="26"/><rect x="186" y="110" width="40" height="26"/><rect x="230" y="110" width="40" height="26"/><rect x="274" y="110" width="40" height="26"/><rect x="318" y="110" width="40" height="26"/></g>
<rect x="98" y="110" width="40" height="26" fill="#ddf4e4" stroke="#2a7d46"/>
<path d="M118 150 L118 138" stroke="#2a7d46" stroke-width="2"/><text x="40" y="168" fill="#2a7d46">index jumps to the matching row</text>
<text x="370" y="128" fill="#2a7d46">reads only matches</text>
</svg>
<figcaption>What EXPLAIN QUERY PLAN means when it says SCAN vs SEARCH. Schematic, not measured timings.</figcaption>
</figure>

## The leftmost prefix rule

A composite index `(machine_id, ts)` is sorted by machine_id first, then ts inside each machine. So:

- `WHERE machine_id = 3 AND ts > ...` — uses the index fully (SEARCH, as above).
- `WHERE machine_id = 3` — uses the leftmost column (SEARCH).
- `WHERE ts BETWEEN ...` alone — **cannot** search by the second column. The plan says:

```
SCAN readings USING COVERING INDEX idx_readings_machine_ts
```

It scans the index instead of the table (slightly cheaper, the index is smaller), but it is still a scan. If you often filter by ts alone, that query needs its own index on `(ts)`.

## Two ways to defeat your own index

```sql
-- 1. wrapping the column in a function
EXPLAIN QUERY PLAN SELECT COUNT(*) FROM readings WHERE date(ts) = '2025-10-03';
```
```
SCAN readings USING COVERING INDEX idx_readings_machine_ts
```

SQLite must run `date()` on every row before it can compare, so no SEARCH is possible. The fix: compare the raw column to a range instead — `WHERE ts >= '2025-10-03' AND ts < '2025-10-04'`.

```sql
-- 2. a leading wildcard
WHERE job LIKE '%inspection'   -- always a scan
WHERE job LIKE 'belt%'         -- can use an index only if it was built for it (see note)
```

**Note:** in SQLite a plain index on `job` is **not** used for `LIKE 'belt%'`, because `LIKE` ignores case but the index does not (tested on SQLite 3.37: the plan says `SCAN`). Two fixes: build the index as `CREATE INDEX idx_job ON t(job COLLATE NOCASE)`, or write the range yourself: `job >= 'belt' AND job < 'belu'`, which does `SEARCH` on a plain index. Other databases differ, so check your plan with `EXPLAIN`.

## Keyset pagination (why deep OFFSET is slow)

Page 1 of a feed is `ORDER BY ts LIMIT 10`. Page 1000 the naive way is `LIMIT 10 OFFSET 9990` — and SQLite must still *count past* 9,990 rows to reach it. The deeper the page, the more wasted work.

The keyset way: remember where the last page ended and continue from there.

```sql
SELECT id, ts FROM readings
WHERE machine_id = 3 AND ts > '2025-10-05 12:00:00'   -- last seen value
ORDER BY ts
LIMIT 3;
```
```
id     ts
10514  2025-10-05 12:03:38
10522  2025-10-05 12:08:34
10530  2025-10-05 12:13:30
```

With the `(machine_id, ts)` index, this costs the same whether it is page 1 or page 1000. Every "infinite scroll" you have ever used works this way.

---

## Time pattern 1: streaks (consecutive-day islands)

Question: what were each site's runs of consecutive reporting days? The trick: subtract a row number from the date. Inside one unbroken streak, `date - row_number` is constant, so it works as a group key:

```sql
WITH d AS (
  SELECT site_id, report_date,
         date(report_date,
              '-' || (ROW_NUMBER() OVER (PARTITION BY site_id ORDER BY report_date)) || ' days') AS grp
  FROM daily_reports
)
SELECT site_id, MIN(report_date) AS streak_start, MAX(report_date) AS streak_end, COUNT(*) AS days
FROM d
GROUP BY site_id, grp
ORDER BY site_id, streak_start;
```
```
site_id  streak_start  streak_end  days
1        2025-10-01    2025-10-03  3
1        2025-10-06    2025-10-10  5
2        2025-10-01    2025-10-02  2
2        2025-10-06    2025-10-10  5
3        2025-10-01    2025-10-03  3
3        2025-10-06    2025-10-06  1
3        2025-10-08    2025-10-09  2
4        2025-10-05    2025-10-06  2
4        2025-10-08    2025-10-09  2
```

Site 1's longest streak is 5 days (Oct 6-10). Site 4 has a gap where Oct 1-4 should be — the streaks make the holes visible.

## Time pattern 2: sessions (30-minute gap rule)

A "session" is a burst of activity where no gap exceeds 30 minutes. Build it in two steps: flag each login that starts a new session (gap > 1800 seconds since the previous one), then number sessions with a running SUM:

```sql
WITH gaps AS (
  SELECT user_name, login_ts,
    CASE WHEN strftime('%s', login_ts)
            - strftime('%s', LAG(login_ts) OVER (PARTITION BY user_name ORDER BY login_ts)) > 1800
         THEN 1 ELSE 0 END AS new_session
  FROM logins
), numbered AS (
  SELECT user_name, login_ts,
         SUM(new_session) OVER (PARTITION BY user_name ORDER BY login_ts) AS session_no
  FROM gaps
)
SELECT user_name, session_no, MIN(login_ts) AS started, MAX(login_ts) AS ended, COUNT(*) AS logins
FROM numbered
GROUP BY user_name, session_no
ORDER BY user_name, session_no;
```
```
user_name  session_no  started              ended                logins
mariam     0           2025-10-06 08:02:00  2025-10-06 08:44:00  3
mariam     1           2025-10-06 11:10:00  2025-10-06 11:25:00  2
omar       0           2025-10-06 09:00:00  2025-10-06 09:10:00  2
omar       1           2025-10-06 14:00:00  2025-10-06 14:00:00  1
salma      0           2025-10-07 08:30:00  2025-10-07 08:59:00  3
salma      1           2025-10-07 09:40:00  2025-10-07 09:40:00  1
```

Mariam's 08:02-08:44 burst is one session; the 11:10 pair is another. Note the first login of each user gets `new_session = 0` because LAG returns NULL — that keeps session numbers starting at 0 for everyone.

## Time pattern 3: overlaps

Two windows overlap when each starts before the other ends. One self-join condition covers every case:

```sql
SELECT a.job, b.job, a.start_ts
FROM maintenance_windows a
JOIN maintenance_windows b
  ON a.site_id = b.site_id
 AND a.id < b.id                  -- each pair once, never a row with itself
 AND a.start_ts < b.end_ts
 AND b.start_ts < a.end_ts;
```
```
job          job              start_ts
pump service  belt inspection  2025-10-06 08:00:00
```

Pump service (08:00-10:00) and belt inspection (09:30-11:00) collide on Oct 6 at site 1 — the query that catches double-bookings, scheduling conflicts, and overlapping price promotions everywhere.

---

## The optimization checklist

When a query is slow, in this order:

1. **Read the plan.** `EXPLAIN QUERY PLAN`. SCAN on a big table in the wrong place is your suspect.
2. **Index the WHERE and JOIN columns**, composite in filter order. Re-check the plan: SCAN should become SEARCH.
3. **Take functions off indexed columns.** Rewrite `date(ts) = '2025-10-03'` as a range on `ts`.
4. **Select only what you need.** `SELECT *` defeats covering indexes and moves more data.
5. **Paginate by keyset**, not deep OFFSET.
6. **Only then** consider restructuring: a summary table, a materialized view (in databases that have them), or archiving old rows.

Do not add indexes "just in case": every index is a table SQLite must update on every INSERT and UPDATE. Index for the queries you actually run.

---

## Quiz

Answers save on your device. Wrong answers let you retry.

<div class="mcq" data-key="l7q1" data-answer="a">
<p class="mcq-q">1. In EXPLAIN QUERY PLAN output, the word that tells you every row will be read is...</p>
<button class="mcq-opt" data-opt="a">SCAN</button>
<button class="mcq-opt" data-opt="b">SEARCH</button>
<button class="mcq-opt" data-opt="c">COVERING</button>
<button class="mcq-opt" data-opt="d">USING</button>
<p class="mcq-why" hidden>SCAN reads the whole structure. SEARCH uses an index to jump directly to matching rows.</p>
</div>
<div class="mcq" data-key="l7q2" data-answer="d">
<p class="mcq-q">2. An index on (machine_id, ts) can be SEARCHED by a query filtering on...</p>
<button class="mcq-opt" data-opt="a">ts alone</button>
<button class="mcq-opt" data-opt="b">date(ts)</button>
<button class="mcq-opt" data-opt="c">rpm</button>
<button class="mcq-opt" data-opt="d">machine_id alone, or machine_id + ts together</button>
<p class="mcq-why" hidden>The index is sorted by machine_id first. Searching by ts alone is like finding a first name in a phone book sorted by last name: you must read everything.</p>
</div>
<div class="mcq" data-key="l7q3" data-answer="d">
<p class="mcq-q">3. Why does WHERE date(ts) = '2025-10-03' ignore an index on ts?</p>
<button class="mcq-opt" data-opt="a">date() is not a real SQL function</button>
<button class="mcq-opt" data-opt="b">Indexes never work with dates</button>
<button class="mcq-opt" data-opt="c">The index is dropped when the query runs</button>
<button class="mcq-opt" data-opt="d">SQLite must compute date(ts) for every row before comparing, so it cannot look values up in the sorted index</button>
<p class="mcq-why" hidden>The index stores raw ts values in sorted order. date(ts) is a computed value that exists nowhere in the index, so every row must be computed and checked.</p>
</div>
<div class="mcq" data-key="l7q4" data-answer="a">
<p class="mcq-q">4. Keyset pagination beats OFFSET for deep pages because...</p>
<button class="mcq-opt" data-opt="a">OFFSET must count past every skipped row; keyset jumps straight to the last seen value via the index</button>
<button class="mcq-opt" data-opt="b">OFFSET is deprecated</button>
<button class="mcq-opt" data-opt="c">keyset uses less memory on the client</button>
<button class="mcq-opt" data-opt="d">OFFSET only works without indexes</button>
<p class="mcq-why" hidden>OFFSET 9990 still visits all 9,990 skipped rows. The keyset WHERE clause uses the index to start exactly where the last page stopped.</p>
</div>
<div class="mcq" data-key="l7q5" data-answer="b">
<p class="mcq-q">5. In the streaks query, why is date - row_number constant inside one unbroken streak?</p>
<button class="mcq-opt" data-opt="a">SQLite caches the first date</button>
<button class="mcq-opt" data-opt="b">Consecutive dates and consecutive row numbers both advance by exactly 1 per row, so their difference stays the same</button>
<button class="mcq-opt" data-opt="c">ROW_NUMBER always restarts at streak boundaries</button>
<button class="mcq-opt" data-opt="d">It is not constant; the GROUP BY fixes the errors</button>
<p class="mcq-why" hidden>Dates advance by 1 per day and row numbers advance by 1 per row; a gap in dates breaks the lockstep and changes the difference, marking a new island.</p>
</div>
<div class="mcq" data-key="l7q6" data-answer="d">
<p class="mcq-q">6. Two time windows overlap exactly when...</p>
<button class="mcq-opt" data-opt="a">they share at least one calendar day</button>
<button class="mcq-opt" data-opt="b">their durations add up to more than a day</button>
<button class="mcq-opt" data-opt="c">they have the same site_id</button>
<button class="mcq-opt" data-opt="d">each one starts before the other ends (a.start &lt; b.end AND b.start &lt; a.end)</button>
<p class="mcq-why" hidden>If a starts before b ends, and b starts before a ends, neither can be entirely before or after the other. That single pair of comparisons covers every overlap shape.</p>
</div>

---

## Level project: turn a SCAN into a SEARCH

<label class="task"><input type="checkbox" class="save-check" data-key="l7-done-1"> Run EXPLAIN QUERY PLAN on a readings query, add the right index, and watch SCAN become SEARCH</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l7-done-2"> Show that a ts-only filter cannot search the (machine_id, ts) index, then fix it</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l7-done-3"> Rewrite date(ts) = '2025-10-03' as a range and confirm the plan improves</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l7-done-4"> Compute each site's longest reporting streak</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l7-done-5"> Build the sessions query and the overlap query, and explain both join/group tricks out loud</label>

Challenges **c7-1** to **c7-3** in the [playground](playground.html) check you automatically.

---

## Practice challenges

Auto-checked challenges for this level: [Level 7 in the problem bank](bank.html#level=7). Or browse [all challenges](bank.html).

## Go deeper (free)

- [Use The Index, Luke](https://use-the-index-luke.com/) - the free book on indexing; start with "Anatomy of an Index" and "The Where Clause"
- [SQLite EXPLAIN QUERY PLAN docs](https://sqlite.org/eqp.html)
- [SQLite window function tutorial](https://sqlite.org/windowfunctions.html) - the official reference for the patterns above
- [sql-practice exercises 12, 55, 62, 70, 71](https://github.com/abood-ayman/sql-practice) plus `notes/indexes_explain.md` and `notes/query_optimization_checklist.md`

**Next:** [Level 8 - Dialects and real database work](level-8.html)

إعداد Abdullah Ayman بمساعدة رفيق، مساعدي.

<link rel="stylesheet" href="site.css">
<script src="learn.js"></script>
<script src="tryit.js"></script>
