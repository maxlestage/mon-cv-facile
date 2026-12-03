// Le comportement du CV dans le navigateur : menu, lignes dépliables, section
// active, impression et choix de la langue. La page est rendue par Facile ;
// ce fichier ne fait que la rendre interactive.
(function () {
  "use strict";

  var STORAGE_KEY = "cv-locale";
  var SCROLL_KEY = "cv-scroll";

  function store(key, value, session) {
    try {
      (session ? sessionStorage : localStorage).setItem(key, value);
    } catch (e) {}
  }
  function read(key, session) {
    try {
      return (session ? sessionStorage : localStorage).getItem(key);
    } catch (e) {
      return null;
    }
  }

  // Changer de langue garde la position dans la page, comme avant.
  var saved = read(SCROLL_KEY, true);
  if (saved !== null) {
    try { sessionStorage.removeItem(SCROLL_KEY); } catch (e) {}
    window.scrollTo(0, parseInt(saved, 10) || 0);
  }

  document.querySelectorAll(".lang-btn[data-lang]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var lang = btn.getAttribute("data-lang");
      store(STORAGE_KEY, lang);
      if (btn.classList.contains("active")) return;
      store(SCROLL_KEY, String(window.scrollY), true);
      location.replace(btn.getAttribute("data-href"));
    });
  });

  // Menu ------------------------------------------------------------------
  var trigger = document.querySelector(".topbar-menu");
  var panel = document.getElementById("menu-panel");

  function setMenu(open) {
    if (!trigger || !panel) return;
    panel.hidden = !open;
    trigger.setAttribute("aria-expanded", open ? "true" : "false");
    trigger.textContent = trigger.getAttribute(open ? "data-open" : "data-closed");
    if (open) {
      var first = panel.querySelector(".menu-list a");
      if (first) first.focus();
    }
  }

  if (trigger && panel) {
    trigger.addEventListener("click", function () {
      setMenu(panel.hidden);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !panel.hidden) {
        setMenu(false);
        trigger.focus();
      }
    });
    panel.querySelectorAll(".menu-list a").forEach(function (a) {
      a.addEventListener("click", function () {
        setMenu(false);
      });
    });
  }

  // Lignes dépliables -----------------------------------------------------
  document.querySelectorAll(".exp-row").forEach(function (row) {
    var exp = row.closest(".exp");
    var target = document.getElementById(row.getAttribute("aria-controls"));
    var toggle = row.querySelector(".exp-toggle");
    row.addEventListener("click", function () {
      var open = row.getAttribute("aria-expanded") !== "true";
      row.setAttribute("aria-expanded", open ? "true" : "false");
      if (target) target.hidden = !open;
      if (exp) exp.classList.toggle("is-open", open);
      if (toggle) toggle.textContent = row.getAttribute(open ? "data-less" : "data-more");
    });
  });

  // Section active dans le menu ------------------------------------------
  var links = Array.prototype.slice.call(document.querySelectorAll(".menu-list a[data-section]"));
  var sections = links
    .map(function (a) { return document.getElementById(a.getAttribute("data-section")); })
    .filter(Boolean);

  function setActive(id) {
    links.forEach(function (a) {
      if (a.getAttribute("data-section") === id) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }

  if (sections.length) {
    setActive(sections[0].id);
    if ("IntersectionObserver" in window) {
      var observer = new IntersectionObserver(
        function (entries) {
          var visible = entries
            .filter(function (e) { return e.isIntersecting; })
            .sort(function (a, b) { return b.intersectionRatio - a.intersectionRatio; });
          if (visible[0]) setActive(visible[0].target.id);
        },
        { rootMargin: "-25% 0px -60% 0px", threshold: [0, 0.25, 0.5, 1] }
      );
      sections.forEach(function (el) { observer.observe(el); });
    }
  }

  // Télécharger le CV : la version imprimable du navigateur ---------------
  document.querySelectorAll("[data-print]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      window.print();
    });
  });
})();
