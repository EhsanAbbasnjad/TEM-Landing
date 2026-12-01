import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import CircularCarousel from './components/CircularCarousel.jsx';

const commons = 'https://commons.wikimedia.org/wiki/File:';
const licenses = {
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
  'CC BY 3.0': 'https://creativecommons.org/licenses/by/3.0/',
  'CC0 1.0': 'https://creativecommons.org/publicdomain/zero/1.0/'
};

const techPhotos = [
  {
    file: 'nvidia', title: 'NVIDIA', subtitle: 'GeForce RTX 4090',
    alt: 'کارت گرافیک انویدیا در بسته‌بندی',
    source: 'NVIDIA_RTX_4090_Founders_Edition_-_Verpackung_(ZMASLO)_(cropped).png',
    author: 'ZMASLO', license: 'CC BY 3.0'
  },
  {
    file: 'samsung', title: 'Samsung', subtitle: 'Galaxy S22 Ultra',
    alt: 'گوشی سامسونگ گلکسی S22 اولترا',
    source: 'SAMSUNG_Galaxy_S22_Ultra_BLACK_(2).jpg',
    author: 'Dinkun Chen', license: 'CC BY-SA 4.0'
  },
  {
    file: 'sony', title: 'Sony', subtitle: 'PlayStation 5',
    alt: 'کنسول سفید پلی‌استیشن ۵',
    source: 'Playstation_5.jpg',
    author: 'Ryan Bennett', license: 'CC BY-SA 4.0'
  },
  {
    file: 'google', title: 'Google', subtitle: 'Pixel 8 Pro',
    alt: 'گوشی گوگل پیکسل ۸ پرو',
    source: 'Google_Pixel_8_Pro.jpg',
    author: 'Simon Waldherr', license: 'CC BY-SA 4.0'
  },
  {
    file: 'microsoft', title: 'Microsoft', subtitle: 'Surface Laptop 7',
    alt: 'لپ‌تاپ سرفیس در حال روشن شدن',
    source: 'Microsoft_Surface_Laptop_7.jpg',
    author: 'StrangeApparition2011', license: 'CC0 1.0'
  },
  {
    file: 'apple', title: 'Apple', subtitle: 'MacBook Pro M2 Max',
    alt: 'مک‌بوک پرو با صفحه و صفحه‌کلید روشن',
    source: 'Apple_MacBook_Pro_16"_M2_Max_illuminated.jpg',
    author: 'Simon Waldherr', license: 'CC BY-SA 4.0'
  }
].map(photo => ({ ...photo, src: `${import.meta.env.BASE_URL}art/brands/${photo.file}.webp` }));

function TechGallery({ motionToggle }) {
  const controls = useRef(null);
  const [focused, setFocused] = useState(false);
  const [paused, setPaused] = useState(() => motionToggle.getAttribute('aria-pressed') === 'true');

  useEffect(() => {
    const syncPause = () => setPaused(motionToggle.getAttribute('aria-pressed') === 'true');
    motionToggle.addEventListener('click', syncPause);
    syncPause();
    return () => motionToggle.removeEventListener('click', syncPause);
  }, [motionToggle]);

  return (
    <>
      <div
        className="tech-gallery-shell"
        onFocus={() => setFocused(true)}
        onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
        }}
      >
        <div className="tech-gallery-stage" dir="ltr">
          <CircularCarousel
            items={techPhotos}
            ariaLabel="تصاویر محصولات فناوری"
            controlsRef={controls}
            preset="cylinder"
            intro="rise"
            cardWidth={270}
            aspectRatio={0.92}
            gap={84}
            tilt={-8}
            speed={14}
            autoplay={paused || focused ? 'off' : 'drift'}
            parallax={0.2}
            stretch={0.35}
            depthFade={0.52}
            captions
          />
        </div>
        <div className="tech-gallery-controls" role="group" aria-label="کنترل تصاویر" dir="ltr">
          <button type="button" aria-label="تصویر قبلی" onClick={() => controls.current.previous()}>‹</button>
          <button type="button" aria-label="تصویر بعدی" onClick={() => controls.current.next()}>›</button>
        </div>
      </div>
      <details className="tech-gallery-credits">
        <summary>منابع تصاویر</summary>
        <p>تصاویر از Wikimedia Commons برای اندازهٔ گالری برش خورده‌اند.</p>
        <ul>
          {techPhotos.map(photo => (
            <li key={photo.file} dir="ltr">
              <a href={commons + encodeURIComponent(photo.source)}>{photo.title} / {photo.author}</a>
              {' · '}
              <a href={licenses[photo.license]}>{photo.license}</a>
            </li>
          ))}
        </ul>
      </details>
    </>
  );
}

export function mountTechGallery(container, motionToggle) {
  createRoot(container).render(<TechGallery motionToggle={motionToggle} />);
}
