import json, pathlib, urllib.request, urllib.parse, urllib.error, time
BASE = 'https://justcat.com.ua'
ROOT = pathlib.Path('archive/media')
ROOT.mkdir(parents=True, exist_ok=True)
def request(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent':'JustCat-Archive/1.0'}), timeout=45)
records = []
page = 1
while True:
    with request(BASE + '/wp-json/wp/v2/media?per_page=100&page=' + str(page)) as r:
        items = json.load(r)
        total = int(r.headers.get('X-WP-TotalPages', '1'))
    if not isinstance(items, list): raise ValueError('Unexpected WordPress media response')
    records.extend(items)
    if page >= total: break
    page += 1
manifest = []
errors = []
for item in records:
    url = item.get('source_url', '')
    u = urllib.parse.urlsplit(url)
    prefix = '/wp-content/uploads/'
    if u.scheme != 'https' or u.hostname not in ('justcat.com.ua','www.justcat.com.ua') or not u.path.startswith(prefix): continue
    rel = pathlib.PurePosixPath(urllib.parse.unquote(u.path[len(prefix):]))
    if not rel.parts or '..' in rel.parts or rel.is_absolute(): continue
    if not item.get('mime_type','').startswith(('image/','video/','audio/')): continue
    dest = ROOT.joinpath(*rel.parts)
    try:
        with request(url) as r:
            data = r.read(95*1024*1024+1)
            if not data or len(data)>95*1024*1024: raise ValueError('Empty or too large for Git')
            if not r.headers.get_content_type().startswith(('image/','video/','audio/')): raise ValueError('Unexpected MIME type')
        dest.parent.mkdir(parents=True,exist_ok=True)
        dest.write_bytes(data)
        manifest.append({'id':item['id'],'source':url,'path':str(dest),'bytes':len(data)})
        print('Saved',dest)
    except Exception as e:
        errors.append({'url':url,'error':str(e)})
    time.sleep(.15)
(ROOT/'manifest.json').write_text(json.dumps({'files':manifest,'errors':errors,'enumerated':len(records)},ensure_ascii=False,indent=2))
print('Saved',len(manifest),'of',len(records),'media records; failures:',len(errors))
