from lxml import etree
from pathlib import Path
from collections import OrderedDict
import json, re, zipfile, hashlib, os

SRC = Path('/mnt/data/nt_macula_work/src/macula-greek-main/Nestle1904/lowfat')
OUT = Path('/mnt/data/nt_macula_work/output/data/macula/greek/nestle1904')
OUT.mkdir(parents=True, exist_ok=True)
XML_NS = '{http://www.w3.org/XML/1998/namespace}'
EXCLUDE = {'gloss','english','mandarin','chinesegloss','englishgloss'}

def attrs_of(el):
    d = OrderedDict()
    for k,v in el.attrib.items():
        key = 'id' if k == XML_NS+'id' else k.split('}')[-1]
        if key.lower() in EXCLUDE:
            continue
        d[key] = v
    return dict(d)

def word_obj(w):
    return {'type':'word','text': ''.join(w.itertext()), 'attributes': attrs_of(w)}

def prune(node, verse_ref):
    if node.tag == 'w':
        ref = node.get('ref','').split('!')[0]
        return word_obj(node) if ref == verse_ref else None
    if node.tag == 'wg':
        children=[]
        for child in node:
            item=prune(child, verse_ref)
            if item is not None: children.append(item)
        if not children: return None
        return {'type':'group','attributes':attrs_of(node),'children':children}
    return None

def book_code(path):
    # The source XML root id is the authoritative code.
    return etree.parse(str(path)).getroot().get('id')

manifest={'schemaVersion':'1.0','source':'MACULA','edition':'Nestle1904','language':'grc',
          'license':'CC BY 4.0','attribution':'MACULA Greek Linguistic Datasets, available at https://github.com/Clear-Bible/macula-greek/',
          'books':[],'totals':{'books':0,'verses':0,'words':0,'syntaxGroups':0}}
errors=[]
for path in sorted(SRC.glob('*.xml')):
    if path.name in {'commonformat.xml','nestle1904lowfat.xml'}: continue
    parser=etree.XMLParser(resolve_entities=False, no_network=True, huge_tree=True)
    root=etree.parse(str(path), parser).getroot()
    code=root.get('id')
    verses=OrderedDict()
    sentence_count=0
    for sentence in root.findall('sentence'):
        sentence_count += 1
        refs=[]
        for w in sentence.findall('.//w'):
            r=w.get('ref','').split('!')[0]
            if r and r not in refs: refs.append(r)
        for ref in refs:
            bucket=verses.setdefault(ref, {'reference':ref,'book':code,'edition':'Nestle1904','language':'grc','wordCount':0,'words':[],'syntax':[]})
            for w in sentence.findall('.//w'):
                if w.get('ref','').split('!')[0] == ref:
                    bucket['words'].append(word_obj(w))
            for wg in sentence.findall('./wg'):
                subtree=prune(wg, ref)
                if subtree is not None: bucket['syntax'].append(subtree)
    # Sort verses by canonical chapter and verse number, not lexical strings.
    def refkey(item):
        m=re.search(r' (\d+):(\d+)$', item[0])
        return (int(m.group(1)),int(m.group(2))) if m else (9999,9999)
    ordered=sorted(verses.items(), key=refkey)
    for ref,v in ordered:
        v['wordCount']=len(v['words'])
        if not v['words']: errors.append(f'{code} {ref}: no words')
        # Ensure every syntax leaf belongs to the same verse.
        def leaves(n):
            if n['type']=='word': return [n]
            return sum((leaves(x) for x in n['children']), [])
        for group in v['syntax']:
            for leaf in leaves(group):
                if leaf['attributes'].get('ref','').split('!')[0] != ref:
                    errors.append(f'{code} {ref}: cross-verse syntax leaf')
    payload={'schemaVersion':'1.0','source':'MACULA','book':code,'edition':'Nestle1904','language':'grc','verses':[v for _,v in ordered]}
    dest=OUT/f'{code.lower()}.json'
    dest.write_text(json.dumps(payload,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    bookmeta={'book':code,'file':dest.name,'verses':len(ordered),'words':sum(v['wordCount'] for _,v in ordered),'sourceSentences':sentence_count,'bytes':dest.stat().st_size}
    manifest['books'].append(bookmeta)
    manifest['totals']['books']+=1
    manifest['totals']['verses']+=bookmeta['verses']
    manifest['totals']['words']+=bookmeta['words']
    manifest['totals']['syntaxGroups']+=sum(len(v['syntax']) for _,v in ordered)
    print(code, bookmeta)

(OUT/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
readme='''# MACULA — Nuevo Testamento griego (Nestle 1904)\n\nEste paquete contiene la conversión de los 27 archivos XML `Nestle1904/lowfat` de MACULA a JSON por libro. Conserva las palabras griegas, referencias, identificadores, lemas, números Strong, morfología, atributos sintácticos y árboles `wg` segmentados por versículo.\n\nSe excluyeron deliberadamente los campos de glosa/traducción (`gloss`, `English`, `Chinese` y equivalentes) para no duplicar los recursos léxicos en español de la aplicación. Los códigos de dominio semántico y Louw–Nida (`domain`, `ln`) se conservan como identificadores de origen, no como definiciones traducidas.\n\n## Estructura\n\n`data/macula/greek/nestle1904/{book}.json` — un archivo por libro. `manifest.json` contiene el inventario y los conteos.\n\n## Licencia y atribución\n\nMACULA Greek Linguistic Datasets © Biblica, Inc. y colaboradores, licencia CC BY 4.0. Atribución requerida: **“MACULA Greek Linguistic Datasets, available at https://github.com/Clear-Bible/macula-greek/”**. Esta atribución no implica respaldo de los titulares. Revise también los avisos/licencias de las fuentes incorporadas que se describen en el `LICENSE.md` original de MACULA.\n\nFuente original: https://github.com/Clear-Bible/macula-greek/\n'''
base=Path('/mnt/data/nt_macula_work/output')
(base/'MACULA-NT-README.md').write_text(readme,encoding='utf-8')
# Include the upstream license notice as supplied.
(base/'MACULA-LICENSE-ORIGINAL.md').write_text(Path('/mnt/data/nt_macula_work/src/macula-greek-main/LICENSE.md').read_text(encoding='utf-8'),encoding='utf-8')
if errors:
    raise SystemExit('VALIDATION ERRORS: '+ '; '.join(errors[:20]))
if manifest['totals']['books'] != 27:
    raise SystemExit(f"Expected 27 books, got {manifest['totals']['books']}")
print('TOTALS',manifest['totals'])
