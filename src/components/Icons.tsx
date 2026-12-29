type P = { size?: number; className?: string };
const base = (size: number) => ({
  width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true,
});
export const HomeIcon = ({ size = 22, className }: P) => (
  <svg {...base(size)} className={className}><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" /></svg>
);
export const CalendarIcon = ({ size = 22, className }: P) => (
  <svg {...base(size)} className={className}><rect x="3" y="4.5" width="18" height="16.5" rx="2" /><path d="M3 9.5h18M8 2.5v4M16 2.5v4" /></svg>
);
export const FlagIcon = ({ size = 22, className }: P) => (
  <svg {...base(size)} className={className}><path d="M5 21V4h11l-2 4 2 4H5" /></svg>
);
export const UsersIcon = ({ size = 22, className }: P) => (
  <svg {...base(size)} className={className}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.6 3.3-5.5 6.5-5.5s5.7 1.9 6.5 5.5M16 4.8a3.3 3.3 0 0 1 0 6.4M18 14.8c1.9.7 3.1 2.4 3.6 5.2" /></svg>
);
export const SlidersIcon = ({ size = 22, className }: P) => (
  <svg {...base(size)} className={className}><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" /></svg>
);
export const AlertIcon = ({ size = 22, className }: P) => (
  <svg {...base(size)} className={className}><circle cx="12" cy="12" r="9.5" /><path d="M12 7v6M12 16.5v.5" /></svg>
);
export const CheckIcon = ({ size = 16, className }: P) => (
  <svg {...base(size)} strokeWidth={3} className={className}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
);
export const ChevronLeft = ({ size = 20, className }: P) => (
  <svg {...base(size)} className={className}><path d="M15 5l-7 7 7 7" /></svg>
);
export const ChevronRight = ({ size = 20, className }: P) => (
  <svg {...base(size)} className={className}><path d="M9 5l7 7-7 7" /></svg>
);
export const PlusIcon = ({ size = 18, className }: P) => (
  <svg {...base(size)} strokeWidth={2.4} className={className}><path d="M12 5v14M5 12h14" /></svg>
);
export const BellIcon = ({ size = 22, className }: P) => (
  <svg {...base(size)} className={className}><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10.3 20a2 2 0 0 0 3.4 0" /></svg>
);
