"use client";

import { useEffect, useRef, useState } from "react";

export function ClanIndex({ entries, clanCount }: { clanCount: number; entries: { id: string; name: string }[] }) {
  const [active, setActive] = useState(entries[0].id);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const articles = entries.map(({ id }) => document.getElementById(id));
    let frame = 0;
    function update() {
      frame = 0;
      const line = Math.max(155, window.innerHeight * 0.32);
      const current = articles.findLast((article) => article && article.getBoundingClientRect().top <= line);
      setActive(current?.id ?? entries[0].id);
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
  }, [entries]);

  useEffect(() => {
    const menu = list.current;
    const link = menu?.querySelector<HTMLAnchorElement>('[aria-current="location"]');
    if (!menu || !link) return;
    const top = link.offsetTop;
    const bottom = top + link.offsetHeight;
    if (top < menu.scrollTop) menu.scrollTop = top;
    else if (bottom > menu.scrollTop + menu.clientHeight) menu.scrollTop = bottom - menu.clientHeight;
  }, [active]);

  const options = entries.map(({ id, name }) => <option key={id} value={id}>{name}</option>);
  const group = "Sem linhagem de clã";

  return (
    <nav className="clan-index" aria-label="Clãs">
      <p>{clanCount} clãs</p>
      <ol ref={list}>
        {entries.map(({ id, name }, index) => (
          <li key={id}>
            {index === clanCount && <div className="mb-1 mt-3 border-t border-white/20 pt-3 pl-2 text-xs uppercase tracking-wide text-[#c0c0c0]">{group}</div>}
            <a href={`#${id}`} aria-current={active === id ? "location" : undefined}>{name}</a>
          </li>
        ))}
      </ol>
      <select aria-label="Ir para o clã ou linhagem" className="max-w-[65%]" value={active} onChange={(event) => {
        window.location.hash = event.target.value;
      }}>
        {options.slice(0, clanCount)}
        <optgroup label={group.toUpperCase()}>{options.slice(clanCount)}</optgroup>
      </select>
    </nav>
  );
}
