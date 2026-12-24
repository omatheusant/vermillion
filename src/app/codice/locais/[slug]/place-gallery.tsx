"use client";

import { managed } from "@/lib/codex-images";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { OrnateFrame } from "@/components/vermillion/ornate-frame";

export function PlaceGallery({ photos, name }: { photos: string[]; name: string }) {
  const [selected, setSelected] = useState(0);
  const rail = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  useEffect(() => {
    const element = rail.current;
    if (!element || photos.length <= 4) return;
    const update = () => {
      const start = element.scrollLeft < 1;
      const end = element.scrollLeft + element.clientWidth >= element.scrollWidth - 1;
      setEdges((edges) => edges.start === start && edges.end === end ? edges : { start, end });
    };
    const observer = new ResizeObserver(update);
    observer.observe(element);
    element.addEventListener("scroll", update);
    return () => {
      observer.disconnect();
      element.removeEventListener("scroll", update);
    };
  }, [photos.length]);

  function slide(direction: number) {
    const element = rail.current;
    if (!element) return;
    const [first, second] = element.children;
    const step = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    element.scrollBy({ left: step * direction });
  }

  return (
    <div className="place-gallery">
      <div className="public-frame">
        <div className="public-portrait">
          {photos.length ? (
            <a href={photos[selected]} target="_blank" rel="noreferrer"
              aria-label={`Abrir fotografia ${selected + 1} de ${name} em nova aba`}>
              {photos.map((src, index) => (
                <Image key={src} src={src} unoptimized={managed(src)} alt={index === selected ? name : ""} fill quality={85}
                  sizes="(max-width: 1050px) 100vw, 45vw"
                  loading={index === 0 ? "eager" : "lazy"} data-active={index === selected} />
              ))}
            </a>
          ) : (
            <span aria-hidden>{name.charAt(0)}</span>
          )}
          <div className="portrait-light" aria-hidden />
          <OrnateFrame size="md" className="public-corners" />
        </div>
        <span className="frame-spark" aria-hidden />
        <span className="frame-spark" aria-hidden />
      </div>
      {photos.length > 1 && (
        <div className="place-thumbnails" role="group" aria-label="Fotografias do local">
          {photos.length > 4 && (
            <button type="button" aria-label="Miniaturas anteriores" disabled={edges.start} onClick={() => slide(-1)}>
              <ChevronLeft size={18} aria-hidden />
            </button>
          )}
          <div ref={rail} className="place-rail">
            {photos.map((src, index) => (
              <button type="button" key={src} aria-pressed={index === selected}
                aria-label={`Mostrar fotografia ${index + 1} de ${photos.length}`}
                onClick={() => setSelected(index)}>
                <Image src={src} unoptimized={managed(src)} alt="" fill quality={85} sizes="160px" />
              </button>
            ))}
          </div>
          {photos.length > 4 && (
            <button type="button" aria-label="Próximas miniaturas" disabled={edges.end} onClick={() => slide(1)}>
              <ChevronRight size={18} aria-hidden />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
