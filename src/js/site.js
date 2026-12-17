/* KC Kitchens & Bathrooms: loading screen, page transitions and scroll motion.
   One frame owner: a single requestAnimationFrame loop drives every scroll-linked effect, and only
   transform, opacity and clip-path change. The page always scrolls freely. */
(function () {
  var h = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  /* ---------- loading screen (first visit to the home page) and page transitions ---------- */
  var loader = $('#loader');
  function angle() { loader && loader.style.setProperty('--ang', (Math.atan2(innerHeight, innerWidth) * 180 / Math.PI) + 'deg'); }
  angle();

  function counter(el, to, ms, done) {
    // rolling digits: three columns of 0 to 9, moved with transform (reference video)
    el.innerHTML = [0, 1, 2].map(function () { var c = '<span class="col">'; for (var d = 0; d <= 9; d++) c += '<span>' + d + '</span>'; return c + '</span>'; }).join('');
    var cols = $$('.col', el), bar = $('.ld-bar', loader), t0 = performance.now();
    (function step(t) {
      var p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 3), n = Math.round(e * to);
      var s = ('00' + n).slice(-3);
      cols.forEach(function (c, i) { c.style.transform = 'translateY(' + (-Number(s[i]) * 10) + '%)'; });
      bar.style.setProperty('--p', e);
      if (p < 1) requestAnimationFrame(step); else done();
    })(t0);
  }

  function openPanel(after) {
    h.classList.add('ld-cut');
    setTimeout(function () { h.classList.add('ld-open'); }, reduce ? 0 : 420);
    setTimeout(function () { h.classList.add('go'); }, reduce ? 0 : 560);
    setTimeout(function () { h.classList.add('ld-done'); after && after(); }, reduce ? 300 : 1700);
  }

  function heroReady(cb) {
    var i = $('.hero img');
    if (!i || !i.decode) return cb();
    var called = false, fin = function () { if (!called) { called = true; cb(); } };
    i.decode().then(fin, fin); setTimeout(fin, 1200);
  }

  if (h.classList.contains('ld-done')) {
    h.classList.add('go');
  } else if (h.classList.contains('no-loader')) {
    // arrived from another page: the halves are shut, open them
    requestAnimationFrame(function () { requestAnimationFrame(function () { openPanel(); }); });
  } else {
    // first visit: the KC mark draws in while the counter runs to 100, then the diagonal cut opens
    sessionStorage.setItem('kc-seen', '1');
    counter($('.ld-count', loader), 100, reduce ? 200 : 1900, function () { heroReady(function () { setTimeout(function () { openPanel(); }, 180); }); });
  }

  // leaving for another page on this site: close the halves, then go
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    var href = a.getAttribute('href');
    if (!/^[\w-]+\.html(#.*)?$/.test(href) || reduce) return;
    e.preventDefault();
    sessionStorage.setItem('kc-nav', '1');
    // show the panel parted, then slide the halves back together over the page
    h.classList.add('no-loader', 'ld-open', 'ld-cut');
    h.classList.remove('ld-done');
    requestAnimationFrame(function () { requestAnimationFrame(function () { h.classList.remove('ld-open', 'ld-cut'); }); });
    setTimeout(function () { location.href = href; }, 820);
  });
  addEventListener('pageshow', function (e) { if (e.persisted) { h.classList.remove('leaving', 'no-loader', 'ld-cut', 'ld-open'); h.classList.add('ld-done', 'go'); } });

  /* ---------- header: solid once scrolled, tucks away going down ---------- */
  var head = $('#head'), lastY = 0;
  var btn = $('.menu-btn'), drawer = $('.drawer');
  btn && btn.addEventListener('click', function () {
    var open = !h.classList.contains('menu-open');
    h.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', String(open));
    drawer.setAttribute('aria-hidden', String(!open));
  });

  /* ---------- scroll motion ---------- */
  // Text: each line of a [data-scrub] heading rises with the scroll, staggered per line.
  var scrubs = $$('[data-scrub]').map(function (el) { return { el: el, lines: $$('.ln > span', el) }; });
  // Images: clip opens from the bottom and the photo settles from 1.18 to 1, tied to the scroll.
  var reveals = $$('[data-reveal]').map(function (el) { return { el: el }; });
  var parallax = $$('[data-parallax]').map(function (el) { return { el: el, k: parseFloat(el.getAttribute('data-parallax')) || 0.1 }; });
  // Smaller blocks: a single rise when they come into view.
  var rises = $$('[data-rise]');
  rises.forEach(function (el) { el.style.opacity = 0; el.style.transform = 'translate3d(0,40px,0)'; el.style.transition = 'opacity 1s cubic-bezier(.22,.8,.24,1), transform 1.1s cubic-bezier(.22,.8,.24,1)'; });
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target, sib = el.parentElement ? [].indexOf.call(el.parentElement.children, el) : 0;
        el.style.transitionDelay = Math.min(sib, 4) * 0.08 + 's';
        el.style.opacity = 1; el.style.transform = 'none';
        io.unobserve(el);
        $$('[data-count]', el).forEach(count);
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    rises.forEach(function (el) { io.observe(el); });
  } else {
    rises.forEach(function (el) { el.style.opacity = 1; el.style.transform = 'none'; });
  }

  function count(el) {
    var to = Number(el.getAttribute('data-count')), suf = el.getAttribute('data-suffix') || '', t0 = performance.now(), ms = 1400;
    (function step(t) { var p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(e * to) + suf; if (p < 1) requestAnimationFrame(step); })(t0);
  }

  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var ticking = false;
  function frame() {
    ticking = false;
    var vh = innerHeight, y = scrollY;
    if (head) {
      head.classList.toggle('solid', y > 40);
      head.classList.toggle('away', y > lastY && y > vh * 0.6 && !h.classList.contains('menu-open'));
      lastY = y;
    }
    if (reduce) return;
    for (var i = 0; i < scrubs.length; i++) {
      var s = scrubs[i], r = s.el.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh + 50) continue;
      var p = clamp((vh - r.top) / (vh * 0.42));
      for (var j = 0; j < s.lines.length; j++) {
        var q = clamp(p * 1.6 - j * 0.22);
        s.lines[j].style.transform = 'translate3d(0,' + ((1 - q) * 105).toFixed(2) + '%,0)';
      }
    }
    for (i = 0; i < reveals.length; i++) {
      var v = reveals[i], rr = v.el.getBoundingClientRect();
      if (rr.bottom < -50 || rr.top > vh + 50) continue;
      var pr = clamp((vh - rr.top) / (Math.min(rr.height, vh) * 0.9));
      var e = 1 - Math.pow(1 - pr, 3);
      v.el.style.setProperty('--clip', ((1 - e) * 100).toFixed(2) + '%');
      v.el.style.setProperty('--zoom', (1 + (1 - e) * 0.18).toFixed(4));
    }
    for (i = 0; i < parallax.length; i++) {
      var pl = parallax[i], pb = pl.el.parentElement.getBoundingClientRect();
      if (pb.bottom < 0 || pb.top > vh) continue;
      var mid = (pb.top + pb.height / 2 - vh / 2) / vh;
      pl.el.style.transform = 'translate3d(0,' + (mid * -pl.k * 100).toFixed(2) + 'px,0)';
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', function () { angle(); onScroll(); });
  frame();

  /* ---------- gallery lightbox ---------- */
  var lb = $('.lightbox');
  $$('.gallery figure').forEach(function (f) {
    f.addEventListener('click', function () { var i = $('img', f); $('img', lb).src = i.currentSrc || i.src; $('img', lb).alt = i.alt; lb.classList.add('on'); lb.setAttribute('aria-hidden', 'false'); });
  });
  lb && lb.addEventListener('click', function () { lb.classList.remove('on'); lb.setAttribute('aria-hidden', 'true'); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && lb) lb.classList.remove('on'); });

  /* ---------- enquiry form ---------- */
  var form = $('form.form');
  form && form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.reportValidity()) return;
    var url = form.getAttribute('data-endpoint');
    var data = Object.fromEntries(new FormData(form).entries());
    var done = function () { form.classList.add('sent'); $$('input, select, textarea, button', form).forEach(function (x) { x.disabled = true; }); };
    if (!url) return done(); // preview: the form is not connected yet
    fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then(done, done);
  });
})();
