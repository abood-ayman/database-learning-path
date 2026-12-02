---
title: Micro-lessons (2-3 minutes each)
---

# Micro-lessons

Eight tiny lessons, each about 2-3 minutes: one idea, one query you can run right on the page, one question for you. They are a warm-up and a refresher, **not a replacement** for the [levels](index.html). Every query on this page was run in SQLite on the made-up practice data, and the shown output is what it printed.

Tick a box when you really did the lesson (these are self-marked and do not raise your percentage).

## 1. SELECT: ask a table a question

A table is rows and columns. `SELECT` names the columns you want, `FROM` names the table. `*` means all columns.

```sql
SELECT name, city FROM sites;
```

```
name            city
--------------  ---------
North Dock      Tanta
Canal Yard      Ismailia
South Terminal  Tanta
West Depot      Port Said
```

**Your turn:** Show only the id and name of the sites.

<details><summary>Show a possible answer</summary>

```sql
SELECT id, name FROM sites;
```

</details>

<label class="task"><input type="checkbox" class="save-check" data-key="micro-1"> I did lesson 1</label>

Deeper: [Level 1](level-1.html).

## 2. WHERE: keep only some rows

`WHERE` is a yes/no test per row. Only rows that pass stay.

```sql
SELECT name, role FROM workers WHERE role = 'welder';
```

```
name         role
-----------  ------
Omar Hassan  welder
Karim Nabil  welder
Hassan Ali   welder
Laila Gamal  welder
```

**Your turn:** Workers hired after 2025-03-01: which columns would you show? Try it in the box with `WHERE hired_date > '2025-03-01'`.

<details><summary>Show a possible answer</summary>

```sql
SELECT name, hired_date FROM workers WHERE hired_date > '2025-03-01';
```

</details>

<label class="task"><input type="checkbox" class="save-check" data-key="micro-2"> I did lesson 2</label>

Deeper: [Level 1](level-1.html).

## 3. ORDER BY and LIMIT

`ORDER BY` sorts (add `DESC` for biggest first). `LIMIT` keeps the first few.

```sql
SELECT report_date, units FROM daily_reports ORDER BY units DESC LIMIT 3;
```

```
report_date  units
-----------  -----
2025-10-09   23
2025-10-06   22
2025-10-08   21
```

**Your turn:** Get the 2 earliest report dates.

<details><summary>Show a possible answer</summary>

```sql
SELECT report_date FROM daily_reports ORDER BY report_date LIMIT 2;
```

</details>

<label class="task"><input type="checkbox" class="save-check" data-key="micro-3"> I did lesson 3</label>

Deeper: [Level 1](level-1.html).

## 4. COUNT and SUM: one number from many rows

Aggregate functions squash many rows into one value.

```sql
SELECT COUNT(*) AS reports, SUM(units) AS total_units FROM daily_reports;
```

```
reports  total_units
-------  -----------
25       368
```

**Your turn:** Average units per report, rounded to 1 decimal.

<details><summary>Show a possible answer</summary>

```sql
SELECT ROUND(AVG(units), 1) AS avg_units FROM daily_reports;
```

</details>

<label class="task"><input type="checkbox" class="save-check" data-key="micro-4"> I did lesson 4</label>

Deeper: [Level 3](level-3.html).

## 5. GROUP BY: one number per group

`GROUP BY` makes a group per value, then the aggregate runs inside each group.

```sql
SELECT site_id, SUM(units) AS units FROM daily_reports GROUP BY site_id ORDER BY site_id;
```

```
site_id  units
-------  -----
1        111
2        143
3        68
4        46
```

**Your turn:** Count workers per role.

<details><summary>Show a possible answer</summary>

```sql
SELECT role, COUNT(*) AS n FROM workers GROUP BY role ORDER BY role;
```

</details>

<label class="task"><input type="checkbox" class="save-check" data-key="micro-5"> I did lesson 5</label>

Deeper: [Level 3](level-3.html).

## 6. JOIN: put two tables side by side

Reports store `site_id`, not the site name. A `JOIN` matches the key on both sides.

```sql
SELECT s.name, r.report_date, r.units FROM daily_reports r JOIN sites s ON s.id = r.site_id ORDER BY r.id LIMIT 4;
```

```
name        report_date  units
----------  -----------  -----
North Dock  2025-10-01   12
North Dock  2025-10-02   15
North Dock  2025-10-03   9
Canal Yard  2025-10-01   20
```

**Your turn:** Why does the join use `r.site_id = s.id`? Because the report row points to the site by its id (a foreign key).

<label class="task"><input type="checkbox" class="save-check" data-key="micro-6"> I did lesson 6</label>

Deeper: [Level 2](level-2.html).

## 7. NULL: unknown is not zero

`NULL` means unknown. `= NULL` never matches; use `IS NULL`.

```sql
SELECT COUNT(*) AS without_notes FROM daily_reports WHERE notes IS NULL;
```

```
without_notes
-------------
11
```

**Your turn:** Count the reports that DO have a note.

<details><summary>Show a possible answer</summary>

```sql
SELECT COUNT(*) AS with_notes FROM daily_reports WHERE notes IS NOT NULL;
```

</details>

<label class="task"><input type="checkbox" class="save-check" data-key="micro-7"> I did lesson 7</label>

Deeper: [Level 6](level-6.html).

## 8. Check the plan: SCAN or SEARCH

`EXPLAIN QUERY PLAN` shows how SQLite will run a query. `SCAN` reads every row; `SEARCH` uses an index.

```sql
EXPLAIN QUERY PLAN SELECT * FROM workers WHERE id = 3;
```

```
id  parent  notused  detail
--  ------  -------  ------
2   0       0       SEARCH workers USING INTEGER PRIMARY KEY (rowid=?)
```

**Your turn:** Same query, filtering on a column with no index, e.g. `name`: does it SCAN or SEARCH? Try it.

<details><summary>Show the answer</summary>

It says `SCAN workers`: there is no index on `name`, so SQLite reads every row (I ran this to check). Level 7 shows how to add an index and turn the SCAN into a SEARCH.

</details>

<label class="task"><input type="checkbox" class="save-check" data-key="micro-8"> I did lesson 8</label>

Deeper: [Level 7](level-7.html).

<link rel="stylesheet" href="site.css">
<script src="learn.js"></script>
<script src="tryit.js"></script>
