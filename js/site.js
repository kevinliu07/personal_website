// Light/dark switch and scroll-past-the-edge page navigation.
(function () {
  var root = document.documentElement;

  /* ---------- light / dark ---------- */
  // The starting theme is set by a tiny script in <head> (saved choice, else the
  // system setting) so the page never flashes the wrong colours.
  var toggle = document.querySelector(".theme");
  function saved() {
    try { return localStorage.getItem("theme"); } catch (e) { return null; }
  }
  function label() {
    if (!toggle) return;
    var dark = root.dataset.theme === "dark";
    toggle.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    toggle.title = dark ? "Light mode" : "Dark mode";
  }
  function setTheme(next) {
    root.classList.add("no-trans"); // swap colours instantly, no half-faded links
    root.dataset.theme = next;
    label();
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { root.classList.remove("no-trans"); });
    });
  }
  label();
  if (toggle) {
    toggle.addEventListener("click", function () {
      var next = root.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem("theme", next); } catch (e) {}
      setTheme(next);
    });
  }
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function (e) {
    if (!saved()) setTheme(e.matches ? "dark" : "light");
  });

  /* ---------- scroll past the bottom (or top) to change page ---------- */
  // Desktop mouse/trackpad only; on phones the chevron is just a link.
  var next = document.body.dataset.next || "";
  var prev = document.body.dataset.prev || "";
  var chevron = document.querySelector(".next");

  var EDGE = 24; // px from the edge that counts as "at the edge"
  var DWELL = 250; // ms you must sit at an edge before a scroll counts
  var QUIET = 180; // ms of no wheel input that marks the end of a gesture

  function atBottom() {
    return window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - EDGE;
  }
  function atTop() {
    return window.scrollY <= EDGE;
  }

  // Only show the chevron once you've reached the bottom.
  function syncChevron() {
    if (chevron) chevron.classList.toggle("hide", !atBottom());
  }
  syncChevron();
  window.addEventListener("scroll", syncChevron, { passive: true });
  window.addEventListener("resize", syncChevron);

  var touchy =
    "ontouchstart" in window ||
    navigator.maxTouchPoints > 0 ||
    window.matchMedia("(max-width: 640px)").matches;
  if (touchy || (!next && !prev)) return;

  // Ignore leftover trackpad momentum from the scroll that brought us here.
  var lockedUntil = 0;
  try {
    if (sessionStorage.getItem("kl-scroll-nav")) {
      sessionStorage.removeItem("kl-scroll-nav");
      lockedUntil = Date.now() + 900;
    }
  } catch (e) {}

  var bottomSince = atBottom() ? Date.now() : 0;
  var topSince = atTop() ? Date.now() : 0;
  var lastWheel = 0;
  var leaving = false;

  function go(url) {
    leaving = true;
    try { sessionStorage.setItem("kl-scroll-nav", "1"); } catch (e) {}
    window.location.href = url;
  }

  window.addEventListener(
    "wheel",
    function (e) {
      var now = Date.now();
      var fresh = now - lastWheel > QUIET; // true when this event starts a new gesture
      lastWheel = now;
      if (leaving || now < lockedUntil) return;

      if (atBottom()) bottomSince = bottomSince || now;
      else bottomSince = 0;
      if (atTop()) topSince = topSince || now;
      else topSince = 0;

      // Require a brand new gesture after resting at the edge, so one long
      // fling down a page doesn't also skip the next one.
      if (!fresh) return;
      if (e.deltaY > 0 && next && bottomSince && now - bottomSince >= DWELL) go(next);
      else if (e.deltaY < 0 && prev && topSince && now - topSince >= DWELL) go(prev);
    },
    { passive: true }
  );
})();
