// script.js
(() => {
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  document.addEventListener("DOMContentLoaded", () => {
    // ====== 1) Smooth scroll + offset sticky navbar + auto close collapse ======
    const navbar = $(".navbar");
    const navLinks = $$(".navbar .nav-link");

    function smoothScrollTo(targetEl) {
      const yOffset = (navbar?.offsetHeight || 0) + 12;
      const y = targetEl.getBoundingClientRect().top + window.pageYOffset - yOffset;
      window.scrollTo({ top: y, behavior: "smooth" });
    }

    navLinks.forEach((link) => {
      const href = link.getAttribute("href");
      if (!href || !href.startsWith("#")) return;

      link.addEventListener("click", (e) => {
        const id = href.slice(1);
        const target = id ? document.getElementById(id) : document.body;
        if (target) {
          e.preventDefault();
          smoothScrollTo(target);
        }

        // Auto-close collapse pada layar kecil
        const toggler = $(".navbar-toggler");
        const collapseEl = $("#navbarNav");
        if (
          toggler &&
          getComputedStyle(toggler).display !== "none" &&
          collapseEl &&
          window.bootstrap
        ) {
          window.bootstrap.Collapse.getOrCreateInstance(collapseEl).hide();
        }
      });
    });

    // ====== 2) Scrollspy sederhana (aktifkan nav sesuai section terlihat) ======
    const sections = $$("main section[id]");
    function throttle(fn, wait = 100) {
      let last = 0;
      return (...args) => {
        const now = Date.now();
        if (now - last >= wait) {
          last = now;
          fn(...args);
        }
      };
    }

    function setActiveNav() {
      const yOffset = (navbar?.offsetHeight || 0) + 40;
      let current = "";
      sections.forEach((sec) => {
        const top = sec.offsetTop - yOffset;
        if (window.scrollY >= top) current = sec.id;
      });
      navLinks.forEach((a) => {
        const id = (a.getAttribute("href") || "").replace("#", "");
        const isActive = id && id === current;
        a.classList.toggle("active", isActive);
        a.setAttribute("aria-current", isActive ? "page" : "false");
      });
    }
    setActiveNav();
    window.addEventListener("scroll", throttle(setActiveNav, 120));

    // ====== 3) Theme toggle (Light/Dark) via CSS Variables + localStorage ======
    const root = document.documentElement;

    // Simpan nilai default variables agar bisa rollback saat kembali ke dark
    const defaultVars = ["--bg", "--card", "--text", "--muted", "--ring", "--ring-colors"]
      .reduce((acc, v) => {
        acc[v] = getComputedStyle(root).getPropertyValue(v).trim();
        return acc;
      }, {});

    function applyTheme(mode) {
      if (mode === "light") {
        root.style.setProperty("--bg", "#f7f7fb");
        root.style.setProperty("--card", "#ffffffcc");
        root.style.setProperty("--text", "#0f172a");
        root.style.setProperty("--muted", "#475569");
        root.style.setProperty("--ring", "rgba(99,102,241,0.35)");
        root.style.setProperty("--ring-colors", "#6366f1, #22d3ee, #60a5fa, #a78bfa");
        document.body.classList.add("light-mode");
      } else {
        // Kembalikan ke nilai awal dari CSS
        Object.entries(defaultVars).forEach(([k, v]) => root.style.setProperty(k, v));
        document.body.classList.remove("light-mode");
      }
      localStorage.setItem("theme", mode);
      updateThemeBtn(mode);
    }

    // Buat tombol toggle mengambang
    const themeBtn = document.createElement("button");
    themeBtn.type = "button";
    themeBtn.id = "themeToggle";
    themeBtn.className = "btn btn-light";
    themeBtn.setAttribute("aria-label", "Toggle theme");
    Object.assign(themeBtn.style, {
      position: "fixed",
      right: "22px",
      bottom: "22px",
      zIndex: 1030,
      borderRadius: "9999px",
      boxShadow: "0 8px 24px rgba(0,0,0,.35)"
    });
    themeBtn.innerHTML = '<i class="fa-regular fa-sun"></i>';
    document.body.appendChild(themeBtn);

    function updateThemeBtn(mode) {
      themeBtn.className = mode === "light" ? "btn btn-dark" : "btn btn-light";
      themeBtn.innerHTML =
        mode === "light"
          ? '<i class="fa-regular fa-moon"></i>'
          : '<i class="fa-regular fa-sun"></i>';
    }

    function toggleTheme() {
      const current = localStorage.getItem("theme") || "dark";
      applyTheme(current === "dark" ? "light" : "dark");
    }
    themeBtn.addEventListener("click", toggleTheme);

    // Inisialisasi tema dari localStorage (default: dark = style asli kamu)
    applyTheme(localStorage.getItem("theme") || "dark");

    // Keyboard shortcut: "t" toggle tema (kecuali saat fokus input/textarea)
    document.addEventListener("keydown", (e) => {
      const tag = document.activeElement?.tagName;
      if (e.key.toLowerCase() === "t" && tag !== "INPUT" && tag !== "TEXTAREA") {
        toggleTheme();
      }
    });

// ====== 4) Search filter + POP-UP saat tidak ditemukan ======
const hobiSection = document.getElementById("hobi");
if (hobiSection) {
  // Sisipkan input + tombol Cari
  const searchWrap = document.createElement("div");
  searchWrap.className = "mt-2";
  searchWrap.innerHTML = `
    <div class="input-group input-group-lg">
      <span class="input-group-text" id="search-icon">
        <i class="fa-solid fa-magnifying-glass"></i>
      </span>
      <input id="hobbySearch" type="search" class="form-control"
             placeholder="Cari hobi..." aria-label="Cari hobi" aria-describedby="search-icon">
      <button id="hobbySearchBtn" class="btn btn-primary" type="button" aria-label="Cari">Cari</button>
    </div>
    <div id="noResults" class="text-center text-secondary small mt-2 d-none">
      Tidak ada hobi yang cocok.
    </div>
  `;
  const h2 = $("h2", hobiSection);
  h2 && h2.after(searchWrap);

  // Kartu-kartu hobi
  const colCards = $$(".col-md-4", hobiSection);
  const searchInput = $("#hobbySearch");
  const searchBtn   = $("#hobbySearchBtn");
  const noResults   = $("#noResults");

  // --- Modal alert (auto disisipkan ke <body>) ---
  const modalHost = document.createElement("div");
  modalHost.innerHTML = `
    <div class="modal fade" id="alertModal" tabindex="-1" aria-labelledby="alertTitle" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content" style="border-radius:16px">
          <div class="modal-header border-0">
            <h5 class="modal-title" id="alertTitle">Pencarian Hobi</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button>
          </div>
          <div class="modal-body" id="alertBody">Hobi tidak ditemukan.</div>
          <div class="modal-footer border-0">
            <button type="button" class="btn btn-primary" data-bs-dismiss="modal">OK</button>
          </div>
        </div>
      </div>
    </div>`;
  document.body.appendChild(modalHost.firstElementChild);
  const alertModal = window.bootstrap
    ? new window.bootstrap.Modal(document.getElementById("alertModal"))
    : null;
  function showAlert(msg, title = "Pencarian Hobi") {
    $("#alertBody").textContent = msg;
    $("#alertTitle").textContent = title;
    alertModal && alertModal.show();
  }

  // Filter kartu
  function doFilter() {
    const q = (searchInput.value || "").toLowerCase().trim();
    let visible = 0;
    colCards.forEach((col) => {
      const title = $(".hobby-title", col)?.textContent.toLowerCase() || "";
      const desc  = $(".hobby-desc",  col)?.textContent.toLowerCase() || "";
      const match = !q || title.includes(q) || desc.includes(q);
      col.classList.toggle("d-none", !match);
      if (match) visible++;
    });
    noResults?.classList.toggle("d-none", visible !== 0);
    return visible;
  }
  searchInput?.addEventListener("input", doFilter);

  // Tekan tombol "Cari" atau ENTER -> kalau 0 hasil, munculkan pop-up
  function checkAndAlert() {
    const q = searchInput.value.trim();
    const visible = doFilter();
    if (!q) {
      showAlert("Masukkan kata kunci terlebih dahulu.");
      searchInput.focus();
      return;
    }
    if (visible === 0) {
      showAlert(`Hobi "${q}" tidak ditemukan.`);
    } else {
      // opsional: scroll ke hasil pertama
      const first = colCards.find((c) => !c.classList.contains("d-none"));
      first?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }
  searchBtn?.addEventListener("click", checkAndAlert);
  searchInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      checkAndAlert();
    }
  });

  // Shortcut "/" untuk fokus ke search (tetap ada)
  document.addEventListener("keydown", (e) => {
    const tag = document.activeElement?.tagName;
    if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") {
      e.preventDefault();
      searchInput?.focus();
    }
  });
}

    // ====== 5) Reveal on scroll (animasi ringan) ======
    // Suntikkan gaya minimal agar tidak perlu mengubah style.css
    const revealStyle = document.createElement("style");
    revealStyle.textContent = `
      .reveal{opacity:0; transform:translateY(8px); transition:opacity .6s ease, transform .6s ease;}
      .reveal.in{opacity:1; transform:none;}
    `;
    document.head.appendChild(revealStyle);

    const revealTargets = [
      $(".about"),
      ...$$(".hobby-card")
    ].filter(Boolean);

    revealTargets.forEach((el) => el.classList.add("reveal"));

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            io.unobserve(en.target);
          }
        });
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.1 }
    );
    revealTargets.forEach((el) => io.observe(el));
  });
})();

/* ====== 6) Animated constellation background (pure Canvas) ====== */
function createConstellationBackground(){
  // Setup canvas
  const canvas = document.createElement('canvas');
  canvas.id = 'bg-constellation';
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');

  // Handling DPI/resize
  const DPR = Math.max(1, Math.min(window.devicePixelRatio || 1, 2));
  let w = 0, h = 0;
  function resize(){
    w = canvas.clientWidth = window.innerWidth;
    h = canvas.clientHeight = window.innerHeight;
    canvas.width = Math.floor(w * DPR);
    canvas.height = Math.floor(h * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  // Particles
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const area = () => window.innerWidth * window.innerHeight;
  const baseDensity = 0.00011; // tweak: lebih ringan di laptop
  let count = Math.max(40, Math.floor(area() * baseDensity)); // adaptif
  let particles = [];

  function rand(min, max){ return Math.random() * (max - min) + min; }
  function spawnParticles(){
    particles = [];
    count = Math.max(40, Math.floor(area() * baseDensity));
    for(let i=0;i<count;i++){
      particles.push({
        x: rand(0, w),
        y: rand(0, h),
        vx: prefersReduced ? 0 : rand(-0.35, 0.35),
        vy: prefersReduced ? 0 : rand(-0.35, 0.35),
        r: rand(1.0, 2.1),
      });
    }
  }
  spawnParticles();
  window.addEventListener('resize', spawnParticles);

  // Mouse "attractor"
  const mouse = { x: -9999, y: -9999 };
  window.addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
  window.addEventListener('mouseout', () => { mouse.x = -9999; mouse.y = -9999; });

  // Read theme-aware colors from CSS variables
  function getColors(){
    const styles = getComputedStyle(document.body);
    const dot  = styles.getPropertyValue('--particle-dot').trim()  || '#4b6bce';
    const line = styles.getPropertyValue('--particle-line').trim() || 'rgba(148,163,184,.28)';
    return { dot, line };
  }
  let { dot, line } = getColors();
  let lastModeIsLight = document.body.classList.contains('light-mode');

  // Animation
  const linkDist = 140; // px - jarak maksimum penghubung
  let frame = 0;

  function step(){
    // Sync warna saat tema berubah (cek tiap ~20 frame, ringan)
    if ((frame++ % 20) === 0){
      const nowLight = document.body.classList.contains('light-mode');
      if (nowLight !== lastModeIsLight){
        ({ dot, line } = getColors());
        lastModeIsLight = nowLight;
      }
    }

    ctx.clearRect(0, 0, w, h);

    // Gerakkan & batas layar (bounce)
    for(const p of particles){
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
    }

    // Garis antar partikel (O(n^2) tapi jumlah kecil)
    ctx.lineWidth = 1;
    for (let i=0; i<particles.length; i++){
      const a = particles[i];
      for (let j=i+1; j<particles.length; j++){
        const b = particles[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const d2 = dx*dx + dy*dy;
        if (d2 < linkDist*linkDist){
          const alpha = 1 - (Math.sqrt(d2)/linkDist); // makin dekat makin tebal
          ctx.strokeStyle = line;
          ctx.globalAlpha = Math.min(0.8, 0.25 + alpha*0.55);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;

    // Garis ke mouse (biar interaktif)
    if (mouse.x > 0){
      for (const p of particles){
        const dx = p.x - mouse.x, dy = p.y - mouse.y;
        const d2 = dx*dx + dy*dy;
        if (d2 < linkDist*linkDist){
          const alpha = 1 - (Math.sqrt(d2)/linkDist);
          ctx.strokeStyle = line;
          ctx.globalAlpha = Math.min(0.85, 0.35 + alpha*0.6);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }

    // Titik
    ctx.fillStyle = dot;
    for(const p of particles){
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
      ctx.fill();
    }

    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// PANGGIL setelah komponen lain siap
createConstellationBackground();

// ===== 8) Konfirmasi sebelum membuka sosial media =====
(() => {
  const links = Array.from(document.querySelectorAll(".footer-social a"));
  if (!links.length || !window.bootstrap) return;

  // Sisipkan modal konfirmasi
  const host = document.createElement("div");
  host.innerHTML = `
    <div class="modal fade" id="confirmModal" tabindex="-1" aria-labelledby="confirmTitle" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header border-0">
            <h5 class="modal-title" id="confirmTitle">Buka tautan?</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button>
          </div>
          <div class="modal-body">
            <p id="confirmBody">Apakah Anda yakin ingin membuka tautan ini?</p>
          </div>
          <div class="modal-footer border-0">
            <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Batal</button>
            <button type="button" class="btn btn-primary" id="confirmOpenBtn">Buka</button>
          </div>
        </div>
      </div>
    </div>`;
  document.body.appendChild(host.firstElementChild);

  const confirmModal = new window.bootstrap.Modal(document.getElementById("confirmModal"));
  const confirmOpenBtn = document.getElementById("confirmOpenBtn");
  let pendingUrl = null;

  function prettify(url) {
    try {
      const u = new URL(url);
      const host = u.hostname.replace(/^www\./, "");
      let site = host.split(".")[0];
      site = site === "linkedin" ? "LinkedIn" : site.charAt(0).toUpperCase() + site.slice(1);
      const seg = u.pathname.split("/").filter(Boolean);
      let handle = seg[0] || "";
      if (site === "LinkedIn" && seg[0] === "in" && seg[1]) handle = seg[1];
      return { site, handle };
    } catch {
      return { site: "tautan", handle: "" };
    }
  }

  function ask(url) {
    pendingUrl = url;
    const { site, handle } = prettify(url);
    document.getElementById("confirmTitle").textContent = `Buka ${site}?`;
    document.getElementById("confirmBody").textContent =
      handle ? `Apakah Anda yakin ingin membuka ${site} ${handle}?` :
               `Apakah Anda yakin ingin membuka ${site}?`;
    confirmModal.show();
  }

  confirmOpenBtn.addEventListener("click", () => {
    if (pendingUrl) window.open(pendingUrl, "_blank", "noopener,noreferrer");
    pendingUrl = null;
    confirmModal.hide();
  });

  // Intersep klik kiri biasa; biarkan Ctrl/Cmd/Shift/klik tengah tetap default
  links.forEach((a) => {
    a.addEventListener("click", (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      ask(a.href);
    });
  });
})();
