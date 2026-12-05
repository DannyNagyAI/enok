# Builds public/integritet.html from docs/INTEGRITETSPOLICY.md (no dependencies).
# Usage: python3 scripts/policy-html.py [docs/INTEGRITETSPOLICY.md public/integritet.html]
import re, sys, html
src, out = (sys.argv[1], sys.argv[2]) if len(sys.argv) > 2 else ("docs/INTEGRITETSPOLICY.md", "public/integritet.html")
lines = open(src, encoding='utf-8').read().split('\n')
def inline(t):
    t = html.escape(t, quote=False)
    t = re.sub(r'\[([^\]]+)\]\(([^)]+)\)', lambda m: f'<a href="{m.group(2)}">{m.group(1)}</a>', t)
    t = re.sub(r'\*\*([^*]+)\*\*', r'<strong>\1</strong>', t)
    t = re.sub(r'\*([^*]+)\*', r'<em>\1</em>', t)
    return t
body, para, i = [], [], 0
def flush():
    global para
    if para: body.append('<p>' + inline(' '.join(para)) + '</p>'); para = []
while i < len(lines):
    l = lines[i]
    if l.startswith('# '): flush(); body.append(f'<h1>{inline(l[2:])}</h1>')
    elif l.startswith('## '): flush(); body.append(f'<h2>{inline(l[3:])}</h2>')
    elif l.startswith('|'):
        flush(); rows = []
        while i < len(lines) and lines[i].startswith('|'):
            rows.append([c.strip() for c in lines[i].strip('|').split('|')]); i += 1
        head, data = rows[0], rows[2:]
        body.append('<div class="t"><table><thead><tr>' + ''.join(f'<th>{inline(c)}</th>' for c in head) + '</tr></thead><tbody>' +
                    ''.join('<tr>' + ''.join(f'<td>{inline(c)}</td>' for c in r) + '</tr>' for r in data) + '</tbody></table></div>')
        continue
    elif not l.strip(): flush()
    else: para.append(l.strip())
    i += 1
flush()
page = f'''<!doctype html>
<html lang="sv">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Integritetspolicy – Storyblocks</title>
<meta name="description" content="Vad Storyblocks sparar, var och varför – och hur du raderar det." />
<style>
:root {{ --ink:#2b2f4a; --soft:#5b6079; --bg:#fffdf8; --card:#ffffff; --line:#eceef4; --link:#2a64d0; }}
@media (prefers-color-scheme: dark) {{ :root:not([data-theme="light"]) {{ --ink:#eef0f8; --soft:#b5bad0; --bg:#1d1f33; --card:#262942; --line:#383c5a; --link:#8fb2ff; }} }}
:root[data-theme="dark"] {{ --ink:#eef0f8; --soft:#b5bad0; --bg:#1d1f33; --card:#262942; --line:#383c5a; --link:#8fb2ff; }}
* {{ box-sizing:border-box; }}
body {{ margin:0; background:var(--bg); color:var(--ink); font:17px/1.6 ui-rounded,"Nunito",system-ui,-apple-system,"Segoe UI",sans-serif; }}
main {{ max-width:760px; margin:0 auto; padding:32px 16px 64px; }}
.back {{ display:inline-block; margin-bottom:24px; color:var(--link); font-weight:700; text-decoration:none; }}
h1 {{ font-size:clamp(28px,6vw,40px); line-height:1.1; margin:0 0 8px; letter-spacing:-.01em; }}
h2 {{ font-size:22px; margin:36px 0 8px; }}
p {{ margin:0 0 14px; color:var(--soft); }}
p strong, td strong {{ color:var(--ink); }}
a {{ color:var(--link); }}
.t {{ overflow-x:auto; margin:8px 0 16px; background:var(--card); border-radius:16px; border:1px solid var(--line); }}
table {{ border-collapse:collapse; width:100%; min-width:520px; font-size:15px; }}
th, td {{ text-align:left; vertical-align:top; padding:10px 12px; border-top:1px solid var(--line); }}
thead th {{ border-top:0; color:var(--soft); }}
</style>
</head>
<body>
<main>
<a class="back" href="./">← Till Storyblocks</a>
{chr(10).join(body)}
</main>
</body>
</html>
'''
open(out, 'w', encoding='utf-8').write(page)
