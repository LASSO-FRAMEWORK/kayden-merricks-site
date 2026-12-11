import { hover, inView, motionValue, press, scroll, spring, springValue, stagger, styleEffect } from 'motion';
import { animate } from 'motion/mini';

const allowMotion = matchMedia('(prefers-reduced-motion: no-preference)');

document.addEventListener('click', event => {
  if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = (event.target as Element).closest<HTMLAnchorElement>('a.facade');
  if (!link) return;
  const analytics = (window as Window & { gtag?: (...args: unknown[]) => void }).gtag;
  analytics?.('event', 'video_play', { video_title: link.dataset.videoTitle, video_url: link.href });
  if (!link.dataset.embed) return;

  event.preventDefault();
  const player = document.createElement('iframe');
  player.title = link.dataset.videoTitle ?? '';
  player.src = link.dataset.embed;
  player.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share';
  player.allowFullscreen = true;
  player.referrerPolicy = 'strict-origin-when-cross-origin';
  const card = link.closest('.film-card');
  link.replaceWith(player);
  player.focus({ preventScroll: true });
  const header = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
  if (card?.matches('.film-card--portrait')) {
    const { top, bottom } = player.getBoundingClientRect();
    if (top < header || bottom > innerHeight) {
      const freeSpace = innerHeight - header - (bottom - top);
      window.scrollBy({ top: top - header - freeSpace / 2, behavior: 'instant' });
    }
    return;
  }
  // The playing card widens to the full row, so bring it back into view if any of it is off screen.
  const box = card?.getBoundingClientRect();
  if (box && (box.top < header || box.bottom > innerHeight)) {
    card?.scrollIntoView({ block: 'nearest', behavior: allowMotion.matches ? 'smooth' : 'auto' });
  }
});

const navigation = document.querySelector<HTMLElement>('[data-section-nav]');
if (navigation && 'IntersectionObserver' in window) {
  const links = new Map(Array.from(navigation.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'))
    .map(link => [link.hash.slice(1), link]));
  const sections = document.querySelectorAll<HTMLElement>('main > section[id]');
  const footer = document.querySelector('footer');
  let current = '';
  let footerVisible = false;
  let sectionObserver: IntersectionObserver | undefined;
  let anchor: { section: string; destination: number } | undefined;

  function linkForSection(id: string) {
    if (id === 'film' || id === 'highlights') return links.get(id) ?? links.get(id === 'film' ? 'highlights' : 'film');
    return links.get(id);
  }

  function updateCurrent() {
    const section = anchor?.section ?? (footerVisible ? 'contact' : current);
    const active = linkForSection(section);
    if (active && navigation) {
      const box = active.getBoundingClientRect();
      navigation.style.setProperty('--indicator-x', (box.left - navigation.getBoundingClientRect().left) + 'px');
      navigation.style.setProperty('--indicator-w', String(box.width));
    }
    for (const link of links.values()) {
      if (link === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }

  function selectAnchor(id: string) {
    const target = document.getElementById(id);
    if (!target || !linkForSection(id)) {
      clearAnchor();
      return;
    }
    const margin = Number.parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    const top = target.getBoundingClientRect().top + window.scrollY - margin;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    anchor = { section: id, destination: Math.max(0, Math.min(top, max)) };
    updateCurrent();
  }

  function clearAnchor() {
    if (!anchor) return;
    anchor = undefined;
    updateCurrent();
  }

  function observeSections() {
    const height = window.innerHeight;
    if (height < 4) return;
    sectionObserver?.disconnect();
    const stickyHeight = navigation?.closest('header')?.getBoundingClientRect().height ?? 0;
    const top = Math.min(Math.ceil(stickyHeight) + 18, height - 4);
    const bottom = height - top - 3;
    const intersecting = new Set<Element>();
    sectionObserver = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) intersecting.add(target);
        else intersecting.delete(target);
      }
      const visible = Array.from(sections).findLast(section => intersecting.has(section));
      if (!visible) return;
      current = visible.id;
      updateCurrent();
    }, { rootMargin: `${-top}px 0px ${-bottom}px 0px` });
    for (const section of sections) sectionObserver.observe(section);
  }

  if (footer && links.has('contact')) {
    const footerObserver = new IntersectionObserver(([entry]) => {
      footerVisible = entry.intersectionRatio >= .85;
      updateCurrent();
    }, { threshold: .85 });
    footerObserver.observe(footer);
  }
  navigation.querySelector('.nav-scroll')?.addEventListener('scroll', updateCurrent);
  document.fonts.ready.then(updateCurrent);
  observeSections();
  selectAnchor(location.hash.slice(1));
  window.addEventListener('resize', observeSections);
  window.addEventListener('hashchange', () => selectAnchor(location.hash.slice(1)));
  window.addEventListener('scrollend', () => {
    if (anchor && Math.abs(window.scrollY - anchor.destination) > 2) clearAnchor();
  });
  window.addEventListener('wheel', clearAnchor, { passive: true });
  window.addEventListener('touchmove', clearAnchor, { passive: true });
  document.addEventListener('click', event => {
    if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    if (link) selectAnchor(link.hash.slice(1));
  });
}

/*
 * Motion. Rules this file keeps:
 *  - transform, opacity, clip-path, scale and translate only, so nothing reflows;
 *  - film cards, their covers and play buttons are never hidden, delayed or covered;
 *  - start states are set here, so the page is complete without JavaScript;
 *  - prefers-reduced-motion: reduce gets none of it, and switching the setting undoes it live.
 */
type Animation = ReturnType<typeof animate>;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const easeOut: [number, number, number, number] = [.16, 1, .3, 1];
let animations: Animation[] = [];
let cleanups: VoidFunction[] = [];

function run(...args: Parameters<typeof animate>) {
  const animation = animate(...args);
  animations.push(animation);
  return animation;
}

/** True while an element is still below the opening view; only those get an entrance. */
const waiting = (element: Element) => element.getBoundingClientRect().top > innerHeight * .94;
const enter = { margin: '0px 0px -6% 0px' } as const;

/** Park an element in its start state and put its markup back exactly as it was on cleanup. */
function park(element: HTMLElement, styles: Partial<CSSStyleDeclaration>) {
  const before = element.getAttribute('style');
  Object.assign(element.style, styles);
  cleanups.push(() => before === null ? element.removeAttribute('style') : element.setAttribute('style', before));
}

function reveals() {
  // Section titles: each word wipes up in turn.
  for (const title of document.querySelectorAll<HTMLElement>('.section-title')) {
    if (!title.offsetParent || !waiting(title)) continue;
    const text = title.textContent ?? '';
    const words = text.trim().split(/\s+/).map(word => {
      const span = document.createElement('span');
      span.className = 'word';
      span.textContent = word;
      return span;
    });
    title.replaceChildren(...words.flatMap((word, index) => index ? [' ', word] : [word]));
    cleanups.push(() => { title.textContent = text; });
    for (const word of words) park(word, { clipPath: 'inset(0 0 100% 0)', transform: 'translateY(.4em)' });
    cleanups.push(inView(title, () => {
      words.forEach((word, index) => run(word,
        { clipPath: ['inset(0 0 100% 0)', 'inset(0 0 0% 0)'], transform: ['translateY(.4em)', 'translateY(0)'] },
        { duration: .62, delay: index * .07, ease: easeOut }));
    }, enter));
  }

  // Blocks: lift in. Groups do the same one child after another.
  const lift = (element: HTMLElement, delay = 0) => {
    if (!waiting(element)) return;
    park(element, { opacity: '0', transform: 'translateY(22px)' });
    cleanups.push(inView(element, () => {
      run(element, { opacity: [0, 1], transform: ['translateY(22px)', 'translateY(0)'] }, { duration: .6, delay, ease: easeOut });
    }, enter));
  };
  for (const element of document.querySelectorAll<HTMLElement>('[data-reveal]:not([data-reveal="wipe"])')) lift(element);
  for (const group of document.querySelectorAll<HTMLElement>('[data-stagger]')) {
    const children = Array.from(group.children) as HTMLElement[];
    const delay = stagger(.07);
    children.forEach((child, index) => lift(child, Math.min(.28, delay(index, children.length))));
  }

  // Honors block: wipes open, then a single glint crosses it.
  for (const block of document.querySelectorAll<HTMLElement>('[data-reveal="wipe"]')) {
    if (!waiting(block)) continue;
    const glint = block.querySelector<HTMLElement>('.glint');
    park(block, { clipPath: 'inset(0 100% 0 0)' });
    cleanups.push(inView(block, () => {
      run(block, { clipPath: ['inset(0 100% 0 0)', 'inset(0 0% 0 0)'] }, { duration: .8, ease: easeOut });
      if (glint) run(glint, { opacity: [0, 1, 1, 0], transform: ['translateX(-140%) skewX(-14deg)', 'translateX(420%) skewX(-14deg)'] },
        { duration: 1.1, delay: .55, ease: 'ease-in-out' });
    }, enter));
  }

  // Rules draw: stat tiles left to right, the GPA card's gold edge top to bottom.
  for (const rule of document.querySelectorAll<HTMLElement>('.rule')) {
    const host = rule.parentElement!;
    if (!waiting(host)) continue;
    const axis = host.classList.contains('academic-card') ? 'scaleY' : 'scaleX';
    park(rule, { transform: `${axis}(0)` });
    cleanups.push(inView(host, () => {
      run(rule, { transform: [`${axis}(0)`, `${axis}(1)`] }, { duration: .9, delay: .15, ease: easeOut });
    }, enter));
  }

  // Play buttons send out one ring as their card arrives. The button itself never moves or hides.
  for (const ring of document.querySelectorAll<HTMLElement>('.play-ring')) {
    cleanups.push(inView(ring.closest('.film-card')!, () => {
      run(ring, { opacity: [.9, 0], transform: ['scale(1)', 'scale(1.9)'] }, { duration: 1, delay: .5, ease: 'ease-out' });
    }, { amount: .6 }));
  }
}

/** Stat numerals roll into place like a scoreboard: each digit is a strip moved with transform. */
// The roll starts on the same trigger as the tile's own fade-in, so the zero start is never shown at rest.
function scoreboards() {
  for (const element of document.querySelectorAll<HTMLElement>('[data-count]')) {
    const text = (element.textContent ?? '').trim();
    if (!waiting(element) || !/^\d[\d.]*$/.test(text)) continue;
    const board = document.createElement('span');
    board.className = 'odo';
    board.setAttribute('aria-hidden', 'true');
    const strips: [HTMLElement, number][] = [];
    for (const character of text) {
      if (!/\d/.test(character)) { board.append(character); continue; }
      const column = document.createElement('span');
      column.className = 'odo-col';
      const sizer = document.createElement('i');
      sizer.textContent = character;
      const strip = document.createElement('span');
      strip.className = 'odo-strip';
      for (let digit = 0; digit < 10; digit++) strip.append(Object.assign(document.createElement('span'), { textContent: String(digit) }));
      column.append(sizer, strip);
      board.append(column);
      strips.push([strip, Number(character)]);
    }
    const spoken = Object.assign(document.createElement('span'), { className: 'sr-only', textContent: text });
    element.replaceChildren(board, spoken);
    cleanups.push(() => { element.textContent = text; });
    cleanups.push(inView(element, () => {
      strips.forEach(([strip, digit], index) => run(strip,
        { transform: ['translateY(0%)', `translateY(${-digit * 10}%)`] },
        { duration: 1.1 + index * .2, delay: index * .06, ease: easeOut }));
    }, enter));
  }
}

/** Scroll-linked pieces. They follow the page; they never take over scrolling. */
function scrollStory() {
  const link = (selector: string, keyframes: Parameters<typeof animate>[1], target: string, offset: [string, string]) => {
    const element = document.querySelector<HTMLElement>(selector);
    const section = document.querySelector<HTMLElement>(target);
    if (!element || !section) return;
    const animation = run(element, keyframes, { ease: 'linear' });
    cleanups.push(scroll(animation, { target: section, offset: offset as never }));
  };
  // Hero depth: the cutout sinks a touch while the court lines climb.
  link('.hero-figure', { transform: ['translateY(0%)', 'translateY(7%)'] }, '.hero', ['start start', 'end start']);
  link('.hero-court', { transform: ['translateY(0%)', 'translateY(-6%)'] }, '.hero', ['start start', 'end start']);
  // The film strip's perforations advance as the film section passes.
  link('.film-strip span', { transform: ['translateX(-240px)', 'translateX(0px)'] }, '#film', ['start end', 'end start']);
  // Crossing half court into the numbers: the line draws out from the middle, the center circle opens.
  link('.midcourt-line', { transform: ['scaleX(0)', 'scaleX(1)'] }, '#stats', ['start end', 'start 55%']);
  link('.midcourt-circle', { scale: [.2, 1], opacity: [0, 1] }, '#stats', ['start 92%', 'start 50%']);
  // The basket end of the floor is painted in behind the contact block.
  link('.contact-court', { clipPath: ['inset(100% 0 0 0)', 'inset(0% 0 0 0)'] }, '#contact', ['start 85%', 'end end']);
}

/** Press feedback for every pointer type, with a springy release. */
function pressFeedback() {
  cleanups.push(press('.button, .copy-email', element => {
    run(element, { scale: .95 }, { type: spring, stiffness: 700, damping: 32 });
    return () => { run(element, { scale: 1 }, { type: spring, stiffness: 420, damping: 13 }); };
  }));
  // Tapping a film lights the card from the touch point. The player still mounts on the same click.
  cleanups.push(press('[data-film] .facade', (facade, event) => {
    const card = facade.closest<HTMLElement>('.film-card')!;
    const glow = card.querySelector<HTMLElement>('.film-glow span');
    if (!glow) return;
    const box = card.getBoundingClientRect();
    const x = (event.clientX || box.left + box.width / 2) - box.left;
    const y = (event.clientY || box.top + box.height / 2) - box.top;
    run(glow, { opacity: [0, 1, 0], transform: [`translate(${x}px, ${y}px) scale(.4)`, `translate(${x}px, ${y}px) scale(2.6)`] },
      { duration: .7, ease: 'ease-out' });
  }));
}

/** Mouse and trackpad extras: film cards tilt toward the pointer under a moving light, buttons pull toward it. */
function pointerPlay() {
  const soft = { stiffness: 230, damping: 24, mass: .7 };
  const bind = (element: HTMLElement | null, values: Record<string, unknown>) => {
    if (element) cleanups.push(styleEffect(element, values as never));
  };

  for (const card of document.querySelectorAll<HTMLElement>('[data-film]')) {
    const tiltX = motionValue(0), tiltY = motionValue(0), lightX = motionValue(0), lightY = motionValue(0), light = motionValue(0);
    const shiftX = motionValue(0), shiftY = motionValue(0), pullX = motionValue(0), pullY = motionValue(0);
    bind(card, { transformPerspective: motionValue(1000), rotateX: springValue(tiltX, soft), rotateY: springValue(tiltY, soft) });
    bind(card.querySelector('.film-glow span'), { x: springValue(lightX, { stiffness: 500, damping: 45 }), y: springValue(lightY, { stiffness: 500, damping: 45 }), opacity: springValue(light, { stiffness: 160, damping: 26 }) });
    bind(card.querySelector('.facade img'), { x: springValue(shiftX, soft), y: springValue(shiftY, soft) });
    bind(card.querySelector('.play-button'), { x: springValue(pullX, { stiffness: 260, damping: 18, mass: .6 }), y: springValue(pullY, { stiffness: 260, damping: 18, mass: .6 }) });
    const rest = () => { for (const value of [tiltX, tiltY, light, shiftX, shiftY, pullX, pullY]) value.set(0); };
    const move = (event: PointerEvent) => {
      // A playing card stays flat and unlit so nothing moves around the player.
      if (card.querySelector('iframe')) return rest();
      const box = card.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - .5;
      const y = (event.clientY - box.top) / box.height - .5;
      tiltX.set(y * -5); tiltY.set(x * 6);
      lightX.set(event.clientX - box.left); lightY.set(event.clientY - box.top); light.set(1);
      shiftX.set(x * -9); shiftY.set(y * -6);
      pullX.set(x * 10); pullY.set(y * 8);
    };
    cleanups.push(hover(card, () => {
      card.addEventListener('pointermove', move);
      return () => { card.removeEventListener('pointermove', move); rest(); };
    }));
  }

  for (const button of document.querySelectorAll<HTMLElement>('.button.primary, .nav-contact')) {
    const x = motionValue(0), y = motionValue(0);
    const pull = { stiffness: 260, damping: 15, mass: .5 };
    bind(button, { x: springValue(x, pull), y: springValue(y, pull) });
    cleanups.push(hover(button, () => {
      const box = button.getBoundingClientRect();
      const scrolled = scrollY;
      const move = (event: PointerEvent) => {
        x.set((event.clientX - box.left - box.width / 2) * .2);
        y.set((event.clientY - box.top + (scrollY - scrolled) - box.height / 2) * .3);
      };
      button.addEventListener('pointermove', move);
      return () => { button.removeEventListener('pointermove', move); x.set(0); y.set(0); };
    }));
  }

  // Hero depth on the pointer: the cutout and the court lines drift in opposite directions.
  const hero = document.querySelector<HTMLElement>('.hero');
  if (hero) {
    const x = motionValue(0), y = motionValue(0);
    const slow = { stiffness: 60, damping: 18 };
    const sx = springValue(x, slow), sy = springValue(y, slow);
    const layer = (selector: string, depth: number) => bind(hero.querySelector<HTMLElement>(selector),
      { x: scaled(sx, depth), y: scaled(sy, depth * .6) });
    layer('.hero-figure .hero-drift', -18);
    layer('.hero-court .hero-drift', 14);
    const move = (event: PointerEvent) => {
      const box = hero.getBoundingClientRect();
      x.set((event.clientX - box.left) / box.width - .5);
      y.set((event.clientY - box.top) / box.height - .5);
    };
    cleanups.push(hover(hero, () => {
      hero.addEventListener('pointermove', move);
      return () => { hero.removeEventListener('pointermove', move); x.set(0); y.set(0); };
    }));
  }
}

function scaled(source: ReturnType<typeof motionValue<number>>, factor: number) {
  const value = motionValue(source.get() * factor);
  cleanups.push(source.on('change', latest => value.set(latest * factor)));
  return value;
}

function setMotion() {
  animations.forEach(animation => animation.cancel());
  cleanups.forEach(cleanup => cleanup());
  animations = [];
  cleanups = [];
  if (!allowMotion.matches || !('IntersectionObserver' in window)) return;
  scrollStory();
  reveals();
  scoreboards();
  pressFeedback();
  if (finePointer.matches) pointerPlay();
}

setMotion();
allowMotion.addEventListener('change', setMotion);
finePointer.addEventListener('change', setMotion);

const copy = document.querySelector<HTMLButtonElement>('.copy-email');
if (copy && navigator.clipboard) {
  copy.hidden = false;
  copy.onclick = async () => {
    const status = document.querySelector('.copy-status')!;
    try {
      await navigator.clipboard.writeText(copy.dataset.address!);
      status.textContent = copy.dataset.success!;
    } catch { status.textContent = copy.dataset.error!; }
    if (allowMotion.matches) animate(status, { opacity: [0, 1], transform: ['translateY(6px)', 'translateY(0)'] }, { duration: .35, ease: easeOut });
  };
}
