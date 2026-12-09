"""Review-only importer for The Public Domain Review's RSS feed.
No HTML scraping, no body copying, no publisher image downloads.
Run from any directory: python inandout/scripts/collect_feed.py
"""
import datetime as dt
import email.utils
import hashlib
import json
from pathlib import Path
import urllib.request
from urllib.parse import urlsplit, urlunsplit
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
FEED = 'https://publicdomainreview.org/rss.xml'
MAX_BYTES = 3_000_000

def canonical(url):
    try:
        u = urlsplit(url.strip())
        if u.scheme != 'https' or u.netloc != 'publicdomainreview.org':
            return None
        if not (u.path.startswith('/essay/') or u.path.startswith('/collection/')):
            return None
        return urlunsplit(('https', u.netloc, u.path.rstrip('/') + '/', '', ''))
    except ValueError:
        return None

def pubdate(value):
    if not value:
        return None
    try:
        return email.utils.parsedate_to_datetime(value).date().isoformat()
    except (TypeError, ValueError, OverflowError):
        return None

def candidates(raw, existing, collected):
    if len(raw) > MAX_BYTES or b'<!DOCTYPE' in raw.upper() or b'<!ENTITY' in raw.upper():
        raise ValueError('Unexpected feed format or size')
    root = ET.fromstring(raw)
    if root.tag != 'rss' or root.find('channel') is None:
        raise ValueError('Expected RSS 2.0')
    seen = {canonical(x['url']) for x in existing if isinstance(x.get('url'), str)}
    result = []
    for item in root.findall('./channel/item'):
        link = canonical(item.findtext('link', ''))
        title = ' '.join(item.findtext('title', '').split())
        if not link or not title or link in seen:
            continue
        seen.add(link)
        result.append({
            'id': 'pdr-' + hashlib.sha256(link.encode()).hexdigest()[:16],
            'source': 'Public Domain Review',
            'title': title[:300],
            'description': '',
            'date': pubdate(item.findtext('pubDate')),
            'categories': ['ART'],
            'url': link,
            'access': 'open',
            'collected': collected,
            'editorial': False
        })
    return result[:50]

def self_test():
    raw = b'<rss version="2.0"><channel><item><title>Example</title><link>https://publicdomainreview.org/essay/example/?utm_source=test</link><pubDate>Tue, 08 Dec 2026 10:00:00 GMT</pubDate><description>Do not copy this body</description></item><item><title>Duplicate</title><link>https://publicdomainreview.org/essay/example/</link></item><item><title>Excluded</title><link>https://publicdomainreview.org/blog/shop/</link></item></channel></rss>'
    rows = candidates(raw, [], '2026-12-09')
    assert len(rows) == 1 and rows[0]['date'] == '2026-12-08'
    assert rows[0]['description'] == '' and '?' not in rows[0]['url']
    assert candidates(raw, rows, '2026-12-09') == []
    print('Fixture checks passed')

def main():
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--self-test', action='store_true')
    args = parser.parse_args()
    if args.self_test:
        self_test()
        return
    existing = json.loads((ROOT / 'data/curated.json').read_text(encoding='utf-8'))
    req = urllib.request.Request(FEED, headers={'User-Agent': 'INOUT editorial link review/1.0', 'Accept': 'application/rss+xml, application/xml, text/xml'})
    with urllib.request.urlopen(req, timeout=20) as response:
        if urlsplit(response.geturl()).netloc != 'publicdomainreview.org':
            raise ValueError('Unexpected feed redirect')
        raw = response.read(MAX_BYTES + 1)
    rows = candidates(raw, existing, dt.date.today().isoformat())
    target = ROOT / 'data/feed-review.json'
    target.write_text(json.dumps(rows, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'{len(rows)} new candidate links written to {target}; review before publishing')

if __name__ == '__main__':
    main()
