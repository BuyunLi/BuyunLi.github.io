// Research page: topic filter and BibTeX copy. The page works without either.
(function () {
  var bar = document.querySelector('.filters');
  if (bar) {
    var buttons = bar.querySelectorAll('button');
    var papers = document.querySelectorAll('.paper');
    var groups = document.querySelectorAll('.pgroup');
    var status = document.getElementById('filter-status');
    var apply = function (theme, announce) {
      var shown = 0;
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.filter === theme)); });
      papers.forEach(function (p) {
        p.hidden = theme !== 'all' && p.dataset.theme !== theme;
        if (!p.hidden) shown++;
      });
      groups.forEach(function (g) { g.hidden = !g.querySelector('.paper:not([hidden])'); });
      if (announce) status.textContent = shown + (shown === 1 ? ' paper shown' : ' papers shown');
    };
    bar.hidden = false;
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (b) apply(b.dataset.filter, true);
    });
    // A link to a specific paper must never land on a filtered-out one.
    window.addEventListener('hashchange', function () {
      var t = document.getElementById(location.hash.slice(1));
      if (t && t.hidden) { apply('all'); t.scrollIntoView(); }
    });
  }

  if (navigator.clipboard) {
    document.querySelectorAll('.copy').forEach(function (b) {
      b.hidden = false;
      b.addEventListener('click', function () {
        navigator.clipboard.writeText(b.parentNode.querySelector('code').textContent).then(
          function () { b.textContent = 'Copied'; },
          function () { b.textContent = 'Copy failed. Select the text instead.'; }
        ).then(function () { setTimeout(function () { b.textContent = 'Copy BibTeX'; }, 2000); });
      });
    });
  }
})();
