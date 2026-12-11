---
title: Roadmap
---

# The full roadmap

This is the whole path on one page. Each level: goal, resources (all free), practice (from the [sql-practice](https://github.com/abood-ayman/sql-practice) repo, each file run in SQLite with real output), and the checkpoint that lets you move on.

> Progress rule: tick a level only when its quiz and project are honestly done. Copy this page into your own notes and keep your checkboxes there.

---

## Level 0 — Foundations ✅ published

**Goal:** understand what a database is before touching SQL: data, tables, rows, columns, primary keys, relationships, and why Excel alone stops being enough.

**Resources:** CS50 SQL Lecture 0 (free, Harvard) · the notes in sql-practice (`notes/sql_study_notes.md`, `notes/database_design_basics.md`)

**Practice:** open the [playground](playground.html), run your first three SELECTs.

**Checkpoint:** quiz + explain one real Excel sheet as database tables. → [Level 0 page](level-0.html)

## Level 1 — SQL basics ✅ published

**Goal:** read and change data in one table: SELECT, WHERE, ORDER BY, LIMIT, DISTINCT, NULLs, string and date functions, INSERT/UPDATE/DELETE — with the safety habits.

**Resources:** [SQLBolt](https://sqlbolt.com/) lessons 1-12 (free, interactive) · CS50 SQL Lecture 1 · [Mahara-Tech Database Fundamentals](https://maharatech.gov.eg/course/view.php?id=740) (free with a completion certificate listed, as stated on its course page on December 10, 2026; see [certificates](certificates.html))

**Practice:** sql-practice exercises 00, 04, 07, 16, 39, 40, 41, 46, 56.

**Checkpoint:** quiz + the one-table tracker project. → [Level 1 page](level-1.html)

## Level 2 — Many tables ✅ published

**Goal:** relationships in practice: INNER/LEFT JOIN, set operations (UNION/INTERSECT/EXCEPT), many-to-many with junction tables, and the fan-out trap.

**Practice:** sql-practice exercises 01, 08, 13, 24, 27, 36, 43, 45, 48 + `notes/joins_cheat_sheet.md`.

**Checkpoint:** quiz + the tracker-v2 project. → [Level 2 page](level-2.html)

## Level 3 — Reports ✅ published

**Goal:** GROUP BY and HAVING, conditional aggregation with CASE and FILTER, pivots, monthly reports, new-vs-returning, cohorts, weighted averages.

**Practice:** sql-practice exercises 05, 09, 21, 28, 32, 33, 34, 37, 47, 53, 60, 67, 69 + `notes/clause_order_notes.md`.

**Checkpoint:** quiz + the monthly report project. → [Level 3 page](level-3.html)

## Level 4 — Design ✅ published

**Goal:** design a clean database: primary and foreign keys, normalization 1NF-3NF, ERDs, constraints, triggers, views.

**Practice:** sql-practice exercises 03, 10, 25, 49, 64, 68 + `notes/database_design_basics.md`; case study: `records_db/`.

**Checkpoint:** quiz + the design project. → [Level 4 page](level-4.html)

## Level 5 — Intermediate SQL ✅ published

**Goal:** subqueries and correlated subqueries, CTEs including recursive ones, window functions and frames, top-N per group, pagination.

**Practice:** sql-practice exercises 02, 06, 11, 15, 17, 19, 20, 22, 23, 26, 30, 35, 38, 44, 50, 52, 59, 61, 62 (optional extras: 51, 58).

**Checkpoint:** quiz + the tracker analytics project. → [Level 5 page](level-5.html)

## Level 6 — Real-world data ✅ published

**Goal:** data quality checks, duplicates, upserts, transactions and savepoints, safe archiving, JSON in SQL, types and collations, proving a copy is right.

**Practice:** sql-practice exercises 14, 18, 29, 31, 42, 54, 57, 63, 65, 66, 72 + `notes/null_handling.md`, `notes/transactions_acid.md`.

**Checkpoint:** quiz + clean the messy supplier feed (NULLs, dupes, four date formats) inside a transaction. → [Level 6 page](level-6.html)

## Level 7 — Speed and advanced patterns ✅ published

**Goal:** indexes, EXPLAIN QUERY PLAN, an optimization checklist, keyset pagination, and time patterns: gaps, streaks, overlaps, sessions.

**Practice:** sql-practice exercises 12, 55, 62, 70, 71 + `notes/indexes_explain.md`, `notes/query_optimization_checklist.md`.

**Checkpoint:** quiz + turn a SCAN into a SEARCH on the 20k-row readings table, then compute streaks and sessions. → [Level 7 page](level-7.html)

## Level 8 — Dialects and real database work ✅ published

**Goal:** move between SQLite, SQL Server (T-SQL) and PostgreSQL; interview gotchas; honest CV and LinkedIn wording; the capstone.

**Resources:** [Microsoft Learn: Query and modify data with Transact-SQL](https://learn.microsoft.com/en-us/training/paths/get-started-querying-with-transact-sql/) (free; gives badges, **not** a certificate) · [Mahara-Tech Microsoft SQL Developer](https://maharatech.gov.eg/course/view.php?id=2306) (free with a completion certificate listed, as stated on its course page on December 10, 2026; see [certificates](certificates.html)) · `notes/sql_server_vs_sqlite.md` · `notes/sql_quiz_gotchas.md`

**Checkpoint:** the **capstone**: design, build and document a complete small database project — schema with constraints, made-up seed data, 20 answered questions with real output, an optimization pass, and a README with the ERD. Published as its own repo.

**Also for Level 8:** the [T-SQL page](tsql.html) for the SQL Server side, and [dbfiddle.uk](https://dbfiddle.uk/) as a free place to run real SQL Server without signing up (I ran a T-SQL script there to confirm).

---

## Extras along the way

- [The interactive program (Arabic)](program.html): the eight units in one place, each with 3 lessons and 6 exercises checked in the browser, progress saved on your device.
- [Micro-lessons](micro.html): eight 2-3 minute warm-ups.
- [Story lab](story.html): a made-up case solved with SQL.
- [Interview mode](playground.html#interview) and [today's challenge](playground.html#daily) in the playground.
- [My progress](progress.html): streak, badges, printable progress card (not a certificate).
- [Arabic start page](ar.html): a short intro; the lessons are in English.

---

## After the path

- Keep the chain alive: one new sql-practice exercise at a time, each linked to the ones before it.
- CS50 SQL's seven weeks map roughly onto Levels 0-5. Certificate details: [certificates](certificates.html).
- The capstone plus the sql-practice log is the honest portfolio for entry-level data/records roles.

Practice by level: the [problem bank](bank.html) lists every auto-checked challenge.

إعداد Abdullah Ayman بمساعدة رفيق، مساعدي.

<link rel="stylesheet" href="site.css">
<script src="learn.js"></script>
