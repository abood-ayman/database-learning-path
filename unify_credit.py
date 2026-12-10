import pathlib

CR = 'إعداد Abdullah Ayman بمساعدة فريقه.'
subs = [
    ('عمل: Rafeeq, my assistant.', CR),
    ('By Rafeeq, my assistant.', 'إعداد Abdullah Ayman بمساعدة فريقه.'),
    ('Rafeeq, my assistant', 'my team'),
    ("Rafeeq, Abood's AI assistant", 'my team'),
    ('AI-assisted study notes by my team.', 'Study notes written with help from my team.'),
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
