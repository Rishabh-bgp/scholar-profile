# Rishabh Aryan · Scholar Profile

**Live site:** https://rishabh-bgp.github.io/scholar-profile/
**Homepage:** https://rishabh-bgp.github.io/

A static, searchable publication profile for Rishabh Aryan, AI/ML researcher (M.Tech in Artificial Intelligence and Data Science, IIIT Bhagalpur). It is an independent page inspired by the clean layout of academic profile pages: a profile card on the left, a sortable publication table in the middle, and a Research highlights panel, a per-year chart and co-authors on the right.

> Independent publication profile; not affiliated with Google.

## What is listed

58 research outputs, 47 of them as first or sole author:

| Type | Count |
|---|---|
| Journal articles | 39 |
| Conference papers | 3 |
| Book chapters | 5 |
| Books | 1 |
| Preprints (2 Elsevier SSRN, 2 Zenodo) | 4 |
| Patents and design applications (India) | 5 |
| Copyright registration (India) | 1 |

The list matches the [academic CV](https://rishabh-bgp.github.io/) and the [profile README](https://github.com/Rishabh-bgp/Rishabh-bgp#publications).

## Features

- A Research highlights panel with count-up totals, theme chips and a short research statement drawn from this list.
- Search across title, authors, venue and year.
- Filters for year, type and first or sole author work. Sorting by year or title.
- Preprints are split into Elsevier SSRN and Zenodo. Patents, design applications and the copyright registration have their own sections.
- BibTeX export for a single entry or for everything currently shown.
- Links to the DOI, preprint server, source code and live demo where they exist.
- Light and dark themes (follows the system setting), responsive layout, keyboard-friendly controls.
- No tracking, no external requests, no build step.

## Research highlights

The sidebar panel counts only what is in this list:

- 58 research outputs, 47 as first or sole author (81%), from 2022 to 2026
- 39 journal articles, 3 conference papers (including IEEE ICAIRA 2026), 5 book chapters and 1 book
- 4 preprints (2 Elsevier SSRN and 2 Zenodo)
- 5 Indian patents and design applications, and 1 copyright registration
- 58 distinct co-authors and 34 journals, conferences and publishers
- Theme chips for wind speed forecasting and grid integration, deep learning / CNN–BiLSTM–attention, quantum-hybrid machine learning (simulator-based), explainable AI, and biomedical AI / MRI

The numbers animate when the panel comes into view. No citation counts, rankings or impact claims are shown.

## Data

Everything lives in [`data/publications.json`](data/publications.json). Each entry has `title`, `authors`, `venue`, `year`, `type`, `lead` (first or sole author), optional `doi`, `venue_url`, `links` and `published_as`.

Names are written as "Rishabh Aryan". Where the publisher printed the title "Er." with the name, the original form is kept in the `published_as` field and shown only in the entry details.

To rebuild the data and the structured-data block after editing the source lists:

```bash
python3 scripts/build_data.py <path-to-cv-site-repo> <path-to-publications.csv> data/publications.json
python3 scripts/build_html.py
```

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000/
```

## Project layout

```
index.html            page shell with SEO metadata and JSON-LD (ProfilePage, Person, ScholarlyArticle)
css/style.css         styles
js/app.js             search, filters, sorting, charts, BibTeX export
data/publications.json  the single data file
assets/               headshot, favicon, social preview image
scripts/              data and HTML build helpers
```

## Notes

- Quantum experiments described in the listed work were run on a simulator.
- Patent and design application numbers are shown as on the academic CV.
- Hosted with GitHub Pages from the `main` branch.

## License

Code is MIT licensed (see `LICENSE`). The papers themselves remain under their publishers' terms.
