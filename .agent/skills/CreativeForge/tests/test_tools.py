import concurrent.futures
from contextlib import closing
import os
from pathlib import Path
import sqlite3
import subprocess
import sys
import tempfile
import unittest

SCRIPTS = Path(__file__).resolve().parents[1]/"scripts"

def run(script,*args):
    return subprocess.run([sys.executable,str(SCRIPTS/script),*map(str,args)],capture_output=True,
                          text=True,encoding="utf-8",timeout=140,check=False)

class Tools(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name)

    def test_stateless(self):
        db = self.folder/"unused.sqlite3"
        result = run("seed.py","visual","--no-log","--history",db,"--keep","method=x-ray image")
        self.assertEqual(result.returncode,0,result.stderr)
        self.assertIn("method: x-ray image",result.stdout)
        self.assertFalse(db.exists())
        self.assertEqual(run("seed.py","idea").returncode,0)
        self.assertNotEqual(run("seed.py","text","--only","bogus").returncode,0)

    def test_only_rolls_the_requested_axis(self):
        result = run("seed.py", "idea", "--only", "verb", "--keep", "verb=replace-me")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertRegex(result.stdout.strip(), r"^verb: (?!replace-me$).+$")

    def test_kept_method_and_color_must_be_compatible(self):
        result = run("seed.py", "visual", "--keep", "method=x-ray image",
                     "--keep", "color=one ink only")
        self.assertNotEqual(result.returncode, 0, result.stdout)
        self.assertIn("kept axes clash", result.stderr)
        result = run("seed.py", "visual", "--keep", "method=x-ray image")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("color: the method's own colors", result.stdout)

    def test_history_avoids_a_recent_roll(self):
        db = self.folder / "history.sqlite3"
        first = run("seed.py", "idea", "--only", "verb", "--history", db)
        self.assertEqual(first.returncode, 0, first.stderr)
        second = run("seed.py", "idea", "--only", "verb", "--history", db)
        self.assertEqual(second.returncode, 0, second.stderr)
        self.assertNotEqual(first.stdout, second.stdout)

    def test_history_isolation(self):
        a,b = self.folder/"a.sqlite3",self.folder/"b.sqlite3"
        result = run("seed.py","idea","--keep","verb=private-project-value","--history",a)
        self.assertEqual(result.returncode,0,result.stderr)
        with closing(sqlite3.connect(a)) as db:
            self.assertNotIn("private-project-value",db.execute("SELECT payload FROM history").fetchone()[0])
        self.assertEqual(run("moves.py","--history",a,"add","offset type").returncode,0)
        self.assertIn("offset type",run("moves.py","--history",a,"show").stdout)
        self.assertNotIn("offset type",run("moves.py","--history",b,"show").stdout)
        self.assertFalse(b.exists())
        self.assertNotEqual(run("moves.py","add","unauthorized").returncode,0)

    def test_concurrent(self):
        db = self.folder/"concurrent.sqlite3"
        with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
            results = list(pool.map(lambda n: run("moves.py","--history",db,"add",f"move {n}"),range(20)))
        self.assertTrue(all(r.returncode==0 for r in results),[r.stderr for r in results])
        with closing(sqlite3.connect(db)) as c:
            self.assertEqual(c.execute("SELECT COUNT(*) FROM history").fetchone()[0],20)

    def test_history_rejects_checkout(self):
        project = self.folder/"checkout"
        project.mkdir()
        # A linked worktree uses a Git pointer file rather than a directory.
        (project/".git").write_text("gitdir: git-worktree", encoding="utf-8")
        data = project/"private"
        data.mkdir()
        db = data/"history.sqlite3"
        for script, args in (("seed.py", ("idea",)), ("moves.py", ("show",))):
            with self.subTest(script=script):
                result = run(script, "--history", db, *args)
                self.assertNotEqual(result.returncode, 0, result.stdout)
                self.assertIn("outside the checkout", result.stderr)
        self.assertFalse(db.exists())
        self.assertEqual(run("seed.py", "idea", "--no-log", "--history", db).returncode, 0)

    def svg(self,body,name="source.svg",box="0 0 400 200"):
        p = self.folder/name
        p.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200" viewBox="{box}">{body}</svg>',encoding="utf-8")
        return p

    def test_rough(self):
        src = self.svg('<rect x="20" y="20" width="100" height="100" fill="#ffffff" stroke="#000000"/>')
        original = src.read_bytes()
        a,b = self.folder/"a.svg",self.folder/"b.svg"
        for dest in (a,b):
            r = run("rough.py",src,dest,"--seed","42")
            self.assertEqual(r.returncode,0,r.stderr)
        self.assertEqual(a.read_bytes(),b.read_bytes())
        self.assertEqual(src.read_bytes(),original)
        self.assertNotEqual(run("rough.py",src,a).returncode,0)

    def test_rough_accepts_export_metadata(self):
        src = self.svg(
            '<metadata><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"/></metadata>'
            '<style>/* editor note */ .shape { fill: #eee; }</style>'
            '<rect xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" inkscape:version="1.2" '
            'class="shape" x="20" y="20" width="100" height="100" aria-label="Contact @ studio"/>'
        )
        dest = self.folder/"export.svg"
        result = run("rough.py", src, dest)
        self.assertEqual(result.returncode, 0, result.stderr)
        output = dest.read_text(encoding="utf-8")
        self.assertNotIn("rdf-syntax", output)
        self.assertNotIn("inkscape", output)
        self.assertNotIn("editor note", output)

    def test_unsafe_svg(self):
        for body in ('<image href="file:///tmp/private"/>','<script/>','<style>@import "https://example.com/a";</style>','<rect style="fill:url(https://example.com/a.svg)"/>'):
            src = self.svg(body)
            dest = self.folder/"new.svg"
            self.assertNotEqual(run("rough.py",src,dest).returncode,0)
            self.assertFalse(dest.exists())

    @unittest.skipUnless(os.environ.get("CREATIVEFORGE_RENDER_TESTS")=="1","optional renderer")
    def test_render(self):
        good = self.svg('<rect width="400" height="200" fill="white"/><text x="40" y="90" font-size="32" fill="black">Readable</text>')
        out = self.folder/"renders"
        r = run("check.py",good,"--out",out)
        self.assertEqual(r.returncode,0,r.stdout+r.stderr)
        self.assertTrue((out/"full.png").is_file())
        self.assertTrue((out/"small.png").is_file())
        self.assertNotEqual(run("check.py",good,"--out",out).returncode,0)
        bad = self.svg('<rect width="400" height="200" fill="white"/><text x="40" y="90" font-size="32" fill="#eeeeee">Low contrast</text>',"bad.svg")
        r = run("check.py",bad,"--out",self.folder/"bad")
        self.assertNotEqual(r.returncode,0,r.stdout)
        self.assertIn("low contrast",r.stdout)

    @unittest.skipUnless(os.environ.get("CREATIVEFORGE_RENDER_TESTS")=="1","optional renderer")
    def test_contrast_ring(self):
        edge = self.svg(
            '<rect width="400" height="200" fill="black"/>'
            '<rect x="396" width="4" height="200" fill="white"/>'
            '<text x="-1" y="95" font-family="sans-serif" font-size="20" fill="#777777">I</text>',
            "edge.svg",
        )
        small_units = self.svg(
            '<rect width="0.05" height="0.025" fill="white"/>'
            '<text x="0.01" y="0.015" font-family="sans-serif" font-size="0.006" fill="#eeeeee">Low contrast</text>',
            "small.svg",
            box="0 0 0.05 0.025",
        )
        result = run("check.py", edge, "--out", self.folder/"edge")
        self.assertEqual(result.returncode, 0, result.stdout+result.stderr)
        result = run("check.py", small_units, "--out", self.folder/"small")
        self.assertEqual(result.returncode, 1, result.stdout+result.stderr)
        self.assertIn("low contrast", result.stdout)

if __name__ == "__main__":
    unittest.main()
