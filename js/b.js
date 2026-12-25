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
    target.scrollIntoView();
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
})();
