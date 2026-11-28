#!/usr/bin/env python3
"""Builds data/publications.json from the faculty CV site's embedded data plus verified enrichments.

Sources
  * CV site pubdata (Rishabh-bgp/Rishabh-bgp.github.io, index.html #pubdata): the 58 entries
  * Profile README publications.csv: the "as published" author strings (Er. kept only there)
  * OpenAlex (ORCID 0009-0004-7595-9440) retrieved 2026-11-28: DOIs and citation counts
"""
import csv, difflib, json, re, sys
CV = sys.argv[1]; CSV = sys.argv[2]; OUT = sys.argv[3]

def norm(s): return re.sub(r'[^a-z0-9]+', ' ', s.lower()).strip()

html = open(CV + '/index.html', encoding='utf-8').read()
cv = json.loads(re.search(r'id="pubdata">(.*?)</script>', html, re.S).group(1))
rows = list(csv.DictReader(open(CSV, encoding='utf-8-sig')))

# repository mapping (verified against each repository description)
R = 'https://github.com/Rishabh-bgp/'
D = 'https://rishabh-bgp.github.io/'
code = {
 0: 'brain-tumor-mri-classification', 1: 'beed-ml-study', 3: 'responsible-ai-uci-adult',
 9: 'Chronic-Kidney-Disease-Stage-Identification-in-HIV-Infected-Patients-Using-Supervised-ML',
 13: 'cnn-bilstm-attention-synthetic-scada', 14: 'cnn-bilstm-attention-real-scada',
 15: 'cnn-bilstm-attention-benchmarking-indian-scada', 16: 'geoai-hybrid-ga-pso-anfis-wind-forecasting',
 17: 'xai-shap-lime-cnn-bilstm-attention-wind', 18: 'wind-forecasting-mathematical-formulations-validation',
 19: 'arima-sarima-wind-speed-chennai', 25: 'wuweidl-daoist-gated-wind-forecasting',
 26: 'hybrid-vqc-wind-speed-forecasting', 28: 'cbma-tn-vqc-wind-green-hydrogen',
 30: 'hcq-lstm-clqgwo-wind-forecasting', 31: 'hcq-lstm-clqgwo-wind-forecasting',
 34: 'iot-n8n-wind-turbine-predictive-maintenance', 35: 'multi-agent-turbine-fleet-chief-of-staff',
 36: 'rso-net-wind-grid-stabilization',
}
demo = {0, 13, 14, 15, 16, 17, 18, 19, 25, 26, 28, 30, 31, 34, 35, 36}
# verified DOIs (OpenAlex/ORCID-linked records whose author list is Rishabh Aryan)
doi_extra = {
 4: '10.1109/icaira72375.2026.11768523', 33: '10.58532/nbennuraitc8',
 32: '10.58532/nbennuraitc9', 39: '10.70903/jmliaih.2026.1209',
}
zenodo_copy = {11: '10.5281/zenodo.20657198', 20: '10.5281/zenodo.20474712'}
# items found in OpenAlex (citation count recorded there; every one is currently 0)
openalex = {0, 1, 2, 3, 4, 11, 20, 32, 33, 37, 38, 39}
# application dates supplied by the applicant
filed = {41: '2026-11-20', 42: '2026-11-04'}

TYPE = {'article': 'journal', 'inproceedings': 'conference', 'incollection': 'chapter', 'book': 'book'}
out = []
for i, p in enumerate(cv):
    e = {'id': 'p%02d' % (i + 1), 'title': p['title'], 'authors': p['authors'], 'venue': p['venue'],
         'year': p['year'], 'lead': bool(p['lead']), 'topics': p['topics']}
    if p['cat'] == 'preprint':
        e['type'] = 'preprint'; e['server'] = p['kind']
    elif p['cat'] == 'patent':
        e['type'] = 'copyright' if 'Copyright' in p['venue'] else 'patent'
    else:
        e['type'] = TYPE[p['bibtype']]
    doi = p.get('doi') or doi_extra.get(i)
    links = []
    if doi:
        e['doi'] = doi
        url = 'https://doi.org/' + doi
        if p['kind'] == 'ssrn':
            links.append({'label': 'SSRN', 'url': 'https://ssrn.com/abstract=' + doi.split('.')[-1]})
        elif p['kind'] == 'zenodo':
            rec = 'https://zenodo.org/records/23959426' if doi.endswith('23959426') else 'https://doi.org/' + doi
            links.append({'label': 'Zenodo', 'url': rec})
        e['venue_url'] = url
    if i in zenodo_copy:
        links.append({'label': 'Zenodo copy', 'url': 'https://doi.org/' + zenodo_copy[i]})
    if i in code:
        links.append({'label': 'Code', 'url': R + code[i]})
    if i in demo:
        links.append({'label': 'Demo', 'url': D + code[i] + '/'})
    if links: e['links'] = links
    if p['cat'] == 'patent':
        v = p['venue']
        if i in filed:
            e['venue'] = 'Design application ' + v.split(' ')[1] + ' (India)'
            e['filed'] = filed[i]
        elif v.startswith('Patent'):
            e['venue'] = v.replace(' (IN)', ' (India)')
        else:
            e['venue'] = v.replace('Government of India (Copyright Office), ', 'Copyright Office, Government of India · ')
    # as-published author string (Er. kept only inside the citation)
    best, br = None, 0
    for r in rows:
        s = difflib.SequenceMatcher(None, norm(p['title']), norm(r['Title'])).ratio()
        if s > br: best, br = r, s
    if best and br > .93:
        m = re.search(r'(ARYAN,\s*)?(ER\.\s*)?RISHABH(\s+ARYAN)?', best['Authors'], re.I)
        if m and re.search(r'\bER\.', m.group(0), re.I):
            e['published_as'] = ' '.join(w.capitalize() if w.lower() != 'er.' else 'Er.' for w in m.group(0).split())
    if i in openalex:
        e['cited_by'] = 0
    out.append(e)

data = {
  'generated': '2026-11-28',
  'citations_source': 'OpenAlex (ORCID 0009-0004-7595-9440), retrieved 2026-11-28. Only items indexed there carry a count; all other entries show a dash.',
  'publications': out,
}
json.dump(data, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
from collections import Counter
print(len(out), Counter(e['type'] for e in out), sum(e['lead'] for e in out))
print('published_as:', sum('published_as' in e for e in out))
