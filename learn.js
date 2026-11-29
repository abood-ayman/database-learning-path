/* learn.js - progress engine for the Database Learning Path.
 * Everything is stored on the learner's own device (localStorage).
 * No accounts, no servers, nothing is sent anywhere.
 * Keys are prefixed "dblp:". Export/import moves progress as a JSON file.
 */
(function () {
  'use strict';
  var PFX = 'dblp:';

  /* ---- level registry: every persistable item on the site ---- */
  var LEVELS = [
    { n: 0, title: 'Foundations',  url: 'level-0.html',
      checks: ['l0-done-1', 'l0-done-2', 'l0-done-3', 'l0-done-4'],
      quizzes: ['l0q1', 'l0q2', 'l0q3', 'l0q4', 'l0q5', 'l0q6'],
      challenges: ['c0-1', 'c0-2', 'c0-3', 'c0-4', 'c0-5', 'c0-6', 'c0-7', 'c0-8', 'c0-9', 'c0-10', 'c0-11'] },
    { n: 1, title: 'SQL basics',   url: 'level-1.html',
      checks: ['l1-done-1', 'l1-done-2', 'l1-done-3', 'l1-done-4', 'l1-done-5'],
      quizzes: ['l1q1', 'l1q2', 'l1q3', 'l1q4', 'l1q5', 'l1q6'],
      challenges: ['c1-1', 'c1-2', 'c1-3', 'c1-4', 'c1-5', 'c1-6', 'c1-7', 'c1-8', 'c1-9', 'c1-10', 'c1-11'] },
    { n: 2, title: 'Many tables',            url: 'level-2.html',
      checks: ['l2-done-1', 'l2-done-2', 'l2-done-3', 'l2-done-4', 'l2-done-5'],
      quizzes: ['l2q1', 'l2q2', 'l2q3', 'l2q4', 'l2q5', 'l2q6'],
      challenges: ['c2-1', 'c2-2', 'c2-3', 'c2-4', 'c2-5', 'c2-6', 'c2-7', 'c2-8', 'c2-9', 'c2-10'] },
    { n: 3, title: 'Reports',                url: 'level-3.html',
      checks: ['l3-done-1', 'l3-done-2', 'l3-done-3', 'l3-done-4', 'l3-done-5'],
      quizzes: ['l3q1', 'l3q2', 'l3q3', 'l3q4', 'l3q5', 'l3q6'],
      challenges: ['c3-1', 'c3-2', 'c3-3', 'c3-4', 'c3-5', 'c3-6', 'c3-7', 'c3-8', 'c3-9', 'c3-10'] },
    { n: 4, title: 'Design',                 url: 'level-4.html',
      checks: ['l4-done-1', 'l4-done-2', 'l4-done-3', 'l4-done-4', 'l4-done-5'],
      quizzes: ['l4q1', 'l4q2', 'l4q3', 'l4q4', 'l4q5', 'l4q6'],
      challenges: ['c4-1', 'c4-2', 'c4-3', 'c4-4', 'c4-5', 'c4-6', 'c4-7', 'c4-8', 'c4-9', 'c4-10'] },
    { n: 5, title: 'Intermediate SQL',       url: 'level-5.html',
      checks: ['l5-done-1', 'l5-done-2', 'l5-done-3', 'l5-done-4', 'l5-done-5'],
      quizzes: ['l5q1', 'l5q2', 'l5q3', 'l5q4', 'l5q5', 'l5q6'],
      challenges: ['c5-1', 'c5-2', 'c5-3', 'c5-4', 'c5-5', 'c5-6', 'c5-7', 'c5-8', 'c5-9', 'c5-10'] },
    { n: 6, title: 'Real-world data',        url: 'level-6.html',
      checks: ['l6-done-1', 'l6-done-2', 'l6-done-3', 'l6-done-4', 'l6-done-5'],
      quizzes: ['l6q1', 'l6q2', 'l6q3', 'l6q4', 'l6q5', 'l6q6'],
      challenges: ['c6-1', 'c6-2', 'c6-3', 'c6-4', 'c6-5', 'c6-6', 'c6-7', 'c6-8', 'c6-9', 'c6-10', 'c6-11'] },
    { n: 7, title: 'Speed and patterns',     url: 'level-7.html',
      checks: ['l7-done-1', 'l7-done-2', 'l7-done-3', 'l7-done-4', 'l7-done-5'],
      quizzes: ['l7q1', 'l7q2', 'l7q3', 'l7q4', 'l7q5', 'l7q6'],
      challenges: ['c7-1', 'c7-2', 'c7-3', 'c7-4', 'c7-5', 'c7-6', 'c7-7', 'c7-8', 'c7-9', 'c7-10'] },
    { n: 8, title: 'Dialects + job-ready',   url: 'level-8.html',
      checks: ['l8-done-1', 'l8-done-2', 'l8-done-3', 'l8-done-4', 'l8-done-5'],
      quizzes: ['l8q1', 'l8q2', 'l8q3', 'l8q4', 'l8q5', 'l8q6', 'l8q7', 'l8q8', 'l8q9', 'l8q10', 'l8q11', 'l8q12'],
      challenges: ['c8-1', 'c8-2', 'c8-3', 'c8-4', 'c8-5', 'c8-6', 'c8-7', 'c8-8', 'c8-9', 'c8-10'] },
    { n: 9, title: 'Capstone',               url: 'capstone.html',
      checks: ['cap-1', 'cap-2', 'cap-3', 'cap-4', 'cap-5', 'cap-6', 'cap-7'],
      quizzes: [], challenges: [] }
  ];

  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function save(k, v) {
    try {
      localStorage.setItem(PFX + k, String(v));
      if ((k.indexOf('chal:') === 0 && String(v) === '1')) {
        localStorage.setItem(PFX + 'day:' + today(), '1');
      }
    } catch (e) {}
  }
  function dayNum(iso) { var p = iso.split('-'); return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5); }
  function activeDays() {
    var ds = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k.indexOf(PFX + 'day:') === 0) ds.push(k.slice((PFX + 'day:').length));
      }
    } catch (e) {}
    return ds.filter(function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d); }).sort();
  }
  function streaks() {
    var nums = activeDays().map(dayNum), set = {}, best = 0, cur = 0;
    nums.forEach(function (n) { set[n] = 1; });
    nums.forEach(function (n) {
      if (set[n - 1]) return;
      var len = 1; while (set[n + len]) len++;
      if (len > best) best = len;
    });
    var t = dayNum(today());
    var start = set[t] ? t : (set[t - 1] ? t - 1 : null);
    if (start !== null) { cur = 1; while (set[start - cur]) cur++; }
    return { current: cur, best: best, days: nums.length, doneToday: !!set[t] };
  }
  function dailyId(ids) { return ids.length ? ids[dayNum(today()) % ids.length] : null; }
  function load(k) { try { return localStorage.getItem(PFX + k); } catch (e) { return null; } }
  function isDone(k) { return load(k) === '1' || load(k) === 'correct'; }

  function allKeys() {
    var ks = [];
    LEVELS.forEach(function (L) {
      L.checks.forEach(function (k) { ks.push('check:' + k); });
      L.quizzes.forEach(function (k) { ks.push('quiz:' + k); });
      L.challenges.forEach(function (k) { ks.push('chal:' + k); ks.push('rev:' + k); ks.push('shown:' + k); });
    });
    activeDays().forEach(function (d) { ks.push('day:' + d); });
    [1, 2, 3].forEach(function (i) { ks.push('story:1-' + i); });
    return ks;
  }

  function levelStats(L) {
    /* Only auto-checked work (quizzes + playground challenges) counts toward the
       percentage. Self-marked checkboxes are tracked separately and never inflate it. */
    var vkeys = [], ckeys = [];
    L.quizzes.forEach(function (k) { vkeys.push('quiz:' + k); });
    L.challenges.forEach(function (k) { vkeys.push('chal:' + k); });
    L.checks.forEach(function (k) { ckeys.push('check:' + k); });
    var total = vkeys.length, done = 0, ctotal = ckeys.length, cdone = 0;
    vkeys.forEach(function (k) { if (isDone(k)) done++; });
    ckeys.forEach(function (k) { if (isDone(k)) cdone++; });
    return { done: done, total: total, pct: total ? Math.round(100 * done / total) : 0,
             cdone: cdone, ctotal: ctotal };
  }

  /* ---- interactive checkboxes ---- */
  function wireChecks() {
    Array.prototype.forEach.call(document.querySelectorAll('input.save-check'), function (box) {
      var key = 'check:' + box.getAttribute('data-key');
      box.checked = isDone(key);
      box.addEventListener('change', function () {
        save(key, box.checked ? '1' : '0');
      });
    });
  }

  /* ---- multiple-choice quizzes ---- */
  function wireQuizzes() {
    Array.prototype.forEach.call(document.querySelectorAll('.mcq'), function (q) {
      var key = 'quiz:' + q.getAttribute('data-key');
      var answer = q.getAttribute('data-answer');
      var why = q.querySelector('.mcq-why');
      var opts = q.querySelectorAll('.mcq-opt');
      function paint(state, chosen) {
        Array.prototype.forEach.call(opts, function (b) {
          b.classList.remove('mcq-right', 'mcq-wrong');
          if (state === 'correct' && b.getAttribute('data-opt') === answer) b.classList.add('mcq-right');
          if (state === 'wrong' && b === chosen) b.classList.add('mcq-wrong');
        });
        if (why) why.hidden = (state !== 'correct');
      }
      if (isDone(key)) paint('correct');
      Array.prototype.forEach.call(opts, function (b) {
        b.addEventListener('click', function () {
          if (b.getAttribute('data-opt') === answer) {
            save(key, 'correct');
            paint('correct');
          } else {
            paint('wrong', b);
          }
        });
      });
    });
  }

  /* ---- progress page ---- */
  function renderProgress() {
    var root = document.getElementById('progress-root');
    if (!root) return;
    var html = '';
    var doneAll = 0, totalAll = 0;
    LEVELS.forEach(function (L) {
      var s = levelStats(L);
      doneAll += s.done; totalAll += s.total;
      var status;
      if (L.url === null) {
        status = '<em>in build</em>';
      } else if (s.total === 0) {
        status = '<em>nothing saved yet</em>';
      } else {
        status = '<div class="bar"><div class="bar-fill" style="width:' + s.pct + '%"></div></div> ' +
                 s.done + ' / ' + s.total + ' checked (' + s.pct + '%)' +
                 (s.ctotal ? ' <span class="note">· ' + s.cdone + ' / ' + s.ctotal + ' self-marked</span>' : '');
      }
      var link = L.url ? '<a href="' + L.url + '">Level ' + L.n + ' - ' + L.title + '</a>'
                       : 'Level ' + L.n + ' - ' + L.title;
      html += '<div class="progress-row"><div class="progress-name">' + link + '</div>' +
              '<div class="progress-stat">' + status + '</div></div>';
    });
    var pctAll = totalAll ? Math.round(100 * doneAll / totalAll) : 0;
    document.getElementById('progress-overall').textContent =
      'Overall: ' + doneAll + ' / ' + totalAll + ' auto-checked items (' + pctAll + '%)';
    root.innerHTML = html;
  }

  function counts() {
    var c = 0, ct = 0, q = 0;
    LEVELS.forEach(function (L) {
      L.challenges.forEach(function (k) { ct++; if (isDone('chal:' + k)) c++; });
      L.quizzes.forEach(function (k) { if (isDone('quiz:' + k)) q++; });
    });
    return { chal: c, chalTotal: ct, quiz: q };
  }
  function badges() {
    var c = counts(), st = streaks(), out = [];
    function b(name, how, got) { out.push({ name: name, how: how, got: got }); }
    b('First solve', 'Pass any challenge', c.chal >= 1);
    b('10 challenges', 'Pass 10 challenges', c.chal >= 10);
    b('25 challenges', 'Pass 25 challenges', c.chal >= 25);
    b('50 challenges', 'Pass 50 challenges', c.chal >= 50);
    b('Whole bank', 'Pass every challenge (' + c.chalTotal + ')', c.chalTotal > 0 && c.chal === c.chalTotal);
    b('Quiz starter', 'Answer 10 quiz questions correctly', c.quiz >= 10);
    b('3-day streak', 'Pass a challenge on 3 days in a row', st.best >= 3);
    b('7-day streak', 'Pass a challenge on 7 days in a row', st.best >= 7);
    LEVELS.forEach(function (L) {
      var s = levelStats(L);
      if (L.url && s.total > 0) b('Level ' + L.n + ' complete', 'All quizzes and challenges of Level ' + L.n, s.done === s.total);
    });
    return out;
  }
  function esc2(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function renderExtras() {
    var st = streaks(), bs = badges();
    var sEl = document.getElementById('progress-streak');
    if (sEl) {
      sEl.innerHTML = '<strong>Streak:</strong> ' + st.current + ' day' + (st.current === 1 ? '' : 's') +
        ' (best ' + st.best + ', ' + st.days + ' active day' + (st.days === 1 ? '' : 's') + ' in total). ' +
        (st.doneToday ? 'You passed a challenge today.' : 'Pass a challenge today to keep it going.') +
        ' <span class="note">A day counts when you pass a playground challenge (a revealed answer does not count). Days come from the clock on this device.</span>';
    }
    var bEl = document.getElementById('progress-badges');
    if (bEl) {
      bEl.innerHTML = bs.map(function (x) {
        return '<span class="badge-chip" title="' + esc2(x.how) + '" style="display:inline-block;margin:3px;padding:4px 10px;border-radius:999px;border:1px solid ' +
          (x.got ? '#2a7d46;background:#ddf4e4' : '#d0d7de;background:#f6f8fa;color:#6e7781') + '">' + (x.got ? '\u2605 ' : '\u2606 ') + esc2(x.name) + '</span>';
      }).join('') + '<p class="note">Badges are markers on this device, computed from your own saved progress. They are not certificates or credentials.</p>';
    }
    var cEl = document.getElementById('progress-card-btn');
    if (cEl) cEl.addEventListener('click', function () { printCard(st, bs); });
  }
  function printCard(st, bs) {
    var c = counts(), name = (document.getElementById('card-name') || {}).value || '';
    var rows = LEVELS.filter(function (L) { return L.url; }).map(function (L) {
      var s = levelStats(L);
      return '<tr><td>Level ' + L.n + ' - ' + esc2(L.title) + '</td><td>' + s.done + ' / ' + s.total + '</td></tr>';
    }).join('');
    var got = bs.filter(function (x) { return x.got; }).map(function (x) { return esc2(x.name); }).join(', ') || 'none yet';
    var el = document.getElementById('print-card');
    if (!el) { el = document.createElement('div'); el.id = 'print-card'; document.body.appendChild(el);
      var stl = document.createElement('style');
      stl.textContent = '#print-card{display:none}@media print{body>*:not(#print-card){display:none!important}#print-card{display:block;font-family:sans-serif;padding:24px;border:2px solid #333}#print-card table{border-collapse:collapse}#print-card td{border:1px solid #999;padding:4px 10px}}';
      document.head.appendChild(stl); }
    el.innerHTML = '<h1>Database Learning Path - progress card</h1>' +
      (name ? '<p><strong>' + esc2(name) + '</strong></p>' : '') +
      '<p>Printed ' + today() + '</p><table>' + rows + '</table>' +
      '<p>Challenges passed: ' + c.chal + ' / ' + c.chalTotal + '. Quiz questions correct: ' + c.quiz + '.</p>' +
      '<p>Streak: ' + st.current + ' (best ' + st.best + '). Badges: ' + got + '.</p>' +
      '<p><em>This is a progress card made on this device from the learner\'s own saved progress. It is not a certificate or a credential and nobody has verified it.</em></p>';
    window.print();
  }
  function levelBanner() {
    var path = (location.pathname || '').toLowerCase();
    for (var i = 0; i < LEVELS.length; i++) {
      var L = LEVELS[i];
      if (!L.url || path.indexOf(L.url) === -1) continue;
      var s = levelStats(L);
      if (!(s.total > 0 && s.done === s.total)) return;
      var nxt = LEVELS[i + 1], h = document.querySelector('h1');
      if (!h) return;
      var d = document.createElement('div');
      d.style.cssText = 'border:2px solid #2a7d46;background:#ddf4e4;border-radius:8px;padding:10px 14px;margin:10px 0';
      d.innerHTML = '\u2605 <strong>Level ' + L.n + ' complete.</strong> Every quiz question and challenge on this level is passed (checked by the site, saved on this device). ' +
        (nxt && nxt.url ? '<a href="' + nxt.url + '">Next: Level ' + nxt.n + ' - ' + esc2(nxt.title) + '</a> \u00b7 ' : '') + '<a href="progress.html">my progress</a>';
      h.parentNode.insertBefore(d, h.nextSibling);
      return;
    }
  }

  /* ---- export / import ---- */
  function wireStatus() {
    var box = document.getElementById('status-text');
    if (!box) return;
    box.textContent = statusText();
    var b = document.getElementById('status-copy');
    if (b) b.addEventListener('click', function () {
      var t = statusText();
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { b.textContent = 'Copied'; }, function () { b.textContent = 'Select the text and copy it'; });
      else b.textContent = 'Select the text and copy it';
    });
  }

  function wireExportImport() {
    var ex = document.getElementById('progress-export');
    var im = document.getElementById('progress-import');
    if (ex) {
      ex.addEventListener('click', function () {
        var data = {};
        allKeys().forEach(function (k) {
          var v = load(k);
          if (v !== null) data[k] = v;
        });
        var blob = new Blob([JSON.stringify({ program: 'database-learning-path', saved: new Date().toISOString(), progress: data }, null, 2)],
          { type: 'application/json' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'database-learning-path-progress.json';
        a.click();
        URL.revokeObjectURL(a.href);
      });
    }
    if (im) {
      im.addEventListener('change', function () {
        var f = im.files && im.files[0];
        if (!f) return;
        var r = new FileReader();
        r.onload = function () {
          try {
            var parsed = JSON.parse(r.result);
            var data = parsed.progress || parsed;
            Object.keys(data).forEach(function (k) {
              if (typeof data[k] === 'string') save(k, data[k]);
            });
            location.reload();
          } catch (e) {
            alert('Could not read that file. Use the JSON file this site exports.');
          }
        };
        r.readAsText(f);
      });
    }
  }

  /* ---- solved-challenges badge on every page ---- */
  function challengeBadge() {
    var path = (location.pathname || '').toLowerCase();
    if (path.indexOf('playground.html') !== -1 || path.indexOf('bank.html') !== -1) return;
    if (document.getElementById('dblp-chal-badge')) return;
    var total = 0, done = 0;
    LEVELS.forEach(function (L) {
      L.challenges.forEach(function (k) { total++; if (isDone('chal:' + k)) done++; });
    });
    if (!total) return;
    var a = document.createElement('a');
    a.id = 'dblp-chal-badge';
    a.href = 'bank.html';
    var sk = streaks().current;
    a.textContent = '\u2714 ' + done + ' / ' + total + ' challenges' + (sk > 0 ? ' \u00b7 ' + sk + '-day streak' : '');
    a.className = 'dblp-pill';
    var st = document.createElement('style');
    st.textContent = '.dblp-pill{position:fixed;right:12px;bottom:12px;z-index:999;background:#0d1117;color:#fff;' +
      'padding:6px 12px;border-radius:999px;font-size:13px;text-decoration:none;box-shadow:0 1px 4px rgba(0,0,0,.25);opacity:.92}' +
      'body{padding-bottom:56px}' +
      '@media (max-width:600px){.dblp-pill{right:6px;bottom:6px;padding:3px 8px;font-size:11px;opacity:.8}}';
    document.head.appendChild(st);
    document.body.appendChild(a);
  }

  /* ---- resume banner on the home page ---- */
  /* current level = first level (with a page) whose auto-checked items are not all done */
  function currentLevel() {
    for (var i = 0; i < LEVELS.length; i++) {
      var L = LEVELS[i];
      if (L.url === null) break;
      var s = levelStats(L);
      if (s.total > 0 && s.done < s.total) return L;
    }
    return null;
  }
  /* the next unfinished thing: a challenge first (hands-on), then a quiz on the level page */
  function nextStep(L) {
    if (!L) return null;
    for (var i = 0; i < L.challenges.length; i++)
      if (!isDone('chal:' + L.challenges[i])) return { kind: 'challenge', id: L.challenges[i], url: 'playground.html#' + L.challenges[i], label: 'challenge ' + L.challenges[i] };
    for (var q = 0; q < L.quizzes.length; q++)
      if (!isDone('quiz:' + L.quizzes[q])) return { kind: 'quiz', id: L.quizzes[q], url: L.url, label: 'the quiz questions on the Level ' + L.n + ' page' };
    return null;
  }
  function statusText() {
    var c = counts(), st = streaks(), L = currentLevel(), ns = nextStep(L);
    var started = allKeys().some(isDone);
    var lines = ['Database Learning Path - status on ' + today() + ' (from this device only)'];
    if (!started) lines.push('Not started yet. First step: Level 0 page, then challenge c0-1.');
    else if (!L) lines.push('Every level with a page is complete.');
    else {
      var s = levelStats(L);
      lines.push('Current level: ' + L.n + ' - ' + L.title + ' (' + s.done + ' / ' + s.total + ' auto-checked items)');
      if (ns) lines.push('Next: ' + ns.label + ' (' + ns.url + ')');
    }
    lines.push('Challenges passed: ' + c.chal + ' / ' + c.chalTotal + '. Quiz questions correct: ' + c.quiz + '.');
    lines.push('Streak: ' + st.current + ' day(s), best ' + st.best + '. Passed a challenge today: ' + (st.doneToday ? 'yes' : 'no') + '.');
    return lines.join('\n');
  }
  function resumeBanner() {
    var el = document.getElementById('resume-banner');
    if (!el) return;
    var started = allKeys().some(isDone), L = currentLevel(), ns = nextStep(L), st = streaks();
    var box = 'border:2px solid #0969da;background:#ddf4ff;border-radius:8px;padding:12px 16px;margin:12px 0';
    var h;
    if (!started) {
      h = '<strong>Start here today (about 10 minutes)</strong><ol style="margin:6px 0">' +
        '<li>3 min: read the first part of <a href="level-0.html">Level 0 - Foundations</a>, "The ideas, in plain words".</li>' +
        '<li>4 min: open <a href="playground.html#c0-1">challenge c0-1</a> and run your first query. The hints and the expected result are right there.</li>' +
        '<li>3 min: answer the first two quiz questions at the bottom of the Level 0 page. Wrong answers just let you retry.</li></ol>' +
        '<span class="note">That is the whole first session. Come back tomorrow for the next ten minutes; this box will say where you are.</span>';
    } else if (L) {
      var s = levelStats(L);
      h = '<strong>Welcome back. Today (about 10 minutes)</strong><br>You are on <a href="' + L.url + '">Level ' + L.n + ' - ' + L.title + '</a> (' + s.done + ' / ' + s.total + ' done).' +
        '<ol style="margin:6px 0">' +
        (ns ? '<li>Next up: <a href="' + ns.url + '">' + ns.label + '</a>.</li>' : '') +
        '<li>' + (st.doneToday ? 'You already passed a challenge today. One more keeps you sharp.' : 'Pass one challenge today to ' + (st.current > 0 ? 'keep your ' + st.current + '-day streak.' : 'start a streak.')) + '</li>' +
        '<li>If you are stuck, read the matching part of the <a href="' + L.url + '">level page</a>, then try again.</li></ol>' +
        '<a href="progress.html">my progress</a>';
    } else {
      h = '<strong>Every level is complete.</strong> Keep sharp with <a href="playground.html#interview">interview mode</a> or the <a href="story.html">story lab</a> · <a href="progress.html">my progress</a>';
    }
    el.innerHTML = '<div style="' + box + '">' + h + '</div>';
  }

  document.addEventListener('DOMContentLoaded', function () {
    wireChecks();
    wireQuizzes();
    renderProgress();
    wireExportImport();
    wireStatus();
    resumeBanner();
    challengeBadge();
    renderExtras();
    levelBanner();
  });

  window.DBLP = { statusText: statusText, currentLevel: currentLevel, save: save, load: load, isDone: isDone, LEVELS: LEVELS, levelStats: levelStats, streaks: streaks, dailyId: dailyId, badges: badges };
})();
