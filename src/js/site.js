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

  // the counter: three rolling digit columns (reference video), driven by real loading but never under 1.8s
  function counter(el, done) {
    el.innerHTML = [0, 1, 2].map(function () { var c = '<span class="col">'; for (var d = 0; d <= 9; d++) c += '<span>' + d + '</span>'; return c + '</span>'; }).join('');
    var cols = $$('.col', el), bar = $('.ld-bar', loader), t0 = performance.now(), MIN = reduce ? 200 : 1800, shown = 0, loaded = document.readyState === 'complete';
    if (!loaded) addEventListener('load', function () { loaded = true; });
    setTimeout(function () { loaded = true; }, 5000); // never hold the page longer than this
    (function step(t) {
      var time = Math.min(1, (t - t0) / MIN);
      var target = loaded ? time : Math.min(time, 0.9); // wait at 90 until the page has loaded
      shown += (target - shown) * 0.12;
      if (target === 1 && 1 - shown < 0.004) shown = 1;
      var n = Math.round(shown * 100), s = ('00' + n).slice(-3);
      cols.forEach(function (c, i) { c.style.transform = 'translateY(' + (-Number(s[i]) * 10) + '%)'; });
      bar.style.setProperty('--p', shown);
      if (shown < 1) requestAnimationFrame(step); else setTimeout(done, 650);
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

  /* ---------- carousels ---------- */
  $$('.carousel').forEach(function (car) {
    var track = $('.car-track', car), prev = $('.prev', car), next = $('.next', car), bar = $('.car-progress', car), cnt = $('.car-count', car);
    var slides = [].slice.call(track.children), total = slides.length;
    var step = function () { return slides[0] ? slides[0].getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 16) : track.clientWidth; };
    function update() {
      var max = track.scrollWidth - track.clientWidth, x = track.scrollLeft;
      var idx = Math.min(total, Math.round(x / step()) + 1);
      if (cnt) cnt.textContent = ('0' + idx).slice(-2) + ' / ' + ('0' + total).slice(-2);
      if (bar) bar.style.setProperty('--p', max > 0 ? Math.max(0.06, (x + track.clientWidth) / track.scrollWidth) : 1);
      if (prev) prev.disabled = x < 4;
      if (next) next.disabled = x > max - 4;
    }
    prev && prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: 'smooth' }); });
    next && next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: 'smooth' }); });
    track.addEventListener('scroll', function () { requestAnimationFrame(update); }, { passive: true });
    addEventListener('resize', update);
    // drag with a mouse (touch scrolls natively)
    var down = false, sx = 0, sl = 0, moved = 0;
    track.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') return; down = true; moved = 0; sx = e.clientX; sl = track.scrollLeft; });
    addEventListener('pointermove', function (e) { if (!down) return; var d = e.clientX - sx; moved = Math.abs(d); if (moved > 4) track.classList.add('dragging'); track.scrollLeft = sl - d; });
    addEventListener('pointerup', function () { if (!down) return; down = false; track.classList.remove('dragging'); if (moved > 4) { var i = Math.round(track.scrollLeft / step()); track.scrollTo({ left: i * step(), behavior: 'smooth' }); } });
    track.addEventListener('click', function (e) { if (moved > 4) { e.preventDefault(); e.stopPropagation(); } }, true);
    track.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') next && next.click(); if (e.key === 'ArrowLeft') prev && prev.click(); });
    update();
  });

  /* ---------- gallery lightbox ---------- */
  var lb = $('.lightbox');
  $$('.zoomable').forEach(function (f) {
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
