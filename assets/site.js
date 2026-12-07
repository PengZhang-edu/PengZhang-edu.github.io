/* Language toggle, publication rendering, nav highlight */
(function () {
  var root = document.documentElement;

  /* ---------- language ---------- */
  function getLang() {
    var q = new URLSearchParams(location.search).get('lang');
    if (q === 'zh' || q === 'en') return q;
    try { var saved = localStorage.getItem('lang'); if (saved) return saved; } catch (e) {}
    var first = (navigator.languages && navigator.languages[0]) || navigator.language || '';
    return /^zh/i.test(first) ? 'zh' : 'en';
  }
  function setLang(l) {
    root.lang = l;
    try { localStorage.setItem('lang', l); } catch (e) {}
    var t = document.querySelector('[data-title-' + l + ']');
    if (t) document.title = t.getAttribute('data-title-' + l);
    render();
  }
  root.lang = getLang();
  function markLang() {
    document.querySelectorAll('[data-setlang]').forEach(function (b) {
      b.setAttribute('aria-checked', b.getAttribute('data-setlang') === root.lang);
    });
  }
  function menu(open) {
    var m = document.querySelector('.lang-menu'), b = document.querySelector('.lang-btn');
    if (!m) return;
    m.hidden = !open; b.setAttribute('aria-expanded', open);
  }
  document.addEventListener('click', function (e) {
    var opt = e.target.closest('[data-setlang]');
    if (opt) { setLang(opt.getAttribute('data-setlang')); markLang(); menu(false); return; }
    if (e.target.closest('.lang-btn')) { menu(document.querySelector('.lang-menu').hidden); return; }
    if (!e.target.closest('.lang-menu')) menu(false);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') menu(false); });
  markLang();

  /* ---------- publications ---------- */
  var PUBS = window.PUBS || [];
  var TYPE = { journal: ['Journal article', '期刊论文'], conference: ['Conference paper', '会议论文'], chapter: ['Book / chapter', '著作与章节'] };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function me(a) { return esc(a).replace(/Zhang, P\./g, '<b>Zhang, P.</b>'); }
  function link(p) { return p.doi ? 'https://doi.org/' + p.doi : (p.url || ''); }
  function apa(p) {
    var s = p.authors + ' (' + p.year + '). ' + p.title + '. ' + p.venue + (p.details ? ', ' + p.details : '') + '.';
    if (p.doi) s += ' https://doi.org/' + p.doi;
    return s;
  }
  function item(p) {
    var zh = root.lang === 'zh';
    var main = zh && p.title_zh ? p.title_zh : p.title;
    var alt = zh ? (p.title_zh ? p.title : '') : (p.title_zh || '');
    var href = link(p);
    var t = href ? '<a href="' + esc(href) + '" target="_blank" rel="noopener">' + esc(main) + '</a>' : esc(main);
    var tags = '';
    if (p.idx) tags += '<span class="tg idx">' + esc(p.idx) + '</span>';
    if (p.award) tags += '<span class="tg aw">' + esc(zh && p.award_zh ? p.award_zh : p.award) + '</span>';
    var venue = zh && p.venue_zh ? p.venue_zh : p.venue;
    var acts = '';
    if (p.doi) acts += '<a href="https://doi.org/' + esc(p.doi) + '" target="_blank" rel="noopener">DOI</a>';
    else if (p.url) acts += '<a href="' + esc(p.url) + '" target="_blank" rel="noopener">' + (zh ? '全文' : 'Full text') + '</a>';
    if (p.pdf) acts += '<a href="' + esc(p.pdf) + '" target="_blank" rel="noopener">PDF</a>';
    acts += '<button type="button" data-cite="' + p.id + '">' + (zh ? '引用' : 'Cite') + '</button>';
    return '<li class="pub th-' + p.theme + '" id="p-' + p.id + '">' +
      '<p class="t">' + t + '<span class="tags">' + tags + '</span></p>' +
      (alt ? '<p class="alt">' + esc(alt) + '</p>' : '') +
      '<div class="au">' + me(p.authors) + ' (' + p.year + ')</div>' +
      '<div class="v"><i>' + esc(venue) + '</i>' + (p.details ? ', ' + esc(p.details) : '') + '</div>' +
      (p.note ? '<div class="note">' + esc(zh && p.note_zh ? p.note_zh : p.note) + '</div>' : '') +
      '<div class="acts">' + acts + '</div>' +
      '<div class="cite" id="c-' + p.id + '">' + me(apa(p)) + '</div>' +
      '</li>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cite]'); if (!b) return;
    var c = document.getElementById('c-' + b.getAttribute('data-cite'));
    c.classList.toggle('open');
    if (c.classList.contains('open') && navigator.clipboard) {
      navigator.clipboard.writeText(c.textContent).then(function () {
        var old = b.textContent; b.textContent = root.lang === 'zh' ? '已复制' : 'Copied';
        setTimeout(function () { b.textContent = old; }, 1400);
      }, function () {});
    }
  });

  /* home: selected list */
  var HT = 'all', HY = 'all', HC = 'all';
  function renderSelected() {
    var el = document.getElementById('selected'); if (!el) return;
    var filtered = HT !== 'all' || HY !== 'all' || HC !== 'all';
    var list = PUBS.filter(function (p) {
      if (!filtered) return p.sel;
      if (HT !== 'all' && p.theme !== HT) return false;
      if (HY !== 'all' && String(p.year) !== HY) return false;
      if (HC !== 'all' && p.type !== HC) return false;
      return true;
    });
    el.innerHTML = list.length ? list.map(item).join('') :
      '<li class="empty">' + (root.lang === 'zh' ? '这一组合下没有论文。' : 'No publications for this combination.') + '</li>';
    var fn = document.getElementById('fnote'); if (fn) fn.hidden = !filtered;
    document.querySelectorAll('.tfilter [data-th]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-th') === HT);
    });
    document.querySelectorAll('.tfilter [data-yr]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-yr') === HY);
    });
    document.querySelectorAll('.tfilter [data-ty]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-ty') === HC);
    });
  }
  document.addEventListener('click', function (e) {
    var r = e.target.closest('.rep a[href^="#p-"]');
    if (r && !document.querySelector(r.getAttribute('href'))) { HT = 'all'; HY = 'all'; HC = 'all'; renderSelected(); }
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.tfilter [data-th], .tfilter [data-yr], .tfilter [data-ty]'); if (!b) return;
    if (b.hasAttribute('data-th')) HT = b.getAttribute('data-th');
    else if (b.hasAttribute('data-yr')) HY = b.getAttribute('data-yr');
    else HC = b.getAttribute('data-ty');
    renderSelected();
  });

  /* publications page */
  var F = { year: 'all', type: 'all', theme: 'all', lang: 'all', first: 'all', q: '' };
  function match(p) {
    if (F.year !== 'all' && String(p.year) !== F.year) return false;
    if (F.type !== 'all' && p.type !== F.type) return false;
    if (F.theme !== 'all' && p.theme !== F.theme) return false;
    if (F.lang !== 'all' && p.lang !== F.lang) return false;
    if (F.first === 'first' && !p.first) return false;
    if (F.q) {
      var hay = [p.title, p.title_zh, p.authors, p.venue, p.venue_zh, p.abbr, p.year].join(' ').toLowerCase();
      if (hay.indexOf(F.q) < 0) return false;
    }
    return true;
  }
  function renderAll() {
    var el = document.getElementById('allpubs'); if (!el) return;
    var list = PUBS.filter(match), html = '', yr = null, open = false;
    list.forEach(function (p) {
      if (p.year !== yr) { if (open) html += '</ol>'; html += '<h3 class="yr">' + p.year + '</h3><ol class="pubs">'; yr = p.year; open = true; }
      html += item(p);
    });
    if (open) html += '</ol>';
    el.innerHTML = html || '<p class="empty">' + (root.lang === 'zh' ? '没有符合条件的论文。' : 'No matching publications.') + '</p>';
    var n = document.getElementById('nres');
    if (n) n.textContent = root.lang === 'zh' ? '共 ' + list.length + ' 篇' : list.length + (list.length === 1 ? ' result' : ' results');
    document.querySelectorAll('.fg [data-k]').forEach(function (b) {
      var k = b.getAttribute('data-k'), v = b.getAttribute('data-v');
      b.setAttribute('aria-pressed', F[k] === v);
      var cnt = b.querySelector('.n');
      if (cnt) {
        var save = F[k]; F[k] = v; var q = F.q;
        cnt.textContent = PUBS.filter(match).length; F[k] = save; F.q = q;
      }
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.fg [data-k]'); if (!b) return;
    F[b.getAttribute('data-k')] = b.getAttribute('data-v'); renderAll();
  });
  var s = document.getElementById('q');
  if (s) s.addEventListener('input', function () { F.q = s.value.trim().toLowerCase(); renderAll(); });

  function render() { renderSelected(); renderAll(); }
  render();
  var t0 = document.querySelector('[data-title-' + root.lang + ']');
  if (t0) document.title = t0.getAttribute('data-title-' + root.lang);

  /* ---------- nav highlight ---------- */
  var links = document.querySelectorAll('.nav ul a[href^="#"]');
  if (links.length && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (en.isIntersecting) links.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id); });
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    document.querySelectorAll('main section[id]').forEach(function (x) { io.observe(x); });
  }
})();
