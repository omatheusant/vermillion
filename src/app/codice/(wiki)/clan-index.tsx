"use client";

import { useEffect, useRef, useState } from "react";

export function ClanIndex({ clans }: { clans: { id: string; name: string }[] }) {
  const [active, setActive] = useState(clans[0].id);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const articles = clans.map(({ id }) => document.getElementById(id));
    let frame = 0;
    function update() {
      frame = 0;
      const line = Math.max(155, window.innerHeight * 0.32);
      const current = articles.findLast((article) => article && article.getBoundingClientRect().top <= line);
      setActive(current?.id ?? clans[0].id);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [clans]);

  useEffect(() => {
    const menu = list.current;
    const link = menu?.querySelector<HTMLAnchorElement>('[aria-current="location"]');
    if (!menu || !link) return;
    const top = link.offsetTop;
    const bottom = top + link.offsetHeight;
    if (top < menu.scrollTop) menu.scrollTop = top;
    else if (bottom > menu.scrollTop + menu.clientHeight) menu.scrollTop = bottom - menu.clientHeight;
  }, [active]);

  return (
    <nav className="clan-index" aria-label="Clãs">
      <p>{clans.length} clãs</p>
      <ol ref={list}>
        {clans.map(({ id, name }) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={active === id ? "location" : undefined}>{name}</a>
          </li>
        ))}
      </ol>
      <select aria-label="Ir para o clã" value={active} onChange={(event) => {
        window.location.hash = event.target.value;
      }}>
        {clans.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select>
    </nav>
  );
}
