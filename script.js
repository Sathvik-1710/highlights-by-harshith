/* ==========================================================
   LOOK BEAUTIFUL PHOTOGRAPHY — v3 Full Animation Suite
   Inspired by Adovasio.it animation language:
   - Cream curtain preloader with counter
   - Custom magnetic cursor
   - Nav hide/show on scroll direction
   - Text line mask reveals (Adovasio signature)
   - Weighted parallax on all image surfaces
   - Bento clip-path staggered wipe reveals
   - Pinned story panel crossfade
   - Horizontal marquee
   - Pure GSAP + native scroll (no Lenis)
   ========================================================== */

document.addEventListener('DOMContentLoaded', () => {
  gsap.registerPlugin(ScrollTrigger);

  initCurtain();
  initCursor();
  initNav();
  initHero();
  initFilmScroll();
  initBentoGrid();
  initPinnedStory();
  initServices();
  initTestimonials();
  initContact();
  initRevealLines();
});


/* ==========================================
   VIDEO REEL SCRUB
   Scroll position → video.currentTime (no animation, pure seek)
   ========================================== */
function initReelScrub() {
  // Placeholder — real implementation below via initFilmScroll
}

/* ==========================================
   CANVAS FILM SCROLL ANIMATION
   Best-practice implementation:
   - Batched frame preload with progress bar
   - Passive scroll listener → state only
   - Separate rAF loop → draw only when frame changes
   - Phase overlays tied to scroll ranges
   ========================================== */
function initFilmScroll() {
  const section = document.getElementById('film');
  const canvas = document.getElementById('filmCanvas');
  const loader = document.getElementById('filmLoader');
  const loaderFill = document.getElementById('filmLoaderFill');
  const loaderText = document.getElementById('filmLoaderText');
  const bar = document.getElementById('filmBar');
  const phase1 = document.getElementById('filmPhase1');
  const phase2 = document.getElementById('filmPhase2');
  const phase3 = document.getElementById('filmPhase3');

  if (!section || !canvas) return;

  const ctx = canvas.getContext('2d');
  const TOTAL = 152;
  const BATCH = 20;
  const FRAME_W = 1920;
  const FRAME_H = 1080;

  // Resize canvas to fill viewport, scaling video to cover
  function resize() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const scale = Math.max(vw / FRAME_W, vh / FRAME_H);
    canvas.width = Math.round(FRAME_W * scale);
    canvas.height = Math.round(FRAME_H * scale);
    // Redraw current frame after resize
    if (frames[drawnFrame]) ctx.drawImage(frames[drawnFrame], 0, 0, canvas.width, canvas.height);
  }
  window.addEventListener('resize', resize);

  // ── 1. Preload all frames in batches ──────────────────────────────────
  const frames = new Array(TOTAL);
  let loaded = 0;

  function loadFrame(i) {
    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => { frames[i] = img; loaded++; resolve(); };
      img.onerror = () => { loaded++; resolve(); }; // silent skip on error
      // frames are zero-padded four digits: frame-0000.webp
      img.src = `images/frames/frame-${String(i).padStart(4, '0')}.webp`;
    });
  }

  async function preloadAll() {
    for (let i = 0; i < TOTAL; i += BATCH) {
      const batch = [];
      for (let j = i; j < Math.min(i + BATCH, TOTAL); j++) batch.push(loadFrame(j));
      await Promise.all(batch);

      const pct = Math.round((loaded / TOTAL) * 100);
      if (loaderFill) loaderFill.style.width = pct + '%';
      if (loaderText) loaderText.textContent = pct + '%';
    }

    // All frames ready — size canvas, draw frame 0, hide loader
    resize();
    if (frames[0]) ctx.drawImage(frames[0], 0, 0, canvas.width, canvas.height);
    if (loader) { loader.classList.add('done'); setTimeout(() => { loader.style.display = 'none'; }, 700); }

    // Start the scroll + render systems
    startScroll();
  }

  preloadAll();

  // ── 2. Scroll state (passive, never draws) ─────────────────────────────
  let currentFrame = 0;
  let drawnFrame = -1;

  function getProgress() {
    const rect = section.getBoundingClientRect();
    const total = rect.height - window.innerHeight;
    return Math.max(0, Math.min(1, -rect.top / total));
  }

  const phases = [
    { el: phase1, start: 0.04, end: 0.36 },
    { el: phase2, start: 0.42, end: 0.72 },
    { el: phase3, start: 0.78, end: 0.97 },
  ];

  function startScroll() {
    window.addEventListener('scroll', () => {
      const p = getProgress();
      currentFrame = Math.min(Math.floor(p * TOTAL), TOTAL - 1);

      // Progress bar update
      if (bar) bar.style.width = (p * 100) + '%';

      // Phase overlays
      for (const ph of phases) {
        if (!ph.el) continue;
        ph.el.classList.toggle('visible', p >= ph.start && p <= ph.end);
      }
    }, { passive: true });

    // ── 3. rAF render loop (only draws when frame changes) ─────────────
    function tick() {
      if (currentFrame !== drawnFrame && frames[currentFrame]) {
        ctx.drawImage(frames[currentFrame], 0, 0, canvas.width, canvas.height);
        drawnFrame = currentFrame;
      }
      requestAnimationFrame(tick);
    }
    tick();
  }
}



/* ==========================================
   1. LOADING ANIMATION
   Sequence:
     1. Counter runs 0-100 & bar sweeps
     2. Logo fades in & un-blurs simultaneously
     3. Whole block flies up to nav position
     4. Light curtain fades away, hero animates in
   ========================================== */
function initCurtain() {
  const curtain = document.querySelector('.curtain');
  if (!curtain) return;

  const colTens = document.querySelector('.curtain__col--tens');
  const colOnes = document.querySelector('.curtain__col--ones');
  const letterH = document.querySelector('.curtain__letter--h');
  const expandMask = document.querySelector('.curtain__expand-mask');
  const expandText = document.querySelector('.curtain__expand-text');

  document.body.style.overflow = 'hidden';
  window.scrollTo(0, 0);

  // Measure the full width of the expand text so we can animate to it
  // We temporarily make it visible off-screen to measure
  gsap.set(expandMask, { maxWidth: 9999, visibility: 'hidden' });
  const fullWidth = expandText ? expandText.scrollWidth : 600;
  gsap.set(expandMask, { maxWidth: 0, visibility: 'visible' });

  const tl = gsap.timeline({
    onComplete: () => {
      document.body.style.overflow = '';
      curtain.style.display = 'none';
      ScrollTrigger.refresh();
      window.dispatchEvent(new Event('curtainDown'));
    }
  });

  tl.to({}, { duration: 0.2 }); // initial pause

  // 1. Slot counter runs 0 → 100
  tl.to(colOnes, { y: '-14em', duration: 3, ease: 'power4.inOut' }, 0);
  tl.to(colTens, { y: '-14em', duration: 3, ease: 'power4.inOut' }, 0);

  // 2a. H slides up from behind its mask (at ~halfway through counter)
  if (letterH) {
    gsap.set(letterH, { y: '110%' });
    tl.to(letterH, {
      y: '0%',
      duration: 1.2,
      ease: 'expo.out'
    }, 1.4);
  }

  // 2b. Expand mask widens to reveal "ighlights by Harshith" (after H lands)
  if (expandMask && expandText) {
    tl.to(expandMask, {
      maxWidth: fullWidth + 20,
      duration: 1.4,
      ease: 'expo.out'
    }, 2.0);
    tl.to(expandText, {
      opacity: 1,
      duration: 0.5,
      ease: 'power2.out'
    }, 2.1);
  }

  // 3. Counter exits
  tl.to('.curtain__loader', { y: '110%', duration: 0.8, ease: 'power4.in' }, 3.2);

  // 4. Brand name exits upward together
  tl.to('.curtain__brand', { y: '-120%', opacity: 0, duration: 0.9, ease: 'expo.in' }, 3.5);

  // 5. Whole curtain pulls away
  tl.to(curtain, { y: '-100%', duration: 1.2, ease: 'power4.inOut' }, 3.9);
}


/* ==========================================
   2. CUSTOM CURSOR
   Dot follows instantly, ring follows with lag.
   Expands on hoverable elements.
   ========================================== */
function initCursor() {
  const dot = document.querySelector('.cursor__dot');
  const ring = document.querySelector('.cursor__ring');
  if (!dot || !ring) return;

  // Only on pointer devices
  if (!matchMedia('(hover: hover)').matches) return;

  let mouseX = 0, mouseY = 0;
  let ringX = 0, ringY = 0;

  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    // Dot follows instantly
    gsap.set(dot, { x: mouseX, y: mouseY });
  });

  // Ring follows with smooth lag (requestAnimationFrame)
  function animateRing() {
    ringX += (mouseX - ringX) * 0.10;
    ringY += (mouseY - ringY) * 0.10;
    gsap.set(ring, { x: ringX, y: ringY });
    requestAnimationFrame(animateRing);
  }
  animateRing();

  // Expand on interactive elements
  const hoverEls = 'a, button, .bento__card, .nav__cta, .contact__submit, .btn-outline';
  document.querySelectorAll(hoverEls).forEach(el => {
    el.addEventListener('mouseenter', () => document.body.classList.add('cursor-hover'));
    el.addEventListener('mouseleave', () => document.body.classList.remove('cursor-hover'));
  });
}


/* ==========================================
   3. NAVIGATION
   - Transparent on hero, frosted when scrolled
   - Hides on scroll down, reveals on scroll up
   ========================================== */
function initNav() {
  const nav = document.getElementById('nav');
  const toggle = document.getElementById('navToggle');
  const links = document.getElementById('navLinks');
  if (!nav) return;

  let lastY = 0;
  const THRESHOLD = 80;

  const onScroll = () => {
    const y = window.scrollY;

    // Frosted style
    if (y > THRESHOLD) nav.classList.add('nav--scrolled');
    else nav.classList.remove('nav--scrolled');

    // Hide on scroll down, show on scroll up
    if (y > THRESHOLD) {
      if (y > lastY + 5) nav.classList.add('nav--hidden');
      else if (y < lastY - 5) nav.classList.remove('nav--hidden');
    }
    lastY = y;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Mobile hamburger toggle — matches CSS .open class for X animation
  if (toggle && links) {
    toggle.addEventListener('click', () => {
      const isOpen = links.classList.toggle('open');
      toggle.classList.toggle('open', isOpen);
      document.body.style.overflow = isOpen ? 'hidden' : '';
    });
    links.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        toggle.classList.remove('open');
        links.classList.remove('open');
        document.body.style.overflow = '';
      });
    });
    document.addEventListener('click', (e) => {
      if (links.classList.contains('open') && !links.contains(e.target) && !toggle.contains(e.target)) {
        toggle.classList.remove('open');
        links.classList.remove('open');
        document.body.style.overflow = '';
      }
    });
  }


  // Smooth anchor scrolling
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const target = document.querySelector(this.getAttribute('href'));
      if (target) {
        e.preventDefault();
        const top = target.getBoundingClientRect().top + window.scrollY - nav.offsetHeight;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    });
  });
}


/* ==========================================
   4. HERO
   - On load: image expands from slight scale
   - Title lines: mask reveal (Adovasio signature)
   - Kicker, body, CTA stagger in
   - Scroll: image parallax + text fades out
   ========================================== */
function initHero() {
  // Curtain takes ~3.6s total (1.8s load + 1.8s fly & fade)
  const tl = gsap.timeline({ delay: 3.4 });

  // Kicker
  tl.fromTo('.hero__kicker',
    { opacity: 0, y: 18 },
    { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' },
    0
  );

  // Title lines — masked slide-up (Adovasio signature)
  gsap.utils.toArray('.hero__title-block').forEach((line, i) => {
    tl.fromTo(line,
      { y: '105%', opacity: 0 },
      { y: '0%', opacity: 1, duration: 1.3, ease: 'power4.out' },
      0.15 + i * 0.18
    );
  });

  // Body copy
  tl.fromTo('.hero__body',
    { opacity: 0, y: 22 },
    { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out' },
    0.75
  );

  // CTA
  tl.fromTo('.hero__cta',
    { opacity: 0, y: 14 },
    { opacity: 1, y: 0, duration: 0.75, ease: 'power3.out' },
    1.0
  );

  // Stats
  tl.fromTo('.hero__stats',
    { opacity: 0 },
    { opacity: 1, duration: 0.65, ease: 'power2.out' },
    1.25
  );

  // Scroll hint
  tl.fromTo('.hero__scroll-hint',
    { opacity: 0 },
    { opacity: 1, duration: 0.5, ease: 'power2.out' },
    1.45
  );

  // Parallax: image drifts up as you scroll
  gsap.to('.hero__bg-img', {
    yPercent: 14,
    ease: 'none',
    scrollTrigger: {
      trigger: '.hero',
      start: 'top top',
      end: 'bottom top',
      scrub: 1.5
    }
  });

  // Hero content fades out early
  gsap.to('.hero__inner', {
    opacity: 0,
    y: -30,
    ease: 'none',
    scrollTrigger: {
      trigger: '.hero',
      start: '35% top',
      end: '70% top',
      scrub: 1
    }
  });
}


/* ==========================================
   5. BENTO GRID — staggered clip-path wipe reveals
   ========================================== */
function initBentoGrid() {
  // Header reveal
  gsap.fromTo('.bento__header',
    { opacity: 0, y: 40 },
    {
      opacity: 1, y: 0, duration: 1, ease: 'power3.out',
      scrollTrigger: { trigger: '.bento', start: 'top 80%', toggleActions: 'play none none none' }
    }
  );

  // Each card: staggered clip-path wipe + inner image parallax
  gsap.utils.toArray('.bento__card').forEach((card, i) => {
    gsap.fromTo(card,
      { clipPath: 'inset(100% 0 0 0)' },
      {
        clipPath: 'inset(0% 0 0 0)',
        duration: 1.2,
        ease: 'power3.inOut',
        delay: i * 0.1,
        scrollTrigger: {
          trigger: card,
          start: 'top 88%',
          toggleActions: 'play none none none'
        }
      }
    );

    const img = card.querySelector('.bento__card-img');
    if (img) {
      gsap.to(img, {
        yPercent: 8,
        ease: 'none',
        scrollTrigger: {
          trigger: card,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 1.8
        }
      });
    }
  });
}


/* ==========================================
   6. PINNED STORY SECTION
   mpokket-style sticky image, Adovasio reveal pacing
   ========================================== */
function initPinnedStory() {
  const panels = gsap.utils.toArray('.story__panel');
  const images = gsap.utils.toArray('.story__img');
  if (!panels.length) return;

  function switchImage(i) {
    images.forEach((img, idx) => {
      if (idx === i) {
        img.classList.add('active');
      } else {
        img.classList.remove('active');
      }
    });
  }

  panels.forEach((panel, i) => {
    ScrollTrigger.create({
      trigger: panel,
      start: 'top 50%',
      end: 'bottom 50%',
      onToggle: self => {
        if (self.isActive) switchImage(i);
      }
    });

    // Text elements slide up — Adovasio line-by-line pacing
    const items = panel.querySelectorAll('.section-label, .story__panel-title, .story__panel-text, .btn-outline');
    gsap.fromTo(items,
      { opacity: 0, y: 50 },
      {
        opacity: 1, y: 0,
        duration: 1.0,
        stagger: 0.12,
        ease: 'power4.out',
        scrollTrigger: {
          trigger: panel,
          start: 'top 72%',
          toggleActions: 'play none none none'
        }
      }
    );
  });
}


/* ==========================================
   7. SERVICES — staggered entry
   ========================================== */
function initServices() {
  gsap.fromTo('.services__header',
    { opacity: 0, y: 30 },
    {
      opacity: 1, y: 0, duration: 1, ease: 'power3.out',
      scrollTrigger: { trigger: '.services', start: 'top 80%', toggleActions: 'play none none none' }
    }
  );

  gsap.utils.toArray('.services__card').forEach((card, i) => {
    gsap.to(card, {
      opacity: 1, y: 0,
      duration: 0.9,
      delay: i * 0.14,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: card,
        start: 'top 85%',
        toggleActions: 'play none none none'
      }
    });
  });
}


/* ==========================================
   8. TESTIMONIALS — fade slider
   ========================================== */
function initTestimonials() {
  const slides = document.querySelectorAll('.testimonials__slide');
  const prev = document.getElementById('testimonialPrev');
  const next = document.getElementById('testimonialNext');
  if (!slides.length) return;

  let current = 0;
  const goTo = (index) => {
    slides[current].classList.remove('active');
    current = (index + slides.length) % slides.length;
    slides[current].classList.add('active');
  };

  prev?.addEventListener('click', () => goTo(current - 1));
  next?.addEventListener('click', () => goTo(current + 1));
  setInterval(() => goTo(current + 1), 6000);

  // Section reveal
  gsap.fromTo('.testimonials__inner',
    { opacity: 0, y: 40 },
    {
      opacity: 1, y: 0, duration: 1, ease: 'power3.out',
      scrollTrigger: { trigger: '.testimonials', start: 'top 78%', toggleActions: 'play none none none' }
    }
  );
}


/* ==========================================
   9. CONTACT — slide in from sides
   ========================================== */
function initContact() {
  const form = document.getElementById('contactForm');

  gsap.fromTo('.contact__left',
    { opacity: 0, x: -50 },
    {
      opacity: 1, x: 0, duration: 1.1, ease: 'power3.out',
      scrollTrigger: { trigger: '.contact', start: 'top 75%', toggleActions: 'play none none none' }
    }
  );

  gsap.fromTo('.contact__form',
    { opacity: 0, x: 50 },
    {
      opacity: 1, x: 0, duration: 1.1, ease: 'power3.out',
      scrollTrigger: { trigger: '.contact', start: 'top 75%', toggleActions: 'play none none none' }
    }
  );

  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = {
      name: form.querySelector('#name')?.value || '',
      email: form.querySelector('#email')?.value || '',
      type: form.querySelector('#eventType')?.value || '',
      date: form.querySelector('#date')?.value || '',
      msg: form.querySelector('#message')?.value || ''
    };
    const text = `Hi Harshith! 👋\n\nI came across your portfolio and I'd love to discuss my event.\n\nName: ${d.name}\nEmail: ${d.email}\nEvent: ${d.type}\nDate: ${d.date}\n\n${d.msg}`;
    window.open(`https://wa.me/917838888169?text=${encodeURIComponent(text)}`, '_blank');

    const btn = form.querySelector('.contact__submit');
    if (btn) {
      btn.textContent = '✓ Opening WhatsApp...';
      btn.style.opacity = '0.6';
      setTimeout(() => { btn.textContent = 'Send Enquiry →'; btn.style.opacity = ''; }, 3000);
    }
  });
}


/* ==========================================
   10. TEXT MASK REVEALS
   For any element marked with class .reveal-line
   (h2, h3 inside story panels auto-get this treatment)
   ========================================== */
function initRevealLines() {
  // Wrap each .reveal-line__inner in an overflow:hidden container
  // This is for manually tagged elements only
  gsap.utils.toArray('.reveal-line__inner').forEach(inner => {
    gsap.to(inner, {
      y: '0%',
      opacity: 1,
      duration: 1.2,
      ease: 'power4.out',
      scrollTrigger: {
        trigger: inner.parentElement,
        start: 'top 80%',
        toggleActions: 'play none none none'
      }
    });
  });
}
