import React, { useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Folder from './components/Folder.jsx';

const temItems = [
  {
    title: 'شناخت مسئله',
    description: 'کاربران، نیازها و اولویت‌ها',
    detail: 'مسیرهای پرتکرار کاربران و موانع کار روزمره را بررسی می‌کنیم. نتیجه، فهرستی از نیازها به ترتیب اولویت برای نسخهٔ اول است.'
  },
  {
    title: 'طراحی محصول',
    description: 'از جریان کار تا نمونهٔ تعاملی',
    detail: 'جریان‌های اصلی را به نمونهٔ قابل آزمایش تبدیل می‌کنیم تا تیم بتواند پیش از توسعه، رابط و مسیر انجام کار را بررسی کند.'
  },
  {
    title: 'توسعه و اتصال',
    description: 'ساخت برنامه و یکپارچه‌سازی',
    detail: 'برنامهٔ وب و ابزارهای موردنیاز تیم را می‌سازیم و از طریق API به سامانه‌هایی متصل می‌کنیم که تیم از قبل استفاده می‌کند.'
  }
];

function TemFolder() {
  const desk = useRef(null);
  const [size, setSize] = useState(1.3);
  const [selected, setSelected] = useState(null);

  useLayoutEffect(() => {
    const element = desk.current;
    const resize = () => setSize(Math.min(1.3, (element.clientWidth - 24) / 385));
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="tem-folder-layout">
      <p className="tem-folder-guide">پوشه را باز کنید و روی یکی از برگه‌ها بزنید تا آن مرحله از کار تِم را مرور کنید.</p>
      <div className="tem-folder-desk" ref={desk} dir="ltr">
        <Folder
          label="TEM"
          ariaLabel="پوشهٔ تِم"
          items={temItems}
          onItemClick={setSelected}
          mode="flap"
          variant="solid"
          layout="spread"
          color="#3d8bff"
          paperColor="#ffffff"
          tabPosition="right"
          openOn="click"
          size={size}
          tilt={0.5}
          bounce={0.4}
          peek
          intro
          draggable
          zoomOnClick
          theme="dark"
        />
      </div>
      <div className="tem-folder-readout" aria-live="polite" aria-atomic="true">
        {selected && (
          <>
            <h3>{selected.title}</h3>
            <p>{selected.detail}</p>
          </>
        )}
      </div>
    </div>
  );
}

export function mountTemFolder(container) {
  createRoot(container).render(<TemFolder />);
}
