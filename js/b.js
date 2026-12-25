/* highlight the top link for the section on screen; a clicked link stays lit until you scroll */
(function () {
  var links = [].slice.call(document.querySelectorAll('.nav a.lk'));
  var pairs = links.map(function (a) { return [a, document.querySelector(a.getAttribute('href'))]; });
  var held = false;
  function mark(current) {
    links.forEach(function (a) {
      if (a === current) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  function spy() {
    if (held) return; /* a clicked link stays lit until you scroll yourself */
    var line = innerHeight * 0.4, current = null;
    pairs.forEach(function (p) { if (p[1] && p[1].getBoundingClientRect().top < line) current = p[0]; });
    if (scrollY > 40 && innerHeight + scrollY >= document.documentElement.scrollHeight - 4) current = links[links.length - 1];
    mark(current);
  }
  /* the top links scroll the page without changing the address, so a reload starts at the top */
  var sections = ['#top', '#work', '#repos', '#stack', '#contact'];
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (sections.indexOf(location.hash) > -1) {
    history.replaceState(null, '', location.pathname + location.search);
    var toTop = function () { window.scrollTo({ top: 0, behavior: 'instant' }); };
    toTop();
    addEventListener('load', toTop);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a || sections.indexOf(a.getAttribute('href')) < 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    if (a.getAttribute('href') === '#top') window.scrollTo({ top: 0 });
    else target.scrollIntoView();
    var match = links.filter(function (l) { return l.getAttribute('href') === a.getAttribute('href'); })[0];
    held = !!match;
    if (match) mark(match);
  });
  ['wheel', 'touchmove', 'keydown', 'mousedown'].forEach(function (type) {
    addEventListener(type, function (e) {
      if (e.target.closest && e.target.closest('a[href^="#"]')) return;
      held = false;
    }, { passive: true });
  });
  addEventListener('scroll', spy, { passive: true });
  addEventListener('resize', spy);
  spy();

  /* a closed details panel must not be reachable by keyboard or screen reader */
  var drawer = document.getElementById('drawer');
  if (drawer) {
    var sync = function () {
      var open = drawer.classList.contains('on');
      drawer.inert = !open;
      var close = drawer.querySelector('.x');
      if (open && close && !drawer.contains(document.activeElement)) close.focus();
    };
    new MutationObserver(sync).observe(drawer, { attributes: true, attributeFilter: ['class'] });
    sync();
  }
})();

// gentle reveal as you scroll: only for things still below the screen, so nothing already visible blinks
(function () {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var items = [].filter.call(document.querySelectorAll('#work .sh, #work .proj, #repos .sh, #repos .idx-sub, #repos .idx li, #repos .idx-all, #stack .sh, #stackg > *, #contact .cta'),
    function (el) { return el.getBoundingClientRect().top > innerHeight; });
  var io = new IntersectionObserver(function (entries) {
    var n = 0;
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target, wait = Math.min(n++ * 70, 350);
      io.unobserve(el);
      el.style.transitionDelay = wait + 'ms';
      el.classList.add('sr-in');
      setTimeout(function () { el.classList.remove('sr', 'sr-in'); el.style.transitionDelay = ''; }, wait + 700);
    });
  }, { rootMargin: '0px 0px -6% 0px' });
  items.forEach(function (el) { el.classList.add('sr'); io.observe(el); });
})();

// Contact form in a pop-up window. Turnstile is only loaded once it is opened.
(function () {
  var f = document.getElementById('cf'), dlg = document.getElementById('cf-dlg'), opener = document.getElementById('cf-open');
  if (!f || !dlg || !opener) return;
  if (!dlg.showModal) { opener.hidden = true; return; }
  var out = document.getElementById('cf-msg'), btn = f.querySelector('[type=submit]'), done = document.getElementById('cf-done');
  var fields = [f.elements.name, f.elements.email, f.elements.message];
  var token = '', widget, loading = false, number = '';

  // What is wrong with one field, in words, or '' when it is fine.
  function problem(el) {
    var v = el.value.trim();
    if (el.name === 'name') return v ? '' : 'Please add your name.';
    if (el.name === 'email') {
      if (!v) return 'Please add your email, so I can reply.';
      return /^[^@\s,;<>"]+@[^@\s,;<>"]+\.[a-z]{2,}$/i.test(v) ? '' : 'That email address does not look complete.';
    }
    if (!v) return 'Please write a message.';
    var left = 10 - v.length;
    return left > 0 ? 'A little more please: ' + left + ' more character' + (left > 1 ? 's' : '') + '.' : '';
  }
  function show(el, msg) {
    document.getElementById('cf-' + el.name + '-e').textContent = msg;
    if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
  }
  fields.forEach(function (el) {
    // Complain only after they leave a field they typed in; clear it as soon as it is fixed.
    el.addEventListener('blur', function () { if (el.value) show(el, problem(el)); });
    el.addEventListener('input', function () { if (el.getAttribute('aria-invalid')) show(el, problem(el)); out.textContent = ''; });
  });

  function load() {
    if (loading) return;
    loading = true;
    window.cfReady = function () {
      widget = window.turnstile.render('#cf-ts', {
        sitekey: f.getAttribute('data-sitekey'),
        size: 'flexible',
        action: 'contact',
        theme: document.documentElement.dataset.theme === 'night' ? 'dark' : 'light',
        callback: function (t) { token = t; out.textContent = ''; },
        'expired-callback': function () { token = ''; }
      });
    };
    var s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=cfReady';
    s.async = true;
    s.onerror = function () { loading = false; out.textContent = 'The human check did not load. Please close this and try again.'; };
    document.head.appendChild(s);
  }

  opener.addEventListener('click', function () {
    f.hidden = false;
    done.hidden = true;
    dlg.showModal();
    load();
    if (!number) {
      number = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
      // Log the press: the number only. A failure never stops the form.
      try { navigator.sendBeacon('https://enquiry-alert.vercel.app/api/press', number); } catch (x) {}
    }
  });
  dlg.addEventListener('click', function (e) {
    // The close buttons, or a tap on the dimmed page outside the window.
    if (e.target.closest('[data-close]')) return dlg.close();
    if (e.target !== dlg) return;
    var r = dlg.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close();
  });

  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var first = null;
    fields.forEach(function (el) { var m = problem(el); show(el, m); if (m && !first) first = el; });
    if (first) { out.textContent = ''; first.focus(); return; }
    if (!token) { out.textContent = 'Just checking you are human. Tick the box above if you see one.'; load(); return; }
    btn.disabled = true;
    btn.textContent = 'Sending…';
    out.textContent = '';
    var d = { name: f.elements.name.value, email: f.elements.email.value.trim(), message: f.elements.message.value.trim(), website: f.elements.website.value, token: token, number: number };
    fetch('https://enquiry-alert.vercel.app/api/contact', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(d) })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.text();
      })
      .then(function (n) {
        document.getElementById('cf-done-text').textContent = 'Thanks, I will be in touch.' + (/^\d{6}$/.test(n) ? ' Your enquiry number is #' + n + '.' : '');
        f.reset();
        number = '';
        f.hidden = true;
        done.hidden = false;
        done.querySelector('h3').focus();
      })
      .catch(function () { out.textContent = 'That did not send. Your message is still here, so please try again.'; })
      .then(function () {
        btn.disabled = false;
        btn.textContent = 'Send message';
        token = '';
        if (widget !== undefined) window.turnstile.reset(widget);
      });
  });
})();
