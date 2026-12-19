"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactElement, ReactNode } from "react";

export function CodexCarousel({ label, children, heading, compact = false, resetKey }: {
  label: string;
  children: ReactElement[];
  resetKey?: string;
  heading?: ReactNode;
  compact?: boolean;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const start = useRef<number | null>(null);
  const [visible, setVisible] = useState(4);
  const [index, setIndex] = useState(0);
  const [previousKey, setPreviousKey] = useState(resetKey);
  if (resetKey !== previousKey) {
    setPreviousKey(resetKey);
    setIndex(0);
  }
  const last = Math.max(0, children.length - visible);
  const position = Math.min(index, last);

  // Em coleções extensas mantemos os pontos próximos à posição atual.
  const firstDot = compact ? Math.max(0, Math.min(position - 3, last - 6)) : 0;
  const dotCount = compact ? Math.min(last + 1, 7) : last + 1;

  useEffect(() => {
    const element = viewport.current!;
    const observer = new ResizeObserver(() => {
      const count = Number(getComputedStyle(element).getPropertyValue("--visible"));
      setVisible(count);
      setIndex((current) => Math.min(current, Math.max(0, children.length - count)));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [children.length]);

  function move(step: number) {
    setIndex(Math.max(0, Math.min(last, position + step)));
  }

  return (
    <section aria-label={label} aria-roledescription="carrossel"
      onKeyDown={(event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        viewport.current?.focus({ preventScroll: true });
        move(event.key === "ArrowRight" ? 1 : -1);
      }}
    >
      {heading}
      <div className="npc-reel">
        <button type="button" aria-label={`Anterior em ${label}`} disabled={!position} onClick={() => move(-1)}>
          <ChevronLeft aria-hidden size={20} />
        </button>
        <div className="npc-window" ref={viewport} tabIndex={-1}
          onTouchStart={(e) => {
            start.current = e.touches.length === 1 ? e.touches[0].clientX : null;
          }}
          onTouchMove={(event) => {
            if (start.current === null || !last || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
            const element = event.currentTarget;
            const delta = event.touches[0].clientX - start.current;
            const limit = element.clientWidth / visible;
            const offset = Math.max(position === last ? 0 : -limit, Math.min(position === 0 ? 0 : limit, delta));
            element.style.setProperty("--drag", `${offset}px`);
          }}
          onTouchCancel={(e) => {
            start.current = null;
            e.currentTarget.style.removeProperty("--drag");
          }}
          onTouchEnd={(e) => {
            e.currentTarget.style.removeProperty("--drag");
            if (start.current === null) return;
            const distance = start.current - e.changedTouches[0].clientX;
            start.current = null;
            if (Math.abs(distance) > 38) move(Math.sign(distance));
          }}
        >
          <ul style={{ transform: `translateX(calc(var(--drag, 0px) - ${position} * 100% / var(--visible)))` }}>
            {children.map((card, i) => (
              <li key={card.key} inert={i < position || i >= position + visible}>
                {card}
              </li>
            ))}
          </ul>
        </div>
        <button type="button" aria-label={`Próximo em ${label}`} disabled={position === last} onClick={() => move(1)}>
          <ChevronRight aria-hidden size={20} />
        </button>
      </div>
      {last > 0 && (
        <div className="npc-dots">
          {dotCount <= last && <span aria-hidden>{position + 1} / {last + 1}</span>}
          {Array.from({ length: dotCount }, (_, i) => firstDot + i).map((i) => (
            <button key={i} type="button" aria-label={`${label}, posição ${i + 1} de ${last + 1}`}
              aria-current={position === i ? "true" : undefined} onClick={() => setIndex(i)} />
          ))}
        </div>
      )}
      <span className="sr-only" aria-live="polite">
        {label}, {position + 1} a {Math.min(position + visible, children.length)} de {children.length}
      </span>
    </section>
  );
}
