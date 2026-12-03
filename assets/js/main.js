// Mobile navigation toggle
(function () {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("site-nav");
  if (!toggle || !nav) return;

  function setOpen(open) {
    nav.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }

  toggle.addEventListener("click", function () {
    setOpen(!nav.classList.contains("open"));
  });

  // Close the menu after choosing a link
  nav.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", function () {
      setOpen(false);
    });
  });

  // Close the menu with the Escape key
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") setOpen(false);
  });
})();

// Homepage: the header is transparent over the sky hero and turns solid
// once the page scrolls.
(function () {
  const header = document.querySelector(".site-header.over-hero");
  if (!header) return;
  function update() {
    header.classList.toggle("is-scrolled", window.scrollY > 8);
  }
  update();
  window.addEventListener("scroll", update, { passive: true });
})();

// Email links: also copy the address and say so. If the visitor has no
// mail app set up, a mailto link looks like it does nothing.
(function () {
  const links = document.querySelectorAll('a[href^="mailto:"]');
  if (!links.length) return;

  const toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  document.body.appendChild(toast);
  let timer = null;

  function show(text) {
    toast.textContent = text;
    toast.classList.add("is-visible");
    clearTimeout(timer);
    timer = setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 3200);
  }

  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    // Fallback for older browsers
    return new Promise(function (resolve, reject) {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      ok ? resolve() : reject();
    });
  }

  links.forEach(function (link) {
    link.addEventListener("click", function () {
      const address = link.getAttribute("href").replace("mailto:", "").split("?")[0];
      // The mailto link still opens the mail app if there is one
      copy(address).then(
        function () { show("Email address copied: " + address); },
        function () { show("Email me at " + address); }
      );
    });
  });
})();
