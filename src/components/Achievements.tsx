import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

// Every image placed in src/media/certificates is picked up automatically, in filename order.
const files = import.meta.glob<string>(
  '../media/certificates/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP,AVIF}',
  { eager: true, query: '?url', import: 'default' },
);

// "01-deep_learning.jpg" -> "deep learning"
const toTitle = (path: string) => {
  const name = path.split('/').pop()!.replace(/\.[^.]+$/, '');
  return name.replace(/^\d+[-_. ]+/, '').replace(/[-_]+/g, ' ').trim() || 'Certificate';
};

const certificates = Object.entries(files)
  .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
  .map(([path, src]) => ({ src, title: toTitle(path) }));

export const hasCertificates = certificates.length > 0;

const SLIDE_MS = 4000;
const arrowClass =
  'absolute top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors';

export default function Achievements() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [enlarged, setEnlarged] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const touchX = useRef<number | null>(null);

  const count = certificates.length;
  const go = (step: number) => setIndex(i => (i + step + count) % count);

  useEffect(() => {
    if (count < 2 || paused || enlarged) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Restarts on every slide change, so a manual click gets its full time on screen.
    const timer = setTimeout(() => setIndex((index + 1) % count), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [index, count, paused, enlarged]);

  if (!hasCertificates) return null;

  const current = certificates[index];

  const open = () => {
    dialogRef.current?.showModal();
    setEnlarged(true);
  };
  const close = () => dialogRef.current?.close();

  const arrows = count > 1 && (
    <>
      <button type="button" onClick={() => go(-1)} aria-label="Previous certificate" className={`${arrowClass} left-3`}>
        <ChevronLeft className="h-6 w-6" />
      </button>
      <button type="button" onClick={() => go(1)} aria-label="Next certificate" className={`${arrowClass} right-3`}>
        <ChevronRight className="h-6 w-6" />
      </button>
    </>
  );

  return (
    <section id="achievements" className="py-20 bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="lg:text-center mb-12">
          <h2 className="text-base text-blue-600 dark:text-blue-400 font-semibold tracking-wide uppercase">Achievements</h2>
          <p className="mt-2 text-3xl leading-8 font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-4xl">
            Certificates
          </p>
        </div>

        <div
          className="max-w-2xl mx-auto"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          <div
            className="relative aspect-[4/3] rounded-lg overflow-hidden shadow-lg bg-white dark:bg-gray-800"
            onTouchStart={e => { touchX.current = e.touches[0].clientX; }}
            onTouchEnd={e => {
              if (touchX.current === null || count < 2) return;
              const dx = e.changedTouches[0].clientX - touchX.current;
              touchX.current = null;
              if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
            }}
          >
            {certificates.map((c, i) => (
              <button
                key={c.src}
                type="button"
                onClick={open}
                aria-label={`Enlarge certificate: ${c.title}`}
                className={`absolute inset-0 cursor-zoom-in transition-opacity duration-500 ${i === index ? 'opacity-100' : 'opacity-0 invisible'}`}
              >
                <img src={c.src} alt={c.title} loading="lazy" className="w-full h-full object-contain" />
              </button>
            ))}
            {arrows}
          </div>

          <p className="mt-4 text-center font-medium text-gray-700 dark:text-gray-300">{current.title}</p>

          {count > 1 && (
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {certificates.map((c, i) => (
                <button
                  key={c.src}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Show certificate ${i + 1}: ${c.title}`}
                  aria-current={i === index}
                  className={`h-2.5 w-2.5 rounded-full transition-colors ${i === index ? 'bg-blue-600 dark:bg-blue-400' : 'bg-gray-300 dark:bg-gray-600 hover:bg-gray-400'}`}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Larger view. Esc, the X button, or a click outside the image closes it. */}
      <dialog
        ref={dialogRef}
        aria-label={current.title}
        onClose={() => setEnlarged(false)}
        onClick={e => { if (e.target === e.currentTarget) close(); }}
        onKeyDown={e => {
          if (count < 2) return;
          if (e.key === 'ArrowLeft') go(-1);
          if (e.key === 'ArrowRight') go(1);
        }}
        className="m-auto p-0 max-w-none max-h-none overflow-visible bg-transparent backdrop:bg-black/70"
      >
        <div className="relative">
          <img
            src={current.src}
            alt={current.title}
            className="block w-[min(85vw,1000px)] h-[min(80vh,calc(85vw*0.75))] object-contain rounded-lg bg-white dark:bg-gray-800 shadow-2xl"
          />
          {arrows}
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="absolute top-3 right-3 p-2 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </dialog>
    </section>
  );
}
