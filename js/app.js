(function () {
  'use strict';
  var SELF = 'Rishabh Aryan';
  var INTERESTS = ['Machine Learning', 'Deep Learning', 'Wind Speed Forecasting', 'Explainable AI', 'Responsible AI', 'Biomedical Machine Learning', 'Natural Language Processing', 'Soft Computing', 'Genetic Algorithms', 'Quantum Machine Learning', 'User Experience Design'];
  var TYPES = [
    ['journal', 'Journal articles'], ['conference', 'Conference papers'], ['chapter', 'Book chapters'], ['book', 'Books'],
    ['preprint', 'Preprints'], ['patent', 'Patents and designs'], ['copyright', 'Copyright']
  ];
  var TYPE_NAME = { journal: 'Journal article', conference: 'Conference paper', chapter: 'Book chapter', book: 'Book', preprint: 'Preprint', patent: 'Patent or design application', copyright: 'Copyright registration' };
  var SECTIONS = [
    { id: 'papers', title: 'Papers, chapters and books', types: ['journal', 'conference', 'chapter', 'book'] },
    { id: 'preprints', title: 'Preprints', types: ['preprint'], groups: [['ssrn', 'Elsevier SSRN'], ['zenodo', 'Zenodo']] },
    { id: 'patents', title: 'Patents and design applications', types: ['patent'] },
    { id: 'copyright', title: 'Copyright', types: ['copyright'] }
  ];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  var $ = function (s) { return document.querySelector(s); };
  var THEME_RE = {
    wind: /wind/i,
    BiLSTM: /cnn|bilstm|attention/i,
    quantum: /quantum/i,
    explainable: /explainab|interpretab|shap|lime/i,
    biomed: /mri|eeg|dermat|dental|kidney|tumour|tumor|autism|chest|hiv|biochip/i
  };
  var DATA = null, PUBS = [], S = { q: '', year: 'all', type: 'all', lead: false, sort: 'year-desc', theme: '' }, openIds = {}, coAll = false, lastBib = '';

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function toast(m) { var t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(function () { t.classList.remove('on'); }, 1800); }
  function copy(text, msg) {
    function done() { toast(msg || 'Copied'); }
    if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(text).then(done, fallback); } else { fallback(); }
    function fallback() { var t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) { toast('Copy failed'); } t.remove(); }
  }
  function download(name, text) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 500);
  }

  /* ---------- BibTeX ---------- */
  function bibEsc(s) { return String(s).replace(/\\/g, '\\textbackslash{}').replace(/([&%$#_])/g, '\\$1'); }
  function bibKey(p) {
    var w = norm(p.title).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(function (x) { return x.length > 3 && ['towards', 'using', 'with', 'from', 'through', 'integrating'].indexOf(x) < 0; })[0] || 'work';
    return 'aryan' + p.year + w + p.id.slice(1);
  }
  function bibtex(p) {
    var f = [], t = 'misc';
    f.push(['author', p.authors.map(bibEsc).join(' and ')]);
    f.push(['title', '{' + bibEsc(p.title) + '}']);
    if (p.type === 'journal') { t = 'article'; f.push(['journal', bibEsc(p.venue)]); }
    else if (p.type === 'conference') { t = 'inproceedings'; f.push(['booktitle', bibEsc(p.venue)]); }
    else if (p.type === 'chapter') { t = 'incollection'; f.push(['booktitle', bibEsc(p.venue)]); }
    else if (p.type === 'book') { t = 'book'; f.push(['publisher', bibEsc(p.venue)]); }
    else if (p.type === 'preprint') { f.push(['howpublished', bibEsc(p.venue) + ' (preprint)']); }
    else if (p.type === 'patent') { f.push(['howpublished', bibEsc(p.venue)]); f.push(['note', p.filed ? 'Design application filed ' + fmtDate(p.filed) : 'Patent record, India']); }
    else { f.push(['howpublished', bibEsc(p.venue)]); f.push(['note', 'Copyright registration, India']); }
    f.push(['year', p.year]);
    if (p.doi) { f.push(['doi', p.doi]); f.push(['url', 'https://doi.org/' + p.doi]); }
    var w = f.map(function (kv) { return '  ' + kv[0] + ' = {' + kv[1] + '}'; });
    return '@' + t + '{' + bibKey(p) + ',\n' + w.join(',\n') + '\n}';
  }
  function fmtDate(iso) { var d = iso.split('-'); return +d[2] + ' ' + MONTHS[+d[1] - 1] + ' ' + d[0]; }
  function showBib(list, title) {
    lastBib = list.map(bibtex).join('\n\n') + '\n';
    $('#dlgTitle').textContent = title;
    $('#dlgText').value = lastBib;
    var d = $('#dlg');
    if (d.showModal) { d.showModal(); } else { d.setAttribute('open', ''); }
  }

  /* ---------- filtering ---------- */
  function haystack(p) { return p._h || (p._h = norm([p.title, p.authors.join(' '), p.venue, p.year, TYPE_NAME[p.type], (p.topics || []).join(' ')].join(' '))); }
  function matches(p, skip) {
    if (skip !== 'type' && S.type !== 'all' && p.type !== S.type) return false;
    if (skip !== 'year' && S.year !== 'all' && String(p.year) !== S.year) return false;
    if (S.lead && !p.lead) return false;
    if (S.theme && THEME_RE[S.theme] && !THEME_RE[S.theme].test(p.title)) return false;
    if (S.q) { var h = haystack(p); var ws = norm(S.q).split(/\s+/).filter(Boolean); for (var i = 0; i < ws.length; i++) { if (h.indexOf(ws[i]) < 0) return false; } }
    return true;
  }
  function sorter() {
    var s = S.sort;
    return function (a, b) {
      var r = 0;
      if (s === 'year-desc') r = b.year - a.year;
      else if (s === 'year-asc') r = a.year - b.year;
      else if (s === 'title-asc') r = a.title.localeCompare(b.title);
      else if (s === 'title-desc') r = b.title.localeCompare(a.title);
      return r || a._i - b._i;
    };
  }
  function hl(text) {
    var t = esc(text);
    if (!S.q) return t;
    norm(S.q).split(/\s+/).filter(function (w) { return w.length > 1; }).forEach(function (w) {
      var re = new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
      t = t.replace(/(<[^>]*>)|([^<]+)/g, function (m, tag, txt) { return tag ? tag : txt.replace(re, '<mark>$1</mark>'); });
    });
    return t;
  }

  /* ---------- rendering ---------- */
  function authorsHtml(p) {
    return p.authors.map(function (a) { var h = hl(a); return a === SELF ? '<b>' + h + '</b>' : h; }).join(', ');
  }
  function row(p) {
    var open = !!openIds[p.id];
    var venue = p.venue_url ? '<a href="' + esc(p.venue_url) + '" target="_blank" rel="noopener">' + hl(p.venue) + '</a>' : hl(p.venue);
    var acts = [];
    (p.links || []).forEach(function (l) { acts.push('<a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + '</a>'); });
    if (p.doi) acts.unshift('<a href="https://doi.org/' + esc(p.doi) + '" target="_blank" rel="noopener">DOI</a>');
    acts.push('<button type="button" data-bib="' + p.id + '">BibTeX</button>');
    var det = '';
    if (open) {
      det = '<dl class="det">' +
        '<div><dt>Type: </dt><dd>' + esc(TYPE_NAME[p.type]) + '</dd></div>' +
        (p.filed ? '<div><dt>Filed: </dt><dd>' + esc(fmtDate(p.filed)) + '</dd></div>' : '') +
        (p.doi ? '<div><dt>DOI: </dt><dd>' + esc(p.doi) + '</dd></div>' : '') +
        (p.published_as ? '<div><dt>Published as: </dt><dd>' + esc(p.published_as) + '</dd></div>' : '') +
        '</dl>';
    }
    return '<tr class="' + (p.lead ? 'lead' : '') + '"><td>' +
      '<button type="button" class="ttl" data-tg="' + p.id + '" aria-expanded="' + open + '">' + hl(p.title) + '</button>' +
      (p.lead ? '<span class="badge" title="First or sole author">Lead</span>' : '') +
      '<div class="au">' + authorsHtml(p) + '</div>' +
      '<div class="vn">' + venue + '</div>' +
      '<div class="act">' + acts.join('') + '</div>' + det +
      '</td><td class="c" data-l="Year">' + p.year + '</td></tr>';
  }
  function table(list) {
    return '<table class="pubs"><thead><tr><th scope="col">Title / Authors / Venue</th><th scope="col" class="c">Year</th></tr></thead><tbody>' + list.map(row).join('') + '</tbody></table>';
  }
  function render() {
    var cmp = sorter(), shown = PUBS.filter(function (p) { return matches(p); });
    var html = '';
    SECTIONS.forEach(function (sec) {
      var list = shown.filter(function (p) { return sec.types.indexOf(p.type) > -1; }).sort(cmp);
      if (!list.length) return;
      html += '<section class="card sec" id="sec-' + sec.id + '"><h2>' + esc(sec.title) + ' <span class="n">' + list.length + '</span></h2>';
      if (sec.groups) {
        sec.groups.forEach(function (g) {
          var gl = list.filter(function (p) { return p.server === g[0]; });
          if (gl.length) html += '<h3>' + esc(g[1]) + ' (' + gl.length + ')</h3>' + table(gl);
        });
      } else { html += table(list); }
      html += '</section>';
    });
    if (!shown.length) html = '<div class="card empty">No entries match. Try a different word or press Reset.</div>';
    $('#sections').innerHTML = html;
    $('#count').textContent = shown.length + ' of ' + PUBS.length + ' entries';
    markThemes();
    // type chips with counts
    var base = PUBS.filter(function (p) { return matches(p, 'type'); });
    var th = '<button type="button" class="tchip" data-type="all" aria-pressed="' + (S.type === 'all') + '">All<span class="n">' + base.length + '</span></button>';
    TYPES.forEach(function (t) {
      var n = base.filter(function (p) { return p.type === t[0]; }).length;
      th += '<button type="button" class="tchip" data-type="' + t[0] + '" aria-pressed="' + (S.type === t[0]) + '">' + t[1] + '<span class="n">' + n + '</span></button>';
    });
    $('#types').innerHTML = th;
    chart();
    var qs = new URLSearchParams();
    if (S.q) qs.set('q', S.q); if (S.type !== 'all') qs.set('type', S.type); if (S.year !== 'all') qs.set('year', S.year);
    if (S.lead) qs.set('lead', '1'); if (S.sort !== 'year-desc') qs.set('sort', S.sort);
    var u = location.pathname + (qs.toString() ? '?' + qs.toString() : '');
    try { history.replaceState(null, '', u); } catch (e) { /* ignore */ }
  }
  function chart() {
    var years = {}; PUBS.forEach(function (p) { years[p.year] = 1; });
    var ys = Object.keys(years).sort(), max = 1, counts = {};
    ys.forEach(function (y) { counts[y] = PUBS.filter(function (p) { return String(p.year) === y && matches(p, 'year'); }).length; max = Math.max(max, counts[y]); });
    $('#chart').innerHTML = ys.map(function (y) {
      return '<button type="button" class="bar" data-year="' + y + '" aria-pressed="' + (S.year === y) + '" aria-label="' + y + ': ' + counts[y] + ' entries"><span class="v">' + counts[y] + '</span><i style="height:' + Math.round(counts[y] / max * 100) + '%"></i><span>' + y + '</span></button>';
    }).join('');
  }

  /* ---------- sidebar ---------- */
  function venueKey(v) {
    return String(v)
      .replace(/,?\s*vol\.?\s*\d.*/i, '')
      .replace(/,?\s*\d+\(\d+\).*$/, '')
      .replace(/,?\s*pp?\.\s*\d.*$/i, '')
      .replace(/,\s*\d{4}.*$/, '')
      .replace(/\s+/g, ' ')
      .replace(/^[ ,]+|[ ,]+$/g, '');
  }
  function countOf(pred) { return PUBS.filter(pred).length; }
  function markThemes() {
    document.querySelectorAll('.theme[data-theme]').forEach(function (b) {
      b.setAttribute('aria-pressed', S.theme === b.dataset.theme ? 'true' : 'false');
    });
  }
  function highlights() {
    var n = PUBS.length;
    var lead = countOf(function (p) { return p.lead; });
    var journals = countOf(function (p) { return p.type === 'journal'; });
    var conf = countOf(function (p) { return p.type === 'conference'; });
    var ieee = countOf(function (p) { return p.type === 'conference' && /IEEE/i.test(p.venue); });
    var chapters = countOf(function (p) { return p.type === 'chapter'; });
    var books = countOf(function (p) { return p.type === 'book'; });
    var pre = countOf(function (p) { return p.type === 'preprint'; });
    var ssrn = countOf(function (p) { return p.server === 'ssrn'; });
    var zenodo = countOf(function (p) { return p.server === 'zenodo'; });
    var patents = countOf(function (p) { return p.type === 'patent'; });
    var copyright = countOf(function (p) { return p.type === 'copyright'; });
    var years = PUBS.map(function (p) { return p.year; });
    var y0 = Math.min.apply(null, years), y1 = Math.max.apply(null, years);
    var co = {};
    PUBS.forEach(function (p) { p.authors.forEach(function (a) { if (a !== SELF) co[a] = 1; }); });
    var coN = Object.keys(co).length;
    var venues = {};
    PUBS.forEach(function (p) {
      if (p.type === 'patent' || p.type === 'copyright') return;
      venues[venueKey(p.venue)] = 1;
    });
    var venN = Object.keys(venues).length;
    var pct = Math.round(lead / n * 100);
    $('#hlTag').textContent = 'AI for wind energy and the grid, quantum-hybrid models on simulators, explainable systems and biomedical imaging \u2014 ' + n + ' research outputs, ' + lead + ' as first or sole author.';
    $('#hlHero').innerHTML =
      '<div class="hl-stat"><span class="n" data-count="' + n + '">0</span><span class="l">Research outputs</span></div>' +
      '<div class="hl-stat"><span class="n" data-count="' + lead + '">0</span><span class="l">First or sole author</span><span class="sub">' + pct + '% of the list</span></div>' +
      '<div class="hl-stat wide"><span class="n range">' + y0 + '\u2013' + y1 + '</span><span class="l">Years active</span></div>';
    $('#hlGrid').innerHTML = [
      [journals, 'Journal articles'],
      [conf, 'Conference papers' + (ieee ? ', including IEEE ICAIRA 2026' : '')],
      [chapters + books, 'Book chapters and books (' + chapters + ' + ' + books + ')'],
      [pre, 'Preprints \u00b7 ' + ssrn + ' Elsevier SSRN + ' + zenodo + ' Zenodo'],
      [patents, 'Patents and design applications'],
      [copyright, 'Copyright registration'],
      [coN, 'Distinct co-authors'],
      [venN, 'Journals, conferences and publishers']
    ].map(function (row) {
      return '<div class="hl-card"><span class="n" data-count="' + row[0] + '">0</span><span class="l">' + esc(row[1]) + '</span></div>';
    }).join('');
    function themeCount(key) {
      return countOf(function (p) { return THEME_RE[key] && THEME_RE[key].test(p.title); });
    }
    var themeRows = [
      ['wind', 'Wind speed forecasting and grid integration', themeCount('wind')],
      ['BiLSTM', 'Deep learning / CNN\u2013BiLSTM\u2013attention', themeCount('BiLSTM')],
      ['quantum', 'Quantum-hybrid ML (simulator-based)', themeCount('quantum')],
      ['explainable', 'Explainable AI', themeCount('explainable')],
      ['biomed', 'Biomedical AI / MRI', themeCount('biomed')]
    ];
    $('#hlThemes').innerHTML = themeRows.map(function (t) {
      return '<button type="button" class="theme" data-theme="' + esc(t[0]) + '" title="' + t[2] + ' listed works">' + esc(t[1]) + '<span class="n">' + t[2] + '</span></button>';
    }).join('');
    animateCounts();
  }
  var counted = false;
  function animateCounts() {
    var nodes = document.querySelectorAll('[data-count]');
    if (!nodes.length) return;
    function run() {
      if (counted) return;
      counted = true;
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      [].forEach.call(nodes, function (el) {
        var to = +el.getAttribute('data-count');
        if (reduce) { el.textContent = to; return; }
        var start = null, ms = 900 + Math.min(to, 60) * 6;
        function tick(now) {
          if (!start) start = now;
          var t = Math.min(1, (now - start) / ms);
          var e = 1 - Math.pow(1 - t, 3);
          el.textContent = Math.round(e * to);
          if (t < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
    }
    if (typeof IntersectionObserver === 'undefined') { run(); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { run(); io.disconnect(); } });
    }, { threshold: 0.25 });
    io.observe($('.hl') || nodes[0]);
  }
  function coauthors() {
    var m = {};
    PUBS.forEach(function (p) { p.authors.forEach(function (a) { if (a !== SELF) m[a] = (m[a] || 0) + 1; }); });
    var arr = Object.keys(m).map(function (k) { return [k, m[k]]; }).sort(function (a, b) { return b[1] - a[1] || a[0].localeCompare(b[0]); });
    var list = coAll ? arr : arr.slice(0, 12);
    $('#coauthors').innerHTML = list.map(function (a) { return '<li><button type="button" data-co="' + esc(a[0]) + '">' + esc(a[0]) + '</button><span class="n">' + a[1] + '</span></li>'; }).join('');
    var b = $('#coMore'); b.textContent = coAll ? 'Show fewer' : 'Show all ' + arr.length; b.hidden = arr.length <= 12;
  }

  /* ---------- events ---------- */
  function bind() {
    $('#q').addEventListener('input', function (e) { S.q = e.target.value.trim(); render(); });
    $('#year').addEventListener('change', function (e) { S.year = e.target.value; render(); });
    $('#sort').addEventListener('change', function (e) { S.sort = e.target.value; render(); });
    $('#lead').addEventListener('change', function (e) { S.lead = e.target.checked; render(); });
    $('#reset').addEventListener('click', function () { S = { q: '', year: 'all', type: 'all', lead: false, sort: 'year-desc', theme: '' }; sync(); render(); markThemes(); });
    $('#exportAll').addEventListener('click', function () {
      var l = PUBS.filter(function (p) { return matches(p); }).sort(sorter());
      if (!l.length) { toast('Nothing to export'); return; }
      showBib(l, 'BibTeX · ' + l.length + (l.length === PUBS.length ? ' entries (all)' : ' entries (current filter)'));
    });
    $('#dlgCopy').addEventListener('click', function () { copy(lastBib, 'BibTeX copied'); });
    $('#dlgDl').addEventListener('click', function () { download('rishabh-aryan-publications.bib', lastBib); });
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-tg],[data-bib],[data-type],[data-year],[data-co],[data-theme]');
      if (!t) return;
      if (t.dataset.tg) { openIds[t.dataset.tg] = !openIds[t.dataset.tg]; render(); var b = document.querySelector('[data-tg="' + t.dataset.tg + '"]'); if (b) b.focus(); }
      else if (t.dataset.bib) { var p = PUBS.filter(function (x) { return x.id === t.dataset.bib; })[0]; showBib([p], 'BibTeX · ' + p.id.toUpperCase()); }
      else if (t.dataset.type) { S.type = t.dataset.type; render(); }
      else if (t.dataset.year) { S.year = S.year === t.dataset.year ? 'all' : t.dataset.year; sync(); render(); }
      else if (t.dataset.co) { S.q = t.dataset.co; sync(); render(); $('#results').scrollIntoView({ behavior: 'smooth' }); }
      else if (t.dataset.theme) {
        S.theme = S.theme === t.dataset.theme ? '' : t.dataset.theme;
        markThemes(); render(); $('#results').scrollIntoView({ behavior: 'smooth' });
      }
    });
    $('#coMore').addEventListener('click', function () { coAll = !coAll; coauthors(); });
  }
  function sync() { $('#q').value = S.q; $('#year').value = S.year; $('#sort').value = S.sort; $('#lead').checked = S.lead; }

  function init(d) {
    DATA = d; PUBS = d.publications; PUBS.forEach(function (p, i) { p._i = i; });
    var years = {}; PUBS.forEach(function (p) { years[p.year] = 1; });
    $('#year').innerHTML = '<option value="all">All</option>' + Object.keys(years).sort().reverse().map(function (y) { return '<option>' + y + '</option>'; }).join('');
    $('#interests').innerHTML = INTERESTS.map(function (x) { return '<span class="chip">' + esc(x) + '</span>'; }).join('');
    var u = new URLSearchParams(location.search);
    S.q = u.get('q') || ''; S.type = u.get('type') || 'all'; S.year = u.get('year') || 'all'; S.lead = u.get('lead') === '1'; S.sort = u.get('sort') || 'year-desc';
    if (!TYPES.some(function (t) { return t[0] === S.type; })) S.type = 'all';
    if (!years[S.year]) S.year = 'all';
    if (['year-desc', 'year-asc', 'title-asc', 'title-desc'].indexOf(S.sort) < 0) S.sort = 'year-desc';
    sync(); bind(); highlights(); coauthors(); render();
  }
  fetch('data/publications.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(init).catch(function () {
    $('#sections').innerHTML = '<div class="card empty">Could not load data/publications.json. Open the <a href="https://github.com/Rishabh-bgp/scholar-profile">repository</a> instead.</div>';
  });
})();
