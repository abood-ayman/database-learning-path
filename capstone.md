---
title: Capstone - The Final Project
---

# Capstone: One Project, Every Level

**Builds on:** [Level 8 - Dialects and real database work](level-8.html)
**Time:** a weekend or two of real work.
**Next:** this is the last stop - then go build your own.

This is where the program stops feeding you steps. You get a brief, and you deliver a small database product on your own. Everything you need has been taught and practiced; nothing here is new. If you can finish the capstone, you have genuinely completed the path from beginner to someone who can do real database work.

---

## The brief

A small logistics company runs four river-port sites (you know them: Canal Yard, North Dock, South Terminal, West Depot). They want a **daily operations database** that their analysts can trust and query fast. Build it, prove it works, and write it up.

You may extend the playground's made-up data or invent your own (label it made up, like this site does).

## The requirements, mapped to levels

**1. Design (Level 4).** Extend the schema with at least two new tables that have a real relationship to `sites` and `machines`. Suggested: `shipments` (site, customer, planned_date, delivered_date, weight_kg) and `incidents` (machine, occurred_at, severity, description). Deliver an ERD sketch (text is fine) and CREATE TABLE statements with primary keys, foreign keys, and at least three CHECK/NOT NULL/UNIQUE constraints.

**2. Integrity (Levels 4, 6).** Show each constraint firing: the INSERTs that fail and the error messages. Prove your design rejects bad data instead of storing it.

**3. Cleaning (Level 6).** Invent or import a messy feed for your new tables (misspelled site names, two date formats, one duplicate, at least two NULLs). Clean it in staged, verifiable steps inside a transaction. Show the before/after counts.

**4. Querying (Levels 1-3, 5).** Answer, with queries:

- shipments per site per week
- late-delivery rate per site (delivered_date > planned_date)
- each site's busiest machine by incident count
- the 7-day running total of shipments per site (window function)

**5. Performance (Level 7).** One of your queries must start as a SCAN. Show its plan, add the right index, show the new plan, and explain the change in three sentences.

**6. Report (Levels 5, 8).** One final summary query a manager could read: per site — shipments, on-time percentage, total weight, average incidents per machine. Write a half-page summary under it, in words, of what the data says.

**7. Write-up (Level 8).** A README: what you built, the decisions you made (and why), what the data showed, and what you would do with more time. Honest labels: what is made up, what tools you used.

## Warm-up checkpoints (run these first)

Before you start the real project, run these four queries on the practice data. They are the same moves the project needs: a trusted total, an anti-join, a top-per-group, and a plan check. Each runs in the box under it. The output shown is what SQLite printed when I ran them. Then change them: add a column, change the filter, break one on purpose and read the error.

### 1. Totals you can trust (Levels 2-3)

Units and distinct reporting days per site, with the site name. Watch for fan-out: only join what you need.

```sql
SELECT s.name, SUM(r.units) AS units, COUNT(DISTINCT r.report_date) AS days
FROM sites s JOIN daily_reports r ON r.site_id = s.id
GROUP BY s.name ORDER BY s.name;
```

```
name            units  days
--------------  -----  ----
Canal Yard      143    7
North Dock      111    8
South Terminal  68     6
West Depot      46     4
```

### 2. What is missing (Level 2, anti-join)

Reports that have no welding check.

```sql
SELECT COUNT(*) AS reports_without_check
FROM daily_reports r LEFT JOIN welding_records w ON w.report_id = r.id
WHERE w.id IS NULL;
```

```
reports_without_check
---------------------
5
```

### 3. Best report per site (Level 5, window)

The highest-units report at each site.

```sql
SELECT name, report_date, units FROM (
  SELECT s.name, r.report_date, r.units,
         ROW_NUMBER() OVER (PARTITION BY s.id ORDER BY r.units DESC, r.report_date) AS rn
  FROM daily_reports r JOIN sites s ON s.id = r.site_id
)
WHERE rn = 1 ORDER BY name;
```

```
name            report_date  units
--------------  -----------  -----
Canal Yard      2025-10-09   23
North Dock      2025-10-09   17
South Terminal  2025-10-06   15
West Depot      2025-10-09   13
```

### 4. Read the plan (Level 7)

Ask SQLite how it finds one worker by id.

```sql
EXPLAIN QUERY PLAN SELECT * FROM workers WHERE id = 3;
```

```
id  parent  notused  detail
--  ------  -------  ------
2   0       0       SEARCH workers USING INTEGER PRIMARY KEY (rowid=?)
```

## How to know you are done

<label class="task"><input type="checkbox" class="save-check" data-key="cap-1"> Schema built with keys and constraints; ERD sketched</label>

<label class="task"><input type="checkbox" class="save-check" data-key="cap-2"> Constraint violations demonstrated (3+)</label>

<label class="task"><input type="checkbox" class="save-check" data-key="cap-3"> Messy feed cleaned in staged steps inside a transaction</label>

<label class="task"><input type="checkbox" class="save-check" data-key="cap-4"> All four analysis queries written and run</label>

<label class="task"><input type="checkbox" class="save-check" data-key="cap-5"> One query optimized: SCAN plan, index, SEARCH plan, explanation</label>

<label class="task"><input type="checkbox" class="save-check" data-key="cap-6"> Manager summary query + half-page write-up</label>

<label class="task"><input type="checkbox" class="save-check" data-key="cap-7"> README with honest labels</label>

Your capstone checklist counts toward your total on the [progress page](progress.html).

## Where to put it

Make it yours: a new public GitHub repository (free), with your SQL files and README. That repository is a portfolio piece — link it from anywhere you share your work. If you want feedback, post a link in [Discussions](https://github.com/abood-ayman/database-learning-path/discussions).

## If you get stuck

Stuck is part of the work. In order: re-read the level page for the pattern you need, redo the nearest playground challenge, search the error message, ask in Discussions. The [glossary](glossary.html) has every term used in the program.

---

*This capstone has no auto-checker by design. Real work is not multiple choice: you show it works by running it and writing it up honestly.*

إعداد Abdullah Ayman بمساعدة رفيق، مساعدي.

<link rel="stylesheet" href="site.css">
<script src="learn.js"></script>
<script src="tryit.js"></script>
