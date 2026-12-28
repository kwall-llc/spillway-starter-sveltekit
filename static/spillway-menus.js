/*
 * The main menu's sub-menus (<details> in .site-header .site-nav) open from the keyboard without this script. With it, Escape
 * closes the open one (focus back on its summary when it was inside), a click outside the menu closes it, and one is open at a
 * time. The same behavior as frameMenuDisclosures in @spillway-cms/client, for pages sent without the framework's client scripts.
 */
(function () {
  var nav = document.querySelector('.site-header .site-nav');
  if (!nav) return;
  function open() {
    return Array.prototype.filter.call(nav.querySelectorAll('details'), function (d) {
      return d.open;
    });
  }
  // `toggle` does not bubble: listen while it is captured on the way down.
  nav.addEventListener(
    'toggle',
    function (e) {
      var d = e.target;
      if (!d || !d.open) return;
      open().forEach(function (o) {
        if (o !== d && !o.contains(d)) o.open = false;
      });
    },
    true,
  );
  document.addEventListener('click', function (e) {
    open().forEach(function (d) {
      if (!d.contains(e.target)) d.open = false;
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' && e.key !== 'Esc') return;
    var list = open();
    var last = list[list.length - 1];
    if (!last) return;
    var inside = last.contains(document.activeElement);
    last.open = false;
    if (inside) {
      var s = last.querySelector('summary');
      if (s) s.focus();
    }
    e.preventDefault();
  });
})();
