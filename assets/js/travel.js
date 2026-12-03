// Travel tab: a map of places I've visited and a photo viewer.
// Clicking a pin, a place in the list, or a photo tile opens the viewer.
(function () {
  const places = window.TRAVEL_PLACES || [];
  const countryInfo = window.TRAVEL_COUNTRIES || {};
  const mapEl = document.getElementById("travel-map");
  const listEl = document.getElementById("place-list");
  const grid = document.getElementById("photo-grid");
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

  // Gallery tiles open the viewer instead of the raw image
  grid.querySelectorAll(".photo-tile").forEach(function (tile) {
    tile.addEventListener("click", function (e) {
      e.preventDefault();
      open(Number(tile.dataset.index));
    });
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

  /* ---------- Place list (grouped by country) ---------- */
  const listItems = {};
  const total = document.getElementById("place-total");
  if (total) total.textContent = places.length + " places · " + photos.length + " photos";
  countries.forEach(function (c) {
    const head = document.createElement("li");
    head.className = "place-group";
    head.textContent = c.name + (c.local && c.local !== c.name ? " · " + c.local : "");
    listEl.appendChild(head);
    c.places.forEach(function (place) {
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button";
      b.className = "place-btn";
      b.innerHTML =
        '<span class="place-pin" aria-hidden="true"></span>' +
        '<span class="place-name"></span><span class="place-local"></span>' +
        '<span class="place-count"></span>';
      b.querySelector(".place-name").textContent = place.name;
      b.querySelector(".place-local").textContent = place.local !== place.name ? place.local : c.name;
      b.querySelector(".place-count").textContent = place.photos.length + (place.photos.length > 1 ? " photos" : " photo");
      b.addEventListener("click", function () {
        if (!map) { open(place.firstIndex); return; }
        map.flyTo([place.lat, place.lng], Math.max(map.getZoom(), 8), { duration: 0.9 });
        map.once("moveend", function () { showCard(place.id, true); });
      });
      b.addEventListener("mouseenter", function () { highlight(place.id); });
      b.addEventListener("mouseleave", function () { if (!dialog.open) highlight(null); });
      li.appendChild(b);
      listEl.appendChild(li);
      listItems[place.id] = b;
    });
  });

  /* ---------- Map ---------- */
  let map = null;
  const markers = {};
  let pinnedId = null;   // card opened by a click stays until closed
  let closeTimer = null;

  function highlight(id) {
    Object.keys(markers).forEach(function (k) {
      const el = markers[k].getElement();
      if (el) el.classList.toggle("is-active", k === id);
      listItems[k].classList.toggle("is-active", k === id);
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

    // Don't zoom out or pan past the edge of the world map
    map.setMaxBounds([[-75, -200], [82, 200]]);
    map.options.maxBoundsViscosity = 1;
    map.setMinZoom(Math.ceil(Math.log2(mapEl.clientHeight / 256) * 4) / 4);
    map.fitBounds(boundsFor("all"), { padding: [56, 56] });
    updatePins();
    setRegion("all");
  }

  function onShown(name) {
    if (name !== "travel") return;
    initMap();
    // The map container was hidden until now, so let Leaflet measure it again
    if (map) setTimeout(function () { map.invalidateSize(); }, 50);
  }

  document.addEventListener("tab:shown", function (e) { onShown(e.detail); });
  const panel = document.getElementById("panel-travel");
  if (panel && panel.classList.contains("is-active")) onShown("travel");
  // Without the tab script, the panel is always visible
  if (!document.documentElement.classList.contains("js")) initMap();
})();
