import pathlib, os, shutil

NEW_AR = '\u0625\u0639\u062f\u0627\u062f Abdullah Ayman \u0628\u0645\u0633\u0627\u0639\u062f\u0629 \u0631\u0641\u064a\u0642\u060c \u0645\u0633\u0627\u0639\u062f\u064a'
OLD_AR = '\u0625\u0639\u062f\u0627\u062f Abdullah Ayman \u0628\u0645\u0633\u0627\u0639\u062f\u0629 \u0641\u0631\u064a\u0642\u0647'
subs = [
    (OLD_AR + '.', NEW_AR + '.'),
    (OLD_AR, NEW_AR),
    ("Rafeeq, Abood's AI assistant", 'Rafeeq, my assistant'),
    ('Study notes written with help from my team.', 'Study notes written with Rafeeq, my assistant.'),
    ('my team', 'Rafeeq, my assistant'),
]
changed = []
for p in pathlib.Path('.').rglob('*'):
    if not p.is_file() or '.git/' in str(p):
        continue
    if p.suffix.lower() not in ('.html', '.md', '.yml', '.js', '.css', '.txt', '.sql'):
        continue
    t = p.read_text(encoding='utf-8', errors='ignore')
    o = t
    for a, b in subs:
        t = t.replace(a, b)
    if t != o:
        p.write_text(t, encoding='utf-8')
        changed.append(str(p))
print('changed', len(changed))
for c in changed:
    print(' ', c)

shutil.rmtree('.github/workflows/.github', ignore_errors=True)
for f in ('unify_credit.py', '.github/workflows/unify-credit.yml'):
    try:
        os.remove(f)
    except OSError:
        pass
print('scaffolding removed')
