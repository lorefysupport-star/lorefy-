"""Build static public pages separately from the private App Review kit. Never deploy."""
import argparse
import json
import re
import sys
import zipfile
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
PAGES = {"support": "الدعم · Support", "privacy": "الخصوصية · Privacy",
         "terms": "شروط الاستخدام · Terms", "community-guidelines": "المجتمع · Community"}
FILES = {("privacy-policy" if key == "privacy" else key) + ".html": key for key in PAGES}


def build(folder):
    css = (ROOT / 'styles/lorefy-legal.css').read_text(encoding='utf8')
    css += """
    .legal-nav a { color:inherit; padding:12px 0; text-decoration:none; }
    .legal-content .site-item {display:block; padding:18px 0; border-bottom:1px solid var(--ui-line);}
    .legal-content {overflow-wrap:anywhere}
    """
    def page(title, body):
        return f"""<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="referrer" content="no-referrer"><title>Lorefy · {title}</title>
<style>{css}</style></head>
<body><a class="legal-skip" href="#content">انتقل للمحتوى · Skip to content</a>
<main class="legal-shell"><nav class="legal-nav"><a href="/">Lorefy</a></nav>
<article class="legal-content" id="content" tabindex="-1">{body}</article></main></body></html>"""
    home = '<h1>Lorefy</h1><p>مركز المساعدة · Help center</p>'
    home += ''.join(f'<a class="site-item" href="/{key}/">{name}</a>' for key, name in PAGES.items())
    home += '<p><a dir="ltr" href="mailto:lorefysupport@gmail.com">lorefysupport@gmail.com</a></p>'
    files = {'index.html': page('Help', home)}
    for src, route in FILES.items():
        html = (ROOT / src).read_text(encoding='utf8')
        body = re.search(r'<article class="legal-content">(.+?)</article>', html, re.S)[1]
        for name, dest in FILES.items():
            body = body.replace('href="' + name, 'href="/' + dest + '/')
        if 'class="legal-en"' not in body or '<script' in body or 'mailto:lorefysupport@gmail.com' not in body:
            raise ValueError(src)
        files[route + '/index.html'] = files[route + '.html'] = page(PAGES[route], body)
    files['privacy-policy.html'] = files['privacy.html']
    folder.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(folder / 'Lorefy-Public-Help.zip', 'w', zipfile.ZIP_DEFLATED) as z:
        for name, content in files.items():
            path = folder / 'Public-Help' / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(content, encoding='utf8')
            z.writestr(name, content)
    print(f'Built {len(files)} public files. No upload.')


def check():
    cfg = json.loads((ROOT / 'config/lorefy-release.json').read_text(encoding='utf8'))
    ok = True
    for k, markers in [('privacyPolicyUrl', ['AdMob', 'Google', 'Supabase', 'حذف الحساب', 'Privacy policy']),
                       ('supportUrl', ['report-ad', 'catalog-rights', 'lorefysupport@gmail.com'])]:
        try:
            with urlopen(cfg[k], timeout=12) as r:
                content = r.read(1000000).decode('utf8')
                missing = [m for m in markers if m not in content]
                mime = r.headers.get_content_type()
                valid = r.status == 200 and r.url.startswith('https://') and mime == 'text/html' and not missing
                print(k, r.status, mime, 'missing', missing)
                ok &= valid
        except (OSError, ValueError) as exc:
            print(k, type(exc).__name__)
            ok = False
    return ok


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('folder', type=Path, nargs='?')
    parser.add_argument('--check-live', action='store_true')
    args = parser.parse_args()
    if args.folder:
        build(args.folder)
    if args.check_live:
        sys.exit(0 if check() else 1)
    if not args.folder:
        parser.error('Pass an output folder or --check-live')
