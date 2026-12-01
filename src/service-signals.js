import './service-signals.css';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

for (const card of document.querySelectorAll('.service')) {
  const rail = card.querySelector('.service-signal');
  const diagram = rail.parentElement;
  const pulse = rail.appendChild(document.createElement('span'));
  const isInterface = diagram.matches('.interface-preview');
  const nodes = [...diagram.querySelectorAll(isInterface ? 'b' : 'i')];
  if (isInterface) nodes.unshift(nodes.splice(1, 1)[0]);
  else nodes.reverse();
  let animations = [];

  function play() {
    animations.forEach(animation => animation.cancel());
    if (reducedMotion.matches) {
      animations = [pulse.animate([{ opacity: .35 }, { opacity: 1 }, { opacity: .35 }], 460)];
      return;
    }

    animations = [pulse.animate([
      { transform: 'translateX(100%)', opacity: 0 },
      { opacity: 1, offset: .13 },
      { opacity: 1, offset: .82 },
      { transform: 'translateX(-22%)', opacity: 0 }
    ], { duration: 840, easing: 'linear' })];

    for (const [index, node] of nodes.entries()) {
      animations.push(node.animate([
        { filter: 'brightness(1)' },
        { filter: 'brightness(1.7) drop-shadow(0 0 7px #59eaff)' },
        { filter: 'brightness(1)' }
      ], { duration: 290, delay: 95 + index * 270, easing: 'ease-out' }));
    }
  }

  card.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') play(); });
  card.addEventListener('click', event => { if (event.pointerType !== 'mouse') play(); });
}
