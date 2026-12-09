// Interactive two-lane timeline: pick a point (click, hover, focus or arrow keys)
// and its details show in the card below the track.
(function () {
  document.querySelectorAll(".tl").forEach((tl) => {
    const items = [...tl.querySelectorAll(".tl-item")];
    const card = tl.querySelector(".tl-card");
    const count = tl.querySelector(".tl-count");
    if (!items.length || !card) return;
    tl.classList.add("is-live");
    let cur = -1;

    function select(i, focus) {
      i = (i + items.length) % items.length;
      if (i === cur) return;
      cur = i;
      items.forEach((it, k) => {
        it.classList.toggle("is-active", k === i);
        it.classList.toggle("is-past", k < i);
        it.querySelector(".tl-dot").setAttribute("aria-pressed", k === i ? "true" : "false");
      });
      const it = items[i];
      card.className = "tl-card " + (it.classList.contains("tl-ai") ? "is-ai" : "is-mk");
      card.innerHTML = it.querySelector(".tl-detail").innerHTML;
      void card.offsetWidth; // restart the fade-in
      card.classList.add("is-in");
      tl.style.setProperty("--at", i);
      if (count) count.textContent = i + 1 + " / " + items.length;
      if (focus) it.querySelector(".tl-dot").focus();
    }

    items.forEach((it, i) => {
      const dot = it.querySelector(".tl-dot");
      dot.addEventListener("click", () => select(i));
      dot.addEventListener("focus", () => select(i));
      dot.addEventListener("mouseenter", () => {
        if (window.matchMedia("(hover: hover)").matches) select(i);
      });
      dot.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); select(i + 1, true); }
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); select(i - 1, true); }
      });
    });
    tl.querySelector(".tl-prev")?.addEventListener("click", () => select(cur - 1));
    tl.querySelector(".tl-next")?.addEventListener("click", () => select(cur + 1));

    // Start on the cleanest event (C), the one the story leans on
    const start = items.findIndex((it) => it.querySelector(".tl-dot span").textContent === "C");
    select(start < 0 ? 0 : start);
  });
})();
