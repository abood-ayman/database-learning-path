---
title: Level 1 - SQL basics
---

# Level 1: SQL basics — one table, read and change it

**Builds on:** [Level 0 - Foundations](level-0.html)
**Time:** about 5-7 hours total, split over days.
**Next:** [Level 2 - Many tables](level-2.html)

## Goal

Read and change data in one table with confidence: SELECT with filters, sorting and limits; computed columns; NULLs; text and date functions; INSERT, UPDATE and DELETE — with the safety habits that stop you from wrecking a table.

Everything here is **SQLite** (what the playground runs). Differences in SQL Server and PostgreSQL come in Level 8.

## 0. Two ways to run every query

1. **The [playground](playground.html)** — zero setup, already loaded with the practice data. Good for everything in Levels 1-5.
2. **SQLite on your own machine** — free, no account:
   - *Windows:* download the `sqlite-tools` bundle from [sqlite.org/download.html](https://sqlite.org/download.html), unzip, run `sqlite3.exe`.
   - *macOS:* already installed (open Terminal, type `sqlite3`). Newer version: `brew install sqlite3`.
   - *Linux:* `sudo apt install sqlite3` (Debian/Ubuntu) or your distro's package manager.

   Then open a database file and load this site's practice data:

   ```
   sqlite3 tracker.db
   sqlite> .read seed.sql
   sqlite> .tables
   ```

   (`seed.sql` is in [the repo](https://github.com/abood-ayman/database-learning-path/blob/main/seed.sql) — download it first. It creates and fills all 8 tables.)

A habit that pays off immediately: when SQLite prints an error, read the **first line** — it names the line and the exact word it choked on (`near "FORM": syntax error` almost always means a typo a few characters before that word). Errors are the compiler talking, not failing you.

## 1. Pick columns, name the table, filter rows

```sql
SELECT name, role FROM workers WHERE site_id = 1 ORDER BY name;
```

```
name         role
-----------  ---------
Mona Fathy   clerk
Omar Hassan  welder
Sara Adel    inspector
```

- `SELECT name, role` — only these two columns come back.
- `WHERE site_id = 1` — only rows that pass the test.
- `ORDER BY name` — sorted A to Z (add `DESC` for Z to A).

AND / OR combine tests. **Parentheses matter**: `WHERE a AND b OR c` reads as `(a AND b) OR c`, which is rarely what you want. When in doubt, write the brackets. (Deep dive: sql-practice exercise 46.)

## 2. Sort, limit, distinct

```sql
SELECT report_date, units FROM daily_reports
WHERE units >= 15 AND site_id = 2
ORDER BY units DESC;
```

```
report_date  units
-----------  -----
2025-10-09   23
2025-10-06   22
2025-10-08   21
2025-10-01   20
2025-10-10   20
2025-10-07   19
2025-10-02   18
```

`LIMIT 5` keeps the first 5 rows; `OFFSET 5` skips 5 first — together they page through results.

```sql
SELECT DISTINCT role FROM workers ORDER BY role;
```

```
role
---------
clerk
inspector
welder
```

`DISTINCT` removes duplicate rows from the answer.

## 3. Compute new columns (and the division trap)

```sql
SELECT id, units, hours, ROUND(units * 1.0 / hours, 2) AS units_per_hour
FROM daily_reports WHERE id <= 5 ORDER BY id;
```

```
id  units  hours  units_per_hour
--  -----  -----  --------------
1   12     8.0    1.5
2   15     8.5    1.76
3   9      7.0    1.29
4   20     9.0    2.22
5   18     8.0    2.25
```

`AS units_per_hour` names the computed column.

**Gotcha — integer division:** in SQLite, `7 / 2` is `3`, not `3.5`, because both sides are integers. Multiply by `1.0` first (or use `CAST`) to get real division. The `* 1.0` above is doing exactly that. (Deep dive: exercise 39.)

## 4. NULL — the value that isn't there

`notes` is empty (NULL) on some reports. NULL is not zero and not empty text; it is "no value".

```sql
SELECT COUNT(*) AS all_rows, COUNT(notes) AS with_notes FROM daily_reports;
```

```
all_rows  with_notes
--------  ----------
25        14
```

`COUNT(*)` counts rows; `COUNT(notes)` counts only rows where notes has a value. And `WHERE notes = NULL` finds **nothing**, ever — use `WHERE notes IS NULL`.

```sql
SELECT report_date, COALESCE(notes, '(no note)') AS note
FROM daily_reports WHERE id BETWEEN 1 AND 6 ORDER BY id;
```

```
report_date  note
-----------  ----------
2025-10-01   normal day
2025-10-02   (no note)
2025-10-03   rain delay
2025-10-01   (no note)
2025-10-02   normal day
2025-10-01   late start
```

`COALESCE(x, y)` returns x if it has a value, else y. (Deep dive: `notes/null_handling.md` in sql-practice.)

## 5. Text

```sql
SELECT name FROM workers WHERE name LIKE '%Ali' OR lower(name) LIKE '%omar%';
```

```
name
-----------
Omar Hassan
Hassan Ali
```

- `LIKE '%Ali'` — ends with "Ali". `%` means "anything here"; `_` means "one character here". In SQLite, LIKE ignores UPPER/lower case for English letters.
- `lower(name)`, `upper(name)`, `substr(name, 1, 4)`, `replace(...)` reshape text. (Deep dive: exercises 04, 16, 41.)

## 6. Dates (SQLite way)

Dates are stored as text in ISO format `YYYY-MM-DD` — which sorts correctly as text.

```sql
SELECT report_date, strftime('%m', report_date) AS month_num
FROM daily_reports ORDER BY id LIMIT 3;
```

```
report_date  month_num
-----------  ---------
2025-10-01   10
2025-10-02   10
2025-10-03   10
```

```sql
SELECT julianday('2025-10-10') - julianday('2025-10-01') AS days_between;
```

```
days_between
------------
9.0
```

`strftime` pulls parts out of a date; `julianday` turns dates into numbers so you can subtract them. (Deep dive: exercises 04, 34.)

## 7. Change data — safely

INSERT, UPDATE, DELETE change the table. The safe habit: **wrap changes in a transaction, check, then COMMIT — or ROLLBACK to undo.**

```sql
BEGIN;
INSERT INTO workers (id, name, role, site_id, hired_date)
VALUES (9, 'Test Person', 'trainee', 1, '2025-10-01');
SELECT COUNT(*) FROM workers;          -- 9

UPDATE workers SET role = 'welder' WHERE id = 9;
SELECT role FROM workers WHERE id = 9; -- welder

DELETE FROM workers WHERE id = 9;
SELECT COUNT(*) FROM workers;          -- 8
ROLLBACK;                              -- undoes all of it; table is back to 8 rows
```

**The classic mistake** — an UPDATE with no WHERE hits **every row**:

```sql
BEGIN;
UPDATE workers SET role = 'welder';
SELECT COUNT(*) FROM workers WHERE role = 'welder';  -- 8  (everyone!)
ROLLBACK;                                            -- back to 4 welders
```

Real output after rollback: `4` welders again. Without the transaction, there is no undo. (Deep dive: exercises 07, 31, 57; `notes/transactions_acid.md`.)

## Practice (from sql-practice — every file run in SQLite with real output)

Do them in this order. Open each, run it yourself in the playground or SQLite, and read the output against the comments.

1. [`00_setup.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/00_setup.sql) — first tables, first exercises.
2. [`04_strings_dates.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/04_strings_dates.sql) — string and date functions.
3. [`07_insert_update_delete.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/07_insert_update_delete.sql) — changing data, upsert.
4. [`16_clean_messy_text.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/16_clean_messy_text.sql) — cleaning hand-typed text.
5. [`39_numeric_gotchas.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/39_numeric_gotchas.sql) — integer division and friends.
6. [`40_custom_sorting.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/40_custom_sorting.sql) — ORDER BY beyond A-Z.
7. [`41_pattern_search.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/41_pattern_search.sql) — LIKE and GLOB.
8. [`46_and_or_precedence.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/46_and_or_precedence.sql) — AND/OR and parentheses.
9. [`56_format_output_printf.sql`](https://github.com/abood-ayman/sql-practice/blob/main/exercises/56_format_output_printf.sql) — rounding and formatting output.

## Practice challenges

Auto-checked challenges for this level, with hints and a solved counter: [Level 1 in the problem bank](bank.html#level=1). Or browse [all challenges](bank.html).

## Quiz

Answers save on your device. Wrong answers let you retry.

<div class="mcq" data-key="l1q1" data-answer="c">
<p class="mcq-q">1. Which returns only reports with more than 10 units?</p>
<button class="mcq-opt" data-opt="a">SELECT * FROM daily_reports HAVING units &gt; 10</button>
<button class="mcq-opt" data-opt="b">SELECT * FROM daily_reports IF units &gt; 10</button>
<button class="mcq-opt" data-opt="c">SELECT * FROM daily_reports WHERE units &gt; 10</button>
<button class="mcq-opt" data-opt="d">SELECT units &gt; 10 FROM daily_reports</button>
<p class="mcq-why" hidden>Row filters use WHERE. HAVING exists but filters groups, not rows — that is Level 3.</p>
</div>

<div class="mcq" data-key="l1q2" data-answer="a">
<p class="mcq-q">2. In SQLite, SELECT 7 / 2 returns...</p>
<button class="mcq-opt" data-opt="a">3</button>
<button class="mcq-opt" data-opt="b">3.5</button>
<button class="mcq-opt" data-opt="c">4</button>
<button class="mcq-opt" data-opt="d">an error</button>
<p class="mcq-why" hidden>Integer divided by integer gives an integer in SQLite. Use 7 * 1.0 / 2 (or CAST) to get 3.5.</p>
</div>

<div class="mcq" data-key="l1q3" data-answer="c">
<p class="mcq-q">3. COUNT(notes) counts...</p>
<button class="mcq-opt" data-opt="a">all rows in the table</button>
<button class="mcq-opt" data-opt="b">only the different note values</button>
<button class="mcq-opt" data-opt="c">only rows where notes is not NULL</button>
<button class="mcq-opt" data-opt="d">rows where notes is empty text</button>
<p class="mcq-why" hidden>COUNT(column) skips NULLs; COUNT(*) counts every row. On the practice data that is 14 vs 25.</p>
</div>

<div class="mcq" data-key="l1q4" data-answer="a">
<p class="mcq-q">4. To list the busiest days first, write ORDER BY units ...</p>
<button class="mcq-opt" data-opt="a">DESC</button>
<button class="mcq-opt" data-opt="b">ASC</button>
<button class="mcq-opt" data-opt="c">FIRST</button>
<button class="mcq-opt" data-opt="d">TOP</button>
<p class="mcq-why" hidden>DESC is descending — biggest first. ASC (the default) is smallest first.</p>
</div>

<div class="mcq" data-key="l1q5" data-answer="a">
<p class="mcq-q">5. What is wrong with: UPDATE workers SET role = 'welder';</p>
<button class="mcq-opt" data-opt="a">It changes every row in the table</button>
<button class="mcq-opt" data-opt="b">Nothing, it is the normal way</button>
<button class="mcq-opt" data-opt="c">It is a syntax error</button>
<button class="mcq-opt" data-opt="d">It deletes the workers</button>
<p class="mcq-why" hidden>No WHERE means every row. Wrap changes in a transaction and check before COMMIT.</p>
</div>

<div class="mcq" data-key="l1q6" data-answer="d">
<p class="mcq-q">6. Which pattern finds names that END with "Adel"?</p>
<button class="mcq-opt" data-opt="a">name LIKE 'Adel%'</button>
<button class="mcq-opt" data-opt="b">name LIKE '_Adel'</button>
<button class="mcq-opt" data-opt="c">name IN ('Adel')</button>
<button class="mcq-opt" data-opt="d">name LIKE '%Adel'</button>
<p class="mcq-why" hidden>% means "anything here". %Adel puts anything before Adel, so the name must end with it.</p>
</div>

## Level project: the one-table tracker

Build a table that tracks something from your own life — study sessions are a good pick. In the playground or SQLite:

1. `CREATE TABLE study_sessions` with columns: id (primary key), subject, session_date, minutes, understood (1 or 0).
2. INSERT 10 made-up rows.
3. Write and run these five queries: all sessions for one subject; sessions sorted by minutes, longest first; total sessions with COUNT(*); UPDATE one row's understood to 1; DELETE one made-up test row.
4. Save everything in one file `my_tracker.sql` that runs top to bottom without errors — starting with `DROP TABLE IF EXISTS study_sessions;` so it can be re-run.

You just did the full Level 1 loop: build, fill, read, fix, clean up. Keep the file — Level 2 will give this table a partner.

## Done when

<label class="task"><input type="checkbox" class="save-check" data-key="l1-done-1"> I can write SELECT / WHERE / ORDER BY / LIMIT from memory</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l1-done-2"> I know why 7 / 2 is 3 in SQLite and how to fix it</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l1-done-3"> I can explain NULL, IS NULL and COALESCE with an example</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l1-done-4"> I changed data inside a transaction and rolled it back once on purpose</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l1-done-5"> I finished the tracker project and the 9 practice files</label>

**Next:** [Level 2 - Many tables](level-2.html)

إعداد Abdullah Ayman بمساعدة رفيق، مساعدي.

<link rel="stylesheet" href="site.css">
<script src="learn.js"></script>
<script src="tryit.js"></script>
