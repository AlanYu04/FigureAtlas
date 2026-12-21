"""Small, offline checks for import, PDF crop boundaries and durable recovery."""
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

import pymupdf

from tools import atlas_collect as collect


class CollectorTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        for folder in ('new', 'preview', 'raw', 'seed'):
            (self.root/folder).mkdir()
        self.key = 'paper-'+'f'*20
        self.record = self.root/'new'/(self.key+'.json')
        self.raw = self.root/'raw'/(self.key+'.png')
        self.preview = self.root/'preview'/(self.key+'.webp')

    def test_only_matching_papers_are_downloadable(self):
        row = dict(venue='CVPR2026',
                   paper_url='https://openaccess.thecvf.com/content/CVPR2026/html/A_CVPR_2026_paper.html',
                   pdf_url='https://openaccess.thecvf.com/content/CVPR2026/papers/A_CVPR_2026_paper.pdf')
        self.assertTrue(collect.verified_link(row))
        for bad in ('https://unrelated.example/file.pdf', row['pdf_url']+'?q=1',
                    row['pdf_url'].replace('A_', 'B_')):
            self.assertFalse(collect.verified_link(dict(row, pdf_url=bad)))
        self.assertEqual(collect.infer_role(dict(number='1', caption='Our system architecture.')), '方法')
        self.assertEqual(collect.infer_role(dict(number='1', caption='Ablation results.')), '待核')
        cases = [('2','Ablation results.', '实验'), ('1','Key results and accuracy.', '宣传首图'),
                 ('1','Overview of the architecture and accuracy.', '方法'),
                 ('1','Failure cases for an agent.', '动机'), ('1','Comparison.', '待核')]
        for number, caption, role in cases:
            self.assertEqual(collect.infer_role(dict(number=number, caption=caption)), role)
        self.assertEqual(collect.infer_role(dict(number='1', caption='Example.')), '待核')

    def test_crop_needs_matching_caption_and_recovers_preview(self):
        doc = pymupdf.open()
        page = doc.new_page(width=610,height=790)
        page.draw_rect((145,88,398,171), fill=(0,0.4,0.75))
        page.insert_text((200,125),'Example')
        caption = 'Figure 3. Ablation over configurations'
        page.insert_text((90,225), caption)
        path = self.root/'example.pdf'
        doc.save(path)
        doc.close()
        row = dict(page=1,number=3,venue='ICLR',caption=caption,id=self.key,
                   title='Example', source='https://example.org/a', role='实验')
        with self.assertRaises(ValueError):
            collect.crop(path,dict(row,caption='Figure 3. Entirely different figure'))
        collect.admit(self.root, path, row, [])
        expected = json.loads(self.record.read_text())
        self.assertIn('clip',expected)
        self.assertIn('Helvetica',expected['fonts'])
        # A valid preview can coexist with lost feature metadata after a partial restore.
        collect.write(self.record, {k: v for k, v in expected.items() if k != 'dhash'})
        repaired, = collect.restore(self.root)
        self.assertEqual(repaired['dhash'], expected['dhash'])
        self.preview.write_bytes(b'bad')
        recovered, = collect.restore(self.root)
        self.assertEqual(collect.digest(self.preview), recovered['previewSHA256'])
        self.assertEqual(expected['sha256'], recovered['sha256'])
        self.raw.write_bytes(b'incorrect raw file')
        self.assertEqual(collect.restore(self.root), [])
        self.assertFalse(self.record.exists())

    def test_missing_file_is_not_counted(self):
        collect.write(self.record, dict(id=self.key,sha256=hashlib.sha256(b'').hexdigest()))
        self.assertEqual(collect.restore(self.root), [])
        self.assertEqual(len(list((self.root/'invalid').glob('*.json'))),1)

    @patch.object(collect.shutil, 'disk_usage')
    def test_low_space_stops_before_download(self, usage):
        usage.return_value.free = 6 * 1024**3
        item = dict(title='A', id=self.key, source='https://example.org/a')
        (self.root/'catalog.jsonl').write_text('')
        with patch.object(collect, 'shortlist', return_value=[item]), patch.object(collect, 'download') as download:
            collect.collect(self.root, self.root, 1)
            download.assert_not_called()
        self.assertEqual(json.loads((self.root/'acquisition.json').read_text())['state'], 'paused')

    @patch.object(collect.shutil, 'disk_usage')
    def test_rate_limit_persists_between_runs(self, usage):
        usage.return_value.free = 10 * 1024**3
        item = dict(venue='ICLR', year=2026, title='A', id=self.key, role='方法', source='https://example.org/a')
        (self.root/'catalog.jsonl').write_text('')
        with patch.object(collect, 'shortlist', return_value=[item]), \
                patch.object(collect, 'download', side_effect=OSError('http-429')) as download, \
                patch.object(collect.time, 'time', return_value=500):
            collect.collect(self.root, self.root, 1)
            collect.collect(self.root, self.root, 1)
            self.assertEqual(download.call_count, 1)
        report = json.loads((self.root/'acquisition.json').read_text())
        self.assertEqual(report['state'], 'backoff')
        self.assertEqual(report['retryAfter'], 590)
        self.assertFalse(list((self.root/'failed').iterdir()))

    def test_unicode_and_fragment_normalization(self):
        self.assertEqual(collect.norm('Ａ figure'), collect.norm('A FIGURE'))
        self.assertEqual(collect.source_key('https://example.org/a/#Figure'), 'https://example.org/a')

    @patch.object(collect.shutil, 'disk_usage')
    def test_transient_failure_is_not_a_permanent_reject(self, usage):
        usage.return_value.free = 10 * 1024**3
        item = dict(venue='ICLR',year=2026,title='A',id=self.key,role='方法',source='https://example.org/a')
        (self.root/'catalog.jsonl').write_text('')
        with patch.object(collect,'shortlist',return_value=[item]), \
                patch.object(collect,'download',side_effect=subprocess.TimeoutExpired('curl',1)), \
                patch.object(collect.time,'sleep'):
            collect.collect(self.root,self.root,1)
        self.assertFalse(list((self.root/'failed').iterdir()))
        report = json.loads((self.root/'acquisition.json').read_text())
        self.assertEqual(report['received'],0)
        self.assertEqual(report['state'],'backoff')
        self.assertIn('retryAfter', report)
