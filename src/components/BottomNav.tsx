"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CalendarIcon, FlagIcon, HomeIcon, SlidersIcon, UsersIcon } from "./Icons";

export function BottomNav({ showBoard }: { showBoard: boolean }) {
  const path = usePathname();
  // La pestaña se marca en cuanto se toca, sin esperar a que cargue la pantalla
  // (se olvida sola en cuanto cambia la pantalla)
  const [tapped, setTapped] = useState<{ href: string; from: string } | null>(null);
  const current = tapped && tapped.from === path ? tapped.href : path;

  const items = [
    { href: "/", label: "Hoy", Icon: HomeIcon },
    { href: "/calendario", label: "Calendario", Icon: CalendarIcon },
    { href: "/eventos", label: "Eventos", Icon: FlagIcon },
    { href: "/familia", label: "Familia", Icon: UsersIcon },
    ...(showBoard ? [{ href: "/junta", label: "Junta", Icon: SlidersIcon }] : []),
  ];
  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto flex max-w-md justify-around pt-1.5 pb-1">
        {items.map(({ href, label, Icon }) => {
          const active = href === "/" ? current === "/" : current.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                prefetch
                onClick={() => setTapped({ href, from: path })}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-12 min-w-15 flex-col items-center gap-0.5 rounded-xl px-1.5 pt-1 text-[11px] transition-[color,transform] duration-150 active:scale-90 ${active ? "font-bold text-blue" : "font-semibold text-muted"}`}
              >
                <span className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-150 ${active ? "bg-blue-light" : ""}`}>
                  <Icon />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
