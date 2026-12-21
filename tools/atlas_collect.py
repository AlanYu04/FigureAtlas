"""Build an opt-in private library from figure metadata and official proceedings PDFs."""
from __future__ import annotations

import argparse
import csv
import fcntl
import hashlib
import json
import os
import re
import shutil
import subprocess
import time
import unicodedata
from collections import Counter
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

import pymupdf as pdf

if __package__:
    from .atlas_features import extract
else:
    from atlas_features import extract

CHART = re.compile(r'ablation|quantitative|sensitivity|performance|accuracy|trade.off|analysis of|effect of|curves?|heat.?map|radar|bar plot|convergence|scaling law', re.I)
THEME = re.compile(r'\bagents?\b|multi.agent|memory|retrieval|planning|reasoning|robot learning|tool use', re.I)
EXCLUDE = re.compile(r'nsfw|nudity|\bnude\b|porn|sexual|undress|malware|cryptanalysis|pathogen|virulence|virolo|protein design|toxin', re.I)
HOST = {
    'CVPR2026': 'openaccess.thecvf.com',
    'ICCV2025': 'openaccess.thecvf.com',
    'ICML2025': 'raw.githubusercontent.com',
    'ICLR2026': 'proceedings.iclr.cc',
}


def write(path, value):
    tmp = path.with_suffix('.tmp')
    tmp.write_text(json.dumps(value, ensure_ascii=False, allow_nan=False), encoding='utf8')
    tmp.replace(path)


def norm(s):
    return re.sub(r'\W+', '', unicodedata.normalize('NFKC', s).casefold())


def source_key(link):
    return link.split('#')[0].rstrip('/')


def verified_link(row):
    """Derive each URL from the paper identifier. Never follow arbitrary CSV links."""
    v, src = row['venue'], row['paper_url']
    if v in ('ICCV2025', 'CVPR2026'):
        if not re.fullmatch(r'https://openaccess\.thecvf\.com/content/'+v+r'/html/[\w.-]+_'+v[:-4]+'_'+v[-4:]+r'_paper\.html', src):
            return False
        expected = src.replace('/html/', '/papers/')[:-5]+'.pdf'
    elif v == 'ICLR2026':
        if not re.fullmatch(r'https://proceedings\.iclr\.cc/paper_files/paper/2026/hash/[0-9a-f]{32}-Abstract-Conference\.html', src):
            return False
        expected = src.replace('/hash/', '/file/').replace('-Abstract-Conference.html', '-Paper-Conference.pdf')
    elif v == 'ICML2025':
        m = re.fullmatch(r'https://proceedings\.mlr\.press/v267/([a-z0-9]+)\.html', src)
        if not m:
            return False
        expected = 'https://raw.githubusercontent.com/mlresearch/v267/main/assets/{0}/{0}.pdf'.format(m[1])
    else:
        return False
    return row['pdf_url'] == expected


def infer_role(row):
    caption = row['caption']
    first = int(row['number']) == 1
    if re.search(r'\b(architecture|framework|pipeline|workflow|proposed method|algorithm)\b', caption, re.I):
        if not CHART.search(caption) or re.search(r'\b(overview|diagram|illustration)\b', caption, re.I):
            return '方法'
    if first and re.search(r'\b(teaser|highlights?|key results|contributions?)\b', caption, re.I):
        return '宣传首图'
    if re.search(r'\b(motivation|challenges?|limitations?|failure cases?|problem setup)\b', caption, re.I):
        return '动机'
    if not first and CHART.search(caption):
        return '实验'
    return '待核'


def digest(path):
    if not path.is_file() or path.is_symlink():
        return None
    with path.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def restore(root):
    """Only complete, verified candidates count. Repair derived files from trusted crops."""
    records = []
    for file in sorted((root/'new').glob('*.json')):
        key = file.stem
        if not re.fullmatch(r'paper-[a-f0-9]{20}', key) or file.is_symlink():
            raise ValueError('unsafe metadata filename')
        raw, preview = root/'raw'/(key+'.png'), root/'preview'/(key+'.webp')
        try:
            row = json.loads(file.read_text())
            if row['id'] != key or not row['sha256'] or digest(raw) != row['sha256']:
                raise ValueError('missing source')
            if not all(isinstance(row.get(k), str) and row[k].strip() for k in ('title','source','caption')):
                raise ValueError('missing provenance')
            changed = False
            missing = any(k not in row for k in ('colors','tone','visual','layoutHint','paletteKind',
                                                  'whitespace','width','height'))
            if (missing or not re.fullmatch('[a-f0-9]{32}', str(row.get('dhash', '')))
                    or not row.get('previewSHA256') or digest(preview) != row['previewSHA256']):
                row.update(extract(raw, preview), previewSHA256=digest(preview))
                changed = True
            if not row.get('roleSource') or not row.get('role'):
                row.update(role=infer_role(row), roleSource='caption-heuristic')
                changed = True
            if changed:
                write(file, row)
            records.append(row)
        except (ValueError, KeyError, TypeError):
            # Recover from an interrupted metadata write without removing its evidence.
            (root/'invalid').mkdir(exist_ok=True)
            file.replace(root/'invalid'/(key+'-'+str(time.time_ns())+'.json'))
    return records


def shortlist(index, old):
    previous = {norm(r['title']) for r in old}
    previous_links = {source_key(r['source']) for r in old}
    best = {}
    with index.open(encoding='utf-8-sig', newline='') as fp:
        for r in csv.DictReader(fp):
            title, caption = r['title'], r['caption']
            k = norm(title)
            if not k or k in previous or source_key(r['paper_url']) in previous_links or not verified_link(r):
                continue
            if not r['number'].isdigit() or not r['page'].isdigit() or len(caption) < 32:
                continue
            if json.loads(r['qa_flags']) or json.loads(r['delivery_risk'])['risk_severity'] or EXCLUDE.search(title+caption):
                continue
            topic = bool(THEME.search(title))
            area = infer_role(r)
            priority = 6*(area=='实验') + 5*topic + 2*(area=='动机') + (r['venue'].endswith('2026'))
            if k in best and best[k][0] >= priority:
                continue
            row = dict(id='paper-'+hashlib.sha256(k.encode()).hexdigest()[:20],
                       title=title, source=r['paper_url'], pdf=r['pdf_url'], caption=caption,
                       number=int(r['number']), page=int(r['page']), role=area, roleSource='caption-heuristic',
                       venue=r['venue'][:-4], year=int(r['venue'][-4:]))
            best[k] = priority, row
    queue = []
    for _, row in sorted(best.values(), key=lambda x: (-x[0], x[1]['id'])):
        source = source_key(row['source'])
        if source not in previous_links:
            queue.append(row)
            previous_links.add(source)
    return queue


def crop(path, row):
    """Conservative caption anchoring. Reject uncertain or text-dominated crops."""
    with pdf.open(path, filetype='pdf') as doc:
        pg = row['page'] - 1
        if pg < 0 or pg >= min(40, len(doc)):
            raise ValueError('page')
        page = doc[pg]
        w, h = page.rect.width, page.rect.height
        if not 200 <= w <= 1300 or not 300 <= h <= 1800:
            raise ValueError('page-size')
        blocks = [b for b in page.get_text('blocks') if b[6] == 0]
        pat = re.compile(r'^\s*(?:Figure|Fig\.?)\s*'+str(row['number'])+r'\s*[.:]',re.I)
        caps = [b for b in blocks if pat.search(b[4])]
        if len(caps) != 1:
            raise ValueError('caption')
        x, bottom, x2, _, label = caps[0][:5]
        if norm(label)[:18] != norm(row['caption'])[:18]:
            raise ValueError('different-caption')
        # Two-column articles may have a single-column figure, including in the right column.
        left, right = 0.07*w, 0.93*w
        if x > 0.48*w:
            left = 0.50*w
        elif x2 < 0.52*w and x < 0.18*w and row['venue'] != 'ICLR':
            right = 0.50*w
        def inside(b):
            return left <= (b[0]+b[2])/2 <= right
        top = 0.067*h
        for block in blocks:
            text = block[4].strip()
            if not inside(block) or block[3] > bottom-1:
                continue
            if (len(text) > 115 and text.count(' ') > 14) or re.match(r'^(Figure|Table) \d+', text):
                top = max(top, block[3]+1.5)
        rect = pdf.Rect(left,top,right,bottom-2)
        if rect.height < 72 or rect.height > h*.76:
            raise ValueError('height')
        if any(inside(b) and top < b[1] < bottom-6 and len(b[4])>250 and b[4].count(' ')>30 for b in blocks):
            raise ValueError('text')
        scale = min(3.6, 1900/max(rect.width,rect.height))
        image = page.get_pixmap(matrix=pdf.Matrix(scale,scale),clip=rect,alpha=False,annots=False)
        if image.width < 550:
            raise ValueError('width')
        fonts = Counter()
        for block in page.get_text('dict', clip=rect, flags=pdf.TEXTFLAGS_TEXT)['blocks']:
            for line in block.get('lines', []):
                for span in line['spans']:
                    font = span['font'].split('+')[-1]
                    if re.fullmatch(r'[A-Za-z0-9_.-]{2,72}',font):
                        fonts[font] += len(span['text'].strip())
        return image.tobytes('png'), dict(clip=[round(n,2) for n in rect], fonts=dict(fonts.most_common(6)))

def download(row, path):
    # The allowlist applies to every fetch. Redirects and non-HTTPS schemes are disabled.
    if not verified_link(dict(venue=row['venue']+str(row['year']), paper_url=row['source'], pdf_url=row['pdf'])):
        raise ValueError('source')
    cmd = ['/usr/bin/curl', '-qfsS', '--proto', '=https', '--connect-timeout', '8',
           '--max-time', '45', '--max-filesize', '26000000',
           '-o', str(path), '-w', '%{http_code}', row['pdf']]
    response = subprocess.run(cmd, text=True, capture_output=True, timeout=55)
    if response.returncode or response.stdout != '200':
        raise OSError('http-'+response.stdout)
    with path.open('rb') as fp:
        if fp.read(5) != b'%PDF-':
            raise ValueError('not-pdf')


def admit(root, source, item, signatures):
    identifier = item['id']
    content, metadata = crop(source, item)
    raw = root/'raw'/(identifier+'.png')
    temp = raw.with_suffix('.part')
    preview = root/'preview'/(identifier+'.webp')
    try:
        temp.write_bytes(content)
        features = extract(temp, preview)
        if not features['colors'] or features['whitespace'] > .96 or features['whitespace'] < .05:
            raise ValueError('coverage')
        sig = int(features['dhash'], 16)
        if any((sig ^ s).bit_count() <= 7 for s in signatures):
            raise ValueError('duplicate')
        row = {**item, **features, **metadata, 'sha256':hashlib.sha256(content).hexdigest(),
               'font': next(iter(metadata['fonts']), ''), 'review':'pending', 'previewSHA256':digest(preview)}
        temp.replace(raw)
        write(root/'new'/(identifier+'.json'), row)
        signatures.append(sig)
    finally:
        temp.unlink(missing_ok=True)
        if not (root/'new'/(identifier+'.json')).exists():
            preview.unlink(missing_ok=True)


def collect(root, archive, target):
    state = root/'acquisition.json'
    if state.is_file() and json.loads(state.read_text()).get('retryAfter', 0) > time.time():
        return
    for folder in ('raw','run','preview','new','failed'):
        (root/folder).mkdir(exist_ok=True)
    old = [json.loads(s) for s in (archive/'catalog.jsonl').read_text().splitlines()]
    candidates = shortlist(root/'seed'/'index.csv', old)
    existing = restore(root)
    sigs = [int(r['dhash'],16) for r in old+existing]
    seen = {norm(r['title']) for r in existing}
    seen_links = {source_key(r['source']) for r in existing}
    rejected = {f.stem for f in (root/'failed').glob('*.json')}
    roles = Counter(r['role'] for r in existing)
    batch = [r for r in candidates if norm(r['title']) not in seen
             and source_key(r['source']) not in seen_links and r['id'] not in rejected]
    start = time.monotonic()

    def report(state, **extra):
        write(root/'acquisition.json', dict(state=state, updated=int(time.time()), target=target, **extra,
              received=len(seen), candidates=len(candidates), skipped=len(rejected), roles=roles))

    # Limit simultaneous requests to one per provider. A single writer parses PDFs.
    transient = 0
    retry_pending = False
    with ThreadPoolExecutor(max_workers=3) as pool:
        while batch and len(seen) < target:
            if (root/'PAUSE').exists() or shutil.disk_usage(root).free < 7*1024**3:
                report('paused')
                return
            if time.monotonic()-start > 900:
                report('checkpoint')
                return
            hosts = set()
            work = {}
            report('fetching')
            # Reserve part of the batch for content-relevant diagrams as well as plots.
            prefer_plot = roles['实验'] < int(.70*(len(seen)+1))
            for r in sorted(batch, key=lambda x: (x['role']=='实验') != prefer_plot):
                host = HOST[r['venue']+str(r['year'])]
                if host in hosts:
                    continue
                batch.remove(r)
                hosts.add(host)
                path = root/'run'/(r['id']+'.pdf')
                path.unlink(missing_ok=True)
                work[pool.submit(download,r,path)] = r,path
                if len(work) >= min(3, target-len(seen)):
                    break
            cooldown = 0
            for future in as_completed(work):
                row, path = work[future]
                try:
                    future.result()
                    admit(root,path,row,sigs)
                    roles[row['role']] += 1
                    seen.add(norm(row['title']))
                except (ValueError, RuntimeError, OSError, subprocess.TimeoutExpired) as exc:
                    if isinstance(exc, (subprocess.TimeoutExpired, OSError)) and str(exc) not in ('http-404','http-403'):
                        transient += 1
                        retry_pending = True
                        cooldown = max(cooldown, 90 if str(exc)=='http-429' else 4)
                        continue
                    reason = str(exc)[:80] if isinstance(exc, (ValueError, OSError)) else type(exc).__name__
                    write(root/'failed'/(row['id']+'.json'),dict(reason=reason))
                    rejected.add(row['id'])
                finally:
                    path.unlink(missing_ok=True)
            report('fetching')
            if cooldown == 90 or transient >= 12:
                report('backoff', retryAfter=int(time.time())+90)
                return
            if not cooldown:
                transient = 0
            time.sleep(max(1.2,cooldown))
    if len(seen) < target and retry_pending:
        report('backoff', retryAfter=int(time.time())+90)
    else:
        report('complete' if len(seen)>=target else 'queue-exhausted')


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--archive', type=Path, required=True)
    parser.add_argument('--root', type=Path, required=True)
    parser.add_argument('--target', type=int, required=True)
    args = parser.parse_args()
    if not 1 <= args.target <= 3000:
        parser.error('Use a bounded target from 1 to 3000 new references')
    with (args.root/'acquire.lock').open('a') as fp:
        fcntl.flock(fp,fcntl.LOCK_EX|fcntl.LOCK_NB)
        collect(args.root, args.archive, args.target)


if __name__ == '__main__':
    main()
