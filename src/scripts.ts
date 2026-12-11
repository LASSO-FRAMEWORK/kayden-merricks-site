import { inView, stagger } from 'motion';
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

const preference = matchMedia('(prefers-reduced-motion: no-preference)');
let observers: (() => void)[] = [];
let animations: ReturnType<typeof animate>[] = [];

function setMotion() {
  observers.forEach(stop => stop());
  animations.forEach(animation => animation.cancel());
  observers = [];
  animations = [];
  if (!preference.matches) return;

  observers.push(inView('[data-enter]', element => {
    animations.push(animate(element, { opacity: [.88, 1], transform: ['translateY(8px)', 'none'] }, {
      duration: .34,
      ease: [.2, .7, .25, 1],
    }));
  }));
  for (const group of document.querySelectorAll('[data-stagger]')) {
    const delay = stagger(.055);
    // Observe children individually so a tall mobile stack reveals only as it enters view.
    Array.from(group.children).forEach((child, index, siblings) => {
      observers.push(inView(child, element => {
        animations.push(animate(element, { opacity: [.86, 1], transform: ['translateY(10px)', 'none'] }, {
          duration: .4,
          delay: Math.min(.16, delay(index, siblings.length)),
          ease: [.2, .7, .25, 1],
        }));
      }, { margin: '0px 0px -16px 0px' }));
    });
  }
}

setMotion();
preference.addEventListener('change', setMotion);
