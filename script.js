/* =========================================================
0. LOADING SCREEN (HOME PAGE ONLY — OPEN & REFRESH)
   ========================================================= */
(function initPageLoader() {
  const path = window.location.pathname.toLowerCase();
  const isHomePage =
    path.endsWith('/') ||
    path.endsWith('/index.html') ||
    path === 'index.html' ||
    !!document.querySelector('header.hero');

  if (!isHomePage) return;

  const loaderHTML = `
    <div class="page-loader" id="pageLoader" role="status" aria-live="polite" aria-label="Loading website">
      <div class="loader-inner">
        <div class="loader-ghost" aria-hidden="true">
          <svg viewBox="0 0 36 36" width="54" height="54">
            <path d="M18 4C11 4 7 9.2 7 16v14l3.6-2.8L14.3 30 18 27.2 21.7 30l3.7-2.8L29 30V16C29 9.2 25 4 18 4z" fill="currentColor"/>
            <circle cx="14" cy="15.5" r="2" fill="#050811"/>
            <circle cx="22" cy="15.5" r="2" fill="#050811"/>
            <path d="M15.5 20c1.4 1.2 3.6 1.2 5 0" stroke="#050811" stroke-width="1.6" stroke-linecap="round" fill="none"/>
          </svg>
        </div>
        <div class="loader-brand">EMANN<span>.SYS</span></div>
        <div class="loader-bar-track">
          <div class="loader-bar-fill" id="loaderBarFill"></div>
        </div>
        <div class="loader-meta">
          <span id="loaderStatus">INITIALIZING...</span>
          <span id="loaderPercent">0%</span>
        </div>
      </div>
    </div>
  `;

  document.body.classList.add('is-loading');
  document.body.insertAdjacentHTML('afterbegin', loaderHTML);

  const loaderEl = document.getElementById('pageLoader');
  const barFill = document.getElementById('loaderBarFill');
  const percentEl = document.getElementById('loaderPercent');
  const statusEl = document.getElementById('loaderStatus');

  let progress = 0;
  let isFinished = false;
  const startTime = Date.now();
  const minDisplayMs = 800;

  const tick = setInterval(() => {
    if (progress < 88) {
      progress += Math.floor(Math.random() * 14) + 6;
      if (progress > 88) progress = 88;
      barFill.style.width = progress + '%';
      percentEl.textContent = progress + '%';
      if (progress > 45) statusEl.textContent = 'LOADING ASSETS...';
    }
  }, 90);

  function hideLoader() {
    if (isFinished) return;
    isFinished = true;
    clearInterval(tick);

    const elapsed = Date.now() - startTime;
    const waitTime = Math.max(0, minDisplayMs - elapsed);

    setTimeout(() => {
      barFill.style.width = '100%';
      percentEl.textContent = '100%';
      statusEl.textContent = 'READY';

      setTimeout(() => {
        loaderEl.classList.add('loaded');
        document.body.classList.remove('is-loading');
        setTimeout(() => loaderEl.remove(), 600);
      }, 220);
    }, waitTime);
  }

  if (document.readyState === 'complete') {
    hideLoader();
  } else {
    window.addEventListener('load', hideLoader, { once: true });
    setTimeout(hideLoader, 3500);
  }
})();

/* =========================================================
1. LIVE TOPOGRAPHIC CONTOUR CANVAS
   ========================================================= */
const canvas = document.getElementById('topoCanvas');
if (canvas) {
  const ctx = canvas.getContext('2d');

  class SimplexNoise3D {
    constructor() {
      this.grad3 = [
        [1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],
        [1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],
        [0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]
      ];
      this.p = new Uint8Array(256);
      for (let i = 0; i < 256; i++) this.p[i] = i;
      for (let i = 255; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.p[i], this.p[j]] = [this.p[j], this.p[i]];
      }
      this.perm = new Uint8Array(512);
      for (let i = 0; i < 512; i++) this.perm[i] = this.p[i & 255];
    }
    dot(g, x, y, z) { return g[0]*x + g[1]*y + g[2]*z; }
    noise(xin, yin, zin) {
      const F3 = 1/3, G3 = 1/6;
      const s = (xin + yin + zin) * F3;
      const i = Math.floor(xin + s), j = Math.floor(yin + s), k = Math.floor(zin + s);
      const t = (i + j + k) * G3;
      const x0 = xin - (i - t), y0 = yin - (j - t), z0 = zin - (k - t);
      let i1, j1, k1, i2, j2, k2;
      if (x0 >= y0) {
        if (y0 >= z0) { i1=1; j1=0; k1=0; i2=1; j2=1; k2=0; }
        else if (x0 >= z0) { i1=1; j1=0; k1=0; i2=1; j2=0; k2=1; }
        else { i1=0; j1=0; k1=1; i2=1; j2=0; k2=1; }
      } else {
        if (y0 < z0) { i1=0; j1=0; k1=1; i2=0; j2=1; k2=1; }
        else if (x0 < z0) { i1=0; j1=1; k1=0; i2=0; j2=1; k2=1; }
        else { i1=0; j1=1; k1=0; i2=1; j2=1; k2=0; }
      }
      const x1=x0-i1+G3, y1=y0-j1+G3, z1=z0-k1+G3;
      const x2=x0-i2+2*G3, y2=y0-j2+2*G3, z2=z0-k2+2*G3;
      const x3=x0-1+3*G3, y3=y0-1+3*G3, z3=z0-1+3*G3;
      const ii=i&255, jj=j&255, kk=k&255;
      const gi0=this.perm[ii+this.perm[jj+this.perm[kk]]]%12;
      const gi1=this.perm[ii+i1+this.perm[jj+j1+this.perm[kk+k1]]]%12;
      const gi2=this.perm[ii+i2+this.perm[jj+j2+this.perm[kk+k2]]]%12;
      const gi3=this.perm[ii+1+this.perm[jj+1+this.perm[kk+1]]]%12;
      let n0=0, n1=0, n2=0, n3=0;
      let t0=0.6-x0*x0-y0*y0-z0*z0; if (t0>=0) { t0*=t0; n0=t0*t0*this.dot(this.grad3[gi0],x0,y0,z0); }
      let t1=0.6-x1*x1-y1*y1-z1*z1; if (t1>=0) { t1*=t1; n1=t1*t1*this.dot(this.grad3[gi1],x1,y1,z1); }
      let t2=0.6-x2*x2-y2*y2-z2*z2; if (t2>=0) { t2*=t2; n2=t2*t2*this.dot(this.grad3[gi2],x2,y2,z2); }
      let t3=0.6-x3*x3-y3*y3-z3*z3; if (t3>=0) { t3*=t3; n3=t3*t3*this.dot(this.grad3[gi3],x3,y3,z3); }
      return 32*(n0+n1+n2+n3);
    }
  }

  const simplex = new SimplexNoise3D();
  const cellSize = 24;
  const levels = [-0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6];
  const msTable = [
    [], [[3, 2]], [[2, 1]], [[3, 1]], [[0, 1]], [[0, 3], [1, 2]],
    [[0, 2]], [[0, 3]], [[0, 3]], [[0, 2]], [[0, 1], [2, 3]],
    [[0, 1]], [[1, 3]], [[1, 2]], [[2, 3]], []
  ];
  let width = 0, height = 0, cols = 0, rows = 0, field = [];
  let mouse = { x: -999, y: -999 };
  let time = 0;

  function resizeCanvas() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    cols = Math.ceil(width / cellSize) + 1;
    rows = Math.ceil(height / cellSize) + 1;
    field = new Float32Array(cols * rows);
  }
  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
  window.addEventListener('touchmove', (e) => {
    if (e.touches[0]) {
      mouse.x = e.touches[0].clientX;
      mouse.y = e.touches[0].clientY;
    }
  }, { passive: true });
  window.addEventListener('touchend', () => { mouse.x = -999; mouse.y = -999; });
  resizeCanvas();

  function interpEdge(p1, p2, v1, v2, iso) {
    const denom = v2 - v1;
    const t = Math.abs(denom) < 0.0001 ? 0.5 : (iso - v1) / denom;
    return [p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t];
  }

  function renderTopo() {
    time += 0.0032;
    ctx.fillStyle = '#050811';
    ctx.fillRect(0, 0, width, height);

    const scale = 0.0032;
    for (let r = 0; r < rows; r++) {
      const py = r * cellSize;
      for (let c = 0; c < cols; c++) {
        const px = c * cellSize;
        let val = simplex.noise(px * scale, py * scale, time);
        const dx = px - mouse.x, dy = py - mouse.y;
        const distSq = dx * dx + dy * dy;
        if (distSq < 48000) val += (1 - distSq / 48000) * 0.28;
        field[r * cols + c] = val;
      }
    }

    ctx.lineWidth = 1.15;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.beginPath();

    for (let r = 0; r < rows - 1; r++) {
      const y = r * cellSize;
      for (let c = 0; c < cols - 1; c++) {
        const x = c * cellSize;
        const v0 = field[r * cols + c], v1 = field[r * cols + c + 1];
        const v2 = field[(r + 1) * cols + c + 1], v3 = field[(r + 1) * cols + c];
        const p0 = [x, y], p1 = [x + cellSize, y], p2 = [x + cellSize, y + cellSize], p3 = [x, y + cellSize];

        for (let l = 0; l < levels.length; l++) {
          const iso = levels[l];
          let state = 0;
          if (v0 > iso) state |= 8;
          if (v1 > iso) state |= 4;
          if (v2 > iso) state |= 2;
          if (v3 > iso) state |= 1;
          const segments = msTable[state];
          if (!segments.length) continue;

          const edges = [
            interpEdge(p0, p1, v0, v1, iso),
            interpEdge(p1, p2, v1, v2, iso),
            interpEdge(p3, p2, v3, v2, iso),
            interpEdge(p0, p3, v0, v3, iso)
          ];
          for (let s = 0; s < segments.length; s++) {
            const [a, b] = segments[s];
            ctx.moveTo(edges[a][0], edges[a][1]);
            ctx.lineTo(edges[b][0], edges[b][1]);
          }
        }
      }
    }
    ctx.stroke();

    if (mouse.x > 0 && mouse.y > 0) {
      const grad = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 200);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0.14)');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(mouse.x - 200, mouse.y - 200, 400, 400);
    }

    requestAnimationFrame(renderTopo);
  }
  renderTopo();
}

/* =========================================================
2. WEB AUDIO API — INTERACTIVE UI SFX ENGINE
   ========================================================= */
const sfx = (() => {
  let audioCtx = null;
  let enabled = localStorage.getItem('sfxEnabled') !== 'false';
  let lastHoverTime = 0;

  function getCtx() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) audioCtx = new AudioContextClass();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playTone(freqStart, freqEnd, duration, type = 'sine', volume = 0.06) {
    if (!enabled) return;
    const ctx = getCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  return {
    isEnabled: () => enabled,
    toggle() {
      enabled = !enabled;
      localStorage.setItem('sfxEnabled', enabled);
      if (enabled) this.playOpen();
      return enabled;
    },
    playHover() {
      const now = Date.now();
      if (now - lastHoverTime < 65) return;
      lastHoverTime = now;
      playTone(620, 740, 0.04, 'sine', 0.025);
    },
    playClick() {
      playTone(520, 260, 0.065, 'triangle', 0.07);
    },
    playOpen() {
      playTone(440, 660, 0.09, 'sine', 0.055);
      setTimeout(() => playTone(660, 880, 0.11, 'sine', 0.045), 60);
    },
    playClose() {
      playTone(580, 340, 0.09, 'sine', 0.05);
    }
  };
})();

document.addEventListener('mouseover', (e) => {
  const target = e.target.closest('a.nav-link, .btn, .util-pill, .a11y-btn, .anchor-bar a');
  if (target && !target.contains(e.relatedTarget)) {
    sfx.playHover();
  }
});

document.addEventListener('click', (e) => {
  const target = e.target.closest('a.nav-link, .btn, .anchor-bar a, .a11y-btn');
  if (target) sfx.playClick();
});

/* =========================================================
3. GHOST MASCOT TRACKING (GLIDES SMOOTHLY BETWEEN PAGES)
   ========================================================= */
const ghostMascot = document.getElementById('ghostMascot');

function moveGhostToActive(instant = false) {
  const activeLink = document.querySelector('.nav-link.active');
  if (!activeLink || !ghostMascot) return;

  if (window.innerWidth <= 900 && activeLink.scrollIntoView) {
    activeLink.scrollIntoView({ behavior: instant ? 'instant' : 'smooth', inline: 'center', block: 'nearest' });
  }

  const targetX = activeLink.offsetLeft + activeLink.offsetWidth / 2 - 14;

  if (instant) {
    const prevX = sessionStorage.getItem('ghostPrevX');
    if (prevX !== null) {
      ghostMascot.style.transition = 'none';
      ghostMascot.style.transform = `translateX(${prevX}px)`;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          ghostMascot.style.transition = '';
          ghostMascot.style.transform = `translateX(${targetX}px)`;
        });
      });
    } else {
      ghostMascot.style.transform = `translateX(${targetX}px)`;
    }
  } else {
    ghostMascot.style.transform = `translateX(${targetX}px)`;
  }
  sessionStorage.setItem('ghostPrevX', targetX);
}

window.addEventListener('load', () => moveGhostToActive(true));
window.addEventListener('resize', () => moveGhostToActive(false));

/* =========================================================
4. INTERACTIVE ELEMENTS INITIALIZER (SPOTLIGHT & CV MODAL)
   ========================================================= */
function initPageInteractions() {
  const portraitBox = document.getElementById('portraitBox');
  const revealLayer = document.getElementById('revealLayer');
  if (portraitBox && revealLayer) {
    function updateSpotlight(clientX, clientY) {
      const rect = portraitBox.getBoundingClientRect();
      const radius = window.innerWidth <= 600 ? 80 : 95;
      revealLayer.style.clipPath = `circle(${radius}px at ${clientX - rect.left}px ${clientY - rect.top}px)`;
    }
    function hideSpotlight() {
      revealLayer.style.clipPath = 'circle(0px at 50% 50%)';
    }

    portraitBox.addEventListener('mousemove', (e) => updateSpotlight(e.clientX, e.clientY));
    portraitBox.addEventListener('mouseleave', hideSpotlight);

    portraitBox.addEventListener('touchstart', (e) => {
      if (e.touches[0]) updateSpotlight(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    portraitBox.addEventListener('touchmove', (e) => {
      if (e.touches[0]) updateSpotlight(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    portraitBox.addEventListener('touchend', hideSpotlight);
    portraitBox.addEventListener('touchcancel', hideSpotlight);
  }

  const cvModal = document.getElementById('cvModal');
  const openCvBtn = document.getElementById('openCvBtn');
  const closeCvBtn = document.getElementById('closeCvBtn');
  if (cvModal && openCvBtn && closeCvBtn) {
    openCvBtn.onclick = () => {
      cvModal.classList.add('open');
      sfx.playOpen();
    };
    closeCvBtn.onclick = () => {
      cvModal.classList.remove('open');
      sfx.playClose();
    };
    cvModal.onclick = (e) => {
      if (e.target === cvModal) {
        cvModal.classList.remove('open');
        sfx.playClose();
      }
    };
  }
}
initPageInteractions();

/* =========================================================
5. SEAMLESS MULTI-PAGE NAVIGATION (GITHUB PAGES)
   ========================================================= */
let activePageIntervals = [];

async function loadPageSeamlessly(url, push = true) {
  try {
    const currentMain = document.querySelector('header.hero, section.section');
    const currentContactStrip = document.querySelector('section.contact-strip');
    if (currentMain) currentMain.classList.add('page-leaving');

    const res = await fetch(url);
    if (!res.ok) throw new Error('Fetch failed');
    const html = await res.text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const newMain = doc.querySelector('header.hero, section.section');
    const newContactStrip = doc.querySelector('section.contact-strip');

    if (!newMain || !currentMain) {
      window.location.href = url;
      return;
    }

    setTimeout(() => {
      // Clear any intervals created by the previous page's inline script
      activePageIntervals.forEach((id) => clearInterval(id));
      activePageIntervals = [];

      if (currentContactStrip) currentContactStrip.remove();
      currentMain.replaceWith(newMain);
      if (newContactStrip) newMain.after(newContactStrip);
      document.title = doc.title;

      const fileName = url.split('/').pop() || 'index.html';
      document.querySelectorAll('.nav-link').forEach((link) => {
        const href = link.getAttribute('href');
        link.classList.toggle('active', href === fileName);
      });
      moveGhostToActive(false);

      if (!document.getElementById('cvModal')) {
        const fetchedModal = doc.getElementById('cvModal');
        if (fetchedModal) document.body.appendChild(fetchedModal);
      }

      // Execute page-specific inline scripts safely inside an IIFE
      doc.querySelectorAll('script:not([src])').forEach((oldScript) => {
        const origSetInterval = window.setInterval;
        window.setInterval = function (fn, delay, ...args) {
          const id = origSetInterval(fn, delay, ...args);
          activePageIntervals.push(id);
          return id;
        };

        try {
          const s = document.createElement('script');
          s.textContent = `(function(){\n${oldScript.textContent}\n})();`;
          document.body.appendChild(s);
          s.remove();
        } finally {
          window.setInterval = origSetInterval;
        }
      });

      if (push) history.pushState({ url }, '', url);
      window.scrollTo({ top: 0, behavior: 'instant' });
      initPageInteractions();
    }, 220);
  } catch (err) {
    window.location.href = url;
  }
}

document.addEventListener('click', (e) => {
  const link = e.target.closest('a.nav-link, a.btn');
  if (!link) return;
  const href = link.getAttribute('href');
  if (!href || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('#')) return;

  const activeLink = document.querySelector('.nav-link.active');
  if (activeLink) {
    sessionStorage.setItem('ghostPrevX', activeLink.offsetLeft + activeLink.offsetWidth / 2 - 14);
  }

  if (window.location.protocol !== 'file:') {
    e.preventDefault();
    loadPageSeamlessly(href, true);
  }
});

window.addEventListener('popstate', () => {
  if (window.location.protocol !== 'file:') {
    loadPageSeamlessly(window.location.pathname.split('/').pop() || 'index.html', false);
  }
});

/* =========================================================
6. IMD318 RUBRIC UTILITIES: CLOCK, SEARCH, A11Y, SFX & TOAST
   ========================================================= */
(function initRubricUtilities() {
  const utilHTML = `
    <div class="utility-bar">
      <span class="util-pill" id="liveClock" title="Current Local Time">--:--:--</span>
      <button class="util-pill" id="toggleSfx" aria-label="Toggle Sound Effects">${sfx.isEnabled() ? 'SFX: ON' : 'SFX: OFF'}</button>
      <button class="util-pill" id="toggleSearch" aria-label="Site Search">Search</button>
      <button class="util-pill" id="toggleA11y" aria-label="Accessibility Options">A11y</button>
    </div>

    <div class="util-panel" id="searchPanel">
      <h4>Site Search</h4>
      <input type="text" class="search-input" id="siteSearchInput" placeholder="Search pages, skills, projects..." />
      <ul class="search-results" id="siteSearchResults"></ul>
    </div>

    <div class="util-panel" id="a11yPanel">
      <h4>Accessibility Options</h4>
      <div class="a11y-controls">
        <button class="a11y-btn" id="fontDec">A-</button>
        <button class="a11y-btn" id="fontInc">A+</button>
        <button class="a11y-btn" id="toggleContrast">Light / High Contrast</button>
        <button class="a11y-btn" id="toggleTextOnly">Text-Only Mode</button>
      </div>
      <div class="a11y-links">
        <strong>Assistive Software:</strong><br/>
        <a href="https://www.nvaccess.org/" target="_blank" rel="noopener">NVDA Screen Reader</a> •
        <a href="https://www.freedomscientific.com/products/software/jaws/" target="_blank" rel="noopener">JAWS</a>
      </div>
    </div>

    <div class="toast-notice" id="toastNotice">Welcome to Aiman's IMD318 Portfolio!</div>
  `;
  document.body.insertAdjacentHTML('beforeend', utilHTML);

  const clockEl = document.getElementById('liveClock');
  function updateClock() {
    const now = new Date();
    clockEl.textContent = now.toLocaleTimeString('en-MY', { hour12: true });
  }
  updateClock();
  setInterval(updateClock, 1000);

  const sfxBtn = document.getElementById('toggleSfx');
  sfxBtn.onclick = () => {
    const isNowOn = sfx.toggle();
    sfxBtn.textContent = isNowOn ? 'SFX: ON' : 'SFX: OFF';
  };

  if (!sessionStorage.getItem('welcomed')) {
    const toast = document.getElementById('toastNotice');
    setTimeout(() => toast.classList.add('show'), 1100);
    setTimeout(() => toast.classList.remove('show'), 5000);
    sessionStorage.setItem('welcomed', 'true');
  }

  const searchPanel = document.getElementById('searchPanel');
  const a11yPanel = document.getElementById('a11yPanel');
  document.getElementById('toggleSearch').onclick = () => {
    a11yPanel.classList.remove('open');
    const isOpen = searchPanel.classList.toggle('open');
    isOpen ? sfx.playOpen() : sfx.playClose();
  };
  document.getElementById('toggleA11y').onclick = () => {
    searchPanel.classList.remove('open');
    const isOpen = a11yPanel.classList.toggle('open');
    isOpen ? sfx.playOpen() : sfx.playClose();
  };

  const searchIndex = [
    { title: 'Home & CV Modal', url: 'index.html', keywords: 'home aiman cv portfolio uitm' },
    { title: 'Biodata, Skills & Image Map', url: 'biodata.html', keywords: 'biodata name kota marudu hobbies map lists' },
    { title: 'Education & Coursework Table', url: 'education.html', keywords: 'education cdim110 uitm imd318 table spm ppd' },
    { title: 'Experience & Projects', url: 'experience.html', keywords: 'experience navis smartbot floor manager mlbb detergent hafiz suip' },
    { title: 'Family', url: 'family.html', keywords: 'family asman anisah arlisa azfar sabah' },
    { title: 'Gallery, Video & Audio', url: 'gallery.html', keywords: 'gallery photos canon r50 video audio multimedia thumbnails' }
  ];

  const searchInput = document.getElementById('siteSearchInput');
  const resultsEl = document.getElementById('siteSearchResults');
  function renderSearch(query = '') {
    const q = query.toLowerCase().trim();
    const matches = searchIndex.filter(item =>
      item.title.toLowerCase().includes(q) || item.keywords.includes(q)
    );
    resultsEl.innerHTML = matches.length
      ? matches.map(m => `<li><a href="${m.url}">${m.title}</a></li>`).join('')
      : '<li style="font-size:0.8rem;color:#94a3b8;">No matching pages found.</li>';
  }
  renderSearch();
  searchInput.addEventListener('input', (e) => renderSearch(e.target.value));

  let fontSize = 100;
  document.getElementById('fontInc').onclick = () => {
    fontSize = Math.min(130, fontSize + 10);
    document.documentElement.style.fontSize = fontSize + '%';
  };
  document.getElementById('fontDec').onclick = () => {
    fontSize = Math.max(85, fontSize - 10);
    document.documentElement.style.fontSize = fontSize + '%';
  };
  document.getElementById('toggleContrast').onclick = () => {
    document.body.classList.toggle('light-mode');
  };
  document.getElementById('toggleTextOnly').onclick = () => {
    document.body.classList.toggle('text-only');
  };
})();