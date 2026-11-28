#!/usr/bin/env python3
"""Injects schema.org JSON-LD (ProfilePage, Person, ScholarlyArticle entries) into index.html."""
import json, re
root = __import__('os').path.dirname(__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
d = json.load(open(root + '/data/publications.json', encoding='utf-8'))['publications']
BASE = 'https://rishabh-bgp.github.io/scholar-profile/'
person = {
  '@type': 'Person', '@id': BASE + '#person', 'name': 'Rishabh Aryan',
  'url': 'https://rishabh-bgp.github.io/', 'image': BASE + 'assets/headshot.jpg',
  'jobTitle': 'AI/ML Researcher and R&D Engineer',
  'affiliation': {'@type': 'CollegeOrUniversity', 'name': 'Indian Institute of Information Technology, Bhagalpur',
                  'department': {'@type': 'Organization', 'name': 'Department of Computer Science and Engineering'}},
  'identifier': {'@type': 'PropertyValue', 'propertyID': 'ORCID', 'value': '0009-0004-7595-9440'},
  'sameAs': ['https://orcid.org/0009-0004-7595-9440', 'https://github.com/Rishabh-bgp',
             'https://www.linkedin.com/in/rishabh-aryan-52bb07287', 'https://rishabh-bgp.github.io/'],
  'knowsAbout': ['Machine Learning', 'Deep Learning', 'Wind Speed Forecasting', 'Explainable AI', 'Responsible AI',
                 'Biomedical Machine Learning', 'Natural Language Processing', 'Soft Computing', 'Genetic Algorithms',
                 'Quantum Machine Learning', 'User Experience Design'],
}
def work(p):
    t = 'Book' if p['type'] == 'book' else ('ScholarlyArticle' if p['type'] in ('journal', 'conference', 'preprint') else
        'Chapter' if p['type'] == 'chapter' else 'CreativeWork')
    w = {'@type': t, 'name': p['title'], 'datePublished': str(p['year']),
         'author': [{'@type': 'Person', 'name': a} for a in p['authors']],
         'isPartOf': {'@type': 'Periodical' if p['type'] == 'journal' else 'CreativeWork', 'name': p['venue']}}
    if p.get('doi'):
        w['sameAs'] = 'https://doi.org/' + p['doi']; w['identifier'] = 'https://doi.org/' + p['doi']
    return w
graph = {'@context': 'https://schema.org', '@graph': [
  {'@type': 'ProfilePage', 'name': 'Rishabh Aryan · Scholar Profile', 'url': BASE, 'mainEntity': {'@id': BASE + '#person'}, 'dateModified': '2026-11-28'},
  person,
  {'@type': 'ItemList', 'name': 'Publications of Rishabh Aryan', 'numberOfItems': len(d),
   'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'item': work(p)} for i, p in enumerate(d)]}]}
block = '<script type="application/ld+json">' + json.dumps(graph, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + '</script>'
h = open(root + '/index.html', encoding='utf-8').read()
h = re.sub(r'<!--JSONLD-START-->.*?<!--JSONLD-END-->', lambda m: '<!--JSONLD-START-->\n' + block + '\n<!--JSONLD-END-->', h, flags=re.S)
open(root + '/index.html', 'w', encoding='utf-8').write(h)
print('JSON-LD items:', len(d))
