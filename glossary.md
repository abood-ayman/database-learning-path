---
title: Glossary
---

# Glossary

Every term used in this program, in plain words, with the level where it is taught.

**ACID** - the properties transactions guarantee: Atomicity (all or nothing), Consistency (rules always hold), Isolation (concurrent work does not tangle), Durability (committed means saved). Level 6.

**Aggregate function** - a function that collapses many rows into one value: COUNT, SUM, AVG, MIN, MAX. Level 2.

**Alias** - a temporary rename for a table or column inside one query, with AS. Level 2.

**AUTOINCREMENT / IDENTITY / SERIAL** - dialect spellings for an auto-numbered primary key. Level 8.

**CHECK constraint** - a rule a row must satisfy to be stored, e.g. `CHECK (hours > 0)`. Level 4.

**CTE (common table expression)** - a named subquery at the top of a query: `WITH x AS (...) SELECT ...`. Level 5.

**Column** - one field of a table; every row has a value (or NULL) for it. Level 1.

**Composite index** - an index on several columns, searched left to right (leftmost prefix rule). Level 7.

**Constraint** - a rule the database enforces on data: PRIMARY KEY, FOREIGN KEY, UNIQUE, NOT NULL, CHECK. Level 4.

**Correlated subquery** - an inner query that references the outer row, so it re-runs per row. Level 5.

**Covering index** - an index that contains every column a query needs, so the table itself is never read. Level 7.

**Database** - an organized collection of related tables. Level 0.

**Dialect** - one database product's variant of SQL: SQLite, PostgreSQL, MySQL, T-SQL (SQL Server). Level 8.

**DISTINCT** - removes duplicate rows from a result. Level 2.

**ERD (entity-relationship diagram)** - the boxes-and-lines sketch of tables and their relationships, drawn before building. Level 4.

**EXPLAIN QUERY PLAN** - shows how SQLite will execute a query; SCAN means reading everything, SEARCH means using an index. Level 7.

**Foreign key** - a column that references another table's primary key, so relationships cannot point at ghosts. Level 4.

**GROUP BY** - buckets rows so aggregates compute per bucket. Level 2.

**HAVING** - filters groups after GROUP BY (WHERE filters rows before). Level 2.

**Index** - a sorted lookup structure that turns table scans into direct searches, at the cost of slower writes. Level 7.

**INSERT** - adds rows to a table. Level 3.

**JOIN** - combines rows from two tables by a matching column. INNER keeps matches only; LEFT keeps all left rows. Level 3.

**Junction table** - a table that exists only to connect two tables in a many-to-many relationship. Level 4.

**Keyset pagination** - paging by "continue after the last seen value" instead of OFFSET; constant cost at any depth. Level 7.

**Leftmost prefix rule** - a composite index (a, b) can search by a, or a and b, but not by b alone. Level 7.

**NULL** - "unknown"; not zero, not empty text. Only matches with IS NULL. Level 6.

**Normalization (1NF, 2NF, 3NF)** - design rules that remove redundancy: atomic values, depend on the whole key, depend on nothing but the key. Level 4.

**ORDER BY** - sorts the result. Level 1.

**Overlap condition** - two windows overlap exactly when each starts before the other ends. Level 7.

**Primary key** - the column (or set) that uniquely identifies each row. Level 4.

**Query** - a question or instruction written in SQL. Level 1.

**ROW_NUMBER / RANK / DENSE_RANK** - window functions that number rows; they differ only in how they treat ties. Level 5.

**Running total** - a SUM window over all rows up to the current one. Level 5.

**SELECT** - reads data; the verb of SQL. Level 1.

**Session** - a burst of activity with no gap larger than a chosen limit; built with LAG + a running SUM. Level 7.

**Streak** - consecutive periods of activity; found with the date-minus-row-number island trick. Level 7.

**Subquery** - a query inside a query. Level 5.

**Table** - rows and columns holding facts about one kind of thing. Level 1.

**Transaction** - a batch of changes that lands completely or not at all: BEGIN, COMMIT, ROLLBACK. Level 6.

**Trigger** - SQL that runs automatically on INSERT/UPDATE/DELETE. Level 4.

**Three-valued logic** - every comparison is true, false, or unknown (when NULL is involved). Level 6.

**Upsert** - insert, or update if the key exists: ON CONFLICT (SQLite/PostgreSQL), ON DUPLICATE KEY UPDATE (MySQL), MERGE (SQL Server). Levels 6 and 8.

**View** - a saved query that behaves like a table. Level 4.

**WHERE** - filters rows before grouping. Level 1.

**Window function** - a calculation across a set of rows related to the current row, keeping every row: `OVER (PARTITION BY ... ORDER BY ...)`. Level 5.

---

[Back to the path](index.html) · [Progress](progress.html)

إعداد Abdullah Ayman بمساعدة رفيق، مساعدي.

<link rel="stylesheet" href="site.css">
<script src="learn.js"></script>
