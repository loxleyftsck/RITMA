/**
 * Centralized LUNARA Motion Design System.
 * Node-safe: browser globals (window, document, IntersectionObserver) are only
 * accessed inside functions after environment checks.
 */

export const MOTION_TOKENS = Object.freeze({
  button: 130,
  input: 175,
  hover: 165,
  card: 250,
  modal: 250,
  routeMobile: 300,
  routeDesktop: 190,
  ambient: 8000,
  easeStandard: 'cubic-bezier(0.22, 1, 0.36, 1)',
  easeEmphasized: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
  easeExit: 'cubic-bezier(0.4, 0, 1, 1)',
});

let cachedDisplayTransitionSupport;

/**
 * Returns true when expressive motion is permitted by OS and user preferences.
 */
export function isMotionAllowed(reduceMotionFlag = false) {
  if (reduceMotionFlag) return false;
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (document.documentElement?.classList?.contains('reduce-motion')) return false;
  return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Returns true when viewport width matches the mobile breakpoint.
 */
export function isMobileViewport() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.matchMedia?.('(max-width: 767px)').matches);
}

/**
 * Safe Web Animations API runner that cleanly cancels prior overlapping
 * animations only when appropriate and falls back to subtle fade or no-op.
 */
export function runAnimation(element, keyframes, {
  duration = MOTION_TOKENS.card,
  easing = MOTION_TOKENS.easeStandard,
  delay = 0,
  fill = 'none',
  reduceMotion = false,
  reducedKeyframes = null,
  reducedDuration = 110,
} = {}) {
  if (!element || typeof element.animate !== 'function') return null;
  const allowed = isMotionAllowed(reduceMotion);
  if (!allowed) {
    if (!reducedKeyframes) return null;
    try {
      return element.animate(reducedKeyframes, {
        duration: reducedDuration,
        easing: 'ease-out',
        delay: 0,
        fill,
      });
    } catch {
      return null;
    }
  }
  try {
    return element.animate(keyframes, { duration, easing, delay, fill });
  } catch {
    return null;
  }
}

/**
 * Fade-up reveal from a subtle vertical offset (reduced motion uses opacity only).
 */
export function fadeUp(element, {
  y = 10,
  duration = MOTION_TOKENS.card,
  delay = 0,
  reduceMotion = false,
} = {}) {
  return runAnimation(
    element,
    [
      { opacity: 0, transform: `translate3d(0, ${y}px, 0)` },
      { opacity: 1, transform: 'translate3d(0, 0, 0)' },
    ],
    {
      duration,
      delay,
      fill: delay > 0 ? 'both' : 'none',
      reduceMotion,
      reducedKeyframes: [{ opacity: 0.72 }, { opacity: 1 }],
    },
  );
}

/**
 * Smooth route or content cross-fade.
 */
export function fadeThrough(element, {
  duration = isMobileViewport() ? MOTION_TOKENS.routeMobile : MOTION_TOKENS.routeDesktop,
  reduceMotion = false,
} = {}) {
  return runAnimation(
    element,
    [{ opacity: 0.01 }, { opacity: 1 }],
    {
      duration,
      easing: MOTION_TOKENS.easeStandard,
      reduceMotion,
      reducedKeyframes: [{ opacity: 0.86 }, { opacity: 1 }],
      reducedDuration: 100,
    },
  );
}

/**
 * Staggered entrance across an iterable or NodeList of elements.
 */
export function staggerReveal(elements, {
  y = 10,
  duration = MOTION_TOKENS.card,
  stagger = 55,
  baseDelay = 0,
  reduceMotion = false,
} = {}) {
  const list = [...(elements ?? [])];
  return list.map((el, index) => fadeUp(el, {
    y,
    duration,
    delay: baseDelay + index * stagger,
    reduceMotion,
  }));
}

/**
 * Directional horizontal slide (e.g., forward/backward onboarding or calendar month shift).
 */
export function directionalSlide(element, direction = 1, {
  x = 12,
  duration = MOTION_TOKENS.card,
  reduceMotion = false,
} = {}) {
  const offset = (direction < 0 ? -1 : 1) * x;
  return runAnimation(
    element,
    [
      { opacity: 0, transform: `translate3d(${offset}px, 0, 0)` },
      { opacity: 1, transform: 'translate3d(0, 0, 0)' },
    ],
    {
      duration,
      easing: MOTION_TOKENS.easeStandard,
      reduceMotion,
      reducedKeyframes: [{ opacity: 0.78 }, { opacity: 1 }],
    },
  );
}

/**
 * Subtle scale entrance transition.
 */
export function scaleTransition(element, {
  from = 0.96,
  duration = MOTION_TOKENS.card,
  reduceMotion = false,
} = {}) {
  return runAnimation(
    element,
    [
      { opacity: 0, transform: `scale(${from})` },
      { opacity: 1, transform: 'scale(1)' },
    ],
    {
      duration,
      easing: MOTION_TOKENS.easeEmphasized,
      reduceMotion,
      reducedKeyframes: [{ opacity: 0.8 }, { opacity: 1 }],
    },
  );
}

/**
 * FLIP helper for shared-layout transitions (e.g., active nav pill or tab indicator).
 */
export function sharedLayout(element, fromRect, {
  duration = MOTION_TOKENS.routeDesktop,
  reduceMotion = false,
} = {}) {
  if (!element || !fromRect || !isMotionAllowed(reduceMotion)) return null;
  const toRect = element.getBoundingClientRect();
  const dx = fromRect.left - toRect.left;
  const dy = fromRect.top - toRect.top;
  const sx = toRect.width ? fromRect.width / toRect.width : 1;
  const sy = toRect.height ? fromRect.height / toRect.height : 1;
  if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) {
    return null;
  }
  return runAnimation(
    element,
    [
      { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`, transformOrigin: 'top left' },
      { transform: 'translate3d(0, 0, 0) scale(1, 1)', transformOrigin: 'top left' },
    ],
    { duration, easing: MOTION_TOKENS.easeStandard },
  );
}

/**
 * Toast entrance slide-and-fade.
 */
export function toastEnter(toastEl, { reduceMotion = false } = {}) {
  return runAnimation(
    toastEl,
    [
      { opacity: 0, transform: 'translate3d(0, 10px, 0) scale(0.98)' },
      { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
    ],
    {
      duration: MOTION_TOKENS.card,
      easing: MOTION_TOKENS.easeStandard,
      reduceMotion,
      reducedKeyframes: [{ opacity: 0 }, { opacity: 1 }],
      reducedDuration: 120,
    },
  );
}

/**
 * Brief celebratory confirmation pulse on buttons or cards after a real save.
 */
export function successState(element, { reduceMotion = false } = {}) {
  if (!element) return null;
  element.classList?.add('is-success');
  setTimeout(() => element.classList?.remove('is-success'), 520);
  return runAnimation(
    element,
    [
      { transform: 'scale(1)' },
      { transform: 'scale(1.035)', offset: 0.45 },
      { transform: 'scale(1)' },
    ],
    {
      duration: 240,
      easing: MOTION_TOKENS.easeEmphasized,
      reduceMotion,
    },
  );
}

/**
 * Modal entrance helper for fallback environments lacking @starting-style.
 */
export function modalEnter(dialogEl, { reduceMotion = false } = {}) {
  if (!dialogEl) return null;
  if (typeof window !== 'undefined' && window.CSS?.supports?.('selector(@starting-style)')) {
    return null;
  }
  return scaleTransition(dialogEl, {
    from: 0.96,
    duration: MOTION_TOKENS.modal,
    reduceMotion,
  });
}

function canTransitionDisplay() {
  if (cachedDisplayTransitionSupport !== undefined) return cachedDisplayTransitionSupport;
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    cachedDisplayTransitionSupport = false;
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  window.getComputedStyle(probe).display;
  probe.style.display = 'none';
  cachedDisplayTransitionSupport = window.getComputedStyle(probe).display === 'block';
  probe.remove();
  return cachedDisplayTransitionSupport;
}

function supportsTopLayerExit() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay());
}

/**
 * Closes a native <dialog> with smooth CSS top-layer exit animation (using the
 * [data-closing] fallback on browsers without discrete display+overlay exit).
 */
export async function closeDialogAnimated(dialogEl) {
  if (!dialogEl?.open) return;
  if (!supportsTopLayerExit()) {
    dialogEl.setAttribute('data-closing', '');
    const animations = dialogEl.getAnimations?.({ subtree: false }) ?? [];
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map(anim => anim.finished)),
        new Promise(resolve => setTimeout(resolve, MOTION_TOKENS.modal + 80)),
      ]);
    }
    if (!dialogEl.open) {
      dialogEl.removeAttribute('data-closing');
      return;
    }
    dialogEl.removeAttribute('data-closing');
  }
  dialogEl.close();
}

/**
 * Bounded subtle desktop pointer parallax (±6px) inside a hero stage.
 * Automatically disabled on touch viewports or when reduced motion is active.
 */
export function attachHeroParallax(containerEl, targetEl, {
  range = 6,
  reduceMotion = false,
} = {}) {
  if (!containerEl || !targetEl || typeof window === 'undefined') return () => {};
  if (!isMotionAllowed(reduceMotion)) return () => {};
  if (!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) return () => {};

  let rafId = 0;
  let nextX = 0;
  let nextY = 0;

  const commit = () => {
    rafId = 0;
    targetEl.style.transform = `translate3d(${nextX.toFixed(2)}px, ${nextY.toFixed(2)}px, 0)`;
  };

  const onMove = event => {
    const rect = containerEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const relX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const relY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    nextX = Math.max(-1, Math.min(1, relX)) * range;
    nextY = Math.max(-1, Math.min(1, relY)) * (range * 0.7);
    if (!rafId) rafId = window.requestAnimationFrame(commit);
  };

  const onLeave = () => {
    nextX = 0;
    nextY = 0;
    if (!rafId) rafId = window.requestAnimationFrame(commit);
  };

  containerEl.addEventListener('pointermove', onMove, { passive: true });
  containerEl.addEventListener('pointerleave', onLeave, { passive: true });
  return () => {
    if (rafId) window.cancelAnimationFrame(rafId);
    containerEl.removeEventListener('pointermove', onMove);
    containerEl.removeEventListener('pointerleave', onLeave);
    targetEl.style.transform = '';
  };
}

/**
 * Observes [data-reveal] children and plays a gentle staggered fade-up once
 * when scrolled into view. Elements stay at default opacity: 1 in CSS so nothing
 * can remain trapped invisible.
 */
export function observeReveals(rootEl, { reduceMotion = false } = {}) {
  if (!rootEl || typeof window === 'undefined') return () => {};
  const targets = [...rootEl.querySelectorAll('[data-reveal]')];
  if (!targets.length || !isMotionAllowed(reduceMotion) || typeof IntersectionObserver !== 'function') {
    return () => {};
  }
  const vh = window.innerHeight || 900;
  const deferred = [];
  for (const el of targets) {
    const rect = el.getBoundingClientRect();
    if (rect.top < vh * 0.92) {
      const delay = Number(el.dataset.revealDelay ?? 0);
      fadeUp(el, { y: 12, duration: MOTION_TOKENS.card, delay });
    } else {
      deferred.push(el);
    }
  }
  if (!deferred.length) return () => {};
  const observer = new IntersectionObserver(entries => {
    let batchIndex = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target;
      const delay = Number(el.dataset.revealDelay ?? batchIndex * 60);
      fadeUp(el, { y: 12, duration: MOTION_TOKENS.card, delay });
      batchIndex++;
      observer.unobserve(el);
    }
  }, { threshold: 0.14 });
  for (const el of deferred) observer.observe(el);
  return () => observer.disconnect();
}
