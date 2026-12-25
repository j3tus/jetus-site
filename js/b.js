/* highlight the top link for the section on screen */
(function () {
  var links = [].slice.call(document.querySelectorAll('.nav a.lk'));
  var pairs = links.map(function (a) { return [a, document.querySelector(a.getAttribute('href'))]; });
  function spy() {
    var line = innerHeight * 0.4, current = null;
    pairs.forEach(function (p) { if (p[1] && p[1].getBoundingClientRect().top < line) current = p[0]; });
    if (scrollY > 40 && innerHeight + scrollY >= document.documentElement.scrollHeight - 4) current = links[links.length - 1];
    links.forEach(function (a) {
      if (a === current) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  addEventListener('scroll', spy, { passive: true });
  addEventListener('resize', spy);
  spy();
})();
