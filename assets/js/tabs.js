// Homepage section tabs. Clicking a tile shows that section's panel instead of
// scrolling through one long page. Links like #work, #about, and #contact
// (from the header or from project pages) open the matching tab.
(function () {
  const explore = document.getElementById("explore");
  if (!explore) return;

  const tabs = Array.from(explore.querySelectorAll('[role="tab"]'));
  const bar = explore.querySelector(".section-tabs");

  // Slide the highlight pill under the active tab
  function moveIndicator(instant) {
    const active = bar.querySelector(".section-tab.is-active");
    if (!active) return;
    if (instant) bar.classList.add("no-anim");
    bar.style.setProperty("--ind-x", active.offsetLeft + "px");
    bar.style.setProperty("--ind-w", active.offsetWidth + "px");
    bar.classList.add("has-indicator");
    if (instant) {
      requestAnimationFrame(function () {
        bar.classList.remove("no-anim");
      });
    }
  }
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // URL hash -> tab name
  const routes = {
    work: "analytics",
    analytics: "analytics",
    products: "products",
    hobbies: "hobbies",
    travel: "hobbies",
    photos: "hobbies",
    drinks: "hobbies",
    about: "about",
    contact: "contact"
  };

  function activate(name, opts) {
    opts = opts || {};
    tabs.forEach(function (tab) {
      const on = tab.dataset.tab === name;
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(tab.getAttribute("aria-controls"));
      panel.classList.toggle("is-active", on);
      if (on && opts.focus) tab.focus();
    });
    moveIndicator(opts.instant);
    // Let other scripts (e.g. the travel map) know which tab is showing
    document.dispatchEvent(new CustomEvent("tab:shown", { detail: name }));
    if (opts.hash) history.replaceState(null, "", "#" + name);
    if (opts.scroll) {
      explore.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    }
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener("click", function () {
      activate(tab.dataset.tab, { hash: true });
    });
    // Arrow keys move between tabs
    tab.addEventListener("keydown", function (e) {
      let next = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % tabs.length;
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i - 1 + tabs.length) % tabs.length;
      if (e.key === "Home") next = 0;
      if (e.key === "End") next = tabs.length - 1;
      if (next === null) return;
      e.preventDefault();
      activate(tabs[next].dataset.tab, { focus: true, hash: true });
    });
  });

  // In-page links (header nav, hero buttons) open the right tab
  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    const name = routes[link.getAttribute("href").slice(1)];
    if (!name) return;
    link.addEventListener("click", function (e) {
      e.preventDefault();
      activate(name, { hash: true, scroll: true });
    });
  });

  // Back/forward buttons
  window.addEventListener("hashchange", function () {
    const name = routes[location.hash.slice(1)];
    if (!name) return;
    activate(name);
    // Let the browser finish its own hash handling first
    requestAnimationFrame(function () {
      explore.scrollIntoView({ block: "start" });
    });
  });

  moveIndicator(true);
  window.addEventListener("resize", function () {
    moveIndicator(true);
  });
  // Web fonts change the tab widths once they load
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      moveIndicator(true);
    });
  }

  // Arriving with a hash, e.g. from a project page's "All work" link
  const initial = routes[location.hash.slice(1)];
  // A hash that points inside a tab panel (e.g. #hobby-anime): open that tab, then jump to it
  const inner = !initial && location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  const innerPanel = inner && inner.closest(".tab-panel");
  if (innerPanel) {
    const tab = document.querySelector('[aria-controls="' + innerPanel.id + '"]');
    if (tab) activate(tab.dataset.tab, { instant: true });
    requestAnimationFrame(function () {
      inner.scrollIntoView({ block: "start" });
    });
  }
  if (initial) {
    activate(initial, { instant: true });
    // Wait a frame so layout is ready before scrolling
    requestAnimationFrame(function () {
      explore.scrollIntoView({ block: "start" });
    });
  }
})();
