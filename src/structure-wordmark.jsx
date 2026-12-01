import React from 'react';
import { createRoot } from 'react-dom/client';
import TechText from './components/TechText.jsx';
import SpecularButton from './components/SpecularButton.jsx';

export function mountWordmark(element) {
  createRoot(element).render(
    <TechText
      text="TEM"
      fontFamily='"Manrope Variable", sans-serif'
      fontWeight={750}
      fontSize={240}
      reveal="letter"
      dashLength={4}
      dashGap={2}
      specks={15}
      intro="none"
      clickKick
      reach={75}
      color="#a9dcff"
      accentColor="#52caff"
    />
  );

  const control = document.querySelector('#services-link-control');
  const fallback = control.previousElementSibling;
  createRoot(control).render(
    <SpecularButton
      as="a"
      href={fallback.hash}
      size="md"
      radius={26}
      tint="#72bfff"
      tintOpacity={0.14}
      textColor="#edf7ff"
      lineColor="#a2e3ff"
      baseColor="#487ba3"
      followMouse
    >
      دیدن حوزه‌های توسعه <span aria-hidden="true">↓</span>
    </SpecularButton>
  );
}
