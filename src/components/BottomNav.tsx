"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarIcon, FlagIcon, HomeIcon, SlidersIcon, UsersIcon } from "./Icons";

export function BottomNav({ showBoard }: { showBoard: boolean }) {
  const path = usePathname();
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
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex max-w-md justify-around pt-2 pb-1">
        {items.map(({ href, label, Icon }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 min-w-15 flex-col items-center gap-0.5 text-[11px] ${active ? "font-bold text-blue" : "font-semibold text-muted"}`}
              >
                <Icon />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
