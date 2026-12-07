# Verification checks

One entry per check run against the files this repo ships. Dates are EET.

## 2026-12-06 — all 93 auto-checked challenges pass (seed.sql, SQLite 3.49.1)

- **What ran:** the same grading path the browser uses, for every challenge in `playground.html`. A fresh database is built from `seed.sql` for each challenge, the challenge's model answer runs (`solution`, else `starter`/`hint3`), and the result is compared with `expected` (columns and rows) or, for the 13 challenges that carry a `script` flag, with their `validate` query and rows.
- **Engine:** SQLite 3.49.1, the sql.js build in `engine/` (the one the site loads). Node v22.
- **Seed:** `seed.sql`, md5 `e0fb12271d40660931fde49d191f8f41`.
- **Result:** 93 challenges, **93 pass, 0 fail**.
- **The 13 script-graded challenges:** c1-5, c4-1 to c4-10, c7-1, c7-10. They have no static expected result because the learner's SQL changes the data (INSERT/DELETE), so the checker runs their `validate` query afterwards and compares its rows.
- **Why an earlier record said 80:** 80 is the number of challenges with a static `expected` result (`grep -c 'expected:' playground.html` gives 80). The bank has held 93 challenges since commit 8d115db (2026-11-29), and `playground.html` was last changed by 1fb9840 (2026-12-02, city names in the data). So 80 was a partial count of the same bank, not an older version of it: 80 statically compared + 13 script-graded = 93.

## 2026-12-06 — the published site matches the repo

- 20 pages and files fetched from https://abood-ayman.github.io/database-learning-path/ (home, playground, bank, progress, certificates, resources, roadmap, levels 0-8, tsql, glossary, ar, story, micro, program, learn.js, site.css, seed.sql): all HTTP 200.
- The deployed `playground.html` carries the same 93 challenge ids, 64 model answers and 93 hints as the repo, and the deployed `seed.sql` md5 matches the repo's.
- Quiz answer keys across the nine level pages: 14 a / 12 b / 14 c / 14 d (54 questions), so no answer letter is a giveaway.
