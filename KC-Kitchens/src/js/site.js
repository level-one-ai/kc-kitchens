/* KC Kitchens & Bathrooms: loading screen, page changes, header, scroll motion and carousels.
   One frame owner: a single requestAnimationFrame loop drives everything tied to the scroll, and only
   transform, opacity and clip-path change. The page always scrolls freely. */
(function () {
  var h = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };

  /* ---------- loading screen (first visit to the home page) and page changes ---------- */
  var loader = $('#loader');

  // the counter: 001 to 100, one number at a time. It holds at 90 until the page has loaded.
  function counter(el, done) {
    var bar = $('.ld-bar', loader), t0 = performance.now(), MIN = reduce ? 200 : 2200, loaded = document.readyState === 'complete', n = 0;
    if (!loaded) addEventListener('load', function () { loaded = true; });
    setTimeout(function () { loaded = true; }, 5000); // never hold the page longer than this
    (function step(t) {
      var target = Math.max(1, Math.round(Math.min(1, (t - t0) / MIN) * 100));
      if (!loaded) target = Math.min(target, 90);
      if (n < target) n += 1;
      el.textContent = ('00' + n).slice(-3);
      bar.style.setProperty('--p', n / 100);
      if (n < 100) requestAnimationFrame(step); else setTimeout(done, 380);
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
    requestAnimationFrame(function () { requestAnimationFrame(lift); });
  } else {
    sessionStorage.setItem('kc-seen', '1');
    counter($('.ld-count', loader), function () {
      heroReady(function () { h.classList.add('ld-hide'); setTimeout(lift, reduce ? 0 : 380); });
    });
  }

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

  /* ---------- menu ---------- */
  var head = $('#head'), heroTone = head.getAttribute('data-hero-tone');
  var btn = $('.menu-btn'), drawer = $('.drawer');
  btn.addEventListener('click', function () {
    var open = !h.classList.contains('menu-open');
    h.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', String(open));
    drawer.setAttribute('aria-hidden', String(!open));
  });

  /* ---------- things that move with the scroll ---------- */
  var hero = $('[data-hero]'), heroCopy = $('.hero-copy'), heroParts = $$('[data-hero-part]'), heroImg = $('[data-hero-img] img');
  var ph = $('[data-page-hero]'), phCopy = $('[data-ph-copy]'), phImg = $('[data-ph-img]');
  var first = $('[data-sheet]');
  var scrubs = $$('[data-scrub]').map(function (el) { return { el: el, lines: $$('.ln > span', el) }; });
  var parallax = $$('[data-parallax]').map(function (el) { return { el: el, k: parseFloat(el.getAttribute('data-parallax')) || 0.1 }; });

  // blocks that rise once when they come into view
  var rises = $$('[data-rise]');
  if ('IntersectionObserver' in window && !reduce) {
    rises.forEach(function (el) { el.style.opacity = 0; el.style.transform = 'translate3d(0,40px,0)'; el.style.transition = 'opacity 1s cubic-bezier(.22,.8,.24,1), transform 1.1s cubic-bezier(.22,.8,.24,1)'; });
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
  }
  function count(el) {
    var to = Number(el.getAttribute('data-count')), suf = el.getAttribute('data-suffix') || '', t0 = performance.now(), ms = 1400;
    (function step(t) { var p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(e * to) + suf; if (p < 1) requestAnimationFrame(step); })(t0);
  }

  var lastY = scrollY, ticking = false;
  function frame() {
    ticking = false;
    var vh = innerHeight, y = scrollY, hh = head.offsetHeight;

    // header: clear over the photo, paper once the first panel reaches it; tucks away going down
    var tone = 'paper';
    var top = hero || ph;
    if (top && first && first.getBoundingClientRect().top > hh) tone = heroTone;
    if (head.getAttribute('data-tone') !== tone) head.setAttribute('data-tone', tone);
    head.classList.toggle('away', y > lastY + 2 && y > vh && !h.classList.contains('menu-open'));
    if (y < lastY - 2 || y < vh) head.classList.remove('away');
    lastY = y;

    if (reduce || !first) return;
    var ft = first.getBoundingClientRect().top;
    // the first panel slides up over the photo with a rounded top that flattens as it docks (Kultus)
    var dock = clamp(1 - (ft - hh) / (vh * 0.35));
    first.style.setProperty('--r-now', 'calc(var(--r-sheet) * ' + (1 - dock).toFixed(3) + ')');
    var p = clamp((vh - ft) / (vh * 0.8)); // 0 while the panel is below the screen, 1 when it is near the top

    if (hero && ft > -50) {
      // home: the KC and the words sink and fade, the photo leans in (after Kultus)
      // the 'translate' property and the copy's opacity, so the intro animations (transform) stay untouched
      heroParts.forEach(function (el, i) { el.style.translate = '0 ' + (p * (60 + i * 26)).toFixed(1) + 'px'; });
      heroCopy.style.opacity = (1 - p * 1.3).toFixed(3);
      if (heroImg) heroImg.style.scale = (1 + p * 0.08).toFixed(4);
    }
    if (ph && ft > -50) {
      phCopy.style.transform = 'translate3d(0,' + (-p * 70).toFixed(1) + 'px,0)';
      phCopy.style.opacity = (1 - p * 1.2).toFixed(3);
      phImg.style.scale = (1 + p * 0.06).toFixed(4);
    }

    for (var i = 0; i < scrubs.length; i++) {
      var s = scrubs[i], r = s.el.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh + 50) continue;
      var q0 = clamp((vh - r.top) / (vh * 0.42));
      for (var j = 0; j < s.lines.length; j++) {
        var q = clamp(q0 * 1.6 - j * 0.22);
        s.lines[j].style.transform = 'translate3d(0,' + ((1 - q) * 105).toFixed(2) + '%,0)';
      }
    }
    for (i = 0; i < parallax.length; i++) {
      var pl = parallax[i], pb = pl.el.parentElement.getBoundingClientRect();
      if (pb.bottom < 0 || pb.top > vh) continue;
      pl.el.style.transform = 'translate3d(0,' + (((pb.top + pb.height / 2 - vh / 2) / vh) * -pl.k * 100).toFixed(2) + 'px,0)';
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  if (reduce) $$('.lines .ln > span').forEach(function (s) { s.style.transform = 'none'; });
  frame();

  /* ---------- carousels: they move on their own only, looping without a jump ---------- */
  $$('[data-carousel]').forEach(function (car) {
    var track = $('.car-track', car), slides = [].slice.call(track.children);
    if (!slides.length) return;
    // repeat the photos until the strip is at least twice as wide as the screen, then loop on one set
    var set = slides.length, copies = 0;
    while (track.scrollWidth < innerWidth * 2.2 && copies < 6) {
      slides.forEach(function (s) { var c = s.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.appendChild(c); });
      copies++;
    }
    var x = 0, visible = true, last = performance.now(), SPEED = 32; // pixels per second
    var setWidth = function () { var all = track.children; return all[set] ? all[set].offsetLeft - all[0].offsetLeft : track.scrollWidth / 2; };
    var w = setWidth();
    addEventListener('resize', function () { w = setWidth(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(car);
    (function tick(t) {
      var dt = Math.min(64, t - last); last = t;
      if (!reduce && visible && w > 0) {
        x += (SPEED * dt) / 1000;
        if (x >= w) x -= w;
        track.style.transform = 'translate3d(' + (-x).toFixed(2) + 'px,0,0)';
      }
      requestAnimationFrame(tick);
    })(last);
  });

  /* ---------- photo lightbox ---------- */
  var lb = $('.lightbox');
  document.addEventListener('click', function (e) {
    var f = e.target.closest && e.target.closest('.zoomable');
    if (!f || !lb) return;
    var i = $('img', f); $('img', lb).src = i.currentSrc || i.src; $('img', lb).alt = i.alt;
    lb.classList.add('on'); lb.setAttribute('aria-hidden', 'false');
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
