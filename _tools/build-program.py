#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يبني program.html ويجهّز صفحات الوحدات في units/.

كل وحدة بتتنسخ زي ما هي بالبايت، وبعدها بيتزقّ سطر واحد في آخرها فيه شريط تنقل
(البرنامج / السابق / التالي). مفيش أي تغيير في محتوى الوحدة.

manifest.json بيسجّل md5 الأصلي (زي ما وصلت من البنّاء) وmd5 بعد لزق الشريط،
عشان أي حد يقدر يتأكد إن المحتوى ما اتغيّرش.

السكربت آمن لإعادة التشغيل: لو الشريط موجود بالفعل بيشيله الأول ويبني من جديد،
وبيحافظ على md5_original من الـmanifest القديم.

الاستخدام:  python3 _tools/build-program.py
"""

import hashlib
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "units")
MARK = '<style id="prog-nav">'

# الرقم، العنوان، الملف، عدد الدروس، عدد التمارين اللي بتتصحح لوحدها
UNITS = [
    (1, "أساسيات SQL", "unit-1.html", 3, 6),
    (2, "ربط الجداول", "unit-2.html", 3, 6),
    (3, "حسابات وتجميع", "unit-3.html", 3, 6),
    (4, "استعلامات جوه استعلامات", "unit-4.html", 3, 6),
    (5, "دوال النوافذ", "unit-5.html", 3, 6),
    (6, "تعديل البيانات", "unit-6.html", 3, 6),
    (7, "الفهارس والأداء", "unit-7.html", 3, 6),
    (8, "اللهجات والتوظيف", "unit-8.html", 3, 6),
]

NAV_STYLE = (
    '<style id="prog-nav">'
    '.pnav{position:fixed;left:0;right:0;bottom:0;z-index:9999;display:flex;flex-wrap:nowrap;gap:6px;'
    'align-items:center;padding:7px 10px;background:#fff;border-top:1px solid #e3dccd;'
    'font:14px/1.5 "Noto Sans","Segoe UI",Tahoma,Arial,sans-serif;direction:rtl;color:#1d2433;'
    'box-shadow:0 -1px 8px rgba(0,0,0,.07)}'
    '.pnav a,.pnav span{flex:0 0 auto;text-decoration:none;padding:3px 10px;border:1px solid #e3dccd;'
    'border-radius:8px;background:#fbf7f0;color:#0e7c66;font-size:13.5px;white-space:nowrap}'
    '.pnav span.off{color:#a8a29a;border-color:#efe9dd;background:#fff}'
    '.pnav .cur{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;'
    'text-align:center;font-weight:700;color:#1d2433;border:0;background:transparent;padding:3px 2px}'
    '.pnav .sm{display:none}'
    'body{padding-bottom:56px}'
    '@media (max-width:520px){.pnav{gap:4px;padding:5px 6px}.pnav a,.pnav span{font-size:12px;padding:2px 6px}'
    '.pnav .lg{display:none}.pnav .sm{display:inline}}'
    '@media print{.pnav{display:none}body{padding-bottom:0}}'
    '</style>'
)


def nav_line(n, title, last):
    prev = (
        '<a href="unit-%d.html"><span class="lg">الوحدة السابقة</span><span class="sm">السابق</span></a>' % (n - 1)
        if n > 1 else
        '<span class="off"><span class="lg">الوحدة السابقة</span><span class="sm">السابق</span></span>'
    )
    nxt = (
        '<a href="unit-%d.html"><span class="lg">الوحدة التالية</span><span class="sm">التالي</span></a>' % (n + 1)
        if n < last else
        '<span class="off"><span class="lg">الوحدة التالية</span><span class="sm">التالي</span></span>'
    )
    return (
        NAV_STYLE
        + '<nav class="pnav" dir="rtl" aria-label="تنقل بين الوحدات">'
        + '<a href="../program.html">البرنامج</a>' + prev
        + '<span class="cur">الوحدة %d: %s</span>' % (n, title)
        + nxt + '</nav>'
    )


PAGE = """<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>البرنامج — SQL خطوة خطوة</title>
<style>
*{box-sizing:border-box}
:root{--bg:#fbf7f0;--fg:#1d2433;--card:#fff;--br:#e3dccd;--ac:#0e7c66;--muted:#6b7280;--soft:#f1ece0;--ok:#1b7a3d}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.8 "Noto Sans","Segoe UI",Tahoma,Arial,sans-serif}
header.top{display:flex;align-items:center;gap:12px;padding:12px 16px;background:var(--card);border-bottom:1px solid var(--br);flex-wrap:wrap}
header.top .brand{font-weight:700;color:var(--fg);text-decoration:none;font-size:18px}
header.top .site{color:var(--muted);font-size:13px}
header.top .site a{color:var(--ac)}
header.top .spacer{flex:1 1 auto}
header.top .hint{font-size:12px;color:var(--muted)}
main{max-width:760px;margin:0 auto;padding:18px 16px 40px}
h1{font-size:24px;margin:6px 0 4px}
.lead{color:var(--muted);font-size:14px;margin:0 0 16px;line-height:1.9}
.total{display:flex;align-items:center;gap:10px;background:var(--card);border:1px solid var(--br);border-radius:12px;padding:10px 14px;margin:0 0 18px;font-size:14px}
.total .bar{flex:1 1 auto;height:8px;background:var(--soft);border-radius:4px;overflow:hidden}
.total .bar i{display:block;height:100%;background:var(--ok);width:0}
.card{display:flex;align-items:center;gap:12px;background:var(--card);border:1px solid var(--br);border-radius:12px;padding:12px 14px;margin:0 0 10px;text-decoration:none;color:inherit}
.card:hover{border-color:var(--ac)}
.card .num{flex:0 0 auto;width:34px;height:34px;border-radius:50%;background:var(--soft);color:var(--ac);font-weight:700;display:flex;align-items:center;justify-content:center;font-size:15px}
.card .body{flex:1 1 auto;min-width:0}
.card .t{display:block;font-weight:700;font-size:16px;line-height:1.5}
.card .meta{display:block;font-size:12.5px;color:var(--muted);margin-top:2px}
.card .prog{flex:0 0 92px;font-size:12px;color:var(--muted);text-align:left}
.card .prog .bar{display:block;height:6px;background:var(--soft);border-radius:3px;overflow:hidden;margin-top:4px}
.card .prog .bar i{display:block;height:100%;background:var(--ok);width:0}
.card .go{flex:0 0 auto;font-size:13px;color:var(--ac);border:1px solid var(--br);border-radius:8px;padding:4px 10px}
.card.done .num{background:var(--ok);color:#fff}
.foot{color:var(--muted);font-size:12px;text-align:center;margin-top:22px;line-height:1.9}
@media (max-width:520px){
  .card{gap:10px;padding:10px 12px}
  .card .prog{flex:0 0 70px}
  .card .go{display:none}
  header.top .hint{display:none}
}
</style>
</head>
<body>
<header class="top">
  <a class="brand" href="./">SQL خطوة خطوة</a>
  <span class="site">· <a href="./">الموقع</a></span>
  <span class="spacer"></span>
  <span class="hint">تقدّمك محفوظ على جهازك بس</span>
</header>
<main>
  <h1>البرنامج</h1>
  <p class="lead">تماني وحدات. كل وحدة ٣ دروس و٦ تمارين بتتصحح لوحدها جوه المتصفح، من غير إنترنت بعد ما تفتح الصفحة، ومن غير حساب. تقدّمك محفوظ على جهازك بس.</p>
  <div class="total"><span id="tot">…</span><span class="bar"><i id="totbar"></i></span></div>
  <div id="units"></div>
  <p class="foot">بيانات مصطنعة. عمل: Rafeeq, AI assistant of Abdullah.</p>
</main>
<script type="application/json" id="units-data">__DATA__</script>
<script>
(function(){
  var units = JSON.parse(document.getElementById('units-data').textContent).units;
  var box = document.getElementById('units');
  function solved(n){
    try{
      var p = JSON.parse(localStorage.getItem('sql-unit' + n + '-progress') || '{}'), c = 0;
      for(var k in p){ if(p[k]) c++; }
      return c;
    }catch(e){ return 0; }
  }
  function draw(){
    var html = '', done = 0, all = 0;
    units.forEach(function(u){
      var s = solved(u.n), t = u.ex, pct = t ? Math.round(100 * s / t) : 0;
      done += s; all += t;
      html += '<a class="card' + (s >= t ? ' done' : '') + '" href="units/' + u.file + '">'
        + '<span class="num">' + u.n + '</span>'
        + '<span class="body"><span class="t">الوحدة ' + u.n + ': ' + u.title + '</span>'
        + '<span class="meta">' + u.lessons + ' دروس · ' + t + ' تمارين</span></span>'
        + '<span class="prog">' + (s >= t ? 'خلصت ✓' : s + '/' + t)
        + '<span class="bar"><i style="width:' + pct + '%"></i></span></span>'
        + '<span class="go">افتح</span></a>';
    });
    box.innerHTML = html;
    document.getElementById('tot').textContent = done + ' من ' + all + ' تمرين';
    document.getElementById('totbar').style.width = (all ? Math.round(100 * done / all) : 0) + '%';
  }
  draw();
  window.addEventListener('pageshow', draw);
  window.addEventListener('focus', draw);
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) draw(); });
})();
</script>
</body>
</html>
"""


def md5_bytes(b):
    return hashlib.md5(b).hexdigest()


def main():
    manifest_path = os.path.join(SRC, "manifest.json")
    old = {}
    if os.path.exists(manifest_path):
        try:
            with open(manifest_path, encoding="utf-8") as fh:
                for u in json.load(fh).get("units", []):
                    old[u["n"]] = u
        except Exception:
            old = {}

    last = UNITS[-1][0]
    units = []
    for n, title, filename, lessons, ex in UNITS:
        path = os.path.join(SRC, filename)
        with open(path, "rb") as fh:
            raw = fh.read()
        text = raw.decode("utf-8")
        if MARK in text:  # إعادة تشغيل: نشيل الشريط القديم
            text = text[: text.index(MARK)].rstrip("\n")
        core = text.encode("utf-8")
        core_md5 = md5_bytes(core)
        prev = old.get(n)
        orig_md5 = prev["md5_original"] if prev and prev.get("md5_original") == core_md5 else core_md5
        published = text + "\n" + nav_line(n, title, last) + "\n"
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(published)
        units.append({
            "n": n,
            "title": title,
            "file": filename,
            "lessons": lessons,
            "ex": ex,
            "bytes_original": len(core),
            "md5_original": orig_md5,
            "bytes_published": os.path.getsize(path),
            "md5_published": md5_bytes(published.encode("utf-8")),
        })

    data = json.dumps({"units": [
        {"n": u["n"], "title": u["title"], "file": u["file"], "lessons": u["lessons"], "ex": u["ex"]}
        for u in units
    ]}, ensure_ascii=False).replace("<", "\\u003c")
    dest = os.path.join(ROOT, "program.html")
    with open(dest, "w", encoding="utf-8") as fh:
        fh.write(PAGE.replace("__DATA__", data))
    print("wrote program.html", os.path.getsize(dest), "bytes")

    with open(manifest_path, "w", encoding="utf-8") as fh:
        json.dump({
            "note": "كل وحدة هي الملف اللي وصل من البنّاء بالبايت، وبعدها سطر واحد ملزوق في الآخر "
                    "فيه شريط تنقل (البرنامج / السابق / التالي). مفيش أي تغيير في محتوى الوحدة. "
                    "md5_original هو الملف زي ما وصل، md5_published بعد لزق الشريط.",
            "units": units,
        }, fh, ensure_ascii=False, indent=2)
    print("wrote units/manifest.json")


if __name__ == "__main__":
    main()
