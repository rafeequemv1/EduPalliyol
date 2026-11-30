/* Shared site behaviour: mobile menu, "Who it's for" menu, header scroll state,
   install links and the features page switcher. */

/* Set this to the Chrome Web Store URL once the extension is published.
   Until then every install button points to the install steps on the home page. */
var STORE_URL = "";

(function () {
  // The home link knows where the site root is (also when it's served from a sub-folder).
  var logo = document.querySelector(".site-header .logo");
  var home = ((logo && logo.getAttribute("href")) || "/").replace(/#.*$/, "");
  document.querySelectorAll("a[data-store]").forEach(function (a) {
    if (STORE_URL) {
      a.href = STORE_URL;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    } else {
      a.href = home + "#install";
    }
  });

  var header = document.querySelector(".site-header");
  if (!header) return;
  var toggle = header.querySelector(".nav-toggle");
  var nav = header.querySelector(".site-nav");

  function setOpen(open) {
    header.classList.toggle("is-open", open);
    document.documentElement.classList.toggle("nav-open", open);
    if (toggle) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }
  }
  if (toggle && nav) {
    toggle.addEventListener("click", function () { setOpen(!header.classList.contains("is-open")); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) setOpen(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && header.classList.contains("is-open")) { setOpen(false); toggle.focus(); }
    });
    window.matchMedia("(min-width: 861px)").addEventListener("change", function (mq) { if (mq.matches) setOpen(false); });
  }

  document.querySelectorAll(".nav-menu").forEach(function (menu) {
    var btn = menu.querySelector(".nav-menu-btn");
    if (!btn) return;
    function set(open) { menu.classList.toggle("is-open", open); btn.setAttribute("aria-expanded", String(open)); }
    btn.addEventListener("click", function (e) { e.stopPropagation(); set(!menu.classList.contains("is-open")); });
    document.addEventListener("click", function (e) { if (!menu.contains(e.target)) set(false); });
    menu.addEventListener("keydown", function (e) { if (e.key === "Escape") { set(false); btn.focus(); } });
  });

  function onScroll() { header.classList.toggle("is-scrolled", window.scrollY > 8); }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
})();

/* Features page: one panel at a time, chosen from the sidebar, cards, the
   mobile select or the address (#rules, #recover …). */
(function () {
  var panels = document.querySelectorAll(".md-panel[data-panel]");
  if (!panels.length) return;
  var navItems = document.querySelectorAll(".md-nav-item[data-feature]");
  var select = document.getElementById("md-feature-select");
  var crumb = document.getElementById("features-crumb");

  function show(id, push) {
    var found = false;
    panels.forEach(function (p) {
      var on = p.getAttribute("data-panel") === id;
      p.classList.toggle("is-active", on);
      if (on) { found = true; if (crumb) crumb.textContent = p.getAttribute("data-title") || "Features"; }
    });
    if (!found) return show("overview", false);
    navItems.forEach(function (a) {
      var on = a.getAttribute("data-feature") === id;
      a.classList.toggle("is-active", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    if (select) select.value = id;
    if (push) history.pushState(null, "", id === "overview" ? location.pathname : "#" + id);
    var detail = document.getElementById("features-detail");
    if (push && detail && window.innerWidth < 960) detail.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-feature]");
    if (!t || t.tagName === "OPTION") return;
    e.preventDefault();
    show(t.getAttribute("data-feature"), true);
    if (t.classList.contains("md-overview-card") || t.classList.contains("md-next")) window.scrollTo({ top: 0, behavior: "smooth" });
  });
  if (select) select.addEventListener("change", function () { show(select.value, true); });
  window.addEventListener("popstate", function () { show(location.hash.slice(1) || "overview", false); });
  show(location.hash.slice(1) || "overview", false);
})();
