---
title: Level 8 - Dialects and real database work
---

# Level 8: Dialects and real database work

**Builds on:** [Level 7 - Performance](level-7.html)
**Time:** about 6-8 hours total, split over days.
**Next:** [The Capstone](capstone.html)

You have learned SQL on SQLite, because it runs anywhere with zero setup. Real jobs use PostgreSQL, MySQL, or SQL Server. The good news: everything you have learned transfers. The honest news: the syntax details change. This level teaches you to translate, and then turns your work into interview-ready proof.

---

## What transfers and what changes

Most of what you have learned (SELECT, WHERE, JOIN, GROUP BY, HAVING, ORDER BY, subqueries, CTEs, window functions, transactions, indexes) exists in every major database. What changes is the dialect: each database has its own spelling for some of the same ideas, plus its own extra features. (No percentage claimed: nobody publishes a reliable one.)

### The translation table

| Task | SQLite (what you know) | PostgreSQL | MySQL | SQL Server |
|---|---|---|---|---|
| First N rows | `LIMIT 10` | `LIMIT 10` (or `FETCH FIRST 10 ROWS ONLY`) | `LIMIT 10` | `SELECT TOP 10 ...` or `OFFSET 0 ROWS FETCH NEXT 10 ROWS ONLY` |
| Auto-numbered id | `INTEGER PRIMARY KEY` | `GENERATED ALWAYS AS IDENTITY` (or `SERIAL`) | `AUTO_INCREMENT` | `IDENTITY(1,1)` |
| Upsert | `ON CONFLICT(col) DO UPDATE SET x = excluded.x` | same as SQLite | `ON DUPLICATE KEY UPDATE x = VALUES(x)` (older style, `VALUES()` is deprecated since MySQL 8.0.20) | `MERGE` statement |
| Current date/time | `date('now')`, `datetime('now')` | `CURRENT_DATE`, `now()` | `CURDATE()`, `NOW()` | `GETDATE()`, `SYSDATETIME()` |
| Extract month | `strftime('%m', report_date)` | `EXTRACT(MONTH FROM report_date)` | `MONTH(report_date)` | `MONTH(report_date)` or `DATEPART(month, report_date)` |
| Add 7 days | `date(report_date, '+7 days')` | `report_date + INTERVAL '7 days'` | `DATE_ADD(report_date, INTERVAL 7 DAY)` | `DATEADD(day, 7, report_date)` |
| Join text | `'a' \|\| 'b'` | `'a' \|\| 'b'` (or `concat()`) | `concat('a','b')` (`\|\|` is not concat by default) | `concat('a','b')` (or `+` with care for NULLs) |
| Boolean | integer 0/1 | real `BOOLEAN` type | integer 0/1 (`TINYINT(1)`) | `BIT` |
| Show the plan | `EXPLAIN QUERY PLAN` | `EXPLAIN (ANALYZE)` | `EXPLAIN ANALYZE` | execution plan in SSMS / `SET STATISTICS ...` |
| Case-insensitive match | `LIKE` is case-insensitive for ASCII | `ILIKE` | `LIKE` (collation-dependent) | `LIKE` (collation-dependent) |

### Subtotals: ROLLUP is not in SQLite

A report with a grand-total row is common. PostgreSQL and SQL Server write `GROUP BY ROLLUP (col)`, and MySQL writes `GROUP BY col WITH ROLLUP` (all three confirmed in their official docs: [PostgreSQL](https://www.postgresql.org/docs/current/queries-table-expressions.html), [MySQL](https://dev.mysql.com/doc/refman/8.4/en/group-by-modifiers.html), [SQL Server](https://learn.microsoft.com/en-us/sql/t-sql/queries/select-group-by-transact-sql)). I tried both spellings in SQLite and it rejects them, so the playground needs the portable way: add the total with `UNION ALL`.

```sql
SELECT site, units
FROM (
  SELECT s.name AS site, SUM(r.units) AS units, 0 AS o
  FROM sites s JOIN daily_reports r ON r.site_id = s.id
  GROUP BY s.name
  UNION ALL
  SELECT 'TOTAL', SUM(units), 1 FROM daily_reports
)
ORDER BY o, site;
```

```
site            units
--------------  -----
Canal Yard      143
North Dock      111
South Terminal  68
West Depot      46
TOTAL           368
```

### One query, four dialects

The monthly rollup you wrote in Level 5/6:

```sql
-- SQLite
SELECT strftime('%Y-%m', report_date) AS month, SUM(units) AS total_units
FROM daily_reports
GROUP BY month
ORDER BY month;
```
```
month    total_units
2025-10  368
```

```sql
-- PostgreSQL
SELECT to_char(report_date, 'YYYY-MM') AS month, SUM(units) AS total_units
FROM daily_reports
GROUP BY month
ORDER BY month;

-- MySQL
SELECT DATE_FORMAT(report_date, '%Y-%m') AS month, SUM(units) AS total_units
FROM daily_reports
GROUP BY month
ORDER BY month;

-- SQL Server
SELECT FORMAT(report_date, 'yyyy-MM') AS month, SUM(units) AS total_units
FROM daily_reports
GROUP BY FORMAT(report_date, 'yyyy-MM')
ORDER BY month;
```

Same idea, four spellings. When you meet a new database, you do not relearn SQL — you look up its date functions and its LIMIT spelling. That is a ten-minute job now, not a ten-week one.

### Type systems differ more than syntax

SQLite is dynamically typed: a column declared INTEGER can hold text (it tries to convert, and stores what fits). PostgreSQL and SQL Server are strict: inserting text into an integer column fails. MySQL sits in between and historically coerced silently in ways that surprise people. This is why Level 6's validation queries matter more in strict databases: the database rejects bad rows instead of storing them, and your import pipeline must handle the rejections.

### SQL Server in depth

The job ads name SQL Server, so there is a dedicated page: [T-SQL for SQL Server jobs](tsql.html) (clustered vs nonclustered indexes, temp tables, CROSS APPLY, TRY...CATCH, stored procedures, STRING_AGG, the NOLOCK caveat, and 6 more quiz questions). Its code is T-SQL and is not runnable in this site's SQLite playground.

### Practice the other dialects free

- **PostgreSQL:** the free interactive tutorial at [pgexercises.com](https://pgexercises.com/) runs real PostgreSQL in the browser, no account needed for the basics. Its join, aggregate, and window sections map one-to-one onto Levels 2-5.
- **MySQL:** [MySQL Tutorial's tryit editor](https://www.mysqltutorial.org/tryit/) runs queries in the browser.
- **SQL Server / T-SQL:** see the [T-SQL page](tsql.html) for free setup options (Developer edition, VS Code with the MSSQL extension; Azure Data Studio is retired). The [Microsoft Learn path](https://learn.microsoft.com/en-us/training/paths/get-started-querying-with-transact-sql) has free browser-based exercises (a Microsoft account is needed for the sandbox; the account is free).
- **All of them:** [db-fiddle.com](https://www.db-fiddle.com/) lets you paste a schema and query it as PostgreSQL or MySQL in the browser, no signup. It does **not** offer SQL Server. For SQL Server use [dbfiddle.uk](https://dbfiddle.uk/) (a different site; I ran a T-SQL script there on SQL Server 2022 with no sign-up).

Honest note: browser playgrounds cover querying. Installing and administering a real server (backups, users, tuning) is a separate skill; the free tiers of the big cloud providers and the official docs are the honest way to explore it when you are ready.

---

## From practice to real work

### What SQL interviews often test

These are common patterns, not the result of a survey. Companies differ.

1. **Live querying.** "Here is a schema, write a query." Usually a JOIN + GROUP BY, or a window function (top-N per group is the classic). You have done all of these in the playground with auto-checked answers.
2. **Schema design.** "Design tables for a library/booking/orders system." They want keys, relationships, and a normalization story (Level 4). Say the normal forms out loud as you design.
3. **The optimization story.** "This query is slow, what do you do?" Walk the Level 7 checklist: read the plan, index the WHERE/JOIN columns, remove functions from indexed columns, paginate by keyset. Naming `EXPLAIN` specifically is a good sign you have practiced this.
4. **Edge cases.** NULLs in joins and aggregates (Level 6), duplicates, time zones and date boundaries. These show whether you have worked with messy data.

### Your proof of work

What you can show, if you do the work yourself:

- This learning path's own challenges and capstone: your passed challenges, your capstone repo with its schema, seed data, answered questions with real output, and a README with the ERD.
- A practice repo of your own queries, like the [sql-practice repository](https://github.com/abood-ayman/sql-practice) this path was built from (85 exercises with notes on NULL handling, transactions, indexes and the optimization checklist).
- The capstone project (next page): one project that uses every level end to end.

Be honest about how you built it. If you used an AI assistant or tutorials, say so. What matters is that you can run every query yourself, explain every design choice, and solve a new problem live. (This site was itself built with an AI assistant, and says so on the home page.) The program is built to make that skill real: the quizzes and challenges check that you did the work.

### The routine that finishes the job

- **Daily:** 3 sql-practice exercises (20-30 minutes). Redo the ones you get wrong the next day.
- **Weekly:** one query in a second dialect on db-fiddle.com (PostgreSQL/MySQL) or dbfiddle.uk (SQL Server). Translate by hand before running.
- **Before interviews:** redo challenges c5-2 (top-N per group), c7-2 (streaks), and c7-3 (sessions) from a blank editor, and explain each one out loud in two minutes. If you can teach it, you pass it.

---

## Quiz

Answers save on your device. Wrong answers let you retry.

<div class="mcq" data-key="l8q1" data-answer="c">
<p class="mcq-q">1. In SQL Server, the equivalent of LIMIT 10 is...</p>
<button class="mcq-opt" data-opt="a">LIMIT 10 (it works everywhere)</button>
<button class="mcq-opt" data-opt="b">FIRST 10</button>
<button class="mcq-opt" data-opt="c">SELECT TOP 10 ... (or OFFSET/FETCH)</button>
<button class="mcq-opt" data-opt="d">ROWNUM &lt;= 10</button>
<p class="mcq-why" hidden>TOP goes right after SELECT in T-SQL: SELECT TOP 10 ... FROM. The standard spelling (OFFSET/FETCH) also works in recent versions.</p>
</div>
<div class="mcq" data-key="l8q2" data-answer="c">
<p class="mcq-q">2. MySQL's upsert spelling is...</p>
<button class="mcq-opt" data-opt="a">INSERT ... ON CONFLICT DO UPDATE</button>
<button class="mcq-opt" data-opt="b">MERGE INTO</button>
<button class="mcq-opt" data-opt="c">INSERT ... ON DUPLICATE KEY UPDATE</button>
<button class="mcq-opt" data-opt="d">REPLACE OR MERGE</button>
<p class="mcq-why" hidden>MySQL predates the standard MERGE and the Postgres-style ON CONFLICT; ON DUPLICATE KEY UPDATE is its own spelling.</p>
</div>
<div class="mcq" data-key="l8q3" data-answer="b">
<p class="mcq-q">3. Which database is strictly typed, rejecting text inserted into an integer column?</p>
<button class="mcq-opt" data-opt="a">SQLite</button>
<button class="mcq-opt" data-opt="b">PostgreSQL</button>
<button class="mcq-opt" data-opt="c">All of them behave like SQLite</button>
<button class="mcq-opt" data-opt="d">None of them check types</button>
<p class="mcq-why" hidden>PostgreSQL enforces declared types strictly. SQLite uses type affinity and will store text in an INTEGER column when conversion fails.</p>
</div>
<div class="mcq" data-key="l8q4" data-answer="b">
<p class="mcq-q">4. When you meet a new SQL database at a job, the realistic plan is...</p>
<button class="mcq-opt" data-opt="a">Relearn SQL from zero; dialects share nothing</button>
<button class="mcq-opt" data-opt="b">Keep your standard SQL, and look up its spellings for dates, limits, upserts and plans</button>
<button class="mcq-opt" data-opt="c">Refuse to use anything but the one you know</button>
<button class="mcq-opt" data-opt="d">Memorize every dialect table in advance</button>
<p class="mcq-why" hidden>SELECT/JOIN/GROUP BY/window functions are standard. What changes per product is date functions, pagination, upsert and plan output, and those are quick lookups.</p>
</div>
<div class="mcq" data-key="l8q5" data-answer="c">
<p class="mcq-q">5. In interviews, "this query is slow" is best answered by...</p>
<button class="mcq-opt" data-opt="a">Adding indexes to every column</button>
<button class="mcq-opt" data-opt="b">Rewriting the query in another dialect</button>
<button class="mcq-opt" data-opt="c">Walking a checklist: read the plan, index the filtered columns, remove functions from indexed columns, paginate by keyset</button>
<button class="mcq-opt" data-opt="d">Buying a bigger server</button>
<p class="mcq-why" hidden>Slow queries are diagnosed, not guessed. The plan tells you the truth about what the database will do, and each checklist item targets one common cause.</p>
</div>
<div class="mcq" data-key="l8q6" data-answer="a">
<p class="mcq-q">6. The honest way to present this program's portfolio is...</p>
<button class="mcq-opt" data-opt="a">Say it was built with your AI assistant, and prove the skill is yours by solving problems live</button>
<button class="mcq-opt" data-opt="b">Claim you built everything unaided</button>
<button class="mcq-opt" data-opt="c">Hide the repositories until you are senior</button>
<button class="mcq-opt" data-opt="d">Only mention paid certificates</button>
<p class="mcq-why" hidden>Pretending you built it alone collapses in the first live test. Stating the collaboration and then demonstrating the skill is both honest and convincing.</p>
</div>

---

## Your turn

<label class="task"><input type="checkbox" class="save-check" data-key="l8-done-1"> Rewrite the monthly rollup in PostgreSQL and MySQL syntax on db-fiddle and get the same 368 total</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l8-done-2"> Write the upsert in all four dialects from memory, then check against the table above</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l8-done-3"> Solve 10 pgexercises.com problems (joins + aggregates sections)</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l8-done-4"> Explain the Level 7 optimization checklist out loud in under two minutes</label>

<label class="task"><input type="checkbox" class="save-check" data-key="l8-done-5"> Do a mock interview: c5-2, c7-2 and c7-3 from a blank editor, talking the whole time</label>

Challenges **c8-1** to **c8-3** in the [playground](playground.html) check the SQLite side of these skills.

---

## Level project: one query, four dialects

The program table says you prove this level by translating one query into four dialects. This is the file that proves it.

1. Take the monthly rollup from this level (the one that totals 368). Write it four times — SQLite, PostgreSQL, MySQL, SQL Server — in one file `four_dialects.sql`, with a one-line comment above each version naming the engine.
2. Run the SQLite version in the [playground](playground.html) and paste the real output under it as a comment. If the output does not match the 368 total, fix the query, not the number.
3. Run the PostgreSQL and MySQL versions on a free browser engine (db-fiddle, linked under Go deeper) and keep the links in the file.
4. At the end, write five lines on what changed between engines and why: LIMIT vs TOP, identifier quoting, date functions, upsert syntax, string concatenation.
5. Keep the file with your other level projects. It is the seed of the capstone.

## Practice challenges

Auto-checked challenges for this level: [Level 8 in the problem bank](bank.html#level=8). Or browse [all challenges](bank.html).

## Go deeper (free)

- [pgexercises.com](https://pgexercises.com/) - real PostgreSQL practice in the browser
- [Mode SQL tutorial: advanced](https://mode.com/sql-tutorial/) - analytics-flavored SQL with a second engine's flavor
- [SQL Server T-SQL path on Microsoft Learn](https://learn.microsoft.com/en-us/training/paths/get-started-querying-with-transact-sql) - free; remember these are completion badges, not certificates
- [MaharaTech SQL Developer track](https://www.maharatech.gov.eg) - course pages for Database Fundamentals (740), Database Developer (2276) and Microsoft SQL Developer (2306). As the pages showed on November 29, 2026: each lists a completion certificate, and Database Developer and Microsoft SQL Developer list Arabic and English. I read the pages only, so enrolment rules, how the certificate is earned, and any accreditation are not verified; check each course page before relying on a certificate

**Next:** [The Capstone](capstone.html)

إعداد Abdullah Ayman بمساعدة رفيق، مساعدي.

<link rel="stylesheet" href="site.css">
<script src="learn.js"></script>
<script src="tryit.js"></script>
