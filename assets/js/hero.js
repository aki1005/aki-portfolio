// Interactive hero illustration: a little analyst standing on a bar chart.
// Eyes follow the pointer; clicking (or pressing Enter/Space) shuffles the data
// and the character hops onto the new tallest bar.
(function () {
  const svg = document.getElementById("hero-art");
  if (!svg) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NS = "http://www.w3.org/2000/svg";
  const BASE = 262;       // y of the chart baseline
  const BAR_W = 34;
  const BAR_X = [44, 94, 144, 194, 244];
  const MIN_H = 36;
  const MAX_H = 128;

  const barsG = svg.querySelector(".ha-bars");
  const line = svg.querySelector(".ha-trend");
  const dotsG = svg.querySelector(".ha-dots");
  const buddy = svg.querySelector(".ha-buddy");
  const body = svg.querySelector(".ha-head");
  const pupils = svg.querySelectorAll(".ha-pupil");
  const lids = svg.querySelectorAll(".ha-lid");
  const bubble = svg.querySelector(".ha-bubble");
  const bubbleText = svg.querySelector(".ha-bubble-text");

  const messages = [
    "New insight found!",
    "Median or mean?",
    "Trend looks good!",
    "Let me check that.",
    "Data never sleeps.",
    "Ship it? Test it!"
  ];
  let msgIndex = -1;

  let heights = [64, 96, 80, 124, 106];
  const bars = BAR_X.map(function (x) {
    const r = document.createElementNS(NS, "rect");
    r.setAttribute("x", x);
    r.setAttribute("width", BAR_W);
    r.setAttribute("rx", 5);
    r.setAttribute("class", "ha-bar");
    barsG.appendChild(r);
    return r;
  });
  const dots = BAR_X.map(function () {
    const c = document.createElementNS(NS, "circle");
    c.setAttribute("r", 4.5);
    c.setAttribute("class", "ha-dot");
    dotsG.appendChild(c);
    return c;
  });

  let buddyPos = { x: 0, y: 0 };

  function tallest(h) {
    let best = 0;
    for (let i = 1; i < h.length; i++) if (h[i] > h[best]) best = i;
    return best;
  }

  function draw(h, buddyX, buddyY, hop) {
    const pts = [];
    bars.forEach(function (r, i) {
      r.setAttribute("y", BASE - h[i]);
      r.setAttribute("height", h[i]);
      r.classList.toggle("is-top", i === tallest(h));
      const cx = BAR_X[i] + BAR_W / 2;
      // Trend line floats a little above each bar
      const cy = BASE - h[i] - 16;
      dots[i].setAttribute("cx", cx);
      dots[i].setAttribute("cy", cy);
      pts.push(cx + "," + cy);
    });
    line.setAttribute("points", pts.join(" "));
    buddy.setAttribute("transform", "translate(" + buddyX + " " + (buddyY - hop) + ")");
  }

  function standPoint(h) {
    const i = tallest(h);
    return { x: BAR_X[i] + BAR_W / 2, y: BASE - h[i] };
  }

  const start = standPoint(heights);
  buddyPos = start;
  draw(heights, start.x, start.y, 0);

  function ease(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  let animating = false;
  function shuffle() {
    if (animating) return;
    const from = heights.slice();
    let to;
    // Make sure the tallest bar actually moves so the hop is visible
    do {
      to = from.map(function () {
        return Math.round(MIN_H + Math.random() * (MAX_H - MIN_H));
      });
    } while (tallest(to) === tallest(from));

    const a = { x: buddyPos.x, y: buddyPos.y };
    const b = standPoint(to);
    showMessage();

    if (reduceMotion) {
      heights = to;
      buddyPos = b;
      draw(heights, b.x, b.y, 0);
      return;
    }

    animating = true;
    const dur = 900;
    const t0 = performance.now();
    function step(now) {
      const t = Math.min(1, (now - t0) / dur);
      const k = ease(t);
      const h = from.map(function (v, i) {
        return v + (to[i] - v) * k;
      });
      const x = a.x + (b.x - a.x) * k;
      const y = a.y + (b.y - a.y) * k;
      const hop = Math.sin(Math.PI * t) * 46;
      draw(h, x, y, hop);
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        heights = to;
        buddyPos = b;
        animating = false;
      }
    }
    requestAnimationFrame(step);
  }

  let bubbleTimer = null;
  function showMessage() {
    msgIndex = (msgIndex + 1) % messages.length;
    bubbleText.textContent = messages[msgIndex];
    bubble.classList.add("is-visible");
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () {
      bubble.classList.remove("is-visible");
    }, 2600);
  }

  buddy.addEventListener("click", shuffle);
  buddy.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      shuffle();
    }
  });
  const shuffleBtn = document.querySelector(".hero-art-shuffle");
  if (shuffleBtn) shuffleBtn.addEventListener("click", shuffle);

  // Eyes follow the pointer
  function look(clientX, clientY) {
    const head = body.getBoundingClientRect();
    const hx = head.left + head.width / 2;
    const hy = head.top + head.height * 0.3;
    const dx = clientX - hx;
    const dy = clientY - hy;
    const d = Math.hypot(dx, dy) || 1;
    const m = Math.min(2.6, d / 40);
    const ox = (dx / d) * m;
    const oy = (dy / d) * m;
    pupils.forEach(function (p) {
      p.setAttribute("transform", "translate(" + ox.toFixed(2) + " " + oy.toFixed(2) + ")");
    });
  }
  window.addEventListener("pointermove", function (e) {
    look(e.clientX, e.clientY);
  }, { passive: true });

  // Blink now and then
  if (!reduceMotion) {
    (function blink() {
      setTimeout(function () {
        lids.forEach(function (l) { l.classList.add("is-closed"); });
        setTimeout(function () {
          lids.forEach(function (l) { l.classList.remove("is-closed"); });
          blink();
        }, 140);
      }, 2500 + Math.random() * 3000);
    })();
  }

  // Say hello once the page has loaded
  setTimeout(function () {
    bubbleText.textContent = "Hi! Click me.";
    bubble.classList.add("is-visible");
    bubbleTimer = setTimeout(function () {
      bubble.classList.remove("is-visible");
    }, 3200);
  }, 700);
})();
