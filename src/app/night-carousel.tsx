"use client";

import { Children, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function NightMotion() {
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) entry.target.toggleAttribute("data-rest", !entry.isIntersecting);
    });
    document.querySelectorAll(".night > section, .night .factions article").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  return null;
}

export function NightCarousel({
  children,
  labels,
  initial,
}: {
  children: ReactNode;
  labels: string[];
  initial: number;
}) {
  const cards = Children.toArray(children);
  const count = cards.length;
  const [center, setCenter] = useState(Math.min(initial, count - 1));
  const [radius, setRadius] = useState(initial);
  const start = useRef([0, 0]);
  const swiped = useRef(false);
  const index = (i: number) => ((i % count) + count) % count;
  useEffect(() => {
    const resize = () => setRadius(innerWidth < 740 ? 0 : innerWidth < 1100 ? 1 : initial);
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [initial]);

  function go(delta: number) {
    setCenter((value) => value + delta);
  }

  // Keep one extra slide on each side so the loop never snaps at the seam.
  const buffer = initial + Math.floor(count / 2);
  return (
    <div
      className="night-carousel"
      role="region"
      aria-roledescription="carrossel"
      aria-label={initial === 2 ? "Clãs" : "Apresentação"}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          go(e.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      <button className="prev" type="button" aria-label="Anterior" onClick={() => go(-1)}>
        <ChevronLeft />
      </button>
      <div
        className="slides"
        onTouchStart={(e) => {
          start.current = [e.touches[0].clientX, e.touches[0].clientY];
          swiped.current = false;
        }}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - start.current[0];
          if (Math.abs(dx) > Math.max(38, Math.abs(e.changedTouches[0].clientY - start.current[1]))) {
            swiped.current = true;
            go(dx < 0 ? 1 : -1);
          }
        }}
        onClickCapture={(e) => {
          if (swiped.current && e.detail) e.preventDefault();
          swiped.current = false;
        }}
        onPointerDown={() => {
          swiped.current = false;
        }}
      >
        {Array.from({ length: buffer * 2 + 1 }, (_, i) => {
          const offset = i - buffer;
          return (
            <div
              key={center + offset}
              className="slide"
              inert={Math.abs(offset) > radius}
              data-center={offset === 0 || undefined}
              style={{ transform: "translateX(" + offset * 100 + "%)" }}
            >
              {cards[index(center + offset)]}
            </div>
          );
        })}
      </div>
      <button className="next" type="button" aria-label="Próximo" onClick={() => go(1)}>
        <ChevronRight />
      </button>
      <div className="gems">
        {labels.map((label, i) => (
          <button
            key={label}
            type="button"
            aria-label={label}
            aria-pressed={index(center) === i}
            onClick={() => {
              const delta = index(i - center);
              go(delta > count / 2 ? delta - count : delta);
            }}
          />
        ))}
      </div>
      <span className="sr-only" aria-live="polite">
        {labels[index(center)]}
      </span>
    </div>
  );
}
