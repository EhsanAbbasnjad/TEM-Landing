import '@fontsource-variable/manrope';
import '@fontsource-variable/vazirmatn';
import './motion/motion.js';

const root = document.documentElement;
const intro = document.querySelector('#intro');
const detail = document.querySelector('#structure');
const services = document.querySelector('#services');
const techGallery = document.querySelector('#tech-gallery');
const temFolder = document.querySelector('#tem-folder');
const destinations = [intro, detail, services, techGallery, temFolder];
const footer = document.querySelector('.scene-footer');
const chapters = document.querySelectorAll('.chapters a,.scene-index a');
const cue = document.querySelector('.scroll-cue');
const canvas = document.querySelector('#scene');
const night = document.querySelector('.night');
const fallback = document.querySelector('.fallback');
const fallbackMark = fallback.querySelector('.flat-mark');
const computeFallback = document.querySelector('.compute-fallback');
const computeStill = computeFallback.querySelector('img');
const structureMark = document.querySelector('#structure-mark');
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
let previousY = -1;
let previousSize = '';
let animateScene;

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

function draw() {
  frame = 0;
  const y = window.scrollY;
  const p = limit(y / Math.max(1,detail.offsetTop));
  const servicesTop = services.offsetTop - y;
  const sceneCovered = servicesTop <= 1;
  if (!sceneCovered && !stageRequested) loadStage();
  const reduced = reducedMotion.matches;
  const size = innerWidth+'x'+innerHeight;
  if(y===previousY && size===previousSize) {
    animateScene?.();
    return;
  }
  previousY=y;
  previousSize=size;
  const chapter = p >= .88 ? 'structure' : 'intro';
  const current = servicesTop < innerHeight * .50 ? 'services' : chapter;
  motionToggle.hidden = reduced;
  footer.classList.toggle('over-services', servicesTop < innerHeight);
  const dark = reduced ? Number(chapter==='structure') : smooth(p,.66,.845);
  const heroOpacity = reduced ? Number(chapter==='intro') : 1-smooth(p,.08,.5);
  const exit = limit((innerHeight - servicesTop) / innerHeight);
  const detailOpacity = reduced ? Number(chapter==='structure' && exit < .6)
    : smooth(p,.88,.983) * (1 - smooth(exit,.12,.48));
  root.style.setProperty('--shift',y+'px');
  root.style.setProperty('--end-shift',Math.min(0,y-detail.offsetTop)+'px');
  root.style.setProperty('--hero-opacity', heroOpacity);
  root.style.setProperty('--detail-opacity',detailOpacity);
  root.style.setProperty('--scale',reduced ? 1 : 1+smooth(p,0,.88)*.41);
  root.style.setProperty('--mark-scale',reduced || chapter==='structure' ? 1 : 1+smooth(p,0,.88)*3.2);
  root.style.setProperty('--progress',limit(y / Math.max(1, services.offsetTop)));
  root.style.setProperty('--night',dark);
  night.classList.toggle('wave-active', dark > 0 && !reduced && pausedAt === null);
  const artworkOpacity = reduced ? Number(!sceneCovered) : 1 - smooth(exit,.20,.95);
  root.style.setProperty('--artwork-opacity',artworkOpacity);
  root.style.setProperty('--scene-clip', (100 * exit) + '%');
  const emblemOpacity = reduced ? Number(chapter==='intro') : 1-smooth(p,.69,.825);
  const structureOpacity = reduced ? Number(chapter==='structure') : smooth(p,.88,.98);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const mobile = w<=760 && h>w;
  const axisX = mobile ? .47 : .322;
  const axisY = mobile ? .635 : .475;
  const radius = mobile ? Math.min(w*.36,h*.195) : Math.min(w*.205,h*.326);
  const settle = reduced ? 1 : smooth(p,.82,.995);
  const markOffset = mobile ? .085 + .04 * smooth(h,640,760) : .125;
  const markY = axisY - markOffset;
  const wordmark = {
    x: .5 + (axisX - .5) * settle,
    y: .5 + (markY - .5) * settle,
    width: radius * 1.06,
    opacity: structureOpacity * (1 - smooth(exit,.10,.25))
  };
  const sceneFrame = {
    mobile, radius, axisX, axisY, wordmark,
    emblemOpacity,
    circuitOpacity: structureOpacity * (1 - smooth(exit,.12,.35)),
    time: reduced ? 0 : sceneTime() / 1000
  };
  fallbackMark.style.opacity = emblemOpacity;
  const showComputeStill = !sceneCovered && sceneFrame.circuitOpacity > 0
    && !(root.classList.contains('webgl-ready') && root.classList.contains('compute-ready'));
  computeFallback.hidden = !showComputeStill;
  if (showComputeStill) {
    if (!computeStill.hasAttribute('src')) computeStill.src = import.meta.env.BASE_URL + 'art/tem-compute-core.webp';
    computeStill.style.left = `${100 * wordmark.x}%`;
    const computeY = .5 + (axisY - .5) * settle + (mobile ? .085 : .135);
    computeStill.style.top = `${100 * computeY}%`;
    computeStill.style.width = `${radius * (480 / 245)}px`;
    computeStill.style.opacity = sceneFrame.circuitOpacity;
  }
  const active = document.activeElement;
  if ((heroOpacity<.1 && intro.contains(active)) || ((detailOpacity<.1 || sceneCovered) && detail.contains(active))) {
    document.querySelector('.mast .brand').focus({preventScroll:true});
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
  const showWordmark = wordmark.opacity > 0 && !sceneCovered;
  structureMark.hidden = !showWordmark;
  structureMark.inert = !showWordmark;
  if (showWordmark) {
    structureMark.style.left = (100 * wordmark.x) + '%';
    structureMark.style.top = (100 * wordmark.y) + '%';
    structureMark.style.width = wordmark.width + 'px';
    structureMark.style.opacity = wordmark.opacity;
    wordmarkLoad ??= import('./structure-wordmark.jsx')
      .then(({ mountWordmark }) => mountWordmark(structureMark))
      .catch(error => console.warn('TEM: static wordmark is active.',error.message));
  }
  if (!sceneCovered) renderStage?.(p,reduced,sceneFrame);
  if (!reduced && sceneFrame.circuitOpacity > 0 && pausedAt===null && renderStage && root.classList.contains('webgl-ready')) {
    animateScene = () => {
      sceneFrame.time = sceneTime() / 1000;
      renderStage(p, false, sceneFrame);
      schedule();
    };
    schedule();
  } else {
    animateScene = undefined;
  }
}
function schedule() {
  if(!frame) frame=requestAnimationFrame(draw);
}
function refresh() { previousY=-1; schedule(); }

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
window.addEventListener('resize',refresh);
reducedMotion.addEventListener('change',refresh);
window.addEventListener('pageshow',refresh);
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
draw();
