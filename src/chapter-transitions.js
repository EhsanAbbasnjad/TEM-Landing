import { gsap } from 'gsap';

export function createChapterTransitions(intro, approach, services) {
  const introItems = intro.querySelectorAll('.copy > *');
  const approachCopy = approach.querySelector('.copy');
  const approachItems = approachCopy.children;
  const serviceTitle = services.querySelector('#services-title');
  const serviceLink = services.querySelector('.folder-jump');
  const cards = services.querySelectorAll('.service');
  const cardCopy = services.querySelectorAll('.service-copy');
  const wash = services.querySelector('.services-wash');
  const entrance = { hero: 1, approach: 0 };
  const departure = { copy: 1, mark: 1, board: 1, retreat: 0 };
  const defaults = { ease: 'power2.out' };
  let context, approachTimeline, servicesTimeline;

  function prepare() {
    Object.assign(entrance, { hero: 1, approach: 0 });
    Object.assign(departure, { copy: 1, mark: 1, board: 1, retreat: 0 });
    context = gsap.context(() => {
      gsap.set(approachItems, { y: 13, opacity: 0 });
      gsap.set(serviceTitle, { y: 26, opacity: 0 });
      gsap.set(serviceLink, { y: 14, opacity: 0 });
      gsap.set(cards, { y: 30, opacity: 0, scale: .985, transformOrigin: '50% 100%' });
      gsap.set(cardCopy, { y: 9, opacity: .35 });
      gsap.set(wash, { y: 14, opacity: 0 });

      // Times represent fractions of the scroll range for each handoff.
      approachTimeline = gsap.timeline({ paused: true, defaults })
        .to(entrance, { hero: 0, duration: .34, ease: 'power2.inOut' }, .11)
        .to(introItems, { y: -11, duration: .25, stagger: .026 }, .12)
        .to(entrance, { approach: 1, duration: .11 }, .88)
        .to(approachItems, { y: 0, opacity: 1, duration: .086, stagger: .012 }, .87);

      servicesTimeline = gsap.timeline({ paused: true, defaults })
        .to(departure, { copy: 0, duration: .27, ease: 'power1.inOut' }, .19)
        .to(approachCopy, { y: -16, duration: .29, ease: 'power1.inOut' }, .18)
        .to(departure, { mark: 0, duration: .30, ease: 'power1.inOut' }, .23)
        .to(departure, { board: 0, duration: .35, ease: 'power1.inOut' }, .23)
        .to(departure, { retreat: 1, duration: .46, ease: 'power1.inOut' }, .17)
        .to(wash, { y: 0, opacity: 1, duration: .55 }, .11)
        .to(serviceTitle, { y: 0, opacity: 1, duration: .28 }, .26)
        .to(serviceLink, { y: 0, opacity: 1, duration: .25 }, .33)
        .to(cards, { y: 0, opacity: 1, scale: 1, duration: .27, stagger: .065 }, .43)
        .to(cardCopy, { y: 0, opacity: 1, duration: .29, stagger: .065 }, .46);
    });
  }

  return function seek(approachProgress, servicesProgress, reduced) {
    if (reduced) {
      context?.revert();
      context = undefined;
      const inApproach = approachProgress >= .88;
      const showApproach = Number(inApproach && servicesProgress < .50);
      return { hero: Number(!inApproach), copy: showApproach, mark: showApproach, board: showApproach, retreat: 0 };
    }

    if (!context) prepare();
    approachTimeline.time(approachProgress, true);
    servicesTimeline.time(servicesProgress, true);
    return {
      hero: entrance.hero,
      copy: entrance.approach * departure.copy,
      mark: entrance.approach * departure.mark,
      board: entrance.approach * departure.board,
      retreat: departure.retreat
    };
  };
}
