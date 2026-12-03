// Le comportement du CV dans le navigateur : menu, lignes dépliables, section
// active, impression et choix de la langue. La page est rendue par Facile ;
// ce fichier ne fait que la rendre interactive.
(function () {
  "use strict";

  window.__cvAnim = true;
  var STORAGE_KEY = "cv-locale";
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var EASE = "cubic-bezier(0.2, 0.7, 0.2, 1)";

  // Ouvre ou ferme un panneau en animant sa hauteur (instantané sans animation).
  function slide(el, open, done) {
    if (calm || !el.animate) {
      el.hidden = !open;
      if (done) done();
      return;
    }
    if (el._anim) el._anim.cancel();
    el.hidden = false;
    var h = el.scrollHeight;
    var pb = getComputedStyle(el).paddingBottom;
    var shut = { height: "0px", paddingBottom: "0px", opacity: 0 };
    var full = { height: h + "px", paddingBottom: pb, opacity: 1 };
    el.style.overflow = "hidden";
    var a = el.animate(open ? [shut, full] : [full, shut],
      { duration: open ? 420 : 300, easing: EASE }
    );
    el._anim = a;
    a.onfinish = function () {
      el._anim = null;
      el.style.overflow = "";
      if (!open) el.hidden = true;
      if (done) done();
    };
  }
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
    if (open && !calm && panel.animate) {
      panel.animate(
        [{ opacity: 0, transform: "translate(-50%, -8px) scale(0.98)" }, { opacity: 1, transform: "translate(-50%, 0) scale(1)" }],
        { duration: 260, easing: EASE }
      );
      panel.querySelectorAll(".menu-list li").forEach(function (li, i) {
        li.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], {
          duration: 320, delay: 40 + i * 35, easing: EASE, fill: "backwards"
        });
      });
    }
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
      if (target) slide(target, open);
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

  // Apparition des blocs au défilement ---------------------------------
  var groups = [
    ".section > h2", ".brief-note p", ".meta-grid li", ".exp", ".skill-row",
    ".strength", ".other-list li", ".contact-list li", ".footer"
  ];
  var revealed = [];
  groups.forEach(function (sel) {
    document.querySelectorAll(sel).forEach(function (el) {
      el.classList.add("reveal");
      revealed.push(el);
    });
  });
  if (calm || !("IntersectionObserver" in window)) {
    revealed.forEach(function (el) { el.classList.add("in"); });
  } else {
    var seen = new IntersectionObserver(
      function (entries) {
        // Ceux qui arrivent ensemble apparaissent l'un après l'autre.
        entries
          .filter(function (e) { return e.isIntersecting; })
          .forEach(function (e, n) {
            e.target.style.setProperty("--i", Math.min(n, 8));
            e.target.classList.add("in");
            seen.unobserve(e.target);
          });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    revealed.forEach(function (el) { seen.observe(el); });
  }

  // Barre de lecture ------------------------------------------------------
  var bar = document.querySelector(".reading-progress");
  if (bar) {
    var ticking = false;
    var update = function () {
      ticking = false;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, window.scrollY / max) : 0) + ")";
    };
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  // Télécharger le CV : la version imprimable du navigateur ---------------
  document.querySelectorAll("[data-print]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      window.print();
    });
  });
})();
