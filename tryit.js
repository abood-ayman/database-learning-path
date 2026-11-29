/* tryit.js - "Try it yourself" boxes for lesson SQL blocks.
 * Runs real SQLite (sql.js) in a Web Worker on the made-up practice data (seed.sql).
 * Nothing leaves the device. Stops any query that runs longer than 8 seconds. */
(function () {
  'use strict';
  var LIMIT_MS = 8000, worker = null, pending = {}, seq = 0, ready = null, seedText = null;

  function workerMain() {
    var SQLLib = null, db = null;
    var BASES = ['https://cdn.jsdelivr.net/npm/sql.js@1.13.0/dist/', 'https://unpkg.com/sql.js@1.13.0/dist/'];
    /* the copy hosted on this site: join the base64 parts, decode, hand the bytes to the engine */
    function tryLocal(base) {
      if (!base) return Promise.reject(new Error('no local copy'));
      try { importScripts(base + 'sql-wasm.js'); } catch (e) { return Promise.reject(e); }
      return Promise.all([1, 2, 3, 4].map(function (n) {
        return fetch(base + 'sql-wasm.wasm.b64.part' + n + '.txt').then(function (r) { if (!r.ok) throw new Error('part ' + n); return r.text(); });
      })).then(function (parts) {
        var bin = atob(parts.join('').replace(/\s/g, '')), u = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        return initSqlJs({ wasmBinary: u });
      }).then(function (L) { SQLLib = L; });
    }
    function tryBase(i) {
      if (i >= BASES.length) return Promise.reject(new Error('could not download the SQL engine'));
      var base = BASES[i];
      try { importScripts(base + 'sql-wasm.js'); } catch (e) { return tryBase(i + 1); }
      return initSqlJs({ locateFile: function (f) { return base + f; } }).then(
        function (L) { SQLLib = L; }, function () { return tryBase(i + 1); });
    }
    onmessage = function (e) {
      var m = e.data;
      if (m.op === 'boot') {
        tryLocal(m.local).catch(function () { return tryBase(0); }).then(function () { postMessage({ id: m.id, ok: true }); },
          function (err) { postMessage({ id: m.id, ok: false, error: String(err) }); });
      } else if (m.op === 'reset') {
        try { if (db) db.close(); db = new SQLLib.Database(); db.exec(m.seed); postMessage({ id: m.id, ok: true }); }
        catch (err) { postMessage({ id: m.id, ok: false, error: String(err) }); }
      } else if (m.op === 'exec') {
        try { postMessage({ id: m.id, ok: true, results: db.exec(m.code) }); }
        catch (err) { postMessage({ id: m.id, ok: true, results: [], error: String(err) }); }
      }
    };
  }

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function startWorker() {
    var blob = new Blob(['(' + workerMain.toString() + ')()'], { type: 'text/javascript' });
    worker = new Worker(URL.createObjectURL(blob));
    worker.onmessage = function (e) { var p = pending[e.data.id]; if (p) { delete pending[e.data.id]; p(e.data); } };
  }
  function call(msg) {
    return new Promise(function (res) { var id = ++seq; msg.id = id; pending[id] = res; worker.postMessage(msg); });
  }
  function boot() {
    ready = new Promise(function (resolve) {
      startWorker();
      var t = setTimeout(function () { resolve({ ok: false, error: 'timed out after 40 seconds' }); }, 40000);
      call({ op: 'boot', local: new URL('engine/', location.href).href }).then(function (m) {
        if (!m.ok) { clearTimeout(t); return resolve(m); }
        var p = seedText !== null ? Promise.resolve(seedText) :
          fetch('seed.sql').then(function (r) { if (!r.ok) throw new Error('seed.sql missing'); return r.text(); });
        return p.then(function (seed) { seedText = seed; return call({ op: 'reset', seed: seed }); })
          .then(function (m2) { clearTimeout(t); resolve(m2); })
          .catch(function (e) { clearTimeout(t); resolve({ ok: false, error: String(e) }); });
      });
    });
  }
  function restart() {
    try { worker.terminate(); } catch (e) {}
    Object.keys(pending).forEach(function (id) { var p = pending[id]; delete pending[id]; p({ ok: false, stopped: true }); });
    boot();
  }
  function run(code) {
    if (!ready) boot();
    return ready.then(function (b) {
      if (!b.ok) return { results: [], error: 'The SQL engine could not load (' + b.error + '). Check your internet connection and reload the page.' };
      var timedOut = false;
      var timer = setTimeout(function () { timedOut = true; restart(); }, LIMIT_MS);
      return call({ op: 'exec', code: code }).then(function (m) {
        clearTimeout(timer);
        if (m.stopped) return { results: [], stopped: true };
        return { results: m.results || [], error: m.error || null };
      });
    });
  }

  function hint(code) {
    var c = String(code).replace(/'[^']*'/g, "''"), t = [];
    if (/\bTOP\s*\(?\s*\d+/i.test(c)) t.push('TOP n is SQL Server; SQLite uses LIMIT n at the end.');
    if (/\bISNULL\s*\(/i.test(c)) t.push('ISNULL is SQL Server; SQLite uses IFNULL or COALESCE.');
    if (/\bGETDATE\s*\(/i.test(c)) t.push("GETDATE() is SQL Server; SQLite uses date('now').");
    if (!t.length) return '';
    return '<p class="note"><strong>SQL Server syntax?</strong> ' + t.join(' ') + ' See <a href="level-8.html">Level 8</a>.</p>';
  }

  function render(el, r, code) {
    if (r.stopped) { el.innerHTML = '<p class="err">Stopped: it ran longer than 8 seconds. The practice data was reset.</p>'; return; }
    if (r.error) { el.innerHTML = '<p class="err">' + esc(r.error) + '</p>' + hint(code) + (/already exists/.test(r.error) ? '<p class="note">An earlier box on this page already created that. Press <strong>Reset data</strong> and run again.</p>' : ''); return; }
    if (!r.results.length) { el.innerHTML = '<p class="note">Done. No result rows (this statement changes data; use Reset data to start over).</p>'; return; }
    var html = '';
    r.results.forEach(function (res) {
      html += '<table><tr>' + res.columns.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr>';
      res.values.slice(0, 50).forEach(function (row) {
        html += '<tr>' + row.map(function (v) { return '<td>' + (v === null ? '<em>NULL</em>' : esc(v)) + '</td>'; }).join('') + '</tr>';
      });
      html += '</table><p class="note">' + res.values.length + ' row(s)' + (res.values.length > 50 ? ' (first 50 shown)' : '') + '</p>';
    });
    el.innerHTML = html;
  }

  var setups = []; /* earlier runnable, data-changing blocks on this page, in order */
  function enhance(block) {
    var codeEl = block.querySelector('code');
    if (!codeEl) return;
    var original = codeEl.textContent.replace(/\n$/, '');
    var firstWord = (original.replace(/--[^\n]*/g, '').trim().match(/^[A-Za-z]+/) || [''])[0].toUpperCase();
    if (['SELECT', 'WITH', 'INSERT', 'UPDATE', 'DELETE', 'CREATE', 'DROP', 'EXPLAIN', 'BEGIN', 'PRAGMA', 'REPLACE', 'VALUES', 'ALTER', 'ROLLBACK', 'COMMIT'].indexOf(firstWord) === -1) {
      var frag = document.createElement('p');
      frag.className = 'note';
      frag.textContent = 'A fragment, not a full query, so it is not runnable on its own.';
      block.parentNode.insertBefore(frag, block.nextSibling);
      return;
    }
    /* Dialect-specific blocks are shown but not runnable (the engine is SQLite). */
    if (/\bTOP\s*\(?\s*\d+|GETDATE\s*\(|ISNULL\s*\(|DATEADD\s*\(|DATEDIFF\s*\(|DECLARE\s+@|@@\w|\bIDENTITY\s*\(|\bGO\b\s*$|::\w|\bILIKE\b|\bSERIAL\b|\bSQL Server\b|T-SQL|PostgreSQL|MySQL|\bSTRING_AGG\b|\bGROUP_CONCAT\b.*SEPARATOR|\bAUTO_INCREMENT\b|\[[A-Za-z_ ]+\]/im.test(original)) {
      var note = document.createElement('p');
      note.className = 'note';
      note.textContent = 'Not runnable here: this block uses another database dialect (the playground runs SQLite).';
      block.parentNode.insertBefore(note, block.nextSibling);
      return;
    }
    var mySetupIndex = setups.length; /* setup blocks that come before this one */
    if (/^(CREATE|INSERT|UPDATE|DELETE|DROP|ALTER)$/.test(firstWord)) setups.push(original);
    var staticOut = block.nextElementSibling;
    if (!(staticOut && staticOut.matches && staticOut.matches('div.language-plaintext.highlighter-rouge'))) staticOut = null;
    var bar = document.createElement('div');
    bar.className = 'tryit';
    bar.innerHTML = '<button type="button" class="ti-run">&#9654; Run this</button> ' +
      '<button type="button" class="ti-edit">Edit</button> ' +
      '<button type="button" class="ti-reset">Reset data</button>' +
      '<textarea class="ti-area" spellcheck="false" hidden></textarea><div class="ti-out"></div>';
    block.parentNode.insertBefore(bar, block.nextSibling);
    var area = bar.querySelector('.ti-area'), out = bar.querySelector('.ti-out');
    area.value = original;
    area.rows = Math.min(14, original.split('\n').length + 1);
    bar.querySelector('.ti-edit').addEventListener('click', function () {
      area.hidden = !area.hidden;
      this.textContent = area.hidden ? 'Edit' : 'Hide editor';
    });
    bar.querySelector('.ti-run').addEventListener('click', function () {
      var code = area.hidden ? original : area.value;
      if (!code.trim()) { out.innerHTML = '<p class="note">Type a query first.</p>'; return; }
      out.innerHTML = '<p class="note">Running...</p>';
      if (staticOut) staticOut.style.display = 'none';
      run(code).then(function (r) {
        render(out, r, code);
        if (r.error && /no such (table|column)/i.test(r.error) && mySetupIndex > 0) {
          var b = document.createElement('p');
          b.innerHTML = '<span class="note">This example may depend on tables made by earlier examples on this page.</span> <button type="button" class="ti-setup">Run the earlier setup, then this</button>';
          out.appendChild(b);
          b.querySelector('button').addEventListener('click', function () {
            out.innerHTML = '<p class="note">Running setup, then your query...</p>';
            ready.then(function (bt) {
              if (!bt.ok) { out.innerHTML = '<p class="err">The SQL engine could not load.</p>'; return; }
              return call({ op: 'reset', seed: seedText }).then(function () {
                return run(setups.slice(0, mySetupIndex).join('\n'));
              }).then(function (s) {
                if (s.error) { out.innerHTML = '<p class="err">Setup failed: ' + esc(s.error) + '</p>'; return; }
                return run(code).then(function (r2) { render(out, r2, code); });
              });
            });
          });
        }
      });
    });
    bar.querySelector('.ti-reset').addEventListener('click', function () {
      if (!ready) boot();
      ready.then(function (b) {
        if (!b.ok) { out.innerHTML = '<p class="err">The SQL engine could not load.</p>'; return; }
        return call({ op: 'reset', seed: seedText }).then(function () { out.innerHTML = '<p class="note">Practice data reset.</p>'; });
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var blocks = document.querySelectorAll('div.language-sql.highlighter-rouge');
    Array.prototype.forEach.call(blocks, enhance);
  });
})();
