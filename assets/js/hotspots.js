// Hotspots on screenshots. Hover, focus, or tap a dot to see an
// English note for that part of the interface. One shared tooltip is placed
// next to the active dot and kept inside the viewport.
(function () {
  const dots = document.querySelectorAll(".hotspot");
  if (!dots.length) return;

  const tip = document.createElement("div");
  tip.className = "hs-tip";
  tip.id = "hs-tip";
  tip.setAttribute("role", "tooltip");
  tip.hidden = true;
  const tipZh = document.createElement("p");
  tipZh.className = "hs-tip-zh";
  const tipTitle = document.createElement("p");
  tipTitle.className = "hs-tip-title";
  const tipText = document.createElement("p");
  tipText.className = "hs-tip-text";
  tip.append(tipZh, tipTitle, tipText);
  document.body.appendChild(tip);

  let current = null; // dot whose note is showing
  let pinned = null;  // dot opened by click/tap (stays open on mouse leave)

  dots.forEach(function (dot) {
    dot.setAttribute("aria-label", dot.dataset.title);
  });

  function place() {
    if (!current) return;
    const r = current.getBoundingClientRect();
    const gap = 10;
    const margin = 12;
    const w = tip.offsetWidth;
    const h = tip.offsetHeight;
    let left = r.left + r.width / 2 - w / 2;
    left = Math.max(margin, Math.min(left, document.documentElement.clientWidth - w - margin));
    // Prefer below the dot; flip above if there isn't room
    let top = r.bottom + gap;
    const above = top + h > window.innerHeight - margin && r.top - gap - h > margin;
    if (above) top = r.top - gap - h;
    tip.classList.toggle("is-above", above);
    // Point the arrow at the dot even when the card is shifted sideways
    const arrowX = Math.max(16, Math.min(r.left + r.width / 2 - left, w - 16));
    tip.style.setProperty("--arrow-x", arrowX + "px");
    tip.style.left = left + window.scrollX + "px";
    tip.style.top = top + window.scrollY + "px";
  }

  function show(dot) {
    if (current && current !== dot) current.classList.remove("is-active");
    current = dot;
    dot.classList.add("is-active");
    dot.setAttribute("aria-describedby", "hs-tip");
    tipZh.textContent = dot.dataset.zh || "";
    tipZh.hidden = !dot.dataset.zh;
    tipTitle.textContent = dot.dataset.title;
    tipText.textContent = dot.dataset.text || "";
    tipText.hidden = !dot.dataset.text;
    tip.hidden = false;
    place();
    requestAnimationFrame(function () {
      tip.classList.add("is-shown");
    });
  }

  function hide() {
    if (current) {
      current.classList.remove("is-active");
      current.removeAttribute("aria-describedby");
    }
    current = null;
    pinned = null;
    tip.classList.remove("is-shown");
    tip.hidden = true;
  }

  dots.forEach(function (dot) {
    dot.addEventListener("pointerenter", function (e) {
      if (e.pointerType === "mouse" && !pinned) show(dot);
    });
    dot.addEventListener("pointerleave", function (e) {
      if (e.pointerType === "mouse" && !pinned && current === dot) hide();
    });
    dot.addEventListener("focus", function () {
      if (!pinned) show(dot);
    });
    dot.addEventListener("blur", function () {
      if (current === dot && pinned !== dot) hide();
    });
    dot.addEventListener("click", function (e) {
      e.preventDefault();
      if (pinned === dot) {
        hide();
      } else {
        show(dot);
        pinned = dot;
      }
    });
  });

  document.addEventListener("click", function (e) {
    if (pinned && !e.target.closest(".hotspot")) hide();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && current) hide();
  });
  window.addEventListener("resize", place);
  window.addEventListener("scroll", place, { passive: true });
})();
