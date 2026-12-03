// Travel tab: a map of places I've visited and a photo viewer.
// Clicking a pin, a place in the list, or a photo tile opens the viewer.
(function () {
  const places = window.TRAVEL_PLACES || [];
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
    placeEl.textContent = ph.place.name + " · " + ph.place.local;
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

  /* ---------- Place list ---------- */
  const listItems = {};
  places.forEach(function (place) {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.className = "place-btn";
    b.innerHTML =
      '<span class="place-pin" aria-hidden="true"></span>' +
      '<span class="place-name"></span><span class="place-local"></span>' +
      '<span class="place-count"></span>';
    b.querySelector(".place-name").textContent = place.name;
    b.querySelector(".place-local").textContent = place.local;
    b.querySelector(".place-count").textContent = place.photos.length + (place.photos.length > 1 ? " photos" : " photo");
    b.addEventListener("click", function () {
      if (map) map.flyTo([place.lat, place.lng], Math.max(map.getZoom(), 7), { duration: 0.8 });
      open(place.firstIndex);
    });
    b.addEventListener("mouseenter", function () { highlight(place.id); });
    b.addEventListener("mouseleave", function () { if (!dialog.open) highlight(null); });
    li.appendChild(b);
    listEl.appendChild(li);
    listItems[place.id] = b;
  });

  /* ---------- Map ---------- */
  let map = null;
  const markers = {};

  function highlight(id) {
    Object.keys(markers).forEach(function (k) {
      const el = markers[k].getElement();
      if (el) el.classList.toggle("is-active", k === id);
      listItems[k].classList.toggle("is-active", k === id);
    });
  }

  function initMap() {
    if (map || typeof L === "undefined") return;
    const touch = window.matchMedia("(hover: none)").matches;
    map = L.map(mapEl, {
      scrollWheelZoom: false,
      // On phones one finger scrolls the page; use the +/- buttons to zoom
      dragging: !touch,
      tap: false,
      zoomSnap: 0.5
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

    const bounds = [];
    places.forEach(function (place) {
      const icon = L.divIcon({
        className: "map-pin",
        html: '<span class="map-pin-dot"></span>',
        iconSize: [22, 22],
        iconAnchor: [11, 11]
      });
      const m = L.marker([place.lat, place.lng], {
        icon: icon,
        title: place.name,
        alt: place.name + ", " + place.photos.length + " photo(s)",
        keyboard: true,
        riseOnHover: true
      }).addTo(map);
      m.bindTooltip(
        "<strong>" + place.name + "</strong> " + place.local,
        { direction: "top", offset: [0, -12], className: "map-tip" }
      );
      m.on("click", function () { open(place.firstIndex); });
      m.on("keypress", function (e) {
        if (e.originalEvent.key === "Enter") open(place.firstIndex);
      });
      m.on("mouseover", function () { highlight(place.id); });
      m.on("mouseout", function () { if (!dialog.open) highlight(null); });
      markers[place.id] = m;
      bounds.push([place.lat, place.lng]);
    });
    map.fitBounds(bounds, { padding: [40, 40] });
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
