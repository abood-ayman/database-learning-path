---
title: T-SQL for SQL Server jobs
---

# T-SQL for SQL Server jobs

**Honest label first.** Every query on this page is **T-SQL (SQL Server)**. The playground on this site runs **SQLite**, so **none of these blocks are runnable here, and I did not run these exact blocks.** (Separately, I ran one small T-SQL script with the same features on a real SQL Server 2022 at dbfiddle.uk, see the last section.) The syntax follows the official Microsoft Learn pages linked in each section. Practice them on a real SQL Server (see the last section). The site's data tables are reused so the examples read like the earlier levels.

Why this page exists: SQL Server speaks its own dialect, T-SQL, which differs from the SQLite used on the rest of this site. Everything in Levels 0-7 transfers; this page covers what is different or extra.

**Want exercises?** There are 8 with answers on the [T-SQL practice page](tsql-practice.html).

## 1. Clustered vs nonclustered indexes

Source: [Clustered and nonclustered indexes](https://learn.microsoft.com/en-us/sql/relational-databases/indexes/clustered-and-nonclustered-indexes-described).

- A **clustered** index decides the physical order of the rows in the table, so a table can have only **one**. A primary key creates a clustered index by default in SQL Server.
- A **nonclustered** index is a separate structure that points back to the rows. A table can have many.
- SQLite (Level 7) has no clustered/nonclustered split in this sense. The Level 7 ideas still apply: index the columns you filter and join on, mind column order.

```
CREATE NONCLUSTERED INDEX idx_reports_site_date
ON daily_reports (site_id, report_date);
```

## 2. Variables, temp tables, table variables

Source: [CREATE TABLE](https://learn.microsoft.com/en-us/sql/t-sql/statements/create-table-transact-sql) (temporary tables section).

```
DECLARE @min_units INT = 15;

SELECT id, site_id, units
INTO #busy                      -- a temp table: name starts with #
FROM daily_reports
WHERE units >= @min_units;

SELECT site_id, COUNT(*) AS busy_days FROM #busy GROUP BY site_id;

DECLARE @recent TABLE (id INT, report_date DATE);   -- a table variable
```

`#name` temp tables live for your session. `@name` variables start with `@`. SQLite has no `DECLARE`.

## 3. Everyday T-SQL differences

```
SELECT TOP 3 id, units FROM daily_reports ORDER BY units DESC;      -- SQLite: LIMIT 3

SELECT ISNULL(notes, '(no note)') FROM daily_reports;                -- SQLite: IFNULL / COALESCE

SELECT GETDATE();                                                    -- SQLite: datetime('now')

SELECT DATEADD(day, 7, report_date) FROM daily_reports;              -- SQLite: date(report_date, '+7 days')

SELECT s.name, STRING_AGG(w.name, ', ') AS workers                   -- SQLite: GROUP_CONCAT
FROM sites s JOIN workers w ON w.site_id = s.id
GROUP BY s.name;
```

**Version note:** `STRING_AGG` needs SQL Server 2017 or newer (older versions use `FOR XML PATH`). Sources: [ISNULL](https://learn.microsoft.com/en-us/sql/t-sql/functions/isnull-transact-sql), [STRING_AGG](https://learn.microsoft.com/en-us/sql/t-sql/functions/string-agg-transact-sql). `COALESCE` is standard and works in both; prefer it when you want one spelling everywhere.

## 4. CROSS APPLY

Source: [FROM clause plus JOIN, APPLY, PIVOT](https://learn.microsoft.com/en-us/sql/t-sql/queries/from-transact-sql).

`CROSS APPLY` runs a subquery once per row of the left table, and the subquery can use that row's values. A common use is "top N per group":

```
SELECT s.name, t.report_date, t.units
FROM sites s
CROSS APPLY (
    SELECT TOP 2 report_date, units
    FROM daily_reports r
    WHERE r.site_id = s.id
    ORDER BY units DESC
) AS t;
```

In SQLite you do the same with `ROW_NUMBER()` (Level 5, challenge c5-2).

## 5. Transactions and TRY...CATCH

Sources: [BEGIN TRANSACTION](https://learn.microsoft.com/en-us/sql/t-sql/language-elements/begin-transaction-transact-sql), [TRY...CATCH](https://learn.microsoft.com/en-us/sql/t-sql/language-elements/try-catch-transact-sql).

```
SET XACT_ABORT ON;   -- any run-time error rolls the whole transaction back
BEGIN TRY
    BEGIN TRAN;
    UPDATE daily_reports SET units = units + 1 WHERE id = 1;
    UPDATE daily_reports SET units = units - 1 WHERE id = 2;
    COMMIT TRAN;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRAN;
    SELECT ERROR_MESSAGE() AS what_went_wrong;
END CATCH;
```

Same idea as Level 6 transactions: all changes happen or none do. T-SQL adds the error handling around it. `SET XACT_ABORT ON` makes SQL Server roll the transaction back by itself on most run-time errors, which is the safer default inside TRY...CATCH. Use `THROW;` in the CATCH block if you want the error to reach the caller instead of only reading `ERROR_MESSAGE()`.

## 6. Stored procedures

Source: [CREATE PROCEDURE](https://learn.microsoft.com/en-us/sql/t-sql/statements/create-procedure-transact-sql).

A stored procedure is saved SQL with parameters that you run by name.

```
CREATE PROCEDURE dbo.site_total @site_id INT
AS
BEGIN
    SELECT SUM(units) AS total FROM daily_reports WHERE site_id = @site_id;
END;
GO
EXEC dbo.site_total @site_id = 1;
```

`GO` is a batch separator understood by SQL Server client tools, not a SQL statement. SQLite has no stored procedures.

## 7. The NOLOCK caveat

Source: [Table hints](https://learn.microsoft.com/en-us/sql/t-sql/queries/hints-transact-sql-table).

`SELECT ... FROM daily_reports WITH (NOLOCK)` lets a query read rows other transactions have not committed yet (a "dirty read"). You may see it in old code and be told it makes queries faster. Treat it as a trade: you can read data that is later rolled back, or see rows twice or miss rows. Do not copy it by habit; know why it is there.

## 8. Free ways to practice real T-SQL

- **dbfiddle.uk, no sign-up:** [dbfiddle.uk](https://dbfiddle.uk/) runs real SQL Server (the site lists 2012 to 2025) in the browser. I opened it and ran a small T-SQL script there (a `#temp` table, `SET XACT_ABORT ON`, `BEGIN TRY`/`BEGIN CATCH`, `ISNULL`, `STRING_AGG`); it returned the expected result on SQL Server 2022 Express ([my test run](https://dbfiddle.uk/CpOSTQi4)). Pick the version in the drop-down at the top; the examples on this page use tables from this site's seed data, so create your own small tables first. Fiddles are public: do not paste anything private.

- **Microsoft Learn:** [Query and modify data with Transact-SQL](https://learn.microsoft.com/en-us/training/paths/get-started-querying-with-transact-sql/) has free browser exercises (a free Microsoft account is needed for the sandbox). It gives badges, not a certificate.
- **SQL Server Developer edition** is the free-licensed edition for development and testing, per Microsoft's [pricing guidance](https://learn.microsoft.com/en-us/azure/azure-sql/virtual-machines/windows/pricing-guidance). Downloads: [microsoft.com/sql-server/sql-server-downloads](https://www.microsoft.com/en-us/sql-server/sql-server-downloads). Check that page for the current Express and Developer links and system requirements.
- **Editor:** Azure Data Studio is **retired** (support ended February 28, 2026, per its own docs). Microsoft recommends **Visual Studio Code with the MSSQL extension**: [Run your first query](https://learn.microsoft.com/en-us/sql/tools/visual-studio-code-extensions/mssql/mssql-run-first-query).
- Cost note: installing a local server needs a computer that can run it and some disk space. If that is a problem, the Learn sandbox is the zero-install route.

## Quiz: write the T-SQL

<div class="mcq" data-key="l8q7" data-answer="b">
<p class="mcq-q">1. Which query returns the 3 biggest reports in SQL Server?</p>
<button class="mcq-opt" data-opt="a">SELECT * FROM daily_reports ORDER BY units DESC LIMIT 3;</button>
<button class="mcq-opt" data-opt="b">SELECT TOP 3 * FROM daily_reports ORDER BY units DESC;</button>
<button class="mcq-opt" data-opt="c">SELECT FIRST 3 * FROM daily_reports ORDER BY units DESC;</button>
<button class="mcq-opt" data-opt="d">SELECT * FROM daily_reports WHERE ROWNUM &lt;= 3;</button>
<p class="mcq-why" hidden>TOP n goes right after SELECT in T-SQL. LIMIT is SQLite/MySQL/PostgreSQL.</p>
</div>
<div class="mcq" data-key="l8q8" data-answer="c">
<p class="mcq-q">2. Show '(no note)' when notes is NULL, using the SQL Server-specific function:</p>
<button class="mcq-opt" data-opt="a">SELECT IFNULL(notes, '(no note)') FROM daily_reports;</button>
<button class="mcq-opt" data-opt="b">SELECT NVL(notes, '(no note)') FROM daily_reports;</button>
<button class="mcq-opt" data-opt="c">SELECT ISNULL(notes, '(no note)') FROM daily_reports;</button>
<button class="mcq-opt" data-opt="d">SELECT notes IS NULL '(no note)' FROM daily_reports;</button>
<p class="mcq-why" hidden>ISNULL(a, b) is the SQL Server spelling. IFNULL is SQLite/MySQL, NVL is Oracle. COALESCE works in all of them.</p>
</div>
<div class="mcq" data-key="l8q9" data-answer="b">
<p class="mcq-q">3. Join the worker names of each site into one text value in T-SQL:</p>
<button class="mcq-opt" data-opt="a">GROUP_CONCAT(w.name)</button>
<button class="mcq-opt" data-opt="b">STRING_AGG(w.name, ', ')</button>
<button class="mcq-opt" data-opt="c">CONCAT_ALL(w.name)</button>
<button class="mcq-opt" data-opt="d">LISTAGG(w.name)</button>
<p class="mcq-why" hidden>STRING_AGG(expr, separator) is the T-SQL aggregate. GROUP_CONCAT is SQLite/MySQL; LISTAGG is Oracle.</p>
</div>
<div class="mcq" data-key="l8q10" data-answer="b">
<p class="mcq-q">4. How many clustered indexes can one SQL Server table have?</p>
<button class="mcq-opt" data-opt="a">As many as it has columns</button>
<button class="mcq-opt" data-opt="b">One</button>
<button class="mcq-opt" data-opt="c">None, only nonclustered exist</button>
<button class="mcq-opt" data-opt="d">Two: one per key</button>
<p class="mcq-why" hidden>The clustered index is the physical order of the rows, so there can be only one. Nonclustered indexes can be many.</p>
</div>
<div class="mcq" data-key="l8q11" data-answer="a">
<p class="mcq-q">5. What does the temp table name #busy tell you?</p>
<button class="mcq-opt" data-opt="a">It is a temporary table that lives for your session</button>
<button class="mcq-opt" data-opt="b">It is a table variable declared with DECLARE</button>
<button class="mcq-opt" data-opt="c">It is a comment</button>
<button class="mcq-opt" data-opt="d">It is a permanent table in the dbo schema</button>
<p class="mcq-why" hidden>A leading # makes a local temporary table. Table variables start with @.</p>
</div>
<div class="mcq" data-key="l8q12" data-answer="d">
<p class="mcq-q">6. Which is the safest shape for a two-step money transfer in T-SQL?</p>
<button class="mcq-opt" data-opt="a">Two UPDATEs with WITH (NOLOCK)</button>
<button class="mcq-opt" data-opt="b">Two UPDATEs with no transaction</button>
<button class="mcq-opt" data-opt="c">One UPDATE per day</button>
<button class="mcq-opt" data-opt="d">BEGIN TRY, BEGIN TRAN, two UPDATEs, COMMIT, END TRY, then BEGIN CATCH with ROLLBACK</button>
<p class="mcq-why" hidden>A transaction makes both updates succeed or neither; TRY...CATCH lets you roll back on error. NOLOCK is about reading, not safety.</p>
</div>

**Next:** back to [Level 8](level-8.html) or the [capstone](capstone.html).

إعداد Abdullah Ayman بمساعدة رفيق، مساعدي.

<link rel="stylesheet" href="site.css">
<script src="learn.js"></script>
