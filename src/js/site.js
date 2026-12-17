/* KC Kitchens & Bathrooms: loading screen, page transitions and scroll motion.
   One frame owner: a single requestAnimationFrame loop drives every scroll-linked effect, and only
   transform, opacity and clip-path change. The page always scrolls freely. */
(function () {
  var h = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  /* ---------- loading screen (first visit to the home page) and page changes ---------- */
  var loader = $('#loader');

  // the counter: 001 to 100, one number at a time, smoothly. It holds at 90 until the page has loaded,
  // and never runs faster than 1.9s.
  function counter(el, done) {
    var bar = $('.ld-bar', loader), t0 = performance.now(), MIN = reduce ? 200 : 2200, loaded = document.readyState === 'complete', n = 0;
    if (!loaded) addEventListener('load', function () { loaded = true; });
    setTimeout(function () { loaded = true; }, 5000); // never hold the page longer than this
    (function step(t) {
      var p = Math.min(1, (t - t0) / MIN);
      var target = Math.max(1, Math.round(p * 100)); // an even count, so every number shows
      if (!loaded) target = Math.min(target, 90);
      if (n < target) n += 1;
      if (n > 100) n = 100;
      el.textContent = ('00' + n).slice(-3);
      bar.style.setProperty('--p', n / 100);
      if (n < 100) requestAnimationFrame(step); else setTimeout(done, 550);
    })(t0);
  }

  function lift() {
    h.classList.add('ld-lift');
    setTimeout(function () { h.classList.add('go'); }, reduce ? 0 : 250);
    setTimeout(function () { h.classList.add('ld-done'); h.classList.remove('ld-lift', 'ld-hide', 'ld-cover'); }, reduce ? 300 : 1350);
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
    // arrived from another page: the sheet is down, lift it
    requestAnimationFrame(function () { requestAnimationFrame(lift); });
  } else {
    // first visit: count to 100, the mark and number leave, then the sheet lifts as a half circle
    sessionStorage.setItem('kc-seen', '1');
    counter($('.ld-count', loader), function () {
      heroReady(function () {
        h.classList.add('ld-hide');
        setTimeout(lift, reduce ? 0 : 500);
      });
    });
  }

  // leaving for another page on this site: the sheet comes down, then the next page lifts it
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    var href = a.getAttribute('href');
    if (!/^[\w-]+\.html(#.*)?$/.test(href) || reduce) return;
    e.preventDefault();
    sessionStorage.setItem('kc-nav', '1');
    h.classList.add('no-loader', 'ld-drop');
    h.classList.remove('ld-done');
    requestAnimationFrame(function () { requestAnimationFrame(function () { h.classList.remove('ld-drop'); h.classList.add('ld-cover'); }); });
    setTimeout(function () { location.href = href; }, 760);
  });
  addEventListener('pageshow', function (e) { if (e.persisted) { h.classList.remove('ld-cover', 'ld-drop', 'no-loader'); h.classList.add('ld-done', 'go'); } });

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
  addEventListener('resize', onScroll);
  frame();

  /* ---------- carousels: drift on their own, like a marquee; arrows, swipe and drag still work ---------- */
  $$('.carousel').forEach(function (car) {
    var track = $('.car-track', car), prev = $('.prev', car), next = $('.next', car), bar = $('.car-progress', car), cnt = $('.car-count', car);
    var slides = [].slice.call(track.children), total = slides.length;
    // a second set of the photos after the first, so the drift loops without a jump
    slides.forEach(function (s) { var c = s.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.removeAttribute('href'); if (c.tagName === 'A') c.setAttribute('tabindex', '-1'); track.appendChild(c); });
    $$('.zoomable', track).forEach(bindZoom);
    var gap = function () { return parseFloat(getComputedStyle(track).columnGap) || 16; };
    var step = function () { return slides[0].getBoundingClientRect().width + gap(); };
    var half = function () { return slides.length * step(); };
    var x = 0, paused = 0, visible = true, last = performance.now(), SPEED = 34; // pixels per second
    function wrap() { var hw = half(); if (x >= hw) x -= hw; if (x < 0) x += hw; }
    function show() {
      wrap();
      track.scrollLeft = x;
      var idx = (Math.floor((x + step() * 0.5) / step()) % total) + 1;
      if (cnt) cnt.textContent = ('0' + idx).slice(-2) + ' / ' + ('0' + total).slice(-2);
      if (bar) bar.style.setProperty('--p', Math.max(0.04, ((x % half()) + step()) / half()));
    }
    function tick(t) {
      var dt = Math.min(64, t - last); last = t;
      if (!reduce && visible && performance.now() > paused) { x += SPEED * dt / 1000; show(); }
      requestAnimationFrame(tick);
    }
    var hold = function (ms) { paused = performance.now() + (ms || 2500); };
    // arrows glide one photo along
    function glide(dir) {
      hold(4000);
      var from = x, to = Math.round((x + dir * step()) / step()) * step(), t0 = performance.now();
      (function g(t) { var p = Math.min(1, (t - t0) / 650), e = 1 - Math.pow(1 - p, 3); x = from + (to - from) * e; show(); if (p < 1) requestAnimationFrame(g); })(t0);
    }
    prev && prev.addEventListener('click', function () { glide(-1); });
    next && next.addEventListener('click', function () { glide(1); });
    // hover or touch pauses it; swiping on a phone moves it
    car.addEventListener('mouseenter', function () { paused = Infinity; });
    car.addEventListener('mouseleave', function () { hold(600); });
    track.addEventListener('scroll', function () { if (Math.abs(track.scrollLeft - x) > 2) { x = track.scrollLeft; hold(3000); show(); } }, { passive: true });
    track.addEventListener('touchstart', function () { hold(4000); }, { passive: true });
    var down = false, sx = 0, sl = 0, moved = 0;
    track.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') return; down = true; moved = 0; sx = e.clientX; sl = x; });
    addEventListener('pointermove', function (e) { if (!down) return; var d = e.clientX - sx; moved = Math.abs(d); if (moved > 4) track.classList.add('dragging'); x = sl - d; show(); });
    addEventListener('pointerup', function () { if (!down) return; down = false; track.classList.remove('dragging'); });
    track.addEventListener('click', function (e) { if (moved > 4) { e.preventDefault(); e.stopPropagation(); moved = 0; } }, true);
    track.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') glide(1); if (e.key === 'ArrowLeft') glide(-1); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(car);
    show();
    requestAnimationFrame(tick);
  });

  /* ---------- gallery lightbox ---------- */
  function bindZoom(f) {
    if (f._z) return; f._z = 1;
    f.addEventListener('click', function () { var i = $('img', f), lb = $('.lightbox'); $('img', lb).src = i.currentSrc || i.src; $('img', lb).alt = i.alt; lb.classList.add('on'); lb.setAttribute('aria-hidden', 'false'); });
  }
  var lb = $('.lightbox');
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
