// Animated mixing scenes on the Top 5 Drinks page.
// Each .mix element gets an SVG scene; its data-drink picks a step list below.
// A step adds classes to the scene (ice drops, bottle pours, shaker shakes...) and
// highlights the matching method step in the recipe next to it.
(function () {
  const GLASS = {
    highball: {
      rim: 78, bottom: 232, left: 72, right: 148,
      outline: "M70 76 L76 228 Q76 234 82 234 L138 234 Q144 234 144 228 L150 76",
      inner: "M74 76 L80 227 Q80 230 83 230 L137 230 Q140 230 140 227 L146 76 Z",
      ice: [[86, 196], [110, 202], [94, 172], [116, 176], [88, 148], [112, 150]],
      wheel: [148, 80], sprig: [100, 74], straw: "M124 226 L158 34",
    },
    rocks: {
      rim: 140, bottom: 232, left: 60, right: 160,
      outline: "M58 138 L64 226 Q65 234 73 234 L147 234 Q155 234 156 226 L162 138",
      inner: "M62 138 L68 224 Q69 230 75 230 L145 230 Q151 230 152 224 L158 138 Z",
      ice: [[74, 196], [102, 200], [130, 194], [88, 172], [116, 170]],
      wheel: [160, 142], sprig: [100, 160], straw: "M128 226 L156 112",
    },
  };

  // say = caption while the step runs; m = method step to highlight (0-based)
  const DRINKS = {
    oolong: { glass: "highball", steps: [
      { a: "ice", say: "Fill the glass with ice", m: 1 },
      { a: "pour", say: "15 ml brown sugar syrup", bottle: "#9a5a22", color: "#a8662a", level: 0.08, m: 2 },
      { a: "pour", say: "150 ml cold oolong tea", bottle: "#b8742c", color: "#b8742c", level: 0.58, m: 3 },
      { a: "pour", say: "100 ml cold milk", bottle: "#f7f1e6", stream: "#f4ecdc", color: "#d4a877", level: 0.9, m: 4 },
      { a: "stir", say: "Stir until it turns caramel", m: 4 },
      { a: "garnish", g: "straw", say: "Add a straw", m: 4 },
    ] },
    mojito: { glass: "highball", steps: [
      { a: "mint", say: "8–10 mint leaves", m: 0 },
      { a: "pour", say: "25 ml lime juice + sugar", bottle: "#a9d26a", color: "#e4f0c6", level: 0.08, m: 0 },
      { a: "muddle", say: "Press gently to release the mint", m: 1 },
      { a: "ice", say: "Fill with crushed ice", m: 2 },
      { a: "pour", say: "50 ml white rum", bottle: "#eef3ea", stream: "#f6f9f2", color: "#ddeec4", level: 0.5, m: 3 },
      { a: "top", say: "Top with soda water", color: "#e2f0cc", level: 0.88, m: 4 },
      { a: "stir", say: "Stir up from the bottom", m: 4 },
      { a: "garnish", g: "sprig lime straw", say: "Mint sprig and a lime wheel", m: 5 },
    ] },
    longisland: { glass: "highball", steps: [
      { a: "ice", say: "Fill the glass with ice", m: 0 },
      { a: "pour", say: "15 ml each: vodka, gin, rum, tequila, triple sec", bottle: "#e9eef0", stream: "#f2f5f5", color: "#eef1e8", level: 0.36, m: 1 },
      { a: "pour", say: "25 ml lemon juice + 15 ml syrup", bottle: "#f2dd6b", color: "#efe6b0", level: 0.54, m: 2 },
      { a: "top", say: "Top with cola", bottle: "#3b2418", stream: "#5a3520", color: "#9a5a2e", level: 0.9, m: 3 },
      { a: "stir", say: "Stir gently", m: 3 },
      { a: "garnish", g: "lemon straw", say: "Lemon wheel and a straw", m: 4 },
    ] },
    applefizz: { glass: "highball", steps: [
      { a: "ice", say: "Fill the glass with ice", m: 0 },
      { a: "shaker", say: "Into the shaker…", m: 1 },
      { a: "pour", say: "45 ml gin", bottle: "#e7f0f4", stream: "#f2f7f9", m: 1 },
      { a: "pour", say: "30 ml apple juice", bottle: "#e7c45c", stream: "#ecc964", m: 1 },
      { a: "pour", say: "20 ml lemon + 10 ml syrup", bottle: "#f2dd6b", stream: "#f2e08a", m: 1 },
      { a: "shake", say: "Shake hard for 10 seconds", m: 1 },
      { a: "strain", say: "Strain into the glass", color: "#eedc9a", level: 0.56, m: 2 },
      { a: "top", say: "Top with soda water", color: "#f2e7b8", level: 0.88, m: 3 },
      { a: "garnish", g: "apple straw", say: "Thin apple slices", m: 4 },
    ] },
    whiskysour: { glass: "rocks", steps: [
      { a: "ice", say: "Fill the glass with ice", m: 0 },
      { a: "shaker", say: "Into the shaker…", m: 1 },
      { a: "pour", say: "50 ml bourbon", bottle: "#b8682a", stream: "#c27a34", m: 1 },
      { a: "pour", say: "25 ml lemon + 20 ml syrup", bottle: "#f2dd6b", stream: "#f2e08a", m: 1 },
      { a: "pour", say: "1 egg white (optional)", bottle: "#f6f2e6", stream: "#f8f5ec", m: 1 },
      { a: "shake", say: "Dry shake, no ice, for foam", m: 1 },
      { a: "shake", say: "Shake again with ice", m: 2 },
      { a: "strain", say: "Strain over the ice", color: "#d9a45c", level: 0.74, m: 3 },
      { a: "foam", say: "A soft white foam rises", m: 3 },
      { a: "bitters", say: "3 dashes of Angostura bitters", m: 4 },
      { a: "garnish", g: "lemon cherry", say: "Lemon and a cherry", m: 4 },
    ] },
  };

  const STEP_MS = 1900;
  const HOLD_MS = 2600;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NS = "http://www.w3.org/2000/svg";

  function sceneSVG(id, g) {
    const H = g.bottom - g.rim;
    const ice = g.ice.map(([x, y], i) =>
      `<g class="cube" style="--i:${i}"><rect x="${x}" y="${y}" width="24" height="24" rx="5"/></g>`).join("");
    const mint = [[88, 222, -30], [104, 226, 20], [120, 221, -10], [96, 214, 40], [114, 212, -40]].map(([x, y, r], i) =>
      `<g class="leaf" style="--i:${i}"><ellipse cx="${x}" cy="${y}" rx="9" ry="4.5" transform="rotate(${r} ${x} ${y})"/></g>`).join("");
    const bubbles = Array.from({ length: 9 }, (_, i) =>
      `<circle class="bub" cx="${g.left + 10 + ((i * 37) % (g.right - g.left - 20))}" cy="${g.bottom - 6}" r="${1.6 + (i % 3) * 0.6}" style="--i:${i}"/>`).join("");
    const [wx, wy] = g.wheel, [sx, sy] = g.sprig;
    return `
<svg viewBox="0 0 220 260" class="mix-svg" role="img" aria-hidden="true">
  <defs>
    <clipPath id="clip-${id}"><path d="${g.inner}"/></clipPath>
    <linearGradient id="tin-${id}" x1="0" x2="1"><stop offset="0" stop-color="#aab2c3"/><stop offset=".45" stop-color="#eef1f6"/><stop offset="1" stop-color="#9aa3b5"/></linearGradient>
  </defs>
  <ellipse cx="110" cy="240" rx="58" ry="6" class="shadow"/>
  <line class="stream" x1="120" y1="60" x2="120" y2="${g.bottom}"/>
  <g class="glass-wrap">
    <g clip-path="url(#clip-${id})">
      <g class="liq" style="transform:translateY(${H}px)">
        <rect class="liq-body" x="50" y="${g.rim}" width="120" height="${H + 4}"/>
        <rect class="liq-top" x="50" y="${g.rim}" width="120" height="3"/>
        <rect class="foam" x="50" y="${g.rim - 2}" width="120" height="14"/>
        <g class="bitters"><circle cx="96" cy="${g.rim + 5}" r="2.6"/><circle cx="110" cy="${g.rim + 7}" r="2.2"/><circle cx="124" cy="${g.rim + 5}" r="2.6"/></g>
      </g>
      ${bubbles}
      <g class="mint">${mint}</g>
      <g class="ice">${ice}</g>
    </g>
    <path class="glass" d="${g.outline}"/>
    <path class="glass-shine" d="M${g.left + 8} ${g.rim + 14} L${g.left + 12} ${g.bottom - 16}"/>
  </g>
  <g class="spoon"><line x1="132" y1="20" x2="104" y2="${g.bottom - 10}"/><circle cx="133" cy="18" r="4"/></g>
  <g class="muddler"><rect x="104" y="40" width="12" height="${g.bottom - 52}" rx="5"/></g>
  <g class="garnish g-straw"><path d="${g.straw}"/></g>
  <g class="garnish g-lemon"><circle cx="${wx}" cy="${wy}" r="15" class="wheel-y"/><circle cx="${wx}" cy="${wy}" r="11" class="wheel-in"/><path d="M${wx} ${wy - 11} V${wy + 11} M${wx - 11} ${wy} H${wx + 11} M${wx - 8} ${wy - 8} L${wx + 8} ${wy + 8} M${wx + 8} ${wy - 8} L${wx - 8} ${wy + 8}" class="wheel-seg"/></g>
  <g class="garnish g-lime"><circle cx="${wx}" cy="${wy}" r="15" class="wheel-g"/><circle cx="${wx}" cy="${wy}" r="11" class="wheel-in-g"/><path d="M${wx} ${wy - 11} V${wy + 11} M${wx - 11} ${wy} H${wx + 11} M${wx - 8} ${wy - 8} L${wx + 8} ${wy + 8} M${wx + 8} ${wy - 8} L${wx - 8} ${wy + 8}" class="wheel-seg"/></g>
  <g class="garnish g-apple"><path d="M${wx - 16} ${wy - 4} A18 18 0 0 0 ${wx + 16} ${wy - 4} Z" class="apple-flesh"/><path d="M${wx - 16} ${wy - 4} A18 18 0 0 0 ${wx + 16} ${wy - 4}" class="apple-skin"/><circle cx="${wx - 4}" cy="${wy + 3}" r="1.6" class="apple-seed"/><circle cx="${wx + 4}" cy="${wy + 3}" r="1.6" class="apple-seed"/></g>
  <g class="garnish g-cherry"><path d="M${sx + 14} ${sy - 4} Q${sx + 20} ${sy - 22} ${sx + 30} ${sy - 28}" class="stem"/><circle cx="${sx + 14}" cy="${sy}" r="7" class="cherry"/></g>
  <g class="garnish g-sprig"><ellipse cx="${sx}" cy="${sy - 8}" rx="9" ry="5" transform="rotate(-35 ${sx} ${sy - 8})"/><ellipse cx="${sx + 12}" cy="${sy - 12}" rx="9" ry="5" transform="rotate(30 ${sx + 12} ${sy - 12})"/><ellipse cx="${sx + 5}" cy="${sy - 20}" rx="8" ry="4.5" transform="rotate(-80 ${sx + 5} ${sy - 20})"/></g>
  <g class="shaker">
    <g class="shaker-cap"><path d="M90 76 L130 76 L136 110 L84 110 Z" fill="url(#tin-${id})"/><rect x="96" y="66" width="28" height="12" rx="4" fill="url(#tin-${id})"/></g>
    <path d="M78 110 L142 110 L134 232 L86 232 Z" fill="url(#tin-${id})" class="tin"/>
    <path d="M78 110 L142 110" class="tin-rim"/>
  </g>
  <g class="bottle"><g transform="rotate(-135 120 58)">
    <rect x="115" y="58" width="10" height="20" rx="2" class="bottle-neck"/>
    <path d="M108 86 Q108 78 115 78 L125 78 Q132 78 132 86 L132 138 Q132 144 126 144 L114 144 Q108 144 108 138 Z" class="bottle-body"/>
    <rect x="111" y="100" width="18" height="22" rx="2" class="bottle-label"/>
  </g></g>
</svg>`;
  }

  function setup(el) {
    const key = el.dataset.drink, drink = DRINKS[key];
    if (!drink) return;
    const g = GLASS[drink.glass], H = g.bottom - g.rim;
    el.insertAdjacentHTML("afterbegin", sceneSVG(key, g));
    const svg = el.querySelector("svg"), liq = svg.querySelector(".liq"), body = svg.querySelector(".liq-body"),
      stream = svg.querySelector(".stream"), bottle = svg.querySelector(".bottle-body"),
      chip = el.querySelector(".mix-chip"), btn = el.querySelector(".mix-play"),
      method = document.querySelectorAll(`#${el.dataset.method} li`);
    svg.classList.add("scene");
    const level = (l) => { liq.style.transform = `translateY(${H * (1 - l)}px)`; };
    const color = (c) => { svg.style.setProperty("--liq", c); };
    let shaker = false;

    function finalState() {
      drink.steps.forEach((s) => {
        if (s.a === "ice") svg.classList.add("ice-in");
        if (s.a === "mint") svg.classList.add("mint-in");
        if (s.a === "foam") svg.classList.add("foam-on");
        if (s.a === "bitters") svg.classList.add("bitters-on");
        if (s.a === "top") svg.classList.add("fizz");
        if (s.a === "garnish") s.g.split(" ").forEach((x) => svg.classList.add("show-" + x));
        if (s.level) { level(s.level); color(s.color); }
      });
      chip.textContent = "Ready to serve";
    }

    function apply(s) {
      chip.textContent = s.say;
      method.forEach((li, i) => li.classList.toggle("is-now", i === s.m));
      const temp = [];
      const pour = (fromShaker) => {
        stream.setAttribute("x1", fromShaker ? 104 : 120);
        stream.setAttribute("y1", fromShaker ? 66 : 60);
        stream.setAttribute("x2", fromShaker ? 104 : 120);
        stream.style.stroke = s.stream || s.bottle || s.color;
        if (s.bottle) bottle.style.fill = s.bottle;
      };
      switch (s.a) {
        case "ice": svg.classList.add("ice-in"); break;
        case "mint": svg.classList.add("mint-in"); break;
        case "foam": svg.classList.add("foam-on"); break;
        case "bitters": svg.classList.add("bitters-on"); break;
        case "garnish": s.g.split(" ").forEach((x, i) => setTimeout(() => svg.classList.add("show-" + x), i * 350)); break;
        case "muddle": temp.push("muddling"); break;
        case "stir": temp.push("stirring"); break;
        case "shaker": shaker = true; svg.classList.add("shaker-on"); break;
        case "shake": temp.push("capped", "shaking"); break;
        case "pour": case "top":
          pour(false);
          if (s.a === "top" && !s.bottle) { bottle.style.fill = "#e6f2f6"; stream.style.stroke = "#eaf5f8"; }
          temp.push("pouring");
          if (!shaker) setTimeout(() => { level(s.level); color(s.color); if (s.a === "top") svg.classList.add("fizz"); }, 450);
          break;
        case "strain":
          pour(true); stream.style.stroke = s.color;
          temp.push("straining");
          setTimeout(() => { level(s.level); color(s.color); }, 600);
          setTimeout(() => { shaker = false; svg.classList.remove("shaker-on"); }, STEP_MS - 150);
          break;
      }
      temp.forEach((c) => svg.classList.add(c));
      setTimeout(() => temp.forEach((c) => svg.classList.remove(c)), STEP_MS - 250);
    }

    function reset() {
      svg.classList.add("resetting");
      setTimeout(() => {
        [...svg.classList].filter((c) => c !== "mix-svg" && c !== "scene" && c !== "resetting").forEach((c) => svg.classList.remove(c));
        shaker = false; level(0); color("transparent");
        method.forEach((li) => li.classList.remove("is-now"));
        svg.classList.remove("resetting");
      }, 700);
    }

    if (reduce) { finalState(); btn.hidden = true; return; }

    let i = 0, timer = null, playing = false, visible = false, wanted = true;
    function tick() {
      if (i < drink.steps.length) { apply(drink.steps[i++]); timer = setTimeout(tick, STEP_MS); }
      else { chip.textContent = "Ready to serve"; method.forEach((li) => li.classList.remove("is-now"));
        timer = setTimeout(() => { reset(); i = 0; timer = setTimeout(tick, 900); }, HOLD_MS); }
    }
    function play() { if (playing) return; playing = true; svg.classList.remove("paused"); tick(); btn.textContent = "Pause"; btn.setAttribute("aria-pressed", "true"); }
    function pause() { playing = false; clearTimeout(timer); svg.classList.add("paused"); btn.textContent = "Play"; btn.setAttribute("aria-pressed", "false"); }
    btn.addEventListener("click", () => { wanted = !playing; wanted ? play() : pause(); });
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && wanted) play(); else if (!visible && playing) pause();
    }, { threshold: 0.35 }).observe(el);
  }

  document.querySelectorAll(".mix[data-drink]").forEach(setup);
})();
