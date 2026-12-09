// Travel tab: a map of places I've visited and a photo viewer.
// Hovering or clicking a pin shows that place's photos, and a fanned-out deck
// below the map holds every photo. Clicking any photo opens the viewer.
(function () {
  const places = window.TRAVEL_PLACES || [];
  const countryInfo = window.TRAVEL_COUNTRIES || {};
  const mapEl = document.getElementById("travel-map");
  const dialog = document.getElementById("lightbox");
  if (!places.length || !mapEl || !dialog) return;

  // Flatten photos in place order so the viewer can step through all of them
  const photos = [];
  places.forEach(function (place) {
    place.firstIndex = photos.length;
    place.photos.forEach(function (ph) {
      photos.push(Object.assign({ place: place }, ph));
    });
  });

  /* ---------- Photo viewer ---------- */
  const img = dialog.querySelector(".lb-img");
  const placeEl = dialog.querySelector(".lb-place");
  const textEl = dialog.querySelector(".lb-text");
  const countEl = dialog.querySelector(".lb-count");
  const thumbs = dialog.querySelector(".lb-thumbs");
  let current = 0;

  photos.forEach(function (ph, i) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "lb-thumb";
    b.setAttribute("role", "listitem");
    b.setAttribute("aria-label", "Photo " + (i + 1) + ": " + ph.place.name);
    const t = document.createElement("img");
    t.src = ph.thumb;
    t.alt = "";
    t.loading = "lazy";
    b.appendChild(t);
    b.addEventListener("click", function () { show(i); });
    thumbs.appendChild(b);
  });

  function show(i) {
    current = (i + photos.length) % photos.length;
    const ph = photos[current];
    img.classList.remove("is-loaded");
    img.onload = function () { img.classList.add("is-loaded"); };
    img.src = ph.src;
    img.alt = ph.alt;
    img.width = ph.w;
    img.height = ph.h;
    placeEl.textContent = ph.place.name + (ph.place.local !== ph.place.name ? " · " + ph.place.local : "");
    textEl.textContent = ph.caption;
    countEl.textContent = (current + 1) + " / " + photos.length;
    thumbs.querySelectorAll(".lb-thumb").forEach(function (b, k) {
      b.classList.toggle("is-current", k === current);
      if (k === current) b.scrollIntoView({ block: "nearest", inline: "center" });
    });
    highlight(ph.place.id);
  }

  function open(i) {
    show(i);
    if (!dialog.open) {
      if (dialog.showModal) dialog.showModal();
      else dialog.setAttribute("open", "");
      document.body.classList.add("lb-open");
    }
  }

  function close() {
    if (dialog.close) dialog.close();
    else dialog.removeAttribute("open");
  }

  dialog.addEventListener("close", function () {
    document.body.classList.remove("lb-open");
    highlight(null);
  });
  dialog.querySelector(".lb-close").addEventListener("click", close);
  dialog.querySelector(".lb-prev").addEventListener("click", function () { show(current - 1); });
  dialog.querySelector(".lb-next").addEventListener("click", function () { show(current + 1); });
  // Click on the dark backdrop closes
  dialog.addEventListener("click", function (e) {
    if (e.target === dialog) close();
  });
  dialog.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft") show(current - 1);
    if (e.key === "ArrowRight") show(current + 1);
  });
  // Swipe left/right on touch screens
  let startX = null;
  dialog.addEventListener("pointerdown", function (e) {
    if (e.pointerType !== "mouse") startX = e.clientX;
  });
  dialog.addEventListener("pointerup", function (e) {
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
  });

  /* ---------- Countries ---------- */
  // Group places by country, keeping the order they appear in the data
  const countries = [];
  places.forEach(function (place) {
    let c = countries.find(function (x) { return x.name === place.country; });
    if (!c) {
      c = { name: place.country, local: (countryInfo[place.country] || {}).local || "", places: [] };
      countries.push(c);
    }
    c.places.push(place);
  });
  countries.forEach(function (c) {
    c.photoCount = c.places.reduce(function (n, p) { return n + p.photos.length; }, 0);
    c.lat = c.places.reduce(function (n, p) { return n + p.lat; }, 0) / c.places.length;
    c.lng = c.places.reduce(function (n, p) { return n + p.lng; }, 0) / c.places.length;
  });

  /* ---------- Photo deck (all photos fanned out like a hand of cards) ---------- */
  const deck = (function () {
    const stage = document.getElementById("deck-stage");
    const track = document.getElementById("deck-track");
    const hint = document.getElementById("deck-hint");
    const title = document.getElementById("deck-title");
    const shuffleBtn = document.getElementById("deck-shuffle");
    if (!stage || !track) return { filter: function () {} };

    const canHover = window.matchMedia("(hover: hover)").matches;
    const cards = photos.map(function (ph, i) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "deck-card is-stacked";
      b.setAttribute("role", "listitem");
      b.setAttribute("aria-label", ph.place.name + ": " + ph.alt);
      b.tabIndex = -1;
      b.style.setProperty("--sr", (Math.random() * 12 - 6).toFixed(1) + "deg");
      b.innerHTML = '<img alt="" loading="lazy" decoding="async"><span class="deck-name"></span>';
      b.querySelector("img").src = ph.thumb;
      b.querySelector(".deck-name").textContent = ph.place.name;
      track.appendChild(b);
      const card = { el: b, photo: ph, index: i };
      // With a mouse, open the card that is peeking out (the pointer decides
      // which one, not the element underneath, so the two always agree)
      b.addEventListener("click", function () {
        open(canHover && hovered ? hovered.index : i);
      });
      b.addEventListener("focus", function () { setHover(card); });
      b.addEventListener("keydown", onKey);
      return card;
    });

    let order = cards.slice();   // visual order of the cards being shown
    let hovered = null;
    let dealt = false;
    let country = "all";
    let rows = [];               // [{ list, x0, dx, top }] from the last layout

    function shown() {
      return order.filter(function (c) {
        return country === "all" || c.photo.place.country === country;
      });
    }

    // Card positions: each row is a hand of cards, tilted and dipping at the
    // ends. If one row would squeeze the cards too thin, they split into two
    // rows. The hovered card rises a little and its neighbours ease aside.
    function layout() {
      const list = shown();
      const n = list.length;
      const W = stage.clientWidth;
      if (!W || !n) return;
      const cw = cards[0].el.offsetWidth;
      const ch = cards[0].el.offsetHeight;
      const pad = 24;
      const phone = W < 640;
      const minDx = phone ? 26 : 16;
      const maxDx = cw * 0.72;
      const fit = function (m) { return m > 1 ? (W - cw - pad * 2) / (m - 1) : maxDx; };
      const rowCount = n > 8 && fit(n) < cw * 0.3 ? 2 : 1;
      const perRow = Math.ceil(n / rowCount);
      const dx = Math.min(maxDx, Math.max(minDx, fit(perRow)));
      const trackW = Math.max(W, (perRow - 1) * dx + cw + pad * 2);
      const scrolls = trackW > W + 1;
      const top = 34;
      const rowGap = Math.round(ch * 0.82);
      track.style.width = trackW + "px";
      track.style.height = top + ch + (rowCount - 1) * rowGap + (rowCount > 1 ? 30 : 44) + "px";
      track.style.setProperty("--cx", (trackW - cw) / 2 + "px");
      track.style.setProperty("--cy", top + ((rowCount - 1) * rowGap) / 2 + "px");

      rows = [];
      for (let r = 0; r < rowCount; r++) {
        const items = list.slice(r * perRow, (r + 1) * perRow);
        const m = items.length;
        const span = (m - 1) * dx + cw;
        rows.push({ list: items, x0: (trackW - span) / 2, dx: dx, top: top + r * rowGap });
      }

      const peekPush = Math.max(0, cw * 0.42 - dx);
      let k = 0;
      rows.forEach(function (row, r) {
        const m = row.list.length;
        const half = Math.max(1, (m - 1) / 2);
        // Gentler tilt when the hand scrolls sideways or sits in two rows
        const rstep = Math.min(5, (scrolls ? 12 : rowCount > 1 ? 18 : 26) / half);
        const dip = Math.min(3, (scrolls ? 16 : rowCount > 1 ? 18 : 36) / (half * half));
        const h = hovered ? row.list.indexOf(hovered) : -1;
        const reach = peekPush ? Math.ceil(peekPush / dx) + 1 : 1;

        row.list.forEach(function (c, i) {
          const off = i - (m - 1) / 2;
          let x = row.x0 + i * dx;
          let y = row.top + off * off * dip;
          let rot = off * rstep;
          if (h >= 0 && i !== h) {
            const d = Math.abs(i - h);
            x += Math.sign(i - h) * peekPush * Math.max(0, 1 - (d - 1) / reach);
          }
          if (i === h) {
            y -= 22;
            rot *= 0.3;
          }
          const el = c.el;
          el.classList.remove("is-hidden");
          el.classList.toggle("is-hovered", i === h);
          el.style.setProperty("--x", x.toFixed(1) + "px");
          el.style.setProperty("--y", y.toFixed(1) + "px");
          el.style.setProperty("--r", rot.toFixed(2) + "deg");
          el.style.setProperty("--d", (k++ * 16) + "ms");
          el.style.zIndex = i === h ? 900 : r * 100 + i + 1;
        });
      });

      // Cards outside the current filter fold back into the pile
      cards.forEach(function (c) {
        if (list.indexOf(c) === -1) {
          c.el.classList.add("is-hidden", "is-stacked");
          c.el.tabIndex = -1;
        }
      });
      // One tab stop for the whole deck; arrow keys move between cards
      const focusable = hovered && list.indexOf(hovered) >= 0 ? hovered : list[0];
      list.forEach(function (c) { c.el.tabIndex = c === focusable ? 0 : -1; });
    }

    function setHover(card) {
      if (!dealt || hovered === card) return;
      hovered = card;
      layout();
    }

    // Work out which card the pointer is over from the resting positions, so
    // cards sliding aside never make the hover jump back and forth
    function cardAt(px, py) {
      if (!rows.length) return null;
      let row = rows[0];
      for (let r = 1; r < rows.length; r++) {
        if (py >= rows[r].top) row = rows[r];
      }
      const m = row.list.length;
      const cw = cards[0].el.offsetWidth;
      if (px < row.x0 || px > row.x0 + (m - 1) * row.dx + cw) return null;
      const i = Math.min(m - 1, Math.floor((px - row.x0) / row.dx));
      return row.list[Math.max(0, i)];
    }

    let frame = 0;
    let lastPoint = null;
    track.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      lastPoint = e;
      if (frame) return;
      frame = requestAnimationFrame(function () {
        frame = 0;
        const box = track.getBoundingClientRect();
        const card = cardAt(lastPoint.clientX - box.left, lastPoint.clientY - box.top);
        if (card) setHover(card);
      });
    });
    track.addEventListener("pointerleave", function (e) {
      if (e.pointerType !== "mouse" || track.contains(document.activeElement)) return;
      hovered = null;
      if (dealt) layout();
    });
    track.addEventListener("focusout", function (e) {
      if (track.contains(e.relatedTarget)) return;
      hovered = null;
      if (dealt) layout();
    });

    function onKey(e) {
      const list = shown();
      const i = list.findIndex(function (c) { return c.el === e.currentTarget; });
      let next = null;
      if (e.key === "ArrowRight") next = Math.min(list.length - 1, i + 1);
      if (e.key === "ArrowLeft") next = Math.max(0, i - 1);
      if (e.key === "Home") next = 0;
      if (e.key === "End") next = list.length - 1;
      if (next === null) return;
      e.preventDefault();
      list[next].el.focus({ preventScroll: true });
      list[next].el.scrollIntoView({ block: "nearest", inline: "center" });
    }

    // Gather the cards into a pile, then deal them out again
    let dealTimer = null;
    function deal(gather) {
      clearTimeout(dealTimer);
      dealt = false;
      hovered = null;
      track.classList.remove("is-ready");
      cards.forEach(function (c) { c.el.classList.add("is-stacked"); });
      dealTimer = setTimeout(function () {
        layout();
        // Let the pile render before the cards fly out
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            shown().forEach(function (c) { c.el.classList.remove("is-stacked"); });
            dealTimer = setTimeout(function () {
              dealt = true;
              track.classList.add("is-ready");
            }, 600 + shown().length * 16);
          });
        });
      }, gather ? 420 : 0);
    }

    function updateText() {
      const list = shown();
      title.textContent = country === "all" ? "All photos" : "Photos from " + country;
      hint.textContent = list.length + (list.length > 1 ? " photos · " : " photo · ") +
        (canHover ? "hover to peek, click to open" : "swipe to browse, tap to open");
    }

    shuffleBtn.addEventListener("click", function () {
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = order[i]; order[i] = order[j]; order[j] = t;
      }
      stage.scrollTo({ left: 0 });
      deal(true);
    });

    // Deal the first time the deck scrolls into view
    let seen = false;
    function maybeDeal() {
      if (seen || !stage.clientWidth) return;
      seen = true;
      deal();
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries, obs) {
        if (entries.some(function (en) { return en.isIntersecting; })) {
          obs.disconnect();
          maybeDeal();
        }
      }, { threshold: 0.25 }).observe(stage);
    } else {
      document.addEventListener("tab:shown", function (e) { if (e.detail === "hobbies") maybeDeal(); });
    }

    let resizeTimer = null;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(layout, 120);
    });
    document.addEventListener("tab:shown", function (e) {
      if (e.detail === "hobbies" && seen) setTimeout(layout, 60);
    });

    updateText();
    return {
      // Called when a region button above the map is picked
      filter: function (name) {
        name = name || "all";
        if (name === country) return;
        country = name;
        updateText();
        stage.scrollTo({ left: 0 });
        if (seen) deal(true);
      }
    };
  })();

  /* ---------- Map ---------- */
  let map = null;
  const markers = {};
  let pinnedId = null;   // card opened by a click stays until closed
  let closeTimer = null;

  function highlight(id) {
    Object.keys(markers).forEach(function (k) {
      const el = markers[k].getElement();
      if (el) el.classList.toggle("is-active", k === id);
    });
  }

  // Preview card: the place's photos fanned out like polaroids
  function cardHTML(place) {
    // Show every photo (up to 10). Up to 3 fan out at full size; more than
    // that become smaller cards in a wider arc.
    const shown = place.photos.slice(0, 10);
    const n = shown.length;
    const many = n > 3;
    let stack = "";
    shown.forEach(function (ph, k) {
      const off = k - (n - 1) / 2;
      let rot, x, y;
      if (!many) {
        rot = n === 1 ? -3 : off * 9;
        x = off * 46;
        y = 0;
      } else {
        const step = Math.min(38, 230 / (n - 1));
        rot = off * Math.min(7, 42 / (n - 1));
        x = off * step;
        y = Math.round(off * off * 2.2); // edges dip slightly, like a hand of cards
      }
      stack +=
        '<button type="button" class="pp-photo" data-index="' + (place.firstIndex + k) + '"' +
        ' style="--rot:' + rot + 'deg;--x:' + x + 'px;--y:' + y + 'px;--d:' + (k * 50) + 'ms"' +
        ' aria-label="Open photo: ' + ph.alt.replace(/"/g, "&quot;") + '">' +
        '<img src="' + ph.thumb + '" alt="">' +
        "</button>";
    });
    const count = place.photos.length + (place.photos.length > 1 ? " photos" : " photo");
    return (
      '<div class="pp pp-n' + n + (many ? " pp-many" : "") + '">' +
      '<div class="pp-stack">' + stack + "</div>" +
      '<div class="pp-meta">' +
      '<span class="pp-name">' + place.name + (place.local !== place.name ? ' <span class="pp-local">' + place.local + "</span>" : "") + "</span>" +
      '<span class="pp-count">' + count + " · click a photo to enlarge</span>" +
      "</div></div>"
    );
  }

  function showCard(id, pin) {
    clearTimeout(closeTimer);
    if (pin) pinnedId = id;
    const m = markers[id];
    // If the pin is merged into a group right now, show the photos directly
    if (!map || !map.hasLayer(m)) {
      const p = places.find(function (x) { return x.id === id; });
      open(p.firstIndex);
      return;
    }
    if (!m.isPopupOpen()) m.openPopup();
    highlight(id);
  }

  function scheduleClose(id) {
    if (pinnedId === id) return;
    clearTimeout(closeTimer);
    closeTimer = setTimeout(function () {
      markers[id].closePopup();
    }, 280);
  }

  function initMap() {
    if (map || typeof L === "undefined") return;
    const touch = window.matchMedia("(hover: none)").matches;
    map = L.map(mapEl, {
      scrollWheelZoom: false,
      // On phones one finger scrolls the page; use the +/- buttons to zoom
      dragging: !touch,
      tap: false,
      zoomSnap: 0.25
    });
    // Esri light gray basemap (no API key needed) with a separate label layer
    const esri = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/";
    L.tileLayer(esri + "World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}", {
      attribution: "Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors",
      maxZoom: 16
    }).addTo(map);
    L.tileLayer(esri + "World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}", {
      maxZoom: 16
    }).addTo(map);

    places.forEach(function (place) {
      // Pin = a small round thumbnail of the place's first photo
      const icon = L.divIcon({
        className: "map-pin",
        html: '<span class="map-pin-photo" style="background-image:url(' + (place.coverThumb || place.photos[0].thumb) + ')"></span>' +
          '<span class="map-pin-label map-pin-label-sm">' + place.name + '</span>',
        iconSize: [38, 38],
        iconAnchor: [19, 19],
        popupAnchor: [0, -20]
      });
      const m = L.marker([place.lat, place.lng], {
        icon: icon,
        title: place.name,
        alt: place.name + ", " + place.photos.length + " photo(s)",
        keyboard: true,
        riseOnHover: true
      }).addTo(map);

      m.bindPopup(cardHTML(place), {
        className: "photo-pop",
        closeButton: false,
        autoPan: true,
        autoPanPadding: [24, 24],
        maxWidth: 360,
        minWidth: 220
      });

      m.on("mouseover", function () { if (!pinnedId || pinnedId === place.id) showCard(place.id); });
      m.on("mouseout", function () { scheduleClose(place.id); });
      m.on("click", function () { showCard(place.id, true); });
      m.on("keypress", function (e) {
        if (e.originalEvent.key === "Enter") showCard(place.id, true);
      });
      m.on("popupopen", function (e) {
        const el = e.popup.getElement();
        // Keep the card open while the mouse is over it
        el.onmouseenter = function () { clearTimeout(closeTimer); };
        el.onmouseleave = function () { scheduleClose(place.id); };
        el.querySelectorAll(".pp-photo").forEach(function (btn) {
          btn.onclick = function () { open(Number(btn.dataset.index)); };
        });
      });
      m.on("popupclose", function () {
        if (pinnedId === place.id) pinnedId = null;
        if (!dialog.open) highlight(null);
      });
      markers[place.id] = m;
    });
    // Pins that would overlap on screen are merged into one group pin with a
    // count; zooming in splits them apart again.
    const pinLayer = L.layerGroup().addTo(map);
    Object.keys(markers).forEach(function (k) { map.removeLayer(markers[k]); });
    // Group pins are bigger and carry a label, so they need more room
    const MERGE_PX = 46;
    const GROUP_MERGE_PX = 78;

    function coverOf(name) {
      const c = countries.find(function (x) { return x.name === name; });
      return (countryInfo[name] || {}).coverThumb || c.places[0].coverThumb || c.places[0].photos[0].thumb;
    }

    // A whole country uses its chosen cover; a partial group uses its first place
    function groupCover(list) {
      const c = countries.find(function (x) { return x.name === list[0].country; });
      const whole = list.every(function (p) { return p.country === c.name; }) && list.length === c.places.length;
      return whole ? coverOf(c.name) : (list[0].coverThumb || list[0].photos[0].thumb);
    }

    function groupLabel(list) {
      const names = list.map(function (p) { return p.country; }).filter(function (v, k, a) { return a.indexOf(v) === k; });
      if (names.length === 1) {
        const c = countries.find(function (x) { return x.name === names[0]; });
        // Whole country -> country name; part of it -> "Tokyo +2"
        return list.length === c.places.length ? names[0] : list[0].name + " +" + (list.length - 1);
      }
      const regionsIn = names.map(function (n) { return (countryInfo[n] || {}).region; })
        .filter(function (v, k, a) { return v && a.indexOf(v) === k; });
      return regionsIn.length === 1 ? regionsIn[0] : list.length + " places";
    }

    function groupPin(list) {
      const lat = list.reduce(function (n, p) { return n + p.lat; }, 0) / list.length;
      const lng = list.reduce(function (n, p) { return n + p.lng; }, 0) / list.length;
      const label = groupLabel(list);
      const icon = L.divIcon({
        className: "map-pin map-pin-country",
        html:
          '<span class="map-pin-photo" style="background-image:url(' + groupCover(list) + ')"></span>' +
          '<span class="map-pin-badge">' + list.length + "</span>" +
          '<span class="map-pin-label">' + label + "</span>",
        iconSize: [52, 52],
        iconAnchor: [26, 26]
      });
      const m = L.marker([lat, lng], {
        icon: icon,
        title: label + ": " + list.length + " places",
        keyboard: true,
        riseOnHover: true
      });
      function zoomIn() {
        const b = L.latLngBounds(list.map(function (p) { return [p.lat, p.lng]; }));
        map.flyToBounds(b, { padding: [80, 80], maxZoom: Math.max(map.getZoom() + 2, 7), duration: 0.9 });
      }
      m.on("click", zoomIn);
      m.on("keypress", function (e) { if (e.originalEvent.key === "Enter") zoomIn(); });
      return m;
    }

    function updatePins() {
      // Keep an open card's marker if it survives the regrouping
      let clusters = [];
      places.forEach(function (p) {
        const pt = map.latLngToLayerPoint([p.lat, p.lng]);
        const hit = clusters.find(function (c) { return c.pt.distanceTo(pt) < MERGE_PX; });
        if (hit) hit.list.push(p);
        else clusters.push({ pt: pt, list: [p] });
      });
      // Merge groups that would still overlap, until none do
      function centre(list) {
        return map.latLngToLayerPoint([
          list.reduce(function (n, p) { return n + p.lat; }, 0) / list.length,
          list.reduce(function (n, p) { return n + p.lng; }, 0) / list.length
        ]);
      }
      let merged = true;
      while (merged) {
        merged = false;
        clusters.forEach(function (c) { c.pt = centre(c.list); });
        outer:
        for (let a = 0; a < clusters.length; a++) {
          for (let b = a + 1; b < clusters.length; b++) {
            const big = clusters[a].list.length > 1 || clusters[b].list.length > 1;
            if (clusters[a].pt.distanceTo(clusters[b].pt) < (big ? GROUP_MERGE_PX : MERGE_PX)) {
              clusters[a].list = clusters[a].list.concat(clusters[b].list);
              clusters.splice(b, 1);
              merged = true;
              break outer;
            }
          }
        }
      }
      pinLayer.clearLayers();
      clusters.forEach(function (c) {
        if (c.list.length === 1) pinLayer.addLayer(markers[c.list[0].id]);
        else pinLayer.addLayer(groupPin(c.list));
      });
    }
    map.on("zoomend", updatePins);

    function boundsFor(name) {
      const list = name === "all" ? places : countries.find(function (c) { return c.name === name; }).places;
      return L.latLngBounds(list.map(function (p) { return [p.lat, p.lng]; }));
    }

    function goTo(name) {
      map.closePopup();
      const b = boundsFor(name);
      const opts = { padding: [80, 80], maxZoom: 9 };
      map.flyToBounds(b, Object.assign(opts, { duration: 0.9 }));
      setRegion(name);
    }

    // Region buttons above the map: All · Japan · Italy ...
    const regionBar = document.getElementById("region-tabs");
    function setRegion(name) {
      deck.filter(name);
      if (!regionBar) return;
      regionBar.querySelectorAll("button").forEach(function (btn) {
        const on = btn.dataset.region === name;
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-pressed", String(on));
      });
    }
    if (regionBar && countries.length > 1) {
      [{ name: "all", label: "All places" }].concat(countries.map(function (c) {
        return { name: c.name, label: c.name, count: c.places.length };
      })).forEach(function (r) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "region-btn";
        btn.dataset.region = r.name;
        btn.textContent = r.label;
        if (r.count) {
          const n = document.createElement("span");
          n.className = "region-count";
          n.textContent = r.count;
          btn.appendChild(n);
        }
        btn.addEventListener("click", function () { goTo(r.name); });
        regionBar.appendChild(btn);
      });
    }

    // Don't zoom out or pan far past the edge of the world map, but leave room east and west
    // so a photo card on Hawaii or New Zealand can pan fully into view
    map.setMaxBounds([[-75, -250], [82, 250]]);
    map.options.maxBoundsViscosity = 1;
    map.setMinZoom(Math.ceil(Math.log2(mapEl.clientHeight / 256) * 4) / 4);
    map.fitBounds(boundsFor("all"), { padding: [56, 56] });
    updatePins();
    setRegion("all");
  }

  function onShown(name) {
    if (name !== "hobbies") return;
    initMap();
    // The map container was hidden until now, so let Leaflet measure it again
    if (map) setTimeout(function () { map.invalidateSize(); }, 50);
  }

  document.addEventListener("tab:shown", function (e) { onShown(e.detail); });
  const panel = document.getElementById("panel-hobbies");
  if (panel && panel.classList.contains("is-active")) onShown("hobbies");
  // Without the tab script, the panel is always visible
  if (!document.documentElement.classList.contains("js")) initMap();
})();
