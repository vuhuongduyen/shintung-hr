import json
from pathlib import Path
root=Path(__file__).resolve().parent.parent
pairs={}
for line in (root/'public/locales/zh-Hant.tsv').read_text().splitlines():
    separator='|||' if '|||' in line else '\t'
    if separator in line:
        key,value=line.split(separator,1)
        pairs[key]=value
# Goals use this canonical bilingual source; all new labels must reach the DOM translator.
for vi,zh in json.loads((root/'public/goals-i18n.json').read_text()).values():
    pairs[vi]=zh
(root/'public/i18n-catalog.js').write_text('const CAR_ZH_HANT='+json.dumps(pairs,ensure_ascii=False)+';\n')
print(f'{len(pairs)} Traditional Chinese translations')
