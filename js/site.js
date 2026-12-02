/* Association YOUTH CLUBs — external site behaviours. Vanilla JS, no dependencies. */
(function () {
  'use strict';
  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---- Intro: the doors open once per session (home page only) ---- */
  var intro = $('.intro');
  if (intro) {
    if (!doc.classList.contains('has-intro') || reduce) {
      intro.remove();
    } else {
      try { sessionStorage.setItem('ayc-intro', '1'); } catch (e) {}
      doc.classList.add('is-locked');
      setTimeout(function () { intro.classList.add('is-done'); doc.classList.remove('is-locked'); }, 2650);
    }
  }

  /* ---- Split headlines into words (keeps <em> and other inline elements) ---- */
  var wordIndex;
  function splitNode(node) {
    Array.prototype.slice.call(node.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var parts = n.nodeValue.split(/(\s+)/);
        var frag = document.createDocumentFragment();
        parts.forEach(function (p) {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
          var w = document.createElement('span'); w.className = 'w';
          var i = document.createElement('span'); i.style.setProperty('--i', wordIndex++); i.textContent = p;
          w.appendChild(i); frag.appendChild(w);
        });
        n.parentNode.replaceChild(frag, n);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') {
        splitNode(n);
      }
    });
  }
  $$('[data-split]').forEach(function (el) {
    var label = el.textContent.replace(/\s+/g, ' ').trim();
    el.setAttribute('aria-label', label);
    wordIndex = 0;
    splitNode(el);
    $$('.w', el).forEach(function (w) { w.setAttribute('aria-hidden', 'true'); });
    if (el.hasAttribute('data-split-base')) el.style.setProperty('--base', el.getAttribute('data-split-base') + 'ms');
  });

  /* ---- Header: solid on scroll, hide on scroll-down ---- */
  var header = $('.site-header');
  var bar = $('.progress i');
  var lastY = window.scrollY;
  function onScroll() {
    var y = window.scrollY;
    if (header) {
      header.classList.toggle('is-scrolled', y > 24);
      var menuOpen = doc.classList.contains('menu-open');
      header.classList.toggle('is-hidden', !menuOpen && y > 420 && y > lastY + 6);
      if (y < lastY - 6 || y < 420) header.classList.remove('is-hidden');
    }
    if (bar) {
      var max = doc.scrollHeight - window.innerHeight;
      bar.style.setProperty('--p', max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
    }
    lastY = y;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---- Mobile menu ---- */
  var btn = $('.menu-btn');
  var nav = $('#nav');
  function setMenu(open) {
    doc.classList.toggle('menu-open', open);
    doc.classList.toggle('is-locked', open);
    if (header) header.classList.toggle('menu-open-header', open);
    if (btn) {
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    }
  }
  if (btn && nav) {
    $$('a', nav).forEach(function (a, i) { a.style.setProperty('--i', i); });
    btn.addEventListener('click', function () { setMenu(!doc.classList.contains('menu-open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && doc.classList.contains('menu-open')) { setMenu(false); btn.focus(); } });
    window.matchMedia('(min-width:1181px)').addEventListener('change', function (m) { if (m.matches) setMenu(false); });
  }

  /* ---- Reveal on scroll ---- */
  var revealables = $$('[data-reveal],[data-split],.draw,.t-item,.arch-observe');
  if (!('IntersectionObserver' in window) || reduce) {
    revealables.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    revealables.forEach(function (el) { io.observe(el); });
  }
  // Curtains are fully clipped, so IntersectionObserver never sees them: watch their parent instead.
  $$('[data-curtain]').forEach(function (c) {
    if (!('IntersectionObserver' in window) || reduce) { c.classList.add('is-in'); return; }
    var cio2 = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { c.classList.add('is-in'); cio2.disconnect(); }
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    cio2.observe(c.parentElement);
  });
  // Stagger helper: children of [data-stagger] get --d = index
  $$('[data-stagger]').forEach(function (p) {
    Array.prototype.slice.call(p.children).forEach(function (c, i) { c.style.setProperty('--d', i); });
  });

  /* ---- Count-up numbers ---- */
  var counters = $$('[data-count]');
  function runCount(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var suffix = el.getAttribute('data-suffix') || '';
    var plain = el.hasAttribute('data-plain'); // no thousands formatting (years)
    if (reduce) { el.textContent = target + suffix; return; }
    var dur = 1900, start = null;
    function tick(t) {
      if (start === null) start = t;
      var k = Math.min(1, (t - start) / dur);
      var e = 1 - Math.pow(1 - k, 4);
      var v = Math.round(target * e);
      el.textContent = (plain ? v : v.toLocaleString('fr-FR')) + (k === 1 ? suffix : '');
      if (k < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { runCount(en.target); cio.unobserve(en.target); } });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { cio.observe(c); });
  } else {
    counters.forEach(function (c) { c.textContent = c.getAttribute('data-count') + (c.getAttribute('data-suffix') || ''); });
  }

  /* ---- Parallax + hero pointer depth ---- */
  var parallax = $$('[data-parallax]');
  var ticking = false;
  function parallaxFrame() {
    var vh = window.innerHeight;
    parallax.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      var speed = parseFloat(el.getAttribute('data-parallax')) || 0.08;
      var offset = (r.top + r.height / 2 - vh / 2) * speed * -1;
      el.style.transform = 'translate3d(0,' + offset.toFixed(1) + 'px,0)';
    });
    ticking = false;
  }
  if (parallax.length && !reduce) {
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(parallaxFrame); } }, { passive: true });
    window.addEventListener('resize', parallaxFrame);
    parallaxFrame();
  }

  var arches = $('.arches');
  if (arches && finePointer && !reduce) {
    var raf = null;
    var hero = arches.closest('.hero') || arches;
    hero.addEventListener('mousemove', function (e) {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        var r = hero.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        arches.style.setProperty('--mx', (px * 14).toFixed(1) + 'px');
        $$('.arch', arches).forEach(function (a, i) {
          a.style.translate = (px * (i % 2 ? -10 : 10)).toFixed(1) + 'px 0';
        });
        raf = null;
      });
    });
    hero.addEventListener('mouseleave', function () { $$('.arch', arches).forEach(function (a) { a.style.translate = ''; }); });
  }

  /* ---- Soft spotlight following the pointer on dark bands ---- */
  if (finePointer && !reduce) {
    $$('.band').forEach(function (b) {
      var r2 = null;
      b.addEventListener('mousemove', function (e) {
        if (r2) return;
        r2 = requestAnimationFrame(function () {
          var rc = b.getBoundingClientRect();
          b.style.setProperty('--sx', (e.clientX - rc.left) + 'px');
          b.style.setProperty('--sy', (e.clientY - rc.top) + 'px');
          r2 = null;
        });
      });
    });
  }

  /* ---- Timeline progress line ---- */
  var tl = $('.timeline');
  if (tl) {
    var tlFrame = function () {
      var r = tl.getBoundingClientRect();
      var vh = window.innerHeight;
      var p = (vh * 0.62 - r.top) / r.height;
      tl.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(4));
    };
    window.addEventListener('scroll', tlFrame, { passive: true });
    window.addEventListener('resize', tlFrame);
    tlFrame();
  }

  /* ---- Magnetic buttons (fine pointers only) ---- */
  if (finePointer && !reduce) {
    $$('[data-magnetic]').forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * 0.22;
        var y = (e.clientY - r.top - r.height / 2) * 0.32;
        el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
      });
      el.addEventListener('mouseleave', function () { el.style.transform = ''; });
    });
  }

  /* ---- Strategy sub-nav: highlight current axis ---- */
  var axisLinks = $$('.axis-nav a');
  if (axisLinks.length && 'IntersectionObserver' in window) {
    var targets = axisLinks.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); }).filter(Boolean);
    var aio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        axisLinks.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + en.target.id); });
      });
    }, { rootMargin: '-40% 0px -50% 0px' });
    targets.forEach(function (t) { aio.observe(t); });
  }

  /* ---- Join modal ---- */
  var overlay = $('[data-modal]');
  if (overlay) {
    var lastFocus = null;
    var open = function () {
      lastFocus = document.activeElement;
      overlay.classList.add('is-open'); doc.classList.add('is-locked');
      setTimeout(function () { var f = $('input', overlay); if (f) f.focus(); }, 250);
    };
    var close = function () {
      overlay.classList.remove('is-open'); doc.classList.remove('is-locked');
      if (lastFocus) lastFocus.focus();
    };
    $$('[data-modal-open]').forEach(function (b) { b.addEventListener('click', open); });
    $$('[data-modal-close]').forEach(function (b) { b.addEventListener('click', close); });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && overlay.classList.contains('is-open')) close(); });

    var form = $('[data-club-form]', overlay);
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var d = new FormData(form);
        var body = [
          'Bonjour,', '',
          'Je souhaite ouvrir un YOUTH CLUB dans mon établissement.', '',
          'Nom complet : ' + (d.get('name') || ''),
          'Âge : ' + (d.get('age') || ''),
          'Téléphone : ' + (d.get('phone') || ''),
          'Email : ' + (d.get('email') || ''),
          'Établissement : ' + (d.get('school') || ''), '',
          'Merci !'
        ].join('\n');
        var to = form.getAttribute('data-mailto') || 'adhesion@youthclubs.tn';
        // No backend receives this form: the request is sent from the visitor's own mail app.
        window.location.href = 'mailto:' + to + '?subject=' + encodeURIComponent('Ouverture d’un YOUTH CLUB — ' + (d.get('school') || '')) + '&body=' + encodeURIComponent(body);
        $('[data-form-wrap]', overlay).style.display = 'none';
        $('[data-form-success]', overlay).classList.add('is-visible');
      });
    }
  }

  /* ---- Page transitions: fade out before leaving to another page of the site ---- */
  if (!reduce) {
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
      var href = a.getAttribute('href');
      if (!href || href.charAt(0) === '#' || a.target === '_blank' || a.hasAttribute('download')) return;
      if (/^(mailto:|tel:|https?:)/i.test(href) && a.host !== location.host) return;
      if (a.pathname === location.pathname && a.hash) return;
      e.preventDefault();
      document.body.classList.add('is-leaving');
      setTimeout(function () { window.location.href = a.href; }, 320);
    });
    window.addEventListener('pageshow', function (e) { if (e.persisted) document.body.classList.remove('is-leaving'); });
  }
})();
