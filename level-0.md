---
title: Level 0 - Foundations
---

# Level 0: Foundations

**Builds on:** nothing — this is the start.
**Time:** about 2-3 hours total, split over days if you like.
**Next:** [Level 1 - SQL basics](level-1.html)

## Goal

Before writing any SQL, understand what a database actually is. After this level you can explain, in your own words: data, table, row, column, type, primary key, foreign key, relationship, DBMS — and why a spreadsheet alone eventually breaks.

**Your first 10 minutes:** read "The ideas, in plain words" below (3 min), open [challenge c0-1](playground.html#c0-1) and run your first query (4 min), then answer quiz questions 1 and 2 at the bottom (3 min). Stop there if you like. That counts as a session.

## The ideas, in plain words

**Data** is facts we keep: a site's name, a date, a number of units.

**A table** is one kind of thing, kept in one grid: all the sites in `sites`, all the daily reports in `daily_reports`. **A row** is one thing (one site). **A column** is one fact about it (its city). Every row in a table has the same columns.

**A type** says what kind of value a column holds: whole number (`INTEGER`), decimal (`REAL`), text (`TEXT`). Types stop nonsense like a date in a units column.

**A primary key** is the column (or columns) that names each row uniquely — `id` in our tables. No two rows share it, and it is never empty.

**A relationship** is when one table refers to another. `daily_reports.site_id` holds the `id` of the site the report belongs to — that column is a **foreign key**. This is how a database connects facts instead of repeating them: the site's name lives once in `sites`, not copied onto every report.

**A DBMS** (database management system — SQLite, SQL Server, PostgreSQL, MySQL) is the software that stores the tables and answers queries. **SQL** is the language you talk to it with.

**Why not just Excel?** Excel is one person's grid. A database adds: rules that reject bad data (for example a report for a site that does not exist, once the database is set up to enforce it), many tables connected without copy-paste, many users at once, and questions answered in one query instead of an afternoon of filtering. Many people (the author included) start from Excel. This program's practice data is a made-up records tracker, the kind of thing people keep in a spreadsheet, done the database way.



## If you know Excel: the same ideas, new names

Many learners arrive from Excel. You already think in tables, so you are closer than you feel. This is the map:

| In Excel | In SQL | Level |
| --- | --- | --- |
| A sheet or an Excel Table | a **table** | 0 |
| A row / a column header | a **row** (record) / a **column** | 0 |
| Filter (Data > Filter) | `WHERE` | 1 |
| Sort | `ORDER BY` | 1 |
| Remove Duplicates | `SELECT DISTINCT` | 1 |
| A formula column such as `=B2*C2` | an expression in `SELECT` (`units * hours AS x`) | 1 |
| `IF(...)` | `CASE WHEN ... THEN ... END` | 3 |
| `SUMIF` / `COUNTIF` | `SUM` / `COUNT` with `WHERE` (or `CASE` for several conditions at once) | 3 |
| PivotTable | `GROUP BY` (plus `CASE` to spread values into columns) | 3 |
| `VLOOKUP` / `XLOOKUP` / `INDEX`+`MATCH` | `JOIN` | 2 |
| A blank cell | `NULL` (not the same as 0 or an empty text) | 1, 6 |

Three honest differences to remember:

1. SQL has **no cell addresses** (no `B2`). You describe *which rows and columns* you want, not where they sit.
2. SQL has **no built-in row order**. If order matters, you must say `ORDER BY`.
3. `VLOOKUP` returns the **first** match only. A `JOIN` returns **every** match. That is powerful, and it is also why Level 2 has a whole section on the fan-out trap.

## Meet the practice data

The [playground](playground.html) comes loaded with a made-up records tracker (all data invented):

- `sites` — 4 work sites (id, name, city, opened_date)
- `workers` — 8 workers (id, name, role, site_id → sites, hired_date)
- `daily_reports` — 25 daily reports (id, site_id → sites, report_date, units, hours, notes)
- `welding_records` — 20 weld checks (id, report_id → daily_reports, weld_count, passed)

## Run your first queries

Open the [playground](playground.html) (data loads by itself) and run these. The outputs below are the real outputs, run in SQLite:

```sql
SELECT * FROM sites ORDER BY id;
```

```
id  name            city       opened_date
--  --------------  ---------  -----------
1   North Dock      Tanta      2025-01-15
2   Canal Yard      Ismailia   2025-03-02
3   South Terminal  Tanta      2025-06-20
4   West Depot      Port Said  2025-09-10
```

```sql
SELECT name, city FROM sites WHERE city = 'Tanta';
```

```
name            city
--------------  ----
North Dock      Tanta
South Terminal  Tanta
```

```sql
SELECT COUNT(*) AS report_count FROM daily_reports;
```

```
report_count
------------
25
```

That is the whole shape of SQL already: **pick columns, name the table, filter rows**. Level 1 fills this in.

## Watch and read (free)

- **CS50 SQL, Lecture 0** — Harvard's free course; the first lectures cover exactly these ideas. <https://cs50.harvard.edu/sql/>
- **sql-practice notes** (each query in them run in SQLite with real output): [`notes/sql_study_notes.md`](https://github.com/abood-ayman/sql-practice/blob/main/notes/sql_study_notes.md), [`notes/database_design_basics.md`](https://github.com/abood-ayman/sql-practice/blob/main/notes/database_design_basics.md)

## Practice challenges

Auto-checked challenges for this level, with hints and a solved counter: [Level 0 in the problem bank](bank.html#level=0). Or browse [all challenges](bank.html).

## Quiz

Answers save on your device. Wrong answers let you retry.

<div class="mcq" data-key="l0q1" data-answer="c">
<p class="mcq-q">1. In a table, a row is...</p>
<button class="mcq-opt" data-opt="a">one fact about every thing, like "city"</button>
<button class="mcq-opt" data-opt="b">the name of the table</button>
<button class="mcq-opt" data-opt="c">one thing, like one site or one report</button>
<button class="mcq-opt" data-opt="d">a type of number</button>
<p class="mcq-why" hidden>A row is one thing (one site). A column is one fact about every row (every site's city).</p>
</div>

<div class="mcq" data-key="l0q2" data-answer="b">
<p class="mcq-q">2. Why does daily_reports store site_id instead of the site's name?</p>
<button class="mcq-opt" data-opt="a">Because numbers are faster to type</button>
<button class="mcq-opt" data-opt="b">So the name lives in one place, and the database can reject a report for a site that does not exist</button>
<button class="mcq-opt" data-opt="c">Because names cannot be stored in a database</button>
<button class="mcq-opt" data-opt="d">No reason, both are the same</button>
<p class="mcq-why" hidden>That is the foreign key idea: facts live once, connections replace copy-paste.</p>
</div>

<div class="mcq" data-key="l0q3" data-answer="d">
<p class="mcq-q">3. A primary key must be...</p>
<button class="mcq-opt" data-opt="a">a number bigger than 100</button>
<button class="mcq-opt" data-opt="b">the first column alphabetically</button>
<button class="mcq-opt" data-opt="c">the same for rows in the same city</button>
<button class="mcq-opt" data-opt="d">unique for every row and never empty</button>
<p class="mcq-why" hidden>Unique + never empty is what lets it name exactly one row.</p>
</div>

<div class="mcq" data-key="l0q4" data-answer="a">
<p class="mcq-q">4. In welding_records, report_id is...</p>
<button class="mcq-opt" data-opt="a">a foreign key pointing at daily_reports.id</button>
<button class="mcq-opt" data-opt="b">the weld check's own unique name</button>
<button class="mcq-opt" data-opt="c">the number of welds</button>
<button class="mcq-opt" data-opt="d">a date</button>
<p class="mcq-why" hidden>It links each weld check to the daily report it was recorded on.</p>
</div>

<div class="mcq" data-key="l0q5" data-answer="d">
<p class="mcq-q">5. Which can a database enforce that a plain spreadsheet cannot?</p>
<button class="mcq-opt" data-opt="a">colors on cells</button>
<button class="mcq-opt" data-opt="b">formulas</button>
<button class="mcq-opt" data-opt="c">charts</button>
<button class="mcq-opt" data-opt="d">rules that reject bad data, like a report pointing to a missing site</button>
<p class="mcq-why" hidden>Types, foreign keys, CHECK rules and uniqueness are enforced by the database itself, whoever edits the data.</p>
</div>

<div class="mcq" data-key="l0q6" data-answer="a">
<p class="mcq-q">6. What does a column's type (such as INTEGER or TEXT) do?</p>
<button class="mcq-opt" data-opt="a">It says what kind of value the column holds, which helps stop nonsense such as text in a units column</button>
<button class="mcq-opt" data-opt="b">It decides the order of the rows</button>
<button class="mcq-opt" data-opt="c">It links the table to another table</button>
<button class="mcq-opt" data-opt="d">It makes the column the primary key</button>
<p class="mcq-why" hidden>A type describes the kind of value a column holds. Ordering is ORDER BY, links are foreign keys, and keys are a separate rule.</p>
</div>

## Level task (30 minutes)

Take one real spreadsheet from your life (study log, expenses, anything). Write on paper or in a note:

1. What table(s) is it really? One table or two connected ones?
2. What is each row? What are the columns and their types?
3. What could be the primary key?
4. If two tables: which column is the foreign key?

This is the same thinking used in Level 4 (Design), so keep your answer.

## Level project: your own two tables

The paper task above is the thinking. This is the doing — about 20 minutes in the [playground](playground.html), nothing to install.

Pick one thing you actually track: study sessions, spending, workouts. Copy this into the playground and rename the columns to fit:

```sql
DROP TABLE IF EXISTS entries;
CREATE TABLE entries (
  id INTEGER PRIMARY KEY,
  day TEXT NOT NULL,
  label TEXT NOT NULL,
  amount REAL
);
INSERT INTO entries (day, label, amount) VALUES
  ('2025-10-01', 'first', 30),
  ('2025-10-02', 'second', 45),
  ('2025-10-03', 'third', NULL);
SELECT * FROM entries;
```

Press **Run this**. The first three statements build the table and the last line reads it back, so the output under the block should be your three rows.

Now press **Edit**, change the last line to `SELECT label, amount FROM entries WHERE amount IS NOT NULL;` and run again. Two rows come back, because the third amount is NULL and NULL never passes a comparison.

Then write your answers next to the output: which column is the primary key, what exactly is one row, and if `label` moved to its own table, which column here would point at it?

Last step: save the whole thing as one file `my_first_tables.sql` that runs top to bottom without errors, and keep it. Level 1 builds on it.

## Done when

<label class="task"><input type="checkbox" class="save-check" data-key="l0-done-1"> I can say what a table, row, column, type, primary key and foreign key are, without looking</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l0-done-2"> I ran the three queries above in the playground and got the same outputs</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l0-done-3"> I watched CS50 SQL Lecture 0</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l0-done-4"> I did the spreadsheet task</label>

**Next:** [Level 1 - SQL basics](level-1.html)

إعداد Abdullah Ayman بمساعدة رفيق، مساعدي.

<link rel="stylesheet" href="site.css">
<script src="learn.js"></script>
<script src="tryit.js"></script>


