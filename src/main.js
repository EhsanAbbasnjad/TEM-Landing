import '@fontsource-variable/manrope';
import '@fontsource-variable/vazirmatn';
import './motion/motion.js';
import './support-demo.js';
import './service-signals.js';
import { createChapterTransitions } from './chapter-transitions.js';

const root = document.documentElement;
const intro = document.querySelector('#intro');
const detail = document.querySelector('#structure');
const services = document.querySelector('#services');
const techGallery = document.querySelector('#tech-gallery');
const temFolder = document.querySelector('#tem-folder');
const destinations = [intro, detail, services, document.querySelector('#support-demo'), techGallery, temFolder];
const footer = document.querySelector('.scene-footer');
const progressBar = footer.querySelector('.footer-line span');
const chapters = document.querySelectorAll('.chapters a,.scene-index a');
const cue = document.querySelector('.scroll-cue');
const canvas = document.querySelector('#scene');
const world = canvas.parentElement;
const backdrop = world.querySelector('.hero-backdrop');
const night = world.querySelector('.night');
const fallbackMark = world.querySelector('.flat-mark');
const computeFallback = world.querySelector('.compute-fallback');
const computeStill = computeFallback.querySelector('img');
const structureMark = document.querySelector('#structure-mark');
const heroCopy = intro.querySelector('.panel-content');
const detailCopy = detail.querySelector('.panel-content');
const brand = document.querySelector('.mast .brand');
const seekChapterTransitions = createChapterTransitions(intro, detail, services);
let wordmarkLoad;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const limit = n => Math.min(1, Math.max(0,n));
const smooth = (n, start, end) => {
  const t = limit((n-start)/(end-start));
  return t*t*(3-2*t);
};
const motionToggle = document.querySelector('.scene-motion');
let pausedAt = null;
let pausedDuration = 0;
const sceneTime = () => (pausedAt ?? performance.now()) - pausedDuration;
let renderStage;
let stageRequested = false;
let frame = 0;
let previousChapter;
let previousY;
let layout;
let playhead;
let lastFrameTime = 0;
let snapProgress = false;
let sceneFrame;

function loadStage() {
  stageRequested = true;
  import('./stage.js')
    .then(module => module.createStage(canvas,refresh))
    .then(render => {
      renderStage = render;
      root.classList.add('webgl-ready');
      refresh();
    })
    .catch(error => console.warn('TEM: static artwork is active.',error.message));
}

function measureScene() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const detailTop = Math.max(1, detail.offsetTop);
  const servicesTop = services.offsetTop;
  const viewportHeight = window.innerHeight;
  const mobile = width <= 760 && height > width;
  const axisX = mobile ? .47 : .322;
  const axisY = mobile ? .635 : .475;
  const radius = mobile ? Math.min(width * .36, height * .195) : Math.min(width * .205, height * .326);
  const markOffset = mobile ? .085 + .04 * smooth(height, 640, 760) : .125;
  const wordmark = { x: axisX, y: axisY - markOffset, width: radius * 1.06 };
  structureMark.style.left = `${100 * wordmark.x}%`;
  structureMark.style.top = `${100 * wordmark.y}%`;
  structureMark.style.width = `${wordmark.width}px`;
  computeStill.style.width = `${radius * (480 / 245)}px`;
  return { width, height, detailTop, servicesTop, viewportHeight, mobile, radius, axisX, axisY, wordmark };
}

function updateScene(p, exit, y, reduced, sceneCovered) {
  const { width, height, servicesTop, viewportHeight, mobile, radius, axisX, axisY, wordmark: mark } = layout;
  const servicesOffset = servicesTop - y;
  const chapter = p >= .88 ? 'structure' : 'intro';
  const current = servicesOffset < viewportHeight * .50 ? 'services' : chapter;
  motionToggle.hidden = reduced;
  footer.classList.toggle('over-services', servicesOffset < viewportHeight);
  const dark = reduced ? Number(chapter==='structure') : smooth(p,.66,.845);
  const { hero: heroOpacity, copy: detailOpacity, mark: markOpacity, board, retreat } = seekChapterTransitions(p, exit, reduced);
  const push = reduced ? 0 : smooth(p, 0, .88);
  heroCopy.style.opacity = heroOpacity;
  detailCopy.style.opacity = detailOpacity;
  backdrop.style.setProperty('--scale', 1 + push * .41);
  fallbackMark.style.setProperty('--mark-scale', chapter === 'structure' ? 1 : 1 + push * 3.2);
  progressBar.style.transform = `scaleX(${limit(y / Math.max(1, servicesTop))})`;
  night.style.opacity = dark;
  night.classList.toggle('wave-active', dark > 0 && exit < .72 && !reduced && pausedAt === null);
  const emblemOpacity = reduced ? Number(chapter==='intro') : 1-smooth(p,.69,.825);
  const wordmark = { ...mark, opacity: sceneCovered ? 0 : markOpacity };
  const circuitOpacity = sceneCovered ? 0 : board;
  // Fade the composited artwork so overlapping pieces of the model stay solid.
  canvas.style.opacity = chapter === 'structure' ? circuitOpacity : 1;
  fallbackMark.style.opacity = emblemOpacity;
  const showComputeStill = !sceneCovered && circuitOpacity > 0
    && !(root.classList.contains('webgl-ready') && root.classList.contains('compute-ready'));
  computeFallback.hidden = !showComputeStill;
  if (showComputeStill) {
    if (!computeStill.hasAttribute('src')) computeStill.src = import.meta.env.BASE_URL + 'art/tem-compute-core.webp';
    const settle = reduced ? 1 : smooth(p, .82, .995);
    const computeY = .5 + (axisY - .5) * settle + (mobile ? .085 : .135) - retreat * .06;
    computeStill.style.left = `${100 * (.5 + (axisX - .5) * settle)}%`;
    computeStill.style.top = `${100 * computeY}%`;
    computeStill.style.opacity = circuitOpacity;
    computeStill.style.scale = 1 - retreat * .08;
  }
  const active = document.activeElement;
  if ((heroOpacity<.1 && intro.contains(active)) || ((detailOpacity<.1 || sceneCovered) && detail.contains(active))) {
    brand.focus({preventScroll:true});
  }
  intro.inert=heroOpacity<.1;
  detail.inert=detailOpacity<.1 || sceneCovered;
  if(current!==previousChapter) {
    const next = current === 'intro' ? detail : current === 'structure' ? services : intro;
    for(const link of chapters) {
      const active=link.hash==='#'+current;
      link.classList.toggle('selected',active);
      if(active) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
    cue.href='#'+next.id;
    cue.querySelector('span').textContent=current==='services'?'بازگشت به آغاز':current==='structure'?'مشاهدهٔ خدمات':'با رویکرد ما آشنا شوید';
    previousChapter=current;
  }
  structureMark.style.opacity = sceneCovered ? 0 : wordmark.opacity;
  structureMark.inert = wordmark.opacity <= 0 || sceneCovered;
  if (p > .55 && !sceneCovered) {
    wordmarkLoad ??= import('./structure-wordmark.jsx')
      .then(({ mountWordmark }) => mountWordmark(structureMark))
      .catch(error => console.warn('TEM: static wordmark is active.',error.message));
  }
  return { width, height, mobile, radius, axisX, axisY, wordmark, emblemOpacity, circuitOpacity, retreat };
}

function draw(now) {
  frame = 0;
  layout ??= measureScene();
  const y = Math.max(0, Math.min(window.scrollY, layout.servicesTop));
  const sceneCovered = layout.servicesTop - y <= 1;
  const reduced = reducedMotion.matches;
  if (!sceneCovered && !stageRequested) loadStage();

  const previousPlayhead = playhead;
  // Ease the scene towards native scroll without intercepting wheel or touch input.
  if (playhead === undefined || reduced || snapProgress) {
    playhead = y;
  } else if (y !== playhead) {
    const interval = now - lastFrameTime;
    const elapsed = interval > 64 ? 16.7 : Math.min(interval, 32);
    playhead += (y - playhead) * -Math.expm1(-elapsed / 55);
    if (Math.abs(y - playhead) < .5) playhead = y;
  }
  snapProgress = false;
  lastFrameTime = now;

  const progress = limit(playhead / layout.detailTop);
  const exit = limit((playhead - layout.servicesTop + layout.viewportHeight) / layout.viewportHeight);
  const changed = y !== previousY || playhead !== previousPlayhead;
  if (changed) {
    previousY = y;
    sceneFrame = updateScene(progress, exit, y, reduced, sceneCovered);
  }
  const canRender = !sceneCovered && renderStage && root.classList.contains('webgl-ready');
  const animating = canRender && !reduced && pausedAt === null && sceneFrame.circuitOpacity > 0;
  if (canRender && (changed || animating)) {
    sceneFrame.time = reduced ? 0 : sceneTime() / 1000;
    renderStage(progress, reduced, sceneFrame);
  }
  if (playhead !== y || animating) schedule();
}
function schedule() {
  if(!frame) frame=requestAnimationFrame(draw);
}
function refresh() { previousY = undefined; schedule(); }
function resize() { layout = undefined; refresh(); }

motionToggle.addEventListener('click', () => {
  const now = performance.now();
  if (pausedAt === null) {
    pausedAt = now;
  } else {
    pausedDuration += now - pausedAt;
    pausedAt = null;
  }
  motionToggle.setAttribute('aria-pressed', String(pausedAt !== null));
  refresh();
});

const dialog=document.querySelector('#about');
document.querySelector('.info-button').addEventListener('click',()=>dialog.showModal());
document.querySelector('.close-button').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{
  if(event.target!==dialog) return;
  const b=dialog.getBoundingClientRect();
  if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom) dialog.close();
});

function go(hash,behavior) {
  const target = hash === '#model' ? services : destinations.find(section => '#'+section.id === hash) ?? intro;
  if (behavior === 'instant') {
    snapProgress = true;
    refresh();
  }
  window.scrollTo({top:target.getBoundingClientRect().top + window.scrollY,behavior});
  return target;
}
document.addEventListener('click',event=>{
  const anchor=event.target.closest('a[href^="#"]');
  if(!anchor||event.defaultPrevented||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey) return;
  if(!destinations.some(section => '#'+section.id === anchor.hash)) return;
  event.preventDefault();
  if(dialog.open) dialog.close();
  if(location.hash!==anchor.hash) history.pushState(null,'',anchor.hash);
  const keyboard = event.detail === 0;
  const target = go(anchor.hash,reducedMotion.matches || keyboard ? 'instant' : 'smooth');
  if (keyboard) {
    refresh();
    requestAnimationFrame(() => {
      const heading = target.querySelector('h1,h2');
      heading.tabIndex = -1;
      heading.focus({preventScroll:true});
    });
  }
});
window.addEventListener('hashchange',()=>go(location.hash,'instant'));
window.addEventListener('scroll',schedule,{passive:true});
window.addEventListener('resize',resize);
reducedMotion.addEventListener('change',refresh);
window.addEventListener('pageshow',resize);
function mountWhenNear(container, mount, errorMessage) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    mount(container).catch(() => {
      container.querySelector('[role="status"]').textContent = errorMessage;
    });
  }, { rootMargin: '320px' });
  observer.observe(container);
}
mountWhenNear(document.querySelector('#tech-gallery-widget'), async container => {
  const { mountTechGallery } = await import('./tech-gallery.jsx');
  mountTechGallery(container, motionToggle);
}, 'گالری در دسترس نیست.');
mountWhenNear(document.querySelector('#tem-folder-widget'), async container => {
  const { mountTemFolder } = await import('./tem-folder.jsx');
  mountTemFolder(container);
}, 'پوشه در دسترس نیست.');
if(location.hash) go(location.hash,'instant');
root.classList.add('scene-live');
schedule();
