(function () {
  const PROTO = window.PROTO || { title: "", images: [] };
  const TITLE = PROTO.title;
  const IMGS = PROTO.images;
  const N = IMGS.length;
  let cur = 0;

  // links and forms do nothing in the prototype
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (a) e.preventDefault();
  });

  // ----- desktop gallery
  const main = document.querySelector(".product-gallery-main");
  const mainImg = document.querySelector("[data-gallery-main]");
  const thumbs = [...document.querySelectorAll(".product-gallery-thumb")];
  function show(i) {
    cur = (i + N) % N;
    if (mainImg) {
      mainImg.src = IMGS[cur].src;
      mainImg.alt = TITLE + ", " + IMGS[cur].view;
    }
    thumbs.forEach((t) => {
      const k = Number(t.dataset.imageIndex);
      const isMore = !!t.querySelector(".product-gallery-more-veil");
      t.setAttribute("aria-current", String(k === cur || (isMore && cur >= k)));
    });
  }
  thumbs.forEach((t) => {
    const k = Number(t.dataset.imageIndex);
    const isMore = !!t.querySelector(".product-gallery-more-veil");
    let timer;
    if (!isMore) {
      t.addEventListener("mouseenter", () => { timer = setTimeout(() => show(k), 80); });
      t.addEventListener("mouseleave", () => clearTimeout(timer));
    }
    t.addEventListener("click", (e) => { e.preventDefault(); isMore ? openViewer(k) : show(k); });
  });
  if (main && mainImg) {
    main.addEventListener("mousemove", (e) => {
      const r = main.getBoundingClientRect();
      mainImg.style.transformOrigin = ((e.clientX - r.left) / r.width) * 100 + "% " + ((e.clientY - r.top) / r.height) * 100 + "%";
      main.classList.add("is-zoom");
    });
    main.addEventListener("mouseleave", () => main.classList.remove("is-zoom"));
    main.addEventListener("click", (e) => { e.preventDefault(); openViewer(cur); });
  }

  // ----- mobile gallery
  const mob = document.querySelector(".product-gallery-mobile");
  if (mob) {
    mob.innerHTML =
      '<div class="pm-wrap"><div class="pm-track">' +
      IMGS.map((im) => '<div class="product-gallery-slide"><img src="' + im.src + '" alt="' + TITLE + ', ' + im.view + '" loading="lazy"></div>').join("") +
      '</div><span class="product-gallery-chip px-2.5 py-1 text-xs font-medium tabular-nums">1 / ' + N + "</span></div>";
    const track = mob.querySelector(".pm-track");
    const chip = mob.querySelector(".product-gallery-chip");
    track.addEventListener("scroll", () => {
      chip.textContent = Math.round(track.scrollLeft / track.clientWidth) + 1 + " / " + N;
    }, { passive: true });
    track.querySelectorAll("img").forEach((img, k) => img.addEventListener("click", () => openViewer(k)));
  }

  // ----- full-screen viewer
  const pv = document.createElement("div");
  pv.className = "pv";
  pv.setAttribute("role", "dialog");
  pv.setAttribute("aria-modal", "true");
  pv.innerHTML =
    '<div class="pv-top"><span><b>' + TITLE + '</b> · <span class="pv-count"></span></span><button class="pv-btn pv-close" type="button">Close ✕</button></div>' +
    '<div class="pv-stage"><button class="pv-btn pv-prev" type="button" aria-label="Previous image">‹</button><img alt=""><button class="pv-btn pv-next" type="button" aria-label="Next image">›</button></div>' +
    '<div class="pv-thumbs">' + IMGS.map((im, k) => '<button type="button" data-k="' + k + '" aria-label="' + im.view + '"><img src="' + im.src + '" alt=""></button>').join("") + "</div>";
  document.body.appendChild(pv);
  const pvImg = pv.querySelector(".pv-stage img");
  function draw() {
    pvImg.src = IMGS[cur].src;
    pvImg.alt = TITLE + ", " + IMGS[cur].view;
    pv.querySelector(".pv-count").textContent = cur + 1 + " / " + N;
    pv.querySelectorAll(".pv-thumbs button").forEach((b, k) => b.setAttribute("aria-current", String(k === cur)));
  }
  function openViewer(i) { cur = (i + N) % N; draw(); pv.classList.add("open"); pv.querySelector(".pv-close").focus(); }
  function closeViewer() { pv.classList.remove("open"); show(cur); }
  pv.querySelector(".pv-close").onclick = closeViewer;
  pv.querySelector(".pv-prev").onclick = () => { cur = (cur - 1 + N) % N; draw(); };
  pv.querySelector(".pv-next").onclick = () => { cur = (cur + 1) % N; draw(); };
  pv.querySelectorAll(".pv-thumbs button").forEach((b) => (b.onclick = () => { cur = Number(b.dataset.k); draw(); }));
  document.addEventListener("keydown", (e) => {
    if (!pv.classList.contains("open")) return;
    if (e.key === "Escape") closeViewer();
    if (e.key === "ArrowRight") pv.querySelector(".pv-next").click();
    if (e.key === "ArrowLeft") pv.querySelector(".pv-prev").click();
  });

  // ----- note pins, turned on by the wrapper page
  const PINS = [
    [1, "main nav[class*='text-xs']"],
    [2, "main h1"],
    [3, "main h1 ~ *, main h1"],
    [4, "main button.bg-primary"],
    [5, ".product-gallery-main, .product-gallery-mobile"],
    [6, ".product-gallery-strip"],
    [7, ".product-gallery-enlarge"],
    [8, "main h2"],
    [9, "main h2:nth-of-type(1)"],
  ];
  let notesOn = false;
  function findH2(text) {
    return [...document.querySelectorAll("main h2")].find((h) => h.textContent.trim().startsWith(text));
  }
  function target(n) {
    if (n === 3) return document.querySelector("main h1")?.parentElement?.nextElementSibling;
    if (n === 8) return findH2("Specifications");
    if (n === 9) return findH2("Downloads");
    const sel = PINS.find((p) => p[0] === n)[1];
    return [...document.querySelectorAll(sel)].find((el) => el.getBoundingClientRect().width > 0);
  }
  function placePins() {
    document.querySelectorAll(".pin").forEach((p) => p.remove());
    if (!notesOn) return;
    for (let n = 1; n <= 9; n++) {
      const el = target(n);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      const p = document.createElement("span");
      p.className = "pin";
      p.textContent = n;
      p.style.left = r.left + scrollX - 12 + "px";
      p.style.top = r.top + scrollY - 12 + "px";
      document.body.appendChild(p);
    }
  }
  window.addEventListener("message", (e) => {
    if (e.data && typeof e.data.notes === "boolean") { notesOn = e.data.notes; placePins(); }
  });
  window.addEventListener("resize", placePins);
  window.addEventListener("load", placePins);
  window.__placePins = placePins;
})();
