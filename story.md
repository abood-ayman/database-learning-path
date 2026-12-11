---
title: Story lab - The missing weld checks
---

# Story lab: the missing weld checks

A short case to solve with SQL. All names and numbers are **made up**, like the rest of the practice data.

**The story.** It is Friday. The safety lead of a small river-port company says: "Some daily reports were filed without a welding check. I need to know where the problem is worst before Monday." You have the practice database. Find out.

Use the box below to investigate (press **Edit** to change the query), or open the full [playground](playground.html). The tables you need are `sites`, `daily_reports` (one row per site per day, with `site_id`) and `welding_records` (a welding check, with `report_id` pointing at the report it belongs to). A report with **no matching row** in `welding_records` has no check.

```sql
SELECT * FROM daily_reports LIMIT 5;
```

Look at the columns first, then write your own query. Stuck? Open the hints one at a time. Level 2 covers the pattern: [Level 2](level-2.html).

<details><summary>Hint 1 (the idea)</summary>
<p>You want report rows that have <strong>no partner</strong> in <code>welding_records</code>. Which join keeps rows from the left table even when nothing matches on the right?</p>
</details>

<details><summary>Hint 2 (the shape)</summary>
<p>Join <code>daily_reports</code> to <code>welding_records</code> on <code>report_id</code>, then keep only the rows where a column from the welding side is <code>NULL</code>. After that, join <code>sites</code> to get names, then GROUP BY and COUNT or MAX.</p>
</details>

<details><summary>Hint 3 (the full list query, open only if stuck)</summary>
<pre><code>SELECT r.id, r.site_id, r.report_date
FROM daily_reports r
LEFT JOIN welding_records w ON w.report_id = r.id
WHERE w.id IS NULL;</code></pre>
</details>

## Your answers

Type each answer and press Check. Answers are not case sensitive. Dates look like `2025-10-31`.

<div id="story-root">
<p><strong>1.</strong> Which site (name) has the most reports without a weld check?<br>
<input type="text" id="s1" autocomplete="off"> <button type="button" class="story-check" data-n="1">Check</button> <span id="r1"></span></p>
<p><strong>2.</strong> How many reports without a check does that site have?<br>
<input type="text" id="s2" autocomplete="off"> <button type="button" class="story-check" data-n="2">Check</button> <span id="r2"></span></p>
<p><strong>3.</strong> What is the most recent report date among that site's reports without a check?<br>
<input type="text" id="s3" autocomplete="off"> <button type="button" class="story-check" data-n="3">Check</button> <span id="r3"></span></p>
<p><strong>4.</strong> How many reports in total have no weld check, across all sites?<br>
<input type="text" id="s4" autocomplete="off"> <button type="button" class="story-check" data-n="4">Check</button> <span id="r4"></span></p>
<p><strong>5.</strong> On which date were the most reports filed without a check? (The date, like 2025-10-31.)<br>
<input type="text" id="s5" autocomplete="off"> <button type="button" class="story-check" data-n="5">Check</button> <span id="r5"></span></p>
<p><strong>6.</strong> What percent of all reports have no check? Type a whole number, without the % sign.<br>
<input type="text" id="s6" autocomplete="off"> <button type="button" class="story-check" data-n="6">Check</button> <span id="r6"></span></p>
</div>

<p id="story-done"></p>

**How the answers are checked, honestly.** Your browser hashes what you type and compares it with a stored hash, so the answers are not printed on the page. This is a spoiler guard, not security: someone determined can read the page source. That is fine, because the only person you can cheat is yourself. Your solved steps are saved on this device only.

<script>
(function () {
  var H = {
    1: '908adc30863a53f9d3ac8369a0b4b3ccc810093536cf8fa446dd96c64f8406e9',
    2: 'bbf7461db10bbf2055d0e22b2b321d020c8129f3a186bcef38616b83aea070a5',
    3: '673ef8a573359f7711bd814943f89f8833f792b1fd6ccee059fbd86487be61f3',
    4: 'b321ec09556478b6b5c8a49942b9cea633f367449fd78160761b975cdf59a6d2',
    5: 'f2d0142e03da0103a5f1332fc35f73bb8d6743c3cabdcc8eb4d3012f96dbff19',
    6: 'f0828b03051a6759b24ceaff9be8e9b3fea6e9036661d2f7a3f1b7d8343fe437'
  };
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function sha(s) { return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(hex); }
  function paint() {
    var n = 0;
    [1, 2, 3, 4, 5, 6].forEach(function (i) {
      var ok = window.DBLP && DBLP.isDone('story:1-' + i);
      if (ok) { n++; document.getElementById('r' + i).innerHTML = '<span style="color:#2a7d46">\u2714 correct (saved on this device)</span>'; }
    });
    document.getElementById('story-done').innerHTML = n === 6 ? '<strong>Case closed.</strong> You found where the missing checks are worst, using an anti-join, GROUP BY, COUNT and MAX. A good next step: write the query that lists those reports for the safety lead, and keep it in your portfolio.' : '';
  }
  document.addEventListener('DOMContentLoaded', function () {
    paint();
    Array.prototype.forEach.call(document.querySelectorAll('.story-check'), function (b) {
      b.addEventListener('click', function () {
        var n = b.getAttribute('data-n'), v = document.getElementById('s' + n).value.trim().toLowerCase(), r = document.getElementById('r' + n);
        if (!v) { r.textContent = 'Type an answer first.'; return; }
        if (!(window.crypto && crypto.subtle)) { r.textContent = 'This browser cannot check answers here (it needs a secure page).'; return; }
        sha('dblp-story1:' + v).then(function (h) {
          if (h === H[n]) { if (window.DBLP) DBLP.save('story:1-' + n, '1'); paint(); }
          else r.innerHTML = '<span style="color:#c0392b">\u2717 not yet. Re-run your query and read the rows again.</span>';
        });
      });
    });
  });
})();
</script>

إعداد Abdullah Ayman بمساعدة رفيق، مساعدي.

<link rel="stylesheet" href="site.css">
<script src="learn.js"></script>
<script src="tryit.js"></script>
