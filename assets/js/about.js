// About panel: an expandable "My path" timeline and flip cards for interests.
(function () {
  // Timeline: one step open at a time
  const items = Array.from(document.querySelectorAll(".path-item"));
  items.forEach(function (item) {
    const btn = item.querySelector(".path-stop");
    btn.addEventListener("click", function () {
      const open = !item.classList.contains("is-open");
      items.forEach(function (other) {
        const on = other === item && open;
        other.classList.toggle("is-open", on);
        other.querySelector(".path-stop").setAttribute("aria-expanded", String(on));
      });
    });
  });

  // Flip cards: hover flips on desktop; tap (touch) or Enter/Space toggles
  const canHover = window.matchMedia("(hover: hover)").matches;
  document.querySelectorAll(".flip-card").forEach(function (card) {
    const links = card.querySelectorAll("a");

    function setFlipped(on) {
      card.classList.toggle("is-flipped", on);
      card.setAttribute("aria-pressed", String(on));
      // Only let keyboard users reach the link when the back is showing
      links.forEach(function (a) {
        a.tabIndex = on ? 0 : -1;
      });
    }

    card.addEventListener("click", function (e) {
      if (e.target.closest("a")) return;
      if (canHover) return; // hover already flips it
      setFlipped(!card.classList.contains("is-flipped"));
    });
    card.addEventListener("keydown", function (e) {
      if (e.target !== card) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setFlipped(!card.classList.contains("is-flipped"));
      }
    });
    if (canHover) {
      // Keep links reachable while the mouse holds the card flipped
      card.addEventListener("mouseenter", function () {
        links.forEach(function (a) { a.tabIndex = 0; });
      });
      card.addEventListener("mouseleave", function () {
        if (!card.classList.contains("is-flipped")) {
          links.forEach(function (a) { a.tabIndex = -1; });
        }
      });
    }
  });
})();
