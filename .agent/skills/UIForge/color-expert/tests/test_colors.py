import json
import math
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'scripts'))
from colors import checks, contrast, encode, gamut, generate, lab, rgb, simulate
from commands import audit, collisions, css, preview


def cli(name, *args, ok=True):
    result = subprocess.run([sys.executable, '-B', ROOT/'scripts'/(name+'.py'), *args],
                            capture_output=True, text=True)
    if (result.returncode == 0) != ok:
        raise AssertionError(result.stderr or result.stdout[:250])
    return result.stdout


class TestColor(unittest.TestCase):
    def test_reference_values(self):
        self.assertEqual(contrast('#000000','#ffffff'),21)
        self.assertEqual(contrast('#ff0000','#ff0000'),1)
        self.assertAlmostEqual(lab('#ff0000')[0],.62795536,places=6)
        self.assertAlmostEqual(contrast('#ff0000','#ffffff'),3.99848,places=4)

    def test_threshold(self):
        self.assertFalse(json.loads(cli('validate-contrast','#777777','#ffffff',ok=False))[0]['passed'])
        cli('validate-contrast','#767676','#ffffff')
        cli('validate-contrast','#777777','#ffffff','--kind','large')
        cli('validate-contrast','#777777','#ffffff','--kind','large','--aaa',ok=False)
        cli('validate-contrast','#ff0000','#ffffff','--kind','ui')
        self.assertLess(contrast('#777777','#ffffff'),4.5)

    def test_gamut(self):
        for color in ['#ffffff','#000000','#6155ff','#f00532','#00ff00','#010201']:
            light,a,b = lab(color)
            self.assertEqual(gamut(light,math.hypot(a,b),math.atan2(b,a)),color)
            self.assertEqual(encode(rgb(color)),color)
        self.assertAlmostEqual(lab(gamut(.7,.5,2))[0],.7,delta=.003)

    def test_themes(self):
        for seed in ['#000000','#999999','#ffffff','#ff0000','#00ff00','#0000ff','#E20246']:
            for style in ('familiar','distinctive','experimental'):
                doc = generate(seed,style)
                self.assertEqual(doc,generate(seed,style))
                self.assertEqual(doc['palette']['brand'],seed)
                rows = list(checks(doc))
                self.assertEqual(len(rows),148)
                self.assertTrue(all(row['passed'] for row in rows))
                for theme in doc['themes'].values():
                    self.assertEqual(len({doc['palette'][theme[r]] for r in ['primary','hover','active']}),3)
                for family in ('primary','neutral','accent','secondary'):
                    levels = [lab(v)[0] for k,v in doc['palette'].items() if k.startswith(family+'-')]
                    self.assertEqual(len(set(levels)),11)
                    self.assertEqual(levels,sorted(levels,reverse=True))

    def test_vision(self):
        self.assertEqual(simulate('#ff0000','protan'),'#6d5f00')
        self.assertEqual(len(json.loads(cli('simulate-cvd','#ffffff'))['#ffffff']),3)
        self.assertTrue(all(collisions({'a':'#111111','b':'#111111'}).values()))
        self.assertTrue(audit(generate('#111111'))['warnings']['light']['charts']['normal'])

    def test_svg(self):
        docs = [generate('#3468ef',d) for d in ('familiar','distinctive','experimental')]
        svg = ET.fromstring(preview(docs))
        groups = svg.findall('{*}g')
        self.assertEqual(len(groups),6)
        for idx,g in enumerate(groups):
            d = docs[idx//2]
            roles = d['themes'][('light','dark')[idx%2]]
            for key in ('primary','secondary','accent','surface','text'):
                self.assertIn(d['palette'][roles[key]],list(g.itertext()))

    def test_export(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp)/'tokens.json'
            p.write_text(cli('generate-palette','#235675'))
            doc = json.loads(p.read_text(encoding='utf-8'))
            self.assertEqual(json.loads(cli('export-tokens',p,'--format','json')),doc)
            output = cli('export-tokens',p)
            self.assertEqual(output.strip(),css(doc))
            for key,value in doc['palette'].items():
                self.assertIn(f'--ref-{key}: {value};',output)
            for i,roles in enumerate(doc['themes'].values()):
                for key,ref in roles.items():
                    self.assertIn(f'--{key}: var(--ref-{ref});',output.split('}')[i+1])
            self.assertIn('@theme inline',cli('export-tokens',p,'--format','tailwind'))
            ET.fromstring(cli('preview-palette',p))
            cli('validate-palette',p)
            cli('validate-contrast',p)
            doc['themes']['dark']['text'] = doc['themes']['dark']['background']
            p.write_text(json.dumps(doc))
            self.assertTrue(json.loads(cli('validate-palette',p,ok=False))['failures'])
            cli('validate-contrast',p,ok=False)
            doc['palette']['unsafe;'] = '#abcdef'
            p.write_text(json.dumps(doc))
            cli('export-tokens',p,ok=False)

    def test_invalid(self):
        for bad in ('#fff','#ffff0000','red','badhex','#gggggg'):
            with self.assertRaises(ValueError):
                rgb(bad)

    def test_image(self):
        try:
            from PIL import Image
        except ImportError:
            self.skipTest('Pillow optional')
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp)/'logo.png'
            im = Image.new('RGBA',(4,1),'red')
            im.putpixel((0,0),(0,0,0,0))
            im.save(path)
            self.assertEqual(json.loads(cli('extract-palette',path)),[{'hex':'#ff0000','share':1}])

    def test_routing_contract(self):
        index = (ROOT.parent/'SKILL.md').read_text(encoding='utf-8')
        rows = [r for r in index.splitlines() if r.startswith('| [`')]
        self.assertEqual(len(rows),14)
        row, = [r for r in rows if '(color-expert/SKILL.md)' in r]
        for phrase in ('colour schemes','color palettes','known token','theme switching'):
            self.assertIn(phrase,row)
        for name in ('prototype','pixel-perfect','ui-ux-pro-max','ui-craft',
                     'dark-mode-engineering','visual-redesign','landing-page-design'):
            self.assertIn('../color-expert/SKILL.md',(ROOT.parent/name/'SKILL.md').read_text(encoding='utf-8'))
        self.assertGreaterEqual(index.count('Explicit opt-in only'),2)


if __name__ == '__main__':
    unittest.main()
