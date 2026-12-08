// Recommendation cards on the MapleStory page: each card's little scene plays when it
// scrolls into view, and again on hover, focus or tap.
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cards = document.querySelectorAll(".rec");
  const play = (card) => {
    card.classList.remove("play");
    void card.offsetWidth; // restart the CSS animations
    card.classList.add("play");
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      setTimeout(() => play(e.target), 250);
    });
  }, { threshold: 0.5 });
  cards.forEach((card) => {
    io.observe(card);
    card.addEventListener("mouseenter", () => play(card));
    card.addEventListener("focus", () => play(card));
    card.addEventListener("click", () => play(card));
  });
})();
