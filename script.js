const header = document.querySelector('[data-header]');
const nav = document.querySelector('[data-nav]');
const navToggle = document.querySelector('[data-nav-toggle]');
const navLabel = document.querySelector('[data-nav-label]');
const mobileViewport = window.matchMedia('(max-width: 860px)');
const contentBehindNav = document.querySelectorAll('.skip-link, .brand, main, footer');

const updateHeader = () => {
  header.classList.toggle('is-scrolled', window.scrollY > 24);
};

updateHeader();
window.addEventListener('scroll', updateHeader, { passive: true });

const setNavOpen = (open) => {
  nav.classList.toggle('is-open', open);
  navToggle.setAttribute('aria-expanded', String(open));
  navLabel.textContent = open ? '메뉴 닫기' : '메뉴 열기';
  document.body.classList.toggle('nav-open', open);
  contentBehindNav.forEach((element) => { element.inert = open; });
};

const closeNav = () => setNavOpen(false);

navToggle.addEventListener('click', () => {
  setNavOpen(navToggle.getAttribute('aria-expanded') !== 'true');
});

nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeNav));
mobileViewport.addEventListener('change', closeNav);
window.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || navToggle.getAttribute('aria-expanded') !== 'true') return;
  closeNav();
  navToggle.focus();
});

document.querySelectorAll('[data-photo-carousel]').forEach((carousel) => {
  const viewport = carousel.querySelector('[data-carousel-viewport]');
  const track = carousel.querySelector('[data-carousel-track]');
  const slides = [...track.children];
  const dots = [...carousel.querySelectorAll('[data-carousel-dot]')];
  const caption = carousel.querySelector('[data-carousel-caption]');
  const counter = carousel.querySelector('[data-carousel-count]');
  const playToggle = carousel.querySelector('[data-carousel-toggle]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const slideDuration = 400;
  const slideInterval = Number(carousel.dataset.carouselInterval ?? 5000);
  let activeIndex = 0;
  let paused = reducedMotion.matches;
  let isVisible = !('IntersectionObserver' in window);
  let slideTimer;
  let autoplayTimer;
  let swipe;

  // The two edge copies keep the same slide direction across the ends.
  const beforeFirst = slides.at(-1).cloneNode(true);
  const afterLast = slides[0].cloneNode(true);
  beforeFirst.setAttribute('aria-hidden', 'true');
  afterLast.setAttribute('aria-hidden', 'true');
  afterLast.removeAttribute('fetchpriority');
  track.prepend(beforeFirst);
  track.append(afterLast);

  const moveTrack = (position, animate = false) => {
    track.style.transitionDuration = animate ? `${slideDuration}ms` : '0ms';
    track.style.transform = `translateX(-${position * 100}%)`;
  };

  const finishSlide = () => {
    clearTimeout(slideTimer);
    moveTrack(activeIndex + 1);
    slideTimer = undefined;
  };

  const updateSlideLabel = () => {
    caption.textContent = slides[activeIndex].dataset.caption;
    if (counter) counter.textContent = `${activeIndex + 1} / ${slides.length}`;
    slides.forEach((slide, index) => slide.setAttribute('aria-hidden', String(index !== activeIndex)));
    dots.forEach((dot, index) => dot.setAttribute('aria-current', String(index === activeIndex)));
  };

  const showSlide = (requestedIndex) => {
    const nextIndex = (requestedIndex + slides.length) % slides.length;
    if (slideTimer || nextIndex === activeIndex) return;

    activeIndex = nextIndex;
    slides[activeIndex].loading = 'eager';
    updateSlideLabel();

    const animate = !reducedMotion.matches;
    moveTrack((animate ? requestedIndex : activeIndex) + 1, animate);
    if (animate) slideTimer = setTimeout(finishSlide, slideDuration + 40);
  };

  const scheduleNextSlide = () => {
    clearTimeout(autoplayTimer);
    if (paused || document.hidden || swipe || !isVisible) return;

    slides[activeIndex].loading = 'eager';
    slides[(activeIndex + 1) % slides.length].loading = 'eager';
    autoplayTimer = setTimeout(() => {
      showSlide(activeIndex + 1);
      scheduleNextSlide();
    }, slideInterval);
  };

  const setPaused = (value) => {
    paused = value;
    playToggle.textContent = paused ? '재생' : '일시정지';
    scheduleNextSlide();
  };

  const selectSlide = (index) => {
    showSlide(index);
    scheduleNextSlide();
  };

  dots.forEach((dot, index) => dot.addEventListener('click', () => selectSlide(index)));
  carousel.querySelectorAll('[data-carousel-step]').forEach((button) => {
    button.addEventListener('click', () => selectSlide(activeIndex + Number(button.dataset.carouselStep)));
  });
  playToggle.addEventListener('click', () => setPaused(!paused));
  document.addEventListener('visibilitychange', scheduleNextSlide);

  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {
      finishSlide();
      setPaused(true);
    }
  });

  carousel.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    selectSlide(activeIndex + (event.key === 'ArrowRight' ? 1 : -1));
  });

  viewport.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
    viewport.setPointerCapture(event.pointerId);
    scheduleNextSlide();
  });

  viewport.addEventListener('pointerup', (event) => {
    if (swipe?.id !== event.pointerId) return;
    const distance = event.clientX - swipe.x;
    const verticalDistance = Math.abs(event.clientY - swipe.y);
    swipe = undefined;
    if (Math.abs(distance) > Math.max(40, verticalDistance)) {
      showSlide(activeIndex + (distance < 0 ? 1 : -1));
    }
    scheduleNextSlide();
  });

  viewport.addEventListener('pointercancel', (event) => {
    if (swipe?.id !== event.pointerId) return;
    swipe = undefined;
    scheduleNextSlide();
  });

  if ('IntersectionObserver' in window) {
    const observer = new window.IntersectionObserver(([entry]) => {
      isVisible = entry.intersectionRatio >= .35;
      scheduleNextSlide();
    }, { threshold: .35 });
    observer.observe(viewport);
  }

  moveTrack(1);
  updateSlideLabel();
  carousel.querySelector('[data-carousel-meta]').hidden = false;
  setPaused(paused);
});

const tabs = document.querySelectorAll('[data-filter]');
const menuItems = document.querySelectorAll('[data-category]');

tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    const filter = tab.dataset.filter;
    tabs.forEach((button) => {
      const active = button === tab;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    menuItems.forEach((item) => {
      item.classList.toggle('is-hidden', filter !== 'all' && item.dataset.category !== filter);
    });
  });
});

const dialog = document.querySelector('[data-lightbox-dialog]');
const dialogImage = document.querySelector('[data-lightbox-image]');
const closeButton = document.querySelector('[data-lightbox-close]');

document.querySelectorAll('[data-lightbox]').forEach((button) => {
  button.addEventListener('click', () => {
    dialogImage.src = button.dataset.lightbox;
    dialogImage.alt = button.dataset.alt;
    dialog.showModal();
  });
});

closeButton.addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close();
});

const copyButton = document.querySelector('[data-copy-address]');
const addressText = document.querySelector('[data-address]');
const toast = document.querySelector('[data-toast]');
let toastTimer;

const copyWithTextarea = (text) => {
  const previousFocus = document.activeElement;
  const textArea = document.createElement('textarea');
  textArea.value = text;
  textArea.setAttribute('readonly', '');
  textArea.style.position = 'fixed';
  textArea.style.top = '0';
  textArea.style.opacity = '0';
  document.body.appendChild(textArea);

  try {
    textArea.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    textArea.remove();
    previousFocus?.focus({ preventScroll: true });
  }
};

copyButton.addEventListener('click', async () => {
  const address = addressText.innerText.replace(/\s+/g, ' ').trim();
  let copied = true;

  try {
    await navigator.clipboard.writeText(address);
  } catch {
    copied = copyWithTextarea(address);
  }

  toast.textContent = copied
    ? '주소를 복사했습니다.'
    : '자동 복사가 실패했습니다. 화면의 주소를 직접 복사해 주세요.';
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), copied ? 2200 : 4500);
});

document.querySelector('[data-year]').textContent = new Date().getFullYear();
