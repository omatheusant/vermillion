"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Film,
  Hourglass,
  ScrollText,
  Users,
  UserPlus,
  Ghost,
  History,
  SlidersHorizontal,
  LibraryBig,
  Castle,
  Drama,
  Bot,
  Flag,
  MapPin,
  Newspaper,
  Mail,
} from "lucide-react";
const groups = [
  {
    title: "Central do Conselho",
    items: [
      { href: "/app/conselho", label: "Visão Geral", icon: LayoutDashboard },
      { href: "/app/conselho/comunicacoes", label: "Comunicações", icon: Mail },
      { href: "/app/conselho/sussurros", label: "Sussurros de Londres", icon: Newspaper },
    ],
  },
  {
    title: "Gestão da crônica",
    items: [
      { href: "/app/conselho/fila", label: "Fila de Avaliação", icon: Hourglass },
      { href: "/app/conselho/personagens", label: "Personagens", icon: ScrollText },
      { href: "/app/conselho/jogadores", label: "Jogadores", icon: Users },
      { href: "/app/conselho/lista-de-espera", label: "Lista de Espera", icon: UserPlus },
    ],
  },
  {
    title: "Universo e narrativa",
    items: [
      { href: "/app/conselho/clas", label: "Clãs", icon: Castle },
      { href: "/app/conselho/acervo", label: "O Acervo", icon: LibraryBig },
      { href: "/app/conselho/narracoes", label: "Narrações", icon: Drama },
      { href: "/app/conselho/npcs", label: "NPCs", icon: Ghost },
      { href: "/app/conselho/locais", label: "Locais", icon: MapPin },
    ],
  },
  {
    title: "Administração",
    items: [
      { href: "/app/conselho/darkgram", label: "Darkgram", icon: Flag },
      { href: "/app/conselho/bots", label: "Bots", icon: Bot },
      { href: "/app/conselho/atividade", label: "Atividade", icon: History },
      { href: "/app/conselho/introducao", label: "Introdução", icon: Film },
      { href: "/app/conselho/configuracao", label: "Configuração", icon: SlidersHorizontal },
    ],
  },
] as const;

export function ConselhoSidebar({ pendingCount, admin }: { pendingCount: number; admin: boolean }) {
  const pathname = usePathname();
  const navigation = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const nav = navigation.current;
    const current = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !current) return;
    // Mover somente a navegação, sem deslocar a página ao trocar de aba.
    const box = nav.getBoundingClientRect();
    const link = current.getBoundingClientRect();
    if (link.left < box.left || link.right > box.right) nav.scrollLeft += link.left - box.left - 8;
    if (link.top < box.top || link.bottom > box.bottom) nav.scrollTop += link.top - box.top - 8;
  }, [pathname]);
  return (
    <nav className="council-nav silver-frame vt-persist-council" aria-label="Navegação do Conselho">
      <div className="council-seal">
        Conselho
        <small>Painel dos narradores</small>
      </div>
      <div ref={navigation} className="council-groups">
        {groups.map(({ title, items }) => (
          <div key={title} role="group" aria-label={title}>
            <p aria-hidden="true">{title}</p>
            {items.map(({ href, label, icon: Icon }) => {
              if (!admin && (href === "/app/conselho/sussurros" || href === "/app/conselho/introducao")) return null;
              const active = pathname === href || (href !== "/app/conselho" && pathname.startsWith(href + "/"));
              return (
                <Link key={href} href={href} aria-current={active ? "page" : undefined}>
                  <Icon size={16} aria-hidden="true" />
                  {label}
                  {href === "/app/conselho/fila" && pendingCount > 0 && <span>{pendingCount}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </div>
    </nav>
  );
}
