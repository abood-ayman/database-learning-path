---
title: T-SQL practice on SQL Server
---

# T-SQL practice (SQL Server)

**Honest label first.** Every block here is **T-SQL (SQL Server)**. The playground on this site runs SQLite, so none of this runs here. **Status: all 8 answers were run on a real SQL Server 2022 at dbfiddle.uk, and the results matched the expected output written under each answer.** Runs: [exercises 1 to 7](https://dbfiddle.uk/7XjoOzF8) and [exercise 8](https://dbfiddle.uk/PH0XiZpi). Two limits: dbfiddle does not accept the `GO` line, so exercise 8 was run with the `CREATE PROCEDURE` wrapped in `EXEC(N'...')` instead, and nothing was tested on SQL Server 2017 or older. In SSMS or VS Code, run it exactly as written. If one fails for you, tell me.

All data below is tiny, made-up demo data. No real people, universities or records.

## Step 0: create the practice tables

Run this once in an empty practice database (not a database that holds anything you care about). On [dbfiddle.uk](https://dbfiddle.uk/) pick SQL Server and paste it into the left box.

```
CREATE TABLE regions (
    id   INT PRIMARY KEY,
    name NVARCHAR(50) NOT NULL UNIQUE
);
CREATE TABLE schools (
    id        INT PRIMARY KEY,
    name      NVARCHAR(80) NOT NULL,
    region_id INT NOT NULL REFERENCES regions(id),
    kind      NVARCHAR(10) NOT NULL CHECK (kind IN (N'public', N'private')),
    students  INT NULL,
    founded   DATE NULL
);
INSERT INTO regions VALUES (1, N'North'), (2, N'South'), (3, N'East');
INSERT INTO schools VALUES
 (1, N'School A', 1, N'public',  12000, '1950-01-01'),
 (2, N'School B', 1, N'private',  3000, '2005-09-01'),
 (3, N'School C', 2, N'public',  20000, '1970-03-15'),
 (4, N'School D', 2, N'public',   NULL, '1985-06-01'),
 (5, N'School E', 2, N'private',  1500, NULL);
```

Region "East" has no schools on purpose. School D has no student count (NULL) and School E has no founding date on purpose.

## Exercises

Try each one before you open the answer.

### 1. Biggest two
Show the 2 schools with the most students. (Hint: not LIMIT.)

<details markdown="1"><summary>Answer</summary>

```
SELECT TOP 2 name, students FROM schools ORDER BY students DESC;
```
Result when run: School C (20000), then School A (12000). NULL sorts last when descending, so School D does not appear.
</details>
<p><em>Status: run on SQL Server 2022 (dbfiddle.uk).</em></p>

### 2. Replace the empty value
List every school with its student count, showing 0 when it is NULL, using the SQL Server function.

<details markdown="1"><summary>Answer</summary>

```
SELECT name, ISNULL(students, 0) AS students FROM schools;
```
Result when run: School D shows 0. `COALESCE(students, 0)` gives the same result and also works on other databases.
</details>
<p><em>Status: run on SQL Server 2022 (dbfiddle.uk).</em></p>

### 3. Count per region, keeping empty regions
Show each region name and how many schools it has, including East with 0.

<details markdown="1"><summary>Answer</summary>

```
SELECT r.name, COUNT(s.id) AS schools_count
FROM regions AS r
LEFT JOIN schools AS s ON s.region_id = r.id
GROUP BY r.name;
```
Count `s.id`, not `*`: `COUNT(*)` would count East's one empty joined row as 1. Result when run: North 2, South 3, East 0.
</details>
<p><em>Status: run on SQL Server 2022 (dbfiddle.uk).</em></p>

### 4. A variable and a temp table
Put schools with at least 5000 students in a temp table, using a variable for the number, then count them per region.

<details markdown="1"><summary>Answer</summary>

```
DECLARE @min_students INT = 5000;

SELECT id, region_id, students
INTO #big
FROM schools
WHERE students >= @min_students;

SELECT region_id, COUNT(*) AS big_schools
FROM #big
GROUP BY region_id;
```
Variables start with @ and temp tables with #. Run all the lines together in one batch, because the variable only lives for that batch. Result when run: region 1 has 1, region 2 has 1.
</details>
<p><em>Status: run on SQL Server 2022 (dbfiddle.uk).</em></p>

### 5. Join the names into one cell
For each region, one row with all its school names separated by a comma. (Needs SQL Server 2017 or newer.)

<details markdown="1"><summary>Answer</summary>

```
SELECT r.name, STRING_AGG(s.name, N', ') AS school_names
FROM regions AS r
JOIN schools AS s ON s.region_id = r.id
GROUP BY r.name;
```
Result when run: North has School A, School B; South has School C, School D, School E. Order inside the list is not guaranteed unless you add `WITHIN GROUP (ORDER BY s.name)`.
</details>
<p><em>Status: run on SQL Server 2022 (dbfiddle.uk).</em></p>

### 6. Top one per region with CROSS APPLY
For each region, show its school with the most students.

<details markdown="1"><summary>Answer</summary>

```
SELECT r.name AS region, t.name AS school, t.students
FROM regions AS r
CROSS APPLY (
    SELECT TOP 1 name, students
    FROM schools AS s
    WHERE s.region_id = r.id
    ORDER BY students DESC
) AS t;
```
East disappears, because CROSS APPLY drops rows where the subquery returns nothing. Use `OUTER APPLY` to keep East with NULLs. Result when run: North School A, South School C.
</details>
<p><em>Status: run on SQL Server 2022 (dbfiddle.uk).</em></p>

### 7. A safe change inside a transaction
Move 1000 students from School A to School B in one transaction. If anything fails, undo it.

<details markdown="1"><summary>Answer</summary>

```
SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRAN;
    UPDATE schools SET students = students - 1000 WHERE id = 1;
    UPDATE schools SET students = students + 1000 WHERE id = 2;
    COMMIT TRAN;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRAN;
    THROW;
END CATCH;
```
Before you run it, test the WHERE with a SELECT. After it, check the totals still add up to the same number. Result when run: School A 11000, School B 4000 (the sum, 15000, is unchanged).
</details>
<p><em>Status: run on SQL Server 2022 (dbfiddle.uk).</em></p>

### 8. A small stored procedure
Write a procedure that takes a region id and returns that region's total students.

<details markdown="1"><summary>Answer</summary>

```
CREATE PROCEDURE dbo.region_students @region_id INT
AS
BEGIN
    SELECT SUM(students) AS total_students
    FROM schools
    WHERE region_id = @region_id;
END;
GO
EXEC dbo.region_students @region_id = 2;
```
`GO` is a client-tool separator, not SQL. Result when run for region 2: 21500, because the NULL is ignored by SUM.
</details>
<p><em>Status: run on SQL Server 2022 (dbfiddle.uk).</em></p>

## Where to go next

- Back to the [T-SQL page](tsql.html) for the explanations.
- The same ideas in SQLite are in [Level 5](level-5.html) and [Level 6](level-6.html).

إعداد Abdullah Ayman بمساعدة رفيق، مساعدي.
