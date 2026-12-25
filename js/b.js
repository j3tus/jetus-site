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

// Contact form: Turnstile is only loaded when the form is nearly on screen.
(function () {
  var f = document.getElementById('cf');
  var opener = document.getElementById('cf-open'), number = '';
  if (!f || !opener) return;
  var out = document.getElementById('cf-msg'), btn = f.querySelector('button'), token = '', widget, loading = false;
  function load() {
    if (loading) return;
    loading = true;
    window.cfReady = function () {
      widget = window.turnstile.render('#cf-ts', {
        sitekey: f.getAttribute('data-sitekey'),
        size: 'flexible',
        action: 'contact',
        callback: function (t) { token = t; },
        'expired-callback': function () { token = ''; }
      });
    };
    var s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=cfReady';
    s.async = true;
    s.onerror = function () { out.textContent = 'The human check did not load. Please refresh the page and try again.'; };
    document.head.appendChild(s);
  }
  // The form stays closed, and Turnstile unloaded, until the button is pressed.
  opener.addEventListener('click', function () {
    var open = f.hidden;
    f.hidden = !open;
    opener.setAttribute('aria-expanded', String(open));
    if (!open) return;
    load();
    if (!number) {
      number = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
      // Log the press: the number only. A failure never stops the form.
      try { navigator.sendBeacon('https://enquiry-alert.vercel.app/api/press', number); } catch (x) {}
    }
    f.elements.name.focus({ preventScroll: true });
    f.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!f.checkValidity()) { out.textContent = 'Please add your name, a valid email and a message of at least 10 characters.'; return; }
    if (!token) { out.textContent = 'Please wait for the human check to finish.'; load(); return; }
    btn.disabled = true;
    out.textContent = 'Sending…';
    var d = { name: f.elements.name.value, email: f.elements.email.value, message: f.elements.message.value, website: f.elements.website.value, token: token, number: number };
    fetch('https://enquiry-alert.vercel.app/api/contact', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(d) })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.text();
      })
      .then(function (n) {
        f.reset();
        number = '';
        out.textContent = /^\d{6}$/.test(n) ? 'Thanks, your message is sent. Your enquiry number is #' + n + '.' : 'Thanks, your message is sent.';
      })
      .catch(function () { out.textContent = 'That did not send. Please try again.'; })
      .then(function () { btn.disabled = false; token = ''; if (widget !== undefined) window.turnstile.reset(widget); });
  });
})();
