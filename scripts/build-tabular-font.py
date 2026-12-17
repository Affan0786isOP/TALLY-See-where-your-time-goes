"""Build the approved Tally DM Sans variant from the locked Fontsource file."""
from hashlib import sha256
from pathlib import Path

from fontTools.otlLib.builder import buildLookup, buildSingleSubstSubtable
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables import otTables as ot

root = Path(__file__).resolve().parents[1]
source = root / "node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2"
assert sha256(source.read_bytes()).hexdigest() == "9fea608a947e67020c33cad9a6fe3d60c54119dfb8cff87768a8117a15ed7543"
font = TTFont(source, recalcTimestamp=False, recalcBBoxes=False)
# Force decoding against the original glyph order before adding composites.
font.ensureDecompiled()
substitutions = {}
for char in "0123456789":
    base = font.getBestCmap()[ord(char)]
    alternate = base + ".tnum"
    substitutions[base] = alternate
    advance, bearing = font["hmtx"][base]
    offset = round((700 - advance) / 2)
    pen = TTGlyphPen(font["glyf"])
    pen.addComponent(base, (1, 0, 0, 1, offset, 0))
    font["glyf"][alternate] = pen.glyph()
    # Recalculate only new bounds. Rounding existing composites shifts punctuation.
    font["glyf"][alternate].recalcBounds(font["glyf"])
    font["hmtx"][alternate] = (700, bearing + offset)
    font["gvar"].variations[alternate] = []

font.setGlyphOrder(font["glyf"].glyphOrder)
# TrueType gvar phantom points already encode the original variable advances.
# Omit the redundant HVAR map so new digits never inherit the last entry.
del font["HVAR"]
gsub = font["GSUB"].table
lookup = buildLookup([buildSingleSubstSubtable(substitutions)])
feature = ot.FeatureRecord()
feature.FeatureTag = "tnum"
feature.Feature = ot.Feature()
feature.Feature.FeatureParams = None
feature.Feature.LookupListIndex = [len(gsub.LookupList.Lookup)]
feature.Feature.LookupCount = 1
gsub.LookupList.Lookup.append(lookup)
gsub.LookupList.LookupCount += 1
index = len(gsub.FeatureList.FeatureRecord)
gsub.FeatureList.FeatureRecord.append(feature)
gsub.FeatureList.FeatureCount += 1
for record in gsub.ScriptList.ScriptRecord:
    script = record.Script
    for language in [script.DefaultLangSys] + [x.LangSys for x in script.LangSysRecord]:
        if language:
            language.FeatureIndex.append(index)
            language.FeatureCount += 1

for name in font["name"].names:
    if name.nameID in (1, 3, 4, 6, 16, 25):
        name.string = name.toUnicode().replace("DM Sans", "Tally DM Sans").replace("DMSans", "TallyDMSans")
font.save(root / "public/fonts" / source.name)
