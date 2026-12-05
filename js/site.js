/* Association YOUTH CLUBs | site public | comportements
   Aucune dépendance. Aucun écouteur "scroll" : IntersectionObserver seulement.
   Tout le mouvement respecte prefers-reduced-motion. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------------
     Thème : clair / sombre, suit le système tant que rien n'est choisi
     --------------------------------------------------------------- */
  var themeBtn = document.querySelector('[data-theme-toggle]');
  var darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
  function effectiveTheme() {
    var t = root.getAttribute('data-theme');
    if (t === 'light' || t === 'dark') return t;
    return darkQuery.matches ? 'dark' : 'light';
  }
  function syncThemeLabel() {
    if (!themeBtn) return;
    var dark = effectiveTheme() === 'dark';
    themeBtn.setAttribute('aria-label', dark ? 'Passer au thème clair' : 'Passer au thème sombre');
    themeBtn.setAttribute('aria-pressed', String(dark));
  }
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = effectiveTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('ayc-theme', next); } catch (e) { /* stockage indisponible */ }
      syncThemeLabel();
    });
    darkQuery.addEventListener('change', syncThemeLabel);
    syncThemeLabel();
  }

  /* ---------------------------------------------------------------
     En-tête : fond translucide une fois la page défilée (sentinelle)
     --------------------------------------------------------------- */
  var header = document.querySelector('[data-header]');
  var sentinel = document.querySelector('[data-header-sentinel]');
  if (header && sentinel && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      header.classList.toggle('is-scrolled', !entries[0].isIntersecting);
    }, { rootMargin: '-8px 0px 0px 0px' }).observe(sentinel);
  }

  /* ---------------------------------------------------------------
     Menu plein écran
     --------------------------------------------------------------- */
  var menu = document.getElementById('menu');
  var toggle = document.querySelector('[data-menu-toggle]');
  var inertTargets = Array.prototype.slice.call(document.querySelectorAll('main, .site-footer'));
  var menuLastFocus = null;
  var menuFocusables = function () {
    if (!menu) return [];
    return Array.prototype.slice.call(menu.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'))
      .filter(function (el) { return !el.hidden && el.offsetParent !== null; });
  };
  function setMenu(open) {
    if (!menu || !toggle) return;
    if (open) menuLastFocus = document.activeElement;
    root.classList.toggle('menu-open', open);
    root.classList.toggle('is-locked', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    menu.inert = !open;
    menu.setAttribute('aria-hidden', String(!open));
    inertTargets.forEach(function (el) { el.inert = open; });
    if (open) {
      var first = menu.querySelector('a');
      window.setTimeout(function () { if (first) first.focus({ preventScroll: true }); }, 350);
    } else if (menuLastFocus && typeof menuLastFocus.focus === 'function') {
      menuLastFocus.focus({ preventScroll: true });
      menuLastFocus = null;
    }
  }
  if (menu && toggle) {
    menu.inert = true;
    toggle.addEventListener('click', function () { setMenu(!root.classList.contains('menu-open')); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (!root.classList.contains('menu-open')) return;
      if (e.key === 'Escape') { e.preventDefault(); setMenu(false); return; }
      if (e.key === 'Tab') {
        var focusables = menuFocusables();
        if (!focusables.length) return;
        var first = focusables[0], last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ---------------------------------------------------------------
     Apparitions au défilement
     --------------------------------------------------------------- */
  var revealEls = document.querySelectorAll('[data-reveal], [data-stagger], [data-words], .t-item');
  Array.prototype.forEach.call(document.querySelectorAll('[data-stagger]'), function (group) {
    Array.prototype.forEach.call(group.children, function (child, i) { child.style.setProperty('--i', i); });
  });
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    Array.prototype.forEach.call(revealEls, function (el) { io.observe(el); });
  } else {
    Array.prototype.forEach.call(revealEls, function (el) { el.classList.add('is-in'); });
  }

  /* ---------------------------------------------------------------
     Chiffres : compteur à l'arrivée dans l'écran
     --------------------------------------------------------------- */
  var counters = document.querySelectorAll('[data-count]');
  function runCount(el) {
    var end = parseInt(el.getAttribute('data-count') || el.getAttribute('data-count-lazy'), 10);
    if (reduceMotion || isNaN(end)) { el.textContent = end; return; }
    var dur = 1600, t0 = null;
    function tick(t) {
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / dur);
      var eased = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(end * eased);
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { runCount(en.target); cio.unobserve(en.target); }
      });
    }, { threshold: 0.6 });
    Array.prototype.forEach.call(counters, function (el) { cio.observe(el); });
  }

  /* ---------------------------------------------------------------
     Icônes d'axe : le trait se dessine quand l'élément apparaît
     --------------------------------------------------------------- */
  var drawPaths = document.querySelectorAll('.axis-draw');
  Array.prototype.forEach.call(drawPaths, function (p) {
    var len = Math.ceil(p.getTotalLength ? p.getTotalLength() : 2000);
    p.style.setProperty('--len', len);
  });
  var drawHosts = document.querySelectorAll('[data-draw]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var dio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-drawn'); dio.unobserve(en.target); }
      });
    }, { threshold: 0.4 });
    Array.prototype.forEach.call(drawHosts, function (el) { dio.observe(el); });
  } else {
    Array.prototype.forEach.call(drawHosts, function (el) { el.classList.add('is-drawn'); });
  }

  /* ---------------------------------------------------------------
     Boutons magnétiques (souris uniquement, jamais au tactile)
     --------------------------------------------------------------- */
  if (!reduceMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    Array.prototype.forEach.call(document.querySelectorAll('.btn--primary, .btn--light'), function (btn) {
      var raf = null;
      btn.addEventListener('pointermove', function (e) {
        if (raf) return;
        raf = requestAnimationFrame(function () {
          var r = btn.getBoundingClientRect();
          var x = (e.clientX - (r.left + r.width / 2)) * 0.14;
          var y = (e.clientY - (r.top + r.height / 2)) * 0.22;
          btn.style.translate = x.toFixed(1) + 'px ' + y.toFixed(1) + 'px';
          raf = null;
        });
      });
      btn.addEventListener('pointerleave', function () { btn.style.translate = ''; });
    });
  }



  /* ---------------------------------------------------------------
     Accueil : titre qui réagit au curseur (transform + couleur seulement)
     --------------------------------------------------------------- */
  var kin = document.querySelector('[data-kinetic]');
  if (kin) {
    window.setTimeout(function () { kin.classList.add('is-ready'); }, 2600);
    if (!reduceMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      var letters = Array.prototype.slice.call(kin.querySelectorAll('.kc'));
      var heroSec = kin.closest('.h-hero'), mx = 0, my = 0, kraf = 0;
      var kframe = function () {
        kraf = 0;
        var rects = letters.map(function (l) { return l.getBoundingClientRect(); });
        letters.forEach(function (l, i) {
          var r = rects[i], d = Math.hypot(mx - (r.left + r.width / 2), (my - (r.top + r.height / 2)) * 1.25);
          var p = Math.max(0, 1 - d / 180); l.style.setProperty('--p', (p * p).toFixed(3));
        });
      };
      heroSec.addEventListener('pointermove', function (e) { mx = e.clientX; my = e.clientY; if (!kraf) kraf = requestAnimationFrame(kframe); });
      heroSec.addEventListener('pointerleave', function () { letters.forEach(function (l) { l.style.setProperty('--p', 0); }); });
    }
  }

  /* ---------------------------------------------------------------
     Accueil : sélecteur des cinq axes (onglets accessibles)
     --------------------------------------------------------------- */
  var axTabs = Array.prototype.slice.call(document.querySelectorAll('.ax-tab'));
  var axPanels = Array.prototype.slice.call(document.querySelectorAll('.ax-panel'));
  if (axTabs.length) {
    var setTab = function (i, focus) {
      axTabs.forEach(function (t, k) { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
      axPanels.forEach(function (p, k) { p.classList.toggle('is-active', k === i); });
      if (focus) axTabs[i].focus();
    };
    var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    axTabs.forEach(function (t, i) {
      t.addEventListener('click', function () { setTab(i); });
      if (fine) t.addEventListener('mouseenter', function () { setTab(i); });
      t.addEventListener('keydown', function (e) {
        var n = axTabs.length, k = e.key;
        if (k === 'ArrowDown' || k === 'ArrowRight') { e.preventDefault(); setTab((i + 1) % n, true); }
        else if (k === 'ArrowUp' || k === 'ArrowLeft') { e.preventDefault(); setTab((i + n - 1) % n, true); }
        else if (k === 'Home') { e.preventDefault(); setTab(0, true); }
        else if (k === 'End') { e.preventDefault(); setTab(n - 1, true); }
      });
    });
  }

  /* ---------------------------------------------------------------
     Accueil : récit sur la carte 3D (la caméra suit les chapitres)
     Sans WebGL : les chapitres s'affichent simplement à la suite.
     --------------------------------------------------------------- */
  var story = document.querySelector('[data-story]');
  if (story) {
    var chapters = Array.prototype.slice.call(story.querySelectorAll('.chapter'));
    var markers = Array.prototype.slice.call(story.querySelectorAll('.story__marker'));
    var storyBox = story.querySelector('[data-story-box]');
    var storyMap = null, storyStarted = false, factsRan = false;
    var activate = function (i) {
      chapters.forEach(function (c, k) { c.classList.toggle('is-active', k === i); });
      if (storyMap) storyMap.go(i);
      if (i === 3 && !factsRan) { factsRan = true; Array.prototype.forEach.call(story.querySelectorAll('[data-count-lazy]'), runCount); }
    };
    var startStory = function () {
      if (storyStarted) return; storyStarted = true;
      if (!(window.AYCMap3D && AYCMap3D.supported())) return;
      var geo = [], pts = [];
      try { geo = JSON.parse(story.querySelector('[data-story-geo]').textContent); pts = JSON.parse(story.querySelector('[data-story-points]').textContent); } catch (e) { return; }
      story.classList.add('has-3d');
      try { storyMap = AYCMap3D.mount({ box: storyBox, geo: geo, story: true, points: pts, reducedMotion: reduceMotion }); }
      catch (err) { story.classList.remove('has-3d'); storyMap = null; return; }
      if ('IntersectionObserver' in window) {
        var mio2 = new IntersectionObserver(function (es) {
          es.forEach(function (e) { if (e.isIntersecting) activate(markers.indexOf(e.target)); });
        }, { rootMargin: '0px 0px -99% 0px', threshold: 0 });
        markers.forEach(function (m) { mio2.observe(m); });
      }
      storyMap.go(0);
    };
    if ('IntersectionObserver' in window) {
      var sio = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { sio.disconnect(); startStory(); } }, { rootMargin: '500px 0px' });
      sio.observe(story);
    } else { startStory(); }
  }

  /* ---------------------------------------------------------------
     Page Rejoindre : recherche, filtre par ville et carte 3D de la Tunisie
     Tout est lu depuis les cartes générées par le build (nom = h3, ville = p) :
     aucun réglage à faire quand un nouveau club ou une nouvelle ville apparaît.
     --------------------------------------------------------------- */
  var finder = document.querySelector('[data-finder]');
  var grid = document.querySelector('[data-finder-grid]');
  if (finder && grid) {
    var cards = Array.prototype.slice.call(grid.querySelectorAll('.school-card'));
    if (cards.length > 1) {
      var chipsBox = finder.querySelector('[data-finder-chips]');
      var countEl = finder.querySelector('[data-finder-count]');
      var emptyEl = document.querySelector('[data-finder-empty]');
      var input = finder.querySelector('input');
      var norm = function (s) { return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim(); };
      var data = cards.map(function (el) {
        var name = (el.querySelector('h3') || {}).textContent || '';
        var city = (el.querySelector('p') || {}).textContent || '';
        return { el: el, city: city.trim(), hay: norm(name + ' ' + city) };
      });
      var cities = [];
      data.forEach(function (d) { if (d.city && cities.indexOf(d.city) === -1) cities.push(d.city); });
      cities.sort(function (a, b) { return a.localeCompare(b, 'fr'); });
      var current = '', regionCities = null, regionName = '', chips = [], pins = [], map3d = null;
      var map = document.querySelector('[data-tmap]');
      var captionEl = map && map.querySelector('[data-tmap-caption]');
      var regionSel = map && map.querySelector('[data-tmap-region]');
      var resetBtn = map && map.querySelector('[data-tmap-reset]');
      var defaultCaption = captionEl ? captionEl.textContent : '';
      var plural = function (n) { return n + (n > 1 ? ' établissements' : ' établissement'); };

      var apply = function () {
        var q = norm(input.value), shown = 0;
        data.forEach(function (d) {
          var ok = (!current || d.city === current) && (!regionCities || regionCities.indexOf(d.city) !== -1) && (!q || d.hay.indexOf(q) !== -1);
          d.el.hidden = !ok;
          if (ok) shown++;
        });
        countEl.textContent = plural(shown);
        if (emptyEl) emptyEl.hidden = shown !== 0;
      };
      var setCaption = function (title, text) {
        if (!captionEl) return;
        if (!title) { captionEl.textContent = defaultCaption; return; }
        captionEl.innerHTML = '<b></b> : <span></span>';
        captionEl.querySelector('b').textContent = title;
        captionEl.querySelector('span').textContent = text;
      };
      var refresh = function () {
        chips.forEach(function (c, i) { c.setAttribute('aria-pressed', String((i === 0 && !current && !regionCities) || (i > 0 && cities[i - 1] === current))); });
        pins.forEach(function (p) { p.el.setAttribute('aria-pressed', String(p.city === current)); });
        if (resetBtn) resetBtn.hidden = !(current || regionCities);
        if (regionSel) regionSel.value = regionName || '';
        if (current) setCaption(current, plural(data.filter(function (d) { return d.city === current; }).length) + '. Clique à nouveau pour tout afficher.');
        else if (regionName) {
          var n = data.filter(function (d) { return regionCities && regionCities.indexOf(d.city) !== -1; }).length;
          setCaption('Gouvernorat de ' + regionName, n ? plural(n) + '.' : 'aucun club pour le moment. Lance le premier depuis le formulaire plus bas.');
        } else setCaption('', '');
        apply();
      };
      var cityRegion = function (city) {
        var xy = map3d && pos3[norm(city)];
        return xy ? map3d.regionOfPoint(xy[0] * 6, xy[1] * 11.875) : null;
      };
      var pos3 = {};
      /* ville : filtre exact (et zoom sur son gouvernorat en 3D) */
      var select = function (label) {
        current = label || ''; regionCities = null; regionName = '';
        if (map3d) { var r = current ? cityRegion(current) : null; regionName = r || ''; map3d.focusRegion(r, true); }
        refresh();
      };
      /* gouvernorat : filtre par toutes les villes qu'il contient */
      var selectRegion = function (name) {
        if (!name) { select(''); return; }
        var list = cities.filter(function (c) { return cityRegion(c) === name; });
        regionName = name; regionCities = list; current = '';
        if (list.length === 1) { current = list[0]; regionCities = null; }
        refresh();
      };

      ['Toutes'].concat(cities).forEach(function (label, i) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'chip'; b.textContent = label;
        b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
        b.addEventListener('click', function () { select(i === 0 ? '' : label); });
        chipsBox.appendChild(b); chips.push(b);
      });
      input.addEventListener('input', apply);
      finder.hidden = false;
      apply();

      /* ---- Carte ---- */
      if (map) {
        try { pos3 = JSON.parse(map.querySelector('[data-tmap-pos]').textContent); } catch (e) { pos3 = {}; }
        var geo = [];
        try { geo = JSON.parse(map.querySelector('[data-tmap-geo]').textContent); } catch (e) { geo = []; }
        var box = map.querySelector('.tmap__box');
        var pinsBox = map.querySelector('[data-tmap-pins]');
        var leaders = map.querySelector('[data-tmap-leaders]');
        cities.forEach(function (city) {
          var xy = pos3[norm(city)];
          if (!xy) return;
          var n = data.filter(function (d) { return d.city === city; }).length;
          var el = document.createElement('button');
          el.type = 'button'; el.className = 'pin';
          el.setAttribute('aria-pressed', 'false');
          el.setAttribute('aria-label', city + ', ' + plural(n));
          el.style.setProperty('--p', pins.length);
          el.innerHTML = '<span class="pin__glyph" aria-hidden="true">' + n + '</span><span class="pin__tip" aria-hidden="true"></span>';
          el.querySelector('.pin__tip').textContent = city;
          el.addEventListener('click', function () { select(current === city ? '' : city); });
          pinsBox.appendChild(el);
          pins.push({ el: el, city: city, x: xy[0], y: xy[1] });
        });
        if (pins.length) {
          finder.closest('.finder-layout').classList.add('has-map');
          map.hidden = false;

          var start3D = function () {
            if (!(window.AYCMap3D && AYCMap3D.supported() && geo.length)) return false;
            try {
              map3d = AYCMap3D.mount({
                box: box, geo: geo, reducedMotion: reduceMotion,
                pins: pins.map(function (p) { return { el: p.el, city: p.city, x: p.x * 6, y: p.y * 11.875 }; }),
                onHover: function (name) { if (!current && !regionName) { if (name) setCaption(name, 'clique pour t’y rapprocher.'); else setCaption('', ''); } },
                onRegion: function (name) { selectRegion(name); }
              });
            } catch (err) { map3d = null; return false; }
            map.classList.add('tmap--3d');
            var withClubs = [];
            cities.forEach(function (c) { var r = cityRegion(c); if (r && withClubs.indexOf(r) === -1) withClubs.push(r); });
            map3d.setActive(withClubs);
            if (regionSel) {
              map3d.names.slice().sort(function (a, b) { return a.localeCompare(b, 'fr'); }).forEach(function (n) {
                var o = document.createElement('option'); o.value = n; o.textContent = n + (withClubs.indexOf(n) !== -1 ? ' (clubs)' : ''); regionSel.appendChild(o);
              });
              regionSel.hidden = false;
              regionSel.addEventListener('change', function () { var v = regionSel.value; map3d.focusRegion(v || null, true); selectRegion(v); });
            }
            return true;
          };
          var layout2D = function () {
            var W = box.clientWidth, H = box.clientHeight, minX = 34, minY = 46;
            if (!W || !H) return;
            var pts = pins.map(function (p, i) { return { tx: p.x / 100 * W, ty: p.y / 100 * H, x: p.x / 100 * W, y: p.y / 100 * H, i: i }; });
            for (var it = 0; it < 80; it++) {
              for (var a = 0; a < pts.length; a++) for (var b = a + 1; b < pts.length; b++) {
                var dx = pts[b].x - pts[a].x, dy = pts[b].y - pts[a].y;
                if (Math.abs(dx) < minX && Math.abs(dy) < minY) {
                  if (dx === 0 && dy === 0) { dx = (b - a) * 0.5; }
                  var sx = dx >= 0 ? 1 : -1;
                  pts[a].x -= sx * 1.5; pts[b].x += sx * 1.5;
                }
              }
            }
            leaders.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
            var svg = '';
            pts.forEach(function (p) {
              pins[p.i].el.style.left = p.x + 'px'; pins[p.i].el.style.top = p.y + 'px';
              if (Math.hypot(p.x - p.tx, p.y - p.ty) > 6) svg += '<line x1="' + p.tx + '" y1="' + p.ty + '" x2="' + p.x + '" y2="' + p.y + '"/><circle cx="' + p.tx + '" cy="' + p.ty + '" r="2.5"/>';
            });
            leaders.innerHTML = svg;
          };
          var begin = function () {
            map.classList.add('is-in');
            if (!start3D()) {
              /* repli : carte 2D */
              layout2D();
              if ('ResizeObserver' in window) new ResizeObserver(layout2D).observe(box); else window.addEventListener('resize', layout2D);
              var govs = map.querySelectorAll('.tmap__gov');
              Array.prototype.forEach.call(govs, function (g) {
                g.addEventListener('mouseenter', function () { if (!current) setCaption(g.getAttribute('data-name'), 'gouvernorat'); });
                g.addEventListener('mouseleave', function () { if (!current) setCaption('', ''); });
              });
            }
          };
          if (resetBtn) resetBtn.addEventListener('click', function () { select(''); });
          if ('IntersectionObserver' in window && !reduceMotion) {
            var mio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { mio.unobserve(map); begin(); } }); }, { threshold: 0.2 });
            mio.observe(map);
          } else { begin(); }
        }
      }
    }
  }

  /* ---------------------------------------------------------------
     Modale : ouvrir un club (page Rejoindre)
     Les attributs data-* et les identifiants de champs sont ceux du site d'origine.
     --------------------------------------------------------------- */
  var overlay = document.querySelector('[data-modal-overlay]');
  if (overlay) {
    var panel = overlay.querySelector('.modal__panel');
    var openBtns = document.querySelectorAll('[data-modal-open]');
    var closeBtn = overlay.querySelector('[data-modal-close]');
    var formWrap = overlay.querySelector('[data-modal-form-wrap]');
    var success = overlay.querySelector('[data-modal-success]');
    var form = overlay.querySelector('[data-club-form]');
    var opener = null;

    function focusables() {
      return Array.prototype.slice.call(panel.querySelectorAll('a[href], button:not([disabled]), input, select, textarea'))
        .filter(function (el) { return el.offsetParent !== null; });
    }
    function openModal(e) {
      opener = (e && e.currentTarget) || document.activeElement;
      overlay.classList.add('is-open');
      root.classList.add('is-locked');
      var f = focusables();
      window.setTimeout(function () { if (f[1]) f[1].focus(); }, 80);
    }
    function closeModal() {
      overlay.classList.remove('is-open');
      if (!root.classList.contains('menu-open')) root.classList.remove('is-locked');
      if (opener && opener.focus) opener.focus();
    }
    Array.prototype.forEach.call(openBtns, function (b) { b.addEventListener('click', openModal); });
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeModal(); });
    document.addEventListener('keydown', function (e) {
      if (!overlay.classList.contains('is-open')) return;
      if (e.key === 'Escape') { closeModal(); return; }
      if (e.key === 'Tab') {
        var f = focusables(); if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    if (form) {
      var messages = {
        valueMissing: 'Ce champ est obligatoire.',
        typeMismatch: 'Vérifie le format de cette saisie.',
        rangeUnderflow: 'La valeur est trop basse.',
        rangeOverflow: 'La valeur est trop élevée.'
      };
      function describe(input) {
        for (var k in messages) { if (input.validity[k]) return messages[k]; }
        return 'Saisie invalide.';
      }
      function check(input) {
        var err = input.parentNode.querySelector('.form-error');
        if (input.checkValidity()) {
          input.removeAttribute('aria-invalid');
          if (err) err.textContent = '';
          return true;
        }
        input.setAttribute('aria-invalid', 'true');
        if (err) err.textContent = describe(input);
        return false;
      }
      Array.prototype.forEach.call(form.querySelectorAll('input'), function (input) {
        input.addEventListener('blur', function () { if (input.value) check(input); });
        input.addEventListener('input', function () { if (input.getAttribute('aria-invalid')) check(input); });
      });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var firstBad = null;
        Array.prototype.forEach.call(form.querySelectorAll('input'), function (input) {
          if (!check(input) && !firstBad) firstBad = input;
        });
        if (firstBad) { firstBad.focus(); return; }
        /* Aucun service d'envoi n'est branché pour ce formulaire (comportement d'origine conservé) :
           la confirmation s'affiche localement. Voir REDESIGN-NOTES.md. */
        if (formWrap) formWrap.hidden = true;
        if (success) { success.classList.add('is-visible'); var h = success.querySelector('h3'); if (h) { h.setAttribute('tabindex', '-1'); h.focus(); } }
      });
    }
  }
})();
