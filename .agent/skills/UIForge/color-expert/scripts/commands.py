"""Local CLI for UIForge colour tools. Outputs go to stdout."""
import argparse
import json
import math
import re
from itertools import combinations
from pathlib import Path
from xml.etree import ElementTree as ET

from colors import MATRICES, checks, contrast, generate, lab, rgb, simulate


def collisions(colors, threshold=.055):
    result = {}
    for mode in ['normal', *MATRICES]:
        points = {k: lab(v if mode=='normal' else simulate(v,mode))
                  for k,v in colors.items()}
        result[mode] = [(a,b) for a,b in combinations(points,2)
                        if math.dist(points[a],points[b]) < threshold]
    return result


def audit(doc):
    failures = [r for r in checks(doc) if not r['passed']]
    report = {'failures': failures, 'warnings': {}}
    for mode, roles in doc['themes'].items():
        def group(keys):
            return collisions({key:doc['palette'][roles[key]] for key in keys})
        report['warnings'][mode] = {
            'charts': group([f'chart-{i}' for i in range(1,6)]),
            'actions': group(['primary','hover','active']),
            'statuses': group(['success','warning','error','info'])}
    return report


def extract(path, count):
    try:
        from PIL import Image, ImageOps
    except ImportError:
        raise ValueError('Install Pillow for local image extraction only') from None
    with Image.open(path) as image:
        if image.width*image.height > 40000000:
            raise ValueError('Use an image under 40 megapixels')
        image = ImageOps.exif_transpose(image).convert('RGBA')
        image.thumbnail((512,512))
        pixels = [(r,g,b) for r,g,b,a in image.getdata() if a==255]
    if not pixels:
        raise ValueError('No opaque samples')
    samples = Image.new('RGB',(len(pixels),1))
    samples.putdata(pixels)
    quantized = samples.quantize(colors=count).convert('RGB')
    return [{'hex':'#'+bytes(color).hex(), 'share':n/len(pixels)}
            for n,color in sorted(quantized.getcolors(),reverse=True)]


def css(doc):
    lines = [':root {']
    for key, value in doc['palette'].items():
        lines.append(f'  --ref-{key}: {value};')
    lines.append('}')
    for mode, selector in [('light',':root, [data-theme="light"]'),('dark','[data-theme="dark"]')]:
        lines.append(selector+' {')
        for role, ref in doc['themes'][mode].items():
            lines.append(f'  --{role}: var(--ref-{ref});')
        lines.append('}')
    return '\n'.join(lines)


def preview(docs):
    svg = ET.Element('svg',xmlns='http://www.w3.org/2000/svg',
                     viewBox=f'0 0 960 {len(docs)*260}', role='img')
    ET.SubElement(svg,'title').text = 'UIForge palette comparison, light and dark'
    for idx, doc in enumerate(docs):
        for col, mode in enumerate(('light','dark')):
            g = ET.SubElement(svg,'g',transform=f'translate({col*480} {idx*260})',
                              style='font-family:system-ui,sans-serif')
            colors = {k:doc['palette'][v] for k,v in doc['themes'][mode].items()}
            def box(x,y,w,h,key,r=0):
                ET.SubElement(g,'rect',x=str(x),y=str(y),width=str(w),height=str(h),
                              rx=str(r),fill=colors[key])
            def label(x,y,value,key='text',size=14):
                ET.SubElement(g,'text',x=str(x),y=str(y),fill=colors[key],
                              style=f'font-size:{size}px').text = value
            box(0,0,480,260,'background')
            label(24,36,doc['direction'].title()+' / '+mode, size=22)
            box(24,54,432,80,'surface',12)
            label(42,87,'Project overview',size=18)
            label(42,112,'Updated today','muted')
            box(308,72,128,44,'primary',9)
            label(330,99,'View details','on-primary')
            for i,key in enumerate(('primary','secondary','accent','surface','text')):
                x = 24+i*88
                box(x,152,80,40,key,6)
                label(x,214,key,size=13)
                label(x,235,colors[key],'muted',13)
    return ET.tostring(svg,encoding='unicode')


def read(path):
    doc = json.loads(Path(path).read_text(encoding='utf8'))
    list(checks(doc))
    for key in [*doc['palette'], *doc['themes']['light'], *doc['themes']['dark']]:
        if not re.fullmatch('[a-z][a-z0-9-]*',key):
            raise ValueError('Unsafe token name')
    if set(doc['themes']) != {'light','dark'} or set(doc['themes']['light']) != set(doc['themes']['dark']):
        raise ValueError('Themes must have matching roles')
    return doc


def main(command):
    parser = argparse.ArgumentParser(description=command)
    if command == 'generate-palette':
        parser.add_argument('seed')
        parser.add_argument('--direction', choices=['familiar','distinctive','experimental'],
                            default='distinctive')
        args = parser.parse_args()
        result = generate(args.seed,args.direction)
    elif command == 'extract-palette':
        parser.add_argument('image')
        parser.add_argument('--count',type=int,choices=range(1,33),default=6)
        args = parser.parse_args()
        result = extract(args.image,args.count)
    elif command == 'simulate-cvd':
        parser.add_argument('colors',nargs='+')
        result = {c:{m:simulate(c,m) for m in MATRICES} for c in parser.parse_args().colors}
    elif command == 'preview-palette':
        parser.add_argument('files',nargs='+')
        print(preview([read(path) for path in parser.parse_args().files]))
        return
    elif command == 'validate-contrast':
        parser.add_argument('source',help='token JSON or foreground hex')
        parser.add_argument('background',nargs='?')
        parser.add_argument('--aaa',action='store_true')
        parser.add_argument('--kind',choices=['body','large','ui'],default='body')
        args = parser.parse_args()
        if args.background:
            target = {'body':7 if args.aaa else 4.5,'large':4.5 if args.aaa else 3,'ui':3}[args.kind]
            ratio = contrast(args.source,args.background)
            result = [dict(ratio=ratio,minimum=target,passed=ratio>=target)]
        else:
            result = list(checks(read(args.source),args.aaa))
        print(json.dumps(result,indent=2))
        return int(any(not row['passed'] for row in result))
    elif command == 'validate-palette':
        parser.add_argument('file')
        result = audit(read(parser.parse_args().file))
        print(json.dumps(result,indent=2))
        return int(bool(result['failures']))
    else:
        parser.add_argument('file')
        parser.add_argument('--format',choices=['json','css','tailwind'],default='css')
        args = parser.parse_args()
        result = read(args.file)
        if args.format != 'json':
            print(css(result))
            if args.format=='tailwind':
                print('@theme inline {')
                for key in result['themes']['light']:
                    print(f'  --color-{key}: var(--{key});')
                print('}')
            return
    print(json.dumps(result,indent=2))


def run(command):
    try:
        raise SystemExit(main(command))
    except (ValueError, KeyError, AttributeError, TypeError, OSError) as error:
        raise SystemExit(f'{command}: {error}') from None
