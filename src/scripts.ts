import { inView, stagger, scroll, animate as count } from 'motion';
import { animate } from 'motion/mini';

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
  link.replaceWith(player);
  player.focus({ preventScroll: true });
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

  function updateCurrent() {
    const section = anchor?.section ?? (footerVisible ? 'contact' : current);
    const active = links.get(section) ?? (section === 'film' ? links.get('highlights') : undefined);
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
    if (!target || !links.has(id)) {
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

const preference = matchMedia('(prefers-reduced-motion: no-preference)');
let observers: (() => void)[] = [];
let animations: ReturnType<typeof animate>[] = [];
let namePlayed = false;
const ease: [number, number, number, number] = [.2, .7, .25, 1];

function setMotion() {
  observers.forEach(stop => stop());
  animations.forEach(animation => animation.cancel());
  observers = [];
  animations = [];
  if (!preference.matches) return;

  const portrait = document.querySelector('.portrait img');
  if (portrait) {
    const motion = animate(portrait, { transform: ['translateY(0%)','translateY(3%)'] });
    animations.push(motion);
    observers.push(scroll(motion, {target: document.querySelector('.hero')!, offset:['start start','end start']}));
  }
  observers.push(inView('[data-count]', element => {
    const value = Number(element.getAttribute('data-count'));
    const counter = count(0, value, {duration:.65,onUpdate:n => {element.textContent=String(Math.round(n));}});
    observers.push(() => {counter.stop(); element.textContent=String(value);});
  }));
  if (!namePlayed) {
    observers.push(inView('.hero h1', heading => {
      namePlayed = true;
      const lines = heading.querySelectorAll('span');
      const lineDelay = stagger(.055);
      lines.forEach((line, index) => {
        animations.push(animate(line, { clipPath: ['inset(0 0 100% 0)', 'inset(0 0 0% 0)'], transform: ['translateY(18px)', 'none'] }, {
          duration: .32,
          delay: Math.min(.14, lineDelay(index, lines.length)),
          ease,
        }));
      });
    }));
  }

  observers.push(inView('.section-title', element => {
    animations.push(animate(element, { clipPath: ['inset(0 100% 0 0)', 'inset(0 0% 0 0)'], transform: ['translateY(8px)', 'none'] }, {
      duration: .34,
      ease,
    }));
  }));
  for (const group of document.querySelectorAll('[data-stagger]:not(.film-grid)')) {
    const delay = stagger(.07);
    // Observe children individually so a tall mobile stack reveals only as it enters view.
    Array.from(group.children).forEach((child, index, siblings) => {
      observers.push(inView(child, element => {
        animations.push(animate(element, { opacity: [.86, 1], transform: ['translateY(10px)', 'none'] }, {
          duration: .4,
          delay: Math.min(.28, delay(index, siblings.length)),
          ease,
        }));
      }, { margin: '0px 0px -16px 0px' }));
    });
  }
}

setMotion();
preference.addEventListener('change', setMotion);

const copy = document.querySelector<HTMLButtonElement>('.copy-email');
if (copy && navigator.clipboard) {
  copy.hidden = false;
  copy.onclick = async () => {
    const status = document.querySelector('.copy-status')!;
    try {
      await navigator.clipboard.writeText(copy.dataset.address!);
      status.textContent = copy.dataset.success!;
    } catch { status.textContent = copy.dataset.error!; }
  };
}
