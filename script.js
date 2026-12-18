/* Up the Spectrum: interactive parts
   1. Menu toggle            6. Multiple access diagram
   2. Generation data        7. Download race
   3. Hero signal and ruler  8. Comparison chart
   4. Generation rail        9. Fact, plan or guess
   5. Timeline              10. Quiz
*/
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var css = getComputedStyle(document.documentElement);
  function cssVar(name) { return css.getPropertyValue(name).trim(); }
  function genColor(g) { return cssVar("--g" + g); }
  var INK = cssVar("--ink");
  var MUTED = cssVar("--muted");
  var GRID = cssVar("--grid-major");
  var SVGNS = "http://www.w3.org/2000/svg";

  function el(tag, attrs, parent) {
    var node = document.createElementNS(SVGNS, tag);
    for (var k in attrs) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  }
  // Small repeatable pseudo-random number in [0, 1) from an integer.
  function rand(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  /* ---------- 1. Menu toggle ---------- */
  var navBtn = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  navBtn.addEventListener("click", function () {
    var open = nav.classList.toggle("is-open");
    navBtn.setAttribute("aria-expanded", open ? "true" : "false");
  });
  nav.addEventListener("click", function (e) {
    if (e.target.tagName === "A") { nav.classList.remove("is-open"); navBtn.setAttribute("aria-expanded", "false"); }
  });

  /* ---------- 2. Generation data ---------- */
  // Bands are [low Hz, high Hz]. Style: solid = deployed, dashed = planned, dotted = speculation.
  var GENS = {
    1: { year: "1979, Tokyo (NTT)", bands: "450 MHz and 800 to 900 MHz", rate: "Voice only, no data", status: "Retired",
         cycles: 3.5, kind: "fm", note: "Analog FM: the wave speeds up and slows down with the voice",
         ranges: [[450e6, 470e6], [824e6, 960e6]], style: "solid" },
    2: { year: "1991, Finland (GSM)", bands: "900 and 1800 MHz (850 and 1900 MHz in the Americas)", rate: "9.6 kbps (GSM) to 384 kbps (EDGE)", status: "Being switched off in many countries",
         cycles: 5, kind: "fsk", note: "Digital bits nudge the frequency up or down (GMSK)",
         ranges: [[850e6, 960e6], [1710e6, 1990e6]], style: "solid" },
    3: { year: "2001, Japan (NTT DoCoMo)", bands: "Around 2.1 GHz, plus 850, 900 and 1900 MHz", rate: "2 Mbps (IMT-2000) to 42 Mbps (HSPA+)", status: "Mostly switched off",
         cycles: 7, kind: "spread", note: "Bits spread by a fast code (CDMA) cause sudden phase flips",
         ranges: [[850e6, 960e6], [1850e6, 2170e6]], style: "solid" },
    4: { year: "2009, Stockholm and Oslo", bands: "700 MHz to 2.6 GHz", rate: "100 Mbps (LTE) to over 1 Gbps (LTE-Advanced)", status: "Deployed worldwide",
         cycles: 9, kind: "ofdm", n: 6, note: "Many subcarriers added together (OFDM)",
         ranges: [[700e6, 2690e6]], style: "solid" },
    5: { year: "2019, South Korea and USA", bands: "0.6 to 7 GHz and 24 to 71 GHz", rate: "20 Gbps (IMT-2020 requirement)", status: "Deployed and growing",
         cycles: 12, kind: "ofdm", n: 10, note: "More subcarriers, sent in narrow beams (OFDM, massive MIMO)",
         ranges: [[600e6, 7125e6], [24.25e9, 71e9]], style: "solid" },
    6: { year: "About 2030 (planned)", bands: "7 to 15 GHz and above 100 GHz (candidates)", rate: "50 to 200 Gbps (ITU target)", status: "In standardization, figures are targets",
         cycles: 17, kind: "ofdm", n: 16, note: "Projected: higher bands, radio design still open",
         ranges: [[7.125e9, 15.35e9], [100e9, 300e9]], style: "dashed" },
    7: { year: "Unknown, perhaps 2040 (guess)", bands: "Terahertz and light? (speculation)", rate: "No figures exist", status: "Speculation, no standard or plan",
         cycles: 26, kind: "noise", note: "Speculation: no signal design exists",
         ranges: [[300e9, 10e12]], style: "dotted" }
  };

  /* ---------- 3. Hero signal and ruler ---------- */
  var scope = document.querySelector(".scope");
  var canvas = document.getElementById("wave");
  var ctx = canvas.getContext("2d");
  var current = 4;
  var phase = 0;
  var heroVisible = true;

  function sizeCanvas(c) {
    var r = c.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.max(1, Math.round(r.width * dpr));
    c.height = Math.max(1, Math.round(r.height * dpr));
    return { w: r.width, h: r.height, dpr: dpr };
  }
  var waveSize = sizeCanvas(canvas);

  function drawWave() {
    var g = GENS[current];
    var w = waveSize.w, h = waveSize.h;
    ctx.setTransform(waveSize.dpr, 0, 0, waveSize.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    var mid = h * 0.52, amp = h * 0.3;

    ctx.strokeStyle = MUTED; ctx.lineWidth = 1; ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(0, mid); ctx.lineTo(w, mid); ctx.stroke();

    ctx.strokeStyle = genColor(current);
    ctx.lineWidth = 2.6; ctx.lineJoin = "round"; ctx.lineCap = "round";
    if (g.style === "dashed") ctx.setLineDash([10, 7]);
    else if (g.style === "dotted") ctx.setLineDash([1, 6]);
    else ctx.setLineDash([]);

    var steps = Math.max(200, Math.round(w * 1.5));
    var acc = 0;
    var shift = phase * 0.06;
    ctx.beginPath();
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var u = t + shift;
      var y = 0;
      if (g.kind === "fm") {
        y = Math.sin(2 * Math.PI * g.cycles * u + 3 * Math.sin(2 * Math.PI * 0.9 * u));
      } else if (g.kind === "fsk") {
        var bit = rand(Math.floor(u * 6)) > 0.5 ? 1 : -1;
        acc += 2 * Math.PI * g.cycles * (1 + 0.28 * bit) / steps;
        y = Math.sin(acc);
      } else if (g.kind === "spread") {
        var chip = rand(Math.floor(u * 16) + 7) > 0.5 ? 1 : -1;
        y = Math.sin(2 * Math.PI * g.cycles * u) * chip;
      } else if (g.kind === "ofdm") {
        for (var k = 0; k < g.n; k++) {
          y += Math.sin(2 * Math.PI * (g.cycles + k * 1.1) * u + rand(k + current * 31) * 6.283);
        }
        y = y / Math.sqrt(g.n) * 0.72;
      } else {
        for (var m = 0; m < 9; m++) {
          y += Math.sin(2 * Math.PI * (g.cycles * (0.6 + rand(m + 3) * 0.9)) * u + rand(m + 50) * 6.283);
        }
        y = y / 3.2;
      }
      y = Math.max(-1.25, Math.min(1.25, y));
      var px = t * w, py = mid - y * amp;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function loop() {
    if (heroVisible) { phase += 0.016; drawWave(); }
    requestAnimationFrame(loop);
  }

  // Ruler: log scale from 1e8 Hz (100 MHz) to 1e13 Hz (10 THz)
  var ruler = document.getElementById("ruler");
  var RW = 600, LABELW = 30, ROWH = 11, GAP = 5, TOP = 4;
  var LOGMIN = 8, LOGMAX = 13;
  function fx(f) { return LABELW + (Math.log10(f) - LOGMIN) / (LOGMAX - LOGMIN) * (RW - LABELW - 6); }

  function buildRuler() {
    while (ruler.lastChild && ruler.lastChild.tagName !== "title") ruler.removeChild(ruler.lastChild);
    RW = Math.max(300, Math.round(ruler.parentNode.clientWidth - 2 * 14));
    var rowsH = 7 * (ROWH + GAP);
    var RH = TOP + rowsH + 28;
    ruler.setAttribute("viewBox", "0 0 " + RW + " " + RH);
    var defs = el("defs", {}, ruler);
    var pat = el("pattern", { id: "hatchRuler", width: 6, height: 6, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, defs);
    el("rect", { width: 6, height: 6, fill: "#ffffff" }, pat);
    el("line", { x1: 0, y1: 0, x2: 0, y2: 6, stroke: genColor(6), "stroke-width": 3 }, pat);

    for (var d = LOGMIN; d <= LOGMAX; d++) {
      var xd = fx(Math.pow(10, d));
      el("line", { x1: xd, x2: xd, y1: TOP, y2: TOP + rowsH, "class": "tick-minor" }, ruler);
    }
    for (var g = 1; g <= 7; g++) {
      var G = GENS[g];
      var y = TOP + (g - 1) * (ROWH + GAP);
      var row = el("g", { "class": "row", "data-row": g }, ruler);
      var lbl = el("text", { x: 0, y: y + ROWH - 1, "class": "row-label", fill: genColor(g) }, row);
      lbl.textContent = g + "G";
      lbl.setAttribute("style", "fill:" + genColor(g));
      G.ranges.forEach(function (r) {
        var x1 = fx(r[0]), x2 = Math.max(fx(r[1]), x1 + 3);
        var attrs = { x: x1, y: y, width: x2 - x1, height: ROWH, "class": "band", rx: 2 };
        if (G.style === "solid") { attrs.fill = genColor(g); }
        else if (G.style === "dashed") { attrs.fill = "url(#hatchRuler)"; attrs.stroke = genColor(g); attrs["stroke-width"] = 1.5; attrs["stroke-dasharray"] = "4 3"; }
        else { attrs.fill = "none"; attrs.stroke = genColor(g); attrs["stroke-width"] = 2; attrs["stroke-dasharray"] = "1 4"; attrs["stroke-linecap"] = "round"; }
        el("rect", attrs, row);
      });
    }
    var axisY = TOP + rowsH + 2;
    var axis = el("g", { "class": "axis" }, ruler);
    el("line", { x1: LABELW, x2: RW - 6, y1: axisY, y2: axisY, "stroke-width": 1.5 }, axis);
    var labels = ["100 MHz", "1 GHz", "10 GHz", "100 GHz", "1 THz", "10 THz"];
    for (var d2 = LOGMIN; d2 < LOGMAX; d2++) {
      for (var s2 = 2; s2 < 10; s2++) {
        var xm = fx(s2 * Math.pow(10, d2));
        el("line", { x1: xm, x2: xm, y1: axisY, y2: axisY + 3, "stroke-width": 1 }, axis);
      }
    }
    var narrow = RW < 420;
    for (var i = 0; i <= 5; i++) {
      if (narrow && i % 2 === 0) {
        var xs = fx(Math.pow(10, LOGMIN + i));
        el("line", { x1: xs, x2: xs, y1: axisY, y2: axisY + 6, "stroke-width": 1.5 }, axis);
        continue;
      }
      var xx = fx(Math.pow(10, LOGMIN + i));
      el("line", { x1: xx, x2: xx, y1: axisY, y2: axisY + 6, "stroke-width": 1.5 }, axis);
      var t = el("text", { x: xx, y: axisY + 19, "text-anchor": i === 0 ? "start" : (i === 5 ? "end" : "middle") }, axis);
      t.textContent = labels[i];
    }
  }

  function selectGen(g) {
    current = g;
    var G = GENS[g];
    scope.style.setProperty("--gc", "var(--g" + g + ")");
    document.getElementById("scopeTag").textContent = g + "G";
    document.getElementById("scopeNote").textContent = G.note;
    document.getElementById("roYear").textContent = G.year;
    document.getElementById("roBands").textContent = G.bands;
    document.getElementById("roRate").textContent = G.rate;
    document.getElementById("roStatus").textContent = G.status;
    document.querySelectorAll(".gen-picker button").forEach(function (b) {
      var on = Number(b.dataset.gen) === g;
      b.setAttribute("aria-checked", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
    });
    ruler.querySelectorAll(".row").forEach(function (r) {
      r.classList.toggle("dim", Number(r.getAttribute("data-row")) !== g);
    });
    drawWave();
  }

  // Radio-group keyboard support: arrow keys move between options.
  function radioKeys(group, onPick) {
    var buttons = Array.prototype.slice.call(group.querySelectorAll("[role=radio]"));
    group.addEventListener("keydown", function (e) {
      var i = buttons.indexOf(document.activeElement);
      if (i < 0) return;
      var next = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") next = buttons[(i + 1) % buttons.length];
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = buttons[(i - 1 + buttons.length) % buttons.length];
      if (next) { e.preventDefault(); next.focus(); onPick(next); }
    });
    buttons.forEach(function (b) { b.addEventListener("click", function () { onPick(b); }); });
  }

  buildRuler();
  radioKeys(document.querySelector(".gen-picker"), function (b) { selectGen(Number(b.dataset.gen)); });
  selectGen(4);

  if (!reduceMotion) {
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) { heroVisible = entries[0].isIntersecting; }).observe(scope);
    }
    requestAnimationFrame(loop);
  }

  /* ---------- 4. Generation rail ---------- */
  var railLinks = document.querySelectorAll(".rail a");
  if ("IntersectionObserver" in window) {
    var railObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          railLinks.forEach(function (a) { a.classList.toggle("is-active", a.getAttribute("href") === "#" + en.target.id); });
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll(".gen").forEach(function (a) { railObs.observe(a); });
  }

  /* ---------- 5. Timeline ---------- */
  var EVENTS = [
    { y: "1979", g: 1, w: "world", k: "done", t: "NTT opens the first commercial cellular network, in Tokyo." },
    { y: "1981", g: 1, w: "world", k: "done", t: "NMT starts in Denmark, Finland, Norway and Sweden, with roaming between them." },
    { y: "1983", g: 1, w: "world", k: "done", t: "AMPS service opens in Chicago, the first cellular service in the USA." },
    { y: "1991", g: 2, w: "world", k: "done", t: "The first GSM call is made in Finland. Calls become digital." },
    { y: "1992", g: 2, w: "world", k: "done", t: "The first SMS text message is sent. It reads \"Merry Christmas\"." },
    { y: "1995", g: 2, w: "india", k: "done", t: "India's first mobile call, from Kolkata to New Delhi, on a GSM network." },
    { y: "1998", g: 3, w: "world", k: "done", t: "Standards bodies form 3GPP to write one shared 3G standard." },
    { y: "2001", g: 3, w: "world", k: "done", t: "NTT DoCoMo launches the first commercial 3G (W-CDMA) service in Japan." },
    { y: "2008", g: 3, w: "world", k: "done", t: "App stores open on smartphones, and 3G makes them usable on the move." },
    { y: "2008", g: 3, w: "india", k: "done", t: "The first 3G service in India starts in December." },
    { y: "2009", g: 4, w: "world", k: "done", t: "TeliaSonera opens the first commercial LTE networks in Stockholm and Oslo." },
    { y: "2012", g: 4, w: "india", k: "done", t: "Airtel launches India's first 4G service, in Kolkata." },
    { y: "2016", g: 4, w: "india", k: "done", t: "Reliance Jio launches 4G across India, and mobile data prices fall sharply." },
    { y: "2018", g: 5, w: "world", k: "done", t: "3GPP completes Release 15, the first 5G New Radio specifications." },
    { y: "2019", g: 5, w: "world", k: "done", t: "South Korea and the USA launch the first 5G smartphone services." },
    { y: "2022", g: 5, w: "india", k: "done", t: "5G services launch in India on 1 October." },
    { y: "2023", g: 6, w: "world", k: "done", t: "The ITU approves IMT-2030 (Recommendation M.2160), the framework for 6G." },
    { y: "2023", g: 6, w: "india", k: "done", t: "India releases the Bharat 6G Vision in March." },
    { y: "2024", g: 5, w: "world", k: "done", t: "3GPP completes Release 18, the first 5G-Advanced release." },
    { y: "2026", g: 6, w: "world", k: "done", t: "3GPP agrees the timeline for Release 21, the first 6G specifications." },
    { y: "2026", g: 6, w: "india", k: "done", t: "The Department of Telecommunications publishes a spectrum roadmap for 6G." },
    { y: "2027", g: 6, w: "world", k: "planned", t: "3GPP plans to approve the 6G work item. The ITU opens its window for 6G proposals." },
    { y: "2029", g: 6, w: "world", k: "planned", t: "The first 6G specifications, Release 21, are planned to be complete." },
    { y: "2030", g: 6, w: "world", k: "planned", t: "First commercial 6G networks are expected." },
    { y: "2040?", g: 7, w: "world", k: "spec", t: "A possible 7G, if the ten-year pattern continues. Nothing is planned." }
  ];
  var tlList = document.getElementById("tlList");
  var tlTrack = document.getElementById("tlTrack");
  function renderTimeline(which) {
    tlList.innerHTML = "";
    EVENTS.filter(function (e) { return which === "all" || e.w === which; }).forEach(function (e) {
      var li = document.createElement("li");
      li.className = "tl-item" + (e.k === "planned" ? " is-planned" : "") + (e.k === "spec" ? " is-speculative" : "");
      li.style.setProperty("--gc", "var(--g" + e.g + ")");
      var flag = e.k === "planned" ? "Planned" : (e.k === "spec" ? "Speculation" : (e.w === "india" ? "India" : ""));
      li.innerHTML = '<p class="tl-year">' + e.y + '</p><p class="tl-gen">' + e.g + 'G</p><p class="tl-text">' + e.t + '</p>' + (flag ? '<span class="tl-flag">' + flag + '</span>' : '');
      tlList.appendChild(li);
    });
    tlTrack.scrollLeft = 0;
  }
  var tlSeg = document.querySelector("#timeline .seg");
  radioKeys(tlSeg, function (b) {
    tlSeg.querySelectorAll("[role=radio]").forEach(function (x) { x.setAttribute("aria-checked", x === b ? "true" : "false"); x.tabIndex = x === b ? 0 : -1; });
    renderTimeline(b.dataset.tl);
  });
  tlSeg.querySelectorAll("[role=radio]").forEach(function (x) { x.tabIndex = x.getAttribute("aria-checked") === "true" ? 0 : -1; });
  document.getElementById("tlPrev").addEventListener("click", function () { tlTrack.scrollBy({ left: -tlTrack.clientWidth * 0.8, behavior: reduceMotion ? "auto" : "smooth" }); });
  document.getElementById("tlNext").addEventListener("click", function () { tlTrack.scrollBy({ left: tlTrack.clientWidth * 0.8, behavior: reduceMotion ? "auto" : "smooth" }); });
  renderTimeline("world");

  /* ---------- 6. Multiple access diagram ---------- */
  var USERS = ["#d1495b", "#edae49", "#00798c", "#30638e"];
  var MA = {
    fdma: { title: "Frequency division (FDMA)", text: "Each user gets a separate slice of frequency for the whole call, with a small empty gap, a guard band, between slices. It is simple, but a slice sits idle whenever its caller is silent, and the number of calls can never exceed the number of slices. 1G used this method." },
    tdma: { title: "Time division (TDMA)", text: "Users share one frequency but take turns in short time slots. GSM gives each 200 kHz carrier eight slots, so eight calls fit where FDMA fits one. 2G networks also used several carriers side by side, so they combined TDMA with FDMA." },
    cdma: { title: "Code division (CDMA)", text: "All users send at the same time across the whole band. Each user's data is multiplied by its own code, and the receiver uses that code to pull one user out of the mix. 3G (W-CDMA) used this method with carriers 5 MHz wide." },
    ofdma: { title: "Orthogonal frequency division (OFDMA)", text: "The band is split into many narrow subcarriers, grouped into resource blocks. Every millisecond the base station gives each user the blocks where that user's signal is strongest, and leaves some free. 4G and 5G use this method, and 5G can change the subcarrier width to suit each band." },
    beams: { title: "Space division with beams", text: "With dozens of antennas, the base station aims a separate beam at each user. Users in different directions reuse the same frequency at the same time. This is called spatial multiplexing. 5G does it with massive MIMO, and 6G research aims for far larger arrays." }
  };
  var maCanvas = document.getElementById("maCanvas");
  var maCtx = maCanvas.getContext("2d");
  var maMode = "fdma";
  var maSize = null;

  function drawMA() {
    maSize = sizeCanvas(maCanvas);
    var w = maSize.w, h = maSize.h, c = maCtx;
    c.setTransform(maSize.dpr, 0, 0, maSize.dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    c.font = "600 12px Archivo, Arial, sans-serif";

    if (maMode === "beams") { drawBeams(c, w, h); return; }

    var L = 46, B = 34, T = 14, R = 14;
    var cols = 16, rows = 8;
    var cw = (w - L - R) / cols, ch = (h - T - B) / rows;

    // axes
    c.strokeStyle = INK; c.fillStyle = INK; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(L - 6, T); c.lineTo(L - 6, h - B + 6); c.lineTo(w - R, h - B + 6); c.stroke();
    c.beginPath(); c.moveTo(w - R, h - B + 6); c.lineTo(w - R - 8, h - B + 2); c.lineTo(w - R - 8, h - B + 10); c.fill();
    c.beginPath(); c.moveTo(L - 6, T); c.lineTo(L - 10, T + 8); c.lineTo(L - 2, T + 8); c.fill();
    c.fillText("Time", w - R - 40, h - 8);
    c.save(); c.translate(16, (h - B) / 2 + 30); c.rotate(-Math.PI / 2); c.fillText("Frequency", 0, 0); c.restore();

    for (var col = 0; col < cols; col++) {
      for (var row = 0; row < rows; row++) {
        var x = L + col * cw, y = T + row * ch;
        if (maMode === "fdma") {
          var u = Math.floor(row / 2);
          c.fillStyle = USERS[u];
          var gap = row % 2 === 1 ? 4 : 0;
          c.fillRect(x, y, cw + 0.5, ch - gap);
        } else if (maMode === "tdma") {
          c.fillStyle = USERS[col % 4];
          c.fillRect(x + 1.5, y, cw - 3, ch + 0.5);
        } else if (maMode === "ofdma") {
          var r = rand(col * 13 + row * 7 + 3);
          if (r < 0.12) { c.fillStyle = "#ffffff"; }
          else { c.fillStyle = USERS[Math.floor(rand(Math.floor(col / 2) * 5 + Math.floor(row / 2) * 11) * 4)]; }
          c.fillRect(x + 1, y + 1, cw - 2, ch - 2);
        }
      }
    }
    if (maMode === "cdma") {
      // Four layers, each covering the whole band for the whole time, told apart only by their codes.
      var codes = ["+1 +1 +1 +1", "+1 \u22121 +1 \u22121", "+1 +1 \u22121 \u22121", "+1 \u22121 \u22121 +1"];
      var off = Math.max(20, Math.min(26, (h - T - B) * 0.09));
      for (var s = 3; s >= 0; s--) {
        var ox = L + s * off, oy = T + (3 - s) * off;
        var lw = (w - L - R) - 3 * off, lh = (h - T - B) - 3 * off;
        c.globalAlpha = 0.9; c.fillStyle = USERS[s]; c.fillRect(ox, oy, lw, lh);
        c.globalAlpha = 1; c.strokeStyle = "#ffffff"; c.lineWidth = 2; c.strokeRect(ox, oy, lw, lh);
        c.fillStyle = "#ffffff"; c.font = "700 13px Archivo, Arial, sans-serif";
        c.fillText("User " + "ABCD"[s] + ", code " + codes[s], ox + 8, oy + off - 6);
      }
      c.fillStyle = INK; c.font = "600 11px Archivo, Arial, sans-serif";
      c.fillText("Every user fills the whole band all the time", L, h - B + 22);
    }
    if (maMode === "tdma") {
      c.fillStyle = INK; c.font = "600 11px Archivo, Arial, sans-serif";
      c.fillText("One slot is about 0.577 ms in GSM", L, h - B + 22);
    }
    if (maMode === "fdma") {
      c.fillStyle = INK; c.font = "600 11px Archivo, Arial, sans-serif";
      c.fillText("Thin gaps are guard bands", L, h - B + 22);
    }
    if (maMode === "ofdma") {
      c.fillStyle = INK; c.font = "600 11px Archivo, Arial, sans-serif";
      c.fillText("White blocks are unused this millisecond", L, h - B + 22);
    }
  }

  function drawBeams(c, w, h) {
    var ax = 46, ay = h / 2 - 8;
    var len = Math.min(w - 110, 560);
    var maxA = Math.asin(Math.min(0.95, (h / 2 - 40) / (len + 10)));
    var angles = [-0.95 * maxA, -0.32 * maxA, 0.32 * maxA, 0.95 * maxA];
    angles.forEach(function (a, i) {
      c.save(); c.translate(ax + 14, ay); c.rotate(a);
      c.beginPath(); c.ellipse(len / 2, 0, len / 2, Math.max(10, h * 0.045), 0, 0, Math.PI * 2);
      c.fillStyle = USERS[i]; c.globalAlpha = 0.55; c.fill(); c.globalAlpha = 1;
      c.strokeStyle = USERS[i]; c.lineWidth = 1.5; c.stroke();
      c.restore();
      var px = ax + 14 + Math.cos(a) * (len + 10), py = ay + Math.sin(a) * (len + 10);
      c.fillStyle = INK; c.fillRect(px - 8, py - 14, 16, 28);
      c.fillStyle = USERS[i]; c.fillRect(px - 5, py - 10, 10, 18);
    });
    // antenna array
    c.fillStyle = INK; c.fillRect(ax - 10, ay - 60, 24, 120);
    c.fillStyle = "#ffffff";
    for (var r = 0; r < 8; r++) for (var k = 0; k < 2; k++) { c.beginPath(); c.arc(ax - 3 + k * 10, ay - 52 + r * 15, 3, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = INK; c.font = "600 12px Archivo, Arial, sans-serif";
    c.fillText("All four beams use the same frequency at the same time", 12, h - 12);
  }

  var maSeg = document.querySelector("#share .seg");
  function setMA(b) {
    maMode = b.dataset.ma;
    maSeg.querySelectorAll("[role=radio]").forEach(function (x) { x.setAttribute("aria-checked", x === b ? "true" : "false"); x.tabIndex = x === b ? 0 : -1; });
    document.getElementById("maTitle").textContent = MA[maMode].title;
    document.getElementById("maText").textContent = MA[maMode].text;
    drawMA();
  }
  radioKeys(maSeg, setMA);
  setMA(maSeg.querySelector("[aria-checked=true]"));

  /* ---------- 7. Download race ---------- */
  // Speeds in Mbps. Everyday = rough typical values. Peak = best case from each standard.
  var RACE = [
    { g: 1, typical: null, peak: null, none: "Voice only, no data service" },
    { g: 2, typical: 0.1, peak: 0.384, tl: "EDGE, about 100 kbps", pl: "EDGE peak, 384 kbps" },
    { g: 3, typical: 2, peak: 42, tl: "HSPA, about 2 Mbps", pl: "HSPA+ peak, 42 Mbps" },
    { g: 4, typical: 25, peak: 1000, tl: "LTE, about 25 Mbps", pl: "LTE-Advanced, 1 Gbps" },
    { g: 5, typical: 200, peak: 20000, tl: "Mid-band 5G, about 200 Mbps", pl: "IMT-2020 peak, 20 Gbps" },
    { g: 6, typical: 500, peak: 200000, tl: "ITU target, 500 Mbps", pl: "ITU target, 200 Gbps", projected: true },
    { g: 7, typical: null, peak: null, none: "No figures exist" }
  ];
  function fmtTime(s) {
    if (s < 1) return Math.max(1, Math.round(s * 1000)) + " ms";
    if (s < 60) return (s < 10 ? s.toFixed(1) : Math.round(s)) + " seconds";
    if (s < 3600) return (s / 60).toFixed(s < 600 ? 1 : 0) + " minutes";
    if (s < 86400) return (s / 3600).toFixed(1) + " hours";
    if (s < 86400 * 365) return (s / 86400).toFixed(1) + " days";
    return (s / (86400 * 365)).toFixed(1) + " years";
  }
  var raceList = document.getElementById("raceList");
  function runRace(animate) {
    var mb = Number(document.querySelector("input[name=file]:checked").value);
    var mode = document.querySelector("input[name=speed]:checked").value;
    var times = RACE.map(function (r) { var v = r[mode]; return v ? mb * 8 / v : null; });
    var valid = times.filter(function (t) { return t !== null; });
    var lo = Math.log10(Math.min.apply(null, valid)) - 0.6;
    var hi = Math.log10(Math.max.apply(null, valid)) + 0.05;
    raceList.innerHTML = "";
    RACE.forEach(function (r, i) {
      var li = document.createElement("li");
      li.style.setProperty("--gc", "var(--g" + r.g + ")");
      if (r.projected) li.classList.add("is-projected");
      var t = times[i];
      if (t === null) li.classList.add("is-none");
      var label = t === null ? r.none : fmtTime(t);
      var small = t === null ? "" : "<small>" + (mode === "typical" ? r.tl : r.pl) + "</small>";
      li.innerHTML = '<span class="r-gen">' + r.g + 'G</span><span class="r-bar"><span class="r-fill"></span></span><span class="r-time">' + label + small + '</span>';
      raceList.appendChild(li);
      if (t !== null) {
        var pct = Math.max(2, (Math.log10(t) - lo) / (hi - lo) * 100);
        var fill = li.querySelector(".r-fill");
        if (animate && !reduceMotion) {
          requestAnimationFrame(function () { requestAnimationFrame(function () { fill.style.width = pct + "%"; }); });
        } else { fill.style.transition = "none"; fill.style.width = pct + "%"; }
      }
    });
    document.getElementById("raceNote").textContent = mode === "typical"
      ? "Bar length shows time taken, on a logarithmic scale. Everyday speeds are rough values for a good connection. The 6G value is the ITU user experienced target, not a measurement."
      : "Bar length shows time taken, on a logarithmic scale. Peak speeds assume perfect conditions and one user. Real networks are slower. The 6G value is an ITU target.";
  }
  document.getElementById("raceGo").addEventListener("click", function () { runRace(true); });
  document.querySelectorAll(".race-controls input").forEach(function (inp) { inp.addEventListener("change", function () { runRace(true); }); });
  runRace(false);

  /* ---------- 8. Comparison chart ---------- */
  var CHART = {
    rate: {
      title: "Peak data rate, logarithmic scale",
      min: -2, max: 6, // log10 of Mbps
      ticks: [[-2, "10 kbps"], [0, "1 Mbps"], [2, "100 Mbps"], [4, "10 Gbps"], [6, "1 Tbps"]],
      rows: [
        { g: 1, v: null, label: "Voice only" },
        { g: 2, v: 0.384, label: "384 kbps (EDGE)" },
        { g: 3, v: 42, label: "42 Mbps (HSPA+)" },
        { g: 4, v: 1000, label: "1 Gbps (LTE-Advanced)" },
        { g: 5, v: 20000, label: "20 Gbps (IMT-2020)" },
        { g: 6, v: 200000, label: "200 Gbps (IMT-2030 target)", projected: true },
        { g: 7, v: null, label: "No figures exist", spec: true }
      ],
      note: "Each grid step is 100 times the one before. From 2G to 5G the peak rate grew about 50,000 times. Longer bars are better."
    },
    latency: {
      title: "Latency, logarithmic scale",
      min: -1.3, max: 3.3, // log10 of ms
      ticks: [[-1, "0.1 ms"], [0, "1 ms"], [1, "10 ms"], [2, "100 ms"], [3, "1000 ms"]],
      rows: [
        { g: 1, v: null, label: "Not applicable" },
        { g: 2, v: 600, label: "300 to 1000 ms (GPRS)" },
        { g: 3, v: 150, label: "100 to 200 ms" },
        { g: 4, v: 40, label: "30 to 50 ms" },
        { g: 5, v: 15, label: "10 to 20 ms typical, 1 ms URLLC target" },
        { g: 6, v: 1, label: "0.1 to 1 ms (target)", projected: true },
        { g: 7, v: null, label: "No figures exist", spec: true }
      ],
      note: "Shorter bars are better. Values for 2G to 5G are rough typical round-trip delays in live networks. The 6G bar shows the upper end of the ITU over-the-air target, so it is not directly comparable."
    }
  };
  var chart = document.getElementById("chart");
  function drawChart(metric) {
    var C = CHART[metric];
    while (chart.lastChild && chart.lastChild.tagName !== "desc") chart.removeChild(chart.lastChild);
    var W = 900, LW = 64, RW = 300, top = 34, rowH = 44;
    var H = top + C.rows.length * rowH + 14;
    chart.setAttribute("viewBox", "0 0 " + W + " " + H);
    var defs = el("defs", {}, chart);
    var pat = el("pattern", { id: "hatch6", width: 8, height: 8, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, defs);
    el("line", { x1: 0, y1: 0, x2: 0, y2: 8, stroke: genColor(6), "stroke-width": 4 }, pat);
    var plotW = W - LW - RW;
    function sx(lv) { return LW + (lv - C.min) / (C.max - C.min) * plotW; }
    C.ticks.forEach(function (t) {
      var x = sx(t[0]);
      el("line", { x1: x, x2: x, y1: top - 6, y2: H - 10, "class": "grid-line" }, chart);
      var tx = el("text", { x: x, y: top - 12, "text-anchor": "middle", "class": "axis-txt" }, chart);
      tx.textContent = t[1];
    });
    C.rows.forEach(function (r, i) {
      var y = top + i * rowH;
      var gl = el("text", { x: 14, y: y + 27, "class": "lbl" }, chart);
      gl.textContent = r.g + "G"; gl.setAttribute("style", "fill:" + genColor(r.g));
      var endX = LW + 6;
      if (r.v !== null) {
        var x2 = sx(Math.log10(r.v));
        var attrs = { x: LW, y: y + 10, height: 24, width: 0, "class": "bar" };
        if (r.projected) { attrs.fill = "url(#hatch6)"; attrs.stroke = genColor(6); attrs["stroke-dasharray"] = "6 4"; attrs["stroke-width"] = 2; }
        else attrs.fill = genColor(r.g);
        var rect = el("rect", attrs, chart);
        var wid = Math.max(2, x2 - LW);
        if (reduceMotion) rect.setAttribute("width", wid);
        else requestAnimationFrame(function () { requestAnimationFrame(function () { rect.setAttribute("width", wid); }); });
        endX = LW + wid + 8;
      } else if (r.spec) {
        el("rect", { x: LW, y: y + 10, width: 120, height: 24, fill: "none", stroke: genColor(7), "stroke-width": 2.5, "stroke-dasharray": "1 6", "stroke-linecap": "round" }, chart);
        endX = LW + 130;
      }
      var vt = el("text", { x: endX, y: y + 27, "class": "val" }, chart);
      vt.textContent = r.label;
    });
    document.getElementById("chartTitle").textContent = C.title;
    document.getElementById("chartDesc").textContent = C.title + ". " + C.rows.map(function (r) { return r.g + "G: " + r.label; }).join(". ");
    document.getElementById("chartNote").textContent = C.note;
  }
  var chartSeg = document.querySelector(".chart-head .seg");
  radioKeys(chartSeg, function (b) {
    chartSeg.querySelectorAll("[role=radio]").forEach(function (x) { x.setAttribute("aria-checked", x === b ? "true" : "false"); x.tabIndex = x === b ? 0 : -1; });
    drawChart(b.dataset.metric);
  });
  chartSeg.querySelectorAll("[role=radio]").forEach(function (x) { x.tabIndex = x.getAttribute("aria-checked") === "true" ? 0 : -1; });
  drawChart("rate");

  /* ---------- 9. Fact, plan or guess ---------- */
  var CATS = { fact: "Established fact", plan: "Agreed plan or target", guess: "Speculation" };
  var CLAIMS = [
    { q: "GSM turns speech into digital data and can encrypt it.", a: "fact", why: "GSM networks have worked this way since 1991." },
    { q: "The ITU's IMT-2020 requirements set a 5G downlink peak data rate of 20 Gbit/s.", a: "fact", why: "It is a published requirement in ITU-R Report M.2410." },
    { q: "6G aims for peak data rates of 50 to 200 Gbit/s.", a: "plan", why: "These are research targets in ITU-R M.2160. No 6G network has measured them yet." },
    { q: "The first 6G specifications will come in 3GPP Release 21.", a: "plan", why: "3GPP agreed this timeline in June 2026, but the work is not finished and dates may move." },
    { q: "5G New Radio uses OFDM in both the uplink and the downlink.", a: "fact", why: "5G NR uses CP-OFDM, with DFT-spread OFDM as an uplink option." },
    { q: "7G will use terahertz and light-based links.", a: "guess", why: "This is a research idea. No 7G study or standard exists." },
    { q: "7G will let people share thoughts through brain implants.", a: "guess", why: "This is one of the most speculative ideas about 7G." }
  ];
  var sortList = document.getElementById("sortList");
  var sortRight = 0, sortDone = 0;
  CLAIMS.forEach(function (c) {
    var li = document.createElement("li");
    var p = document.createElement("p"); p.className = "sort-q"; p.textContent = c.q; li.appendChild(p);
    var opts = document.createElement("div"); opts.className = "sort-opts"; li.appendChild(opts);
    var fb = document.createElement("p"); fb.className = "feedback"; fb.hidden = true; li.appendChild(fb);
    Object.keys(CATS).forEach(function (key) {
      var b = document.createElement("button"); b.className = "opt"; b.type = "button"; b.textContent = CATS[key];
      b.addEventListener("click", function () {
        var right = key === c.a;
        opts.querySelectorAll("button").forEach(function (x) { x.disabled = true; });
        b.classList.add(right ? "is-right" : "is-wrong");
        if (!right) opts.querySelectorAll("button")[Object.keys(CATS).indexOf(c.a)].classList.add("is-right");
        fb.hidden = false; fb.className = "feedback " + (right ? "ok" : "no");
        fb.textContent = (right ? "Correct. " : "Not quite. It is: " + CATS[c.a].toLowerCase() + ". ") + c.why;
        sortDone++; if (right) sortRight++;
        document.getElementById("sortScore").textContent = sortRight + " of " + sortDone + " correct so far" + (sortDone === CLAIMS.length ? ". All done." : ".");
      });
      opts.appendChild(b);
    });
    sortList.appendChild(li);
  });

  /* ---------- 10. Quiz ---------- */
  var QUIZ = [
    { q: "Which multiple access method did 1G networks use?", o: ["FDMA", "TDMA", "CDMA", "OFDMA"], a: 0, why: "1G gave every call its own pair of frequency channels." },
    { q: "Which feature first arrived with 2G?", o: ["SMS text messages", "Video calls", "Voice over LTE", "Network slicing"], a: 0, why: "Digital GSM networks introduced SMS. The first text was sent in 1992." },
    { q: "What does 4G LTE use in its downlink?", o: ["Analog FM", "CDMA with 5 MHz carriers", "OFDMA", "Eight time slots per 200 kHz carrier"], a: 2, why: "LTE splits the channel into 15 kHz subcarriers and shares them with OFDMA." },
    { q: "What is the ITU name for the 5G requirements?", o: ["IMT-2000", "IMT-Advanced", "IMT-2020", "IMT-2030"], a: 2, why: "IMT-2000 is 3G, IMT-Advanced is 4G, IMT-2020 is 5G and IMT-2030 is 6G." },
    { q: "Why do millimetre-wave 5G signals reach shorter distances than low-band signals?", o: ["They carry less data", "Walls, rain, trees and bodies absorb or block them more", "They use analog modulation", "Phones may not use them indoors"], a: 1, why: "Higher frequencies lose more energy over distance and pass through obstacles poorly." },
    { q: "Which statement about 7G is accurate in 2026?", o: ["The ITU approved 7G in 2023", "7G reaches 1 Tbps in today's networks", "No standard or plan exists, so it is a research idea", "India launched 7G in 2025"], a: 2, why: "No standards body has a 7G process. Only vision papers exist." }
  ];
  var quizList = document.getElementById("quizList");
  var quizScore = 0;
  function renderQuiz() {
    quizList.innerHTML = ""; quizScore = 0;
    document.getElementById("quizScore").textContent = "Score: 0 of " + QUIZ.length;
    QUIZ.forEach(function (item) {
      var li = document.createElement("li");
      var p = document.createElement("p"); p.className = "quiz-q"; p.textContent = item.q; li.appendChild(p);
      var opts = document.createElement("div"); opts.className = "quiz-opts"; li.appendChild(opts);
      var fb = document.createElement("p"); fb.className = "feedback"; fb.hidden = true; li.appendChild(fb);
      item.o.forEach(function (text, idx) {
        var b = document.createElement("button"); b.type = "button"; b.className = "opt"; b.textContent = text;
        b.addEventListener("click", function () {
          var right = idx === item.a;
          var all = opts.querySelectorAll("button");
          all.forEach(function (x) { x.disabled = true; });
          b.classList.add(right ? "is-right" : "is-wrong");
          if (!right) all[item.a].classList.add("is-right");
          fb.hidden = false; fb.className = "feedback " + (right ? "ok" : "no");
          fb.textContent = (right ? "Correct. " : "Not quite. ") + item.why;
          if (right) quizScore++;
          document.getElementById("quizScore").textContent = "Score: " + quizScore + " of " + QUIZ.length;
        });
        opts.appendChild(b);
      });
      quizList.appendChild(li);
    });
  }
  document.getElementById("quizReset").addEventListener("click", renderQuiz);
  renderQuiz();

  /* ---------- Resize ---------- */
  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { waveSize = sizeCanvas(canvas); buildRuler(); selectGen(current); drawMA(); }, 120);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { drawMA(); });
})();
