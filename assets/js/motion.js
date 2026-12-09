// Motion layer for every page: kinetic headlines, scroll reveals, counting numbers
// and tilting work cards. Everything is skipped when the visitor prefers reduced motion,
// and nothing is hidden unless this script runs.
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!("IntersectionObserver" in window)) return;
  const root = document.documentElement;
  root.classList.add("motion");

  // 1. Kinetic headline: each word blurs and rises into place, one after another.
  function splitWords(el) {
    let n = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === 3) {
          const parts = child.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            const w = document.createElement("span");
            w.className = "kw";
            w.style.setProperty("--w", n++);
            w.textContent = p;
            frag.appendChild(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) {
          walk(child);
        }
      });
    };
    walk(el);
    el.classList.add("kinetic");
    return n;
  }
  document.querySelectorAll(".hero-center h1, .project-hero h1").forEach((h) => {
    const words = splitWords(h);
    const after = h.parentElement.querySelectorAll(":scope > .eyebrow, :scope > .lead, :scope > .hero-actions, :scope > .project-meta, :scope > .drink-jump, :scope > .back-link");
    after.forEach((el, i) => {
      el.classList.add("k-after");
      el.style.setProperty("--d", (el.matches(".eyebrow, .back-link") ? 0 : words * 0.07 + 0.15 + i * 0.08) + "s");
    });
  });

  // 2. Scroll reveal: blocks float up out of a soft blur as they enter the screen.
  const REVEAL = [
    ".project-section .container > *:not(.drink-jump)",
    ".finding > *",
    ".work-card",
    ".stat",
    ".flow > li",
    ".panel-head",
    ".about-grid > *",
    ".interests",
    ".hobby-travel",
    ".contact-card",
  ].join(",");
  const seen = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      el.classList.add("is-in");
      seen.unobserve(el);
      // Drop the classes once the float-in is over, so hover effects work as before
      setTimeout(() => el.classList.remove("rv", "is-in"), 1100 + parseFloat(el.style.getPropertyValue("--rv") || 0) * 1000);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  document.querySelectorAll(REVEAL).forEach((el) => {
    if (el.closest(".project-hero, .hero")) return;
    if (el.querySelector(".finding") || el.classList.contains("finding")) return; // reveal its parts instead
    const sibs = [...el.parentElement.children].filter((c) => c.matches(REVEAL));
    el.style.setProperty("--rv", Math.min(sibs.indexOf(el), 5) * 0.07 + "s");
    el.classList.add("rv");
    seen.observe(el);
  });

  // 3. Counting numbers: "¥1.44B", "4,297" or "77%" count up from zero once in view.
  const count = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      count.unobserve(e.target);
      const el = e.target, m = el.dataset.final.match(/^([^\d]*)([\d,]*\.?\d+)(.*)$/);
      const target = parseFloat(m[2].replace(/,/g, "")), dec = (m[2].split(".")[1] || "").length, commas = m[2].includes(",");
      const t0 = performance.now(), dur = 1400;
      const fmt = (v) => {
        let s = v.toFixed(dec);
        if (commas) s = Number(s).toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
        return m[1] + s + m[3];
      };
      (function frame(now) {
        const p = Math.min((now - t0) / dur, 1), eased = 1 - Math.pow(2, -10 * p);
        el.textContent = p < 1 ? fmt(target * eased) : el.dataset.final;
        if (p < 1) requestAnimationFrame(frame);
      })(t0);
    });
  }, { threshold: 0.6 });
  document.querySelectorAll(".stat-num").forEach((el) => {
    const txt = el.textContent.trim();
    if (!/^[^\d]*[\d,]*\.?\d+[^\d]*$/.test(txt)) return;
    el.dataset.final = txt;
    el.style.minWidth = el.offsetWidth ? el.offsetWidth + "px" : "";
    count.observe(el);
  });

  // 3b. Hanging polaroids swing on their pegs the first time they come into view.
  document.querySelectorAll(".hobby-anime").forEach((box) => {
    box.querySelectorAll(".pol").forEach((p, i) => p.style.setProperty("--k", i));
    const swing = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      swing.disconnect();
      box.classList.add("is-swinging");
      setTimeout(() => box.classList.remove("is-swinging"), 3200); // hand rotation back to hover
    }, { threshold: 0.3 });
    swing.observe(box);
  });

  // 4. Work cards tilt toward the pointer, with a soft light following it.
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    document.querySelectorAll(".work-card").forEach((card) => {
      card.classList.add("tilt");
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 7}deg) rotateY(${(x - 0.5) * 9}deg) translateY(-4px)`;
        card.style.setProperty("--gx", x * 100 + "%");
        card.style.setProperty("--gy", y * 100 + "%");
      });
      card.addEventListener("pointerleave", () => { card.style.transform = ""; });
    });
  }
})();
