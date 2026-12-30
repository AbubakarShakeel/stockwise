import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatCurrency, getStockStatus } from '../../utils/formatters';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

const FALLBACK_SLIDES = [
  {
    id: 'PROD-101',
    name: 'ProBook Ultra 15 Laptop',
    category: 'Laptops & Computing',
    price: 1299,
    stock: 1,
    minStockThreshold: 4,
    image:
      'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1400&q=85',
    headline: 'Workstation Power, Zero Compromise',
    subtext: '15.6" Retina IPS display, 16GB unified memory, and 512GB NVMe SSD.',
  },
  {
    id: 'PROD-102',
    name: 'StudioPulse ANC Wireless Headphones',
    category: 'Audio & Headphones',
    price: 249,
    stock: 18,
    minStockThreshold: 5,
    image:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1400&q=85',
    headline: 'Pure Acoustic Focus Everywhere',
    subtext: 'Adaptive active noise cancellation with 45-hour wireless battery life.',
  },
  {
    id: 'PROD-110',
    name: 'UltraWide 34" Curved Productivity Monitor',
    category: 'Monitors & Displays',
    price: 649,
    stock: 7,
    minStockThreshold: 3,
    image:
      'https://images.unsplash.com/photo-1547119957-637f8679db1e?auto=format&fit=crop&w=1400&q=85',
    headline: 'Expansive WQHD Curved Workspace',
    subtext: 'Built-in 90W USB-C hub and Picture-by-Picture multitasking.',
  },
  {
    id: 'PROD-104',
    name: 'TactilePro 75% Mechanical Keyboard',
    category: 'Peripherals',
    price: 139,
    stock: 24,
    minStockThreshold: 6,
    image:
      'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=1400&q=85',
    headline: 'CNC Aluminum Precision Typing',
    subtext: 'Hot-swappable gasket-mount switches with tri-mode wireless connectivity.',
  },
  {
    id: 'PROD-103',
    name: 'VisionView 27" 4K IPS Monitor',
    category: 'Monitors & Displays',
    price: 479,
    stock: 3,
    minStockThreshold: 5,
    image:
      'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=1400&q=85',
    headline: 'Factory-Calibrated 4K Clarity',
    subtext: '99% sRGB accuracy and single-cable 65W USB-C power delivery.',
  },
];

export function HeroCarousel({ products = [] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const slides = FALLBACK_SLIDES.map((slide) => {
    const live = products.find((p) => p.id === slide.id);
    if (!live) return slide;
    return {
      ...slide,
      name: live.name,
      category: live.category,
      price: live.price,
      stock: live.stock,
      minStockThreshold: live.minStockThreshold,
      image: live.image || slide.image,
    };
  });

  useEffect(() => {
    if (paused) return undefined;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [paused, slides.length]);

  const goPrev = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const goNext = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveIndex((prev) => (prev + 1) % slides.length);
  };

  const current = slides[activeIndex];
  const stockInfo = getStockStatus(current.stock, current.minStockThreshold);

  return (
    <section className="border-b border-slate-200 bg-white py-6 sm:py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
          className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 shadow-lg"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {/* Clickable Slide Link */}
          <Link to={`/product/${current.id}`} className="block">
            <div className="relative h-[340px] sm:h-[420px] lg:h-[460px] w-full overflow-hidden">
              <img
                key={current.id}
                src={current.image}
                alt={current.name}
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              {/* Dark legibility overlay */}
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/65 to-slate-900/20" />

              {/* Slide Content */}
              <div className="absolute inset-0 flex items-center">
                <div className="max-w-xl px-6 sm:px-12 lg:px-14">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="teal">{current.category}</Badge>
                    <Badge variant={stockInfo.variant}>
                      {current.stock > 0 ? `${current.stock} in stock` : 'Out of Stock'}
                    </Badge>
                  </div>

                  <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-teal-300">
                    {current.headline}
                  </p>
                  <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
                    {current.name}
                  </h1>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-200 sm:text-base">
                    {current.subtext}
                  </p>

                  <div className="mt-6 flex flex-wrap items-center gap-4">
                    <span className="text-2xl font-extrabold text-teal-400">
                      {formatCurrency(current.price)}
                    </span>
                    <Button size="lg" className="pointer-events-none">
                      View Product
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </Link>

          {/* Prev / Next Arrows */}
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-slate-900/70 p-2 text-white backdrop-blur transition hover:bg-slate-900 focus:outline-none"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-slate-900/70 p-2 text-white backdrop-blur transition hover:bg-slate-900 focus:outline-none"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          {/* Slide Dots */}
          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-slate-950/60 px-3 py-1.5 backdrop-blur">
            {slides.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setActiveIndex(idx);
                }}
                aria-label={`Go to ${slide.name}`}
                className={`h-2 rounded-full transition-all ${
                  idx === activeIndex ? 'w-6 bg-teal-400' : 'w-2 bg-slate-400/70 hover:bg-white'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
