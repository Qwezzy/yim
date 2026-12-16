(function () {
  const filters = document.getElementById("galleryFilters");
  const grid = document.getElementById("galleryGrid");
  const lightbox = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightboxImg");
  const lbCaption = document.getElementById("lightboxCaption");
  const lbPrev = document.getElementById("lightboxPrev");
  const lbNext = document.getElementById("lightboxNext");
  const lbClose = document.getElementById("lightboxClose");

  if (!grid) return;

  const items = Array.from(grid.querySelectorAll(".gallery-item"));
  let currentIndex = -1;
  let lastTrigger = null;

  function visibleItems() {
    return items.filter((item) => !item.hidden);
  }

  filters?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-filter]");
    if (!btn) return;
    const cat = btn.dataset.filter;
    filters.querySelectorAll(".chip").forEach((chip) => {
      const active = chip === btn;
      chip.classList.toggle("active", active);
      chip.setAttribute("aria-pressed", String(active));
    });
    items.forEach((item) => {
      item.hidden = cat !== "all" && item.dataset.cat !== cat;
    });
  });

  function showAt(idx) {
    const visible = visibleItems();
    if (!visible.length) return;
    currentIndex = (idx + visible.length) % visible.length;
    const fig = visible[currentIndex];
    const img = fig.querySelector("img");
    const cap = fig.querySelector("figcaption");
    if (lbImg && img) {
      lbImg.src = img.getAttribute("src") || "";
      lbImg.alt = img.getAttribute("alt") || "";
    }
    if (lbCaption) {
      lbCaption.textContent = `${cap ? cap.textContent : ""} (${currentIndex + 1} / ${visible.length})`;
    }
  }

  function openLightbox(fig) {
    const visible = visibleItems();
    const idx = visible.indexOf(fig);
    if (idx === -1 || !lightbox) return;
    lastTrigger = fig;
    showAt(idx);
    lightbox.hidden = false;
    lbClose?.focus();
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    lastTrigger?.focus();
  }

  grid.addEventListener("click", (e) => {
    const fig = e.target.closest(".gallery-item");
    if (fig) openLightbox(fig);
  });

  grid.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const fig = e.target.closest(".gallery-item");
    if (!fig) return;
    e.preventDefault();
    openLightbox(fig);
  });

  lbPrev?.addEventListener("click", () => showAt(currentIndex - 1));
  lbNext?.addEventListener("click", () => showAt(currentIndex + 1));
  lbClose?.addEventListener("click", closeLightbox);

  lightbox?.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener("keydown", (e) => {
    if (!lightbox || lightbox.hidden) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") showAt(currentIndex - 1);
    if (e.key === "ArrowRight") showAt(currentIndex + 1);
  });
})();
