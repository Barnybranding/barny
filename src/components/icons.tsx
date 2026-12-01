type IconProps = { className?: string };

const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  viewBox: "0 0 24 24",
  "aria-hidden": true,
};

export const SearchIcon = ({ className = "size-5" }: IconProps) => (
  <svg {...base} className={className}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
);
export const CartIcon = ({ className = "size-5" }: IconProps) => (
  <svg {...base} className={className}><path d="M3 4h2l2.2 11.2a1 1 0 0 0 1 .8h9.6a1 1 0 0 0 1-.8L20 8H6.2" /><circle cx="9.5" cy="20" r="1" /><circle cx="17" cy="20" r="1" /></svg>
);
export const UserIcon = ({ className = "size-5" }: IconProps) => (
  <svg {...base} className={className}><circle cx="12" cy="8" r="4" /><path d="M4 21c1.2-4.2 4.2-6 8-6s6.8 1.8 8 6" /></svg>
);
export const HomeIcon = ({ className = "size-5" }: IconProps) => (
  <svg {...base} className={className}><path d="m3 11 9-7 9 7" /><path d="M5 10v10h14V10" /></svg>
);
export const GridIcon = ({ className = "size-5" }: IconProps) => (
  <svg {...base} className={className}><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></svg>
);
export const PhoneIcon = ({ className = "size-5" }: IconProps) => (
  <svg {...base} className={className}><path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg>
);
export const MailIcon = ({ className = "size-5" }: IconProps) => (
  <svg {...base} className={className}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
);
export const ChatIcon = ({ className = "size-5" }: IconProps) => (
  <svg {...base} className={className}><path d="M4 5h16v11H9l-5 4z" /></svg>
);
export const CheckIcon = ({ className = "size-5" }: IconProps) => (
  <svg {...base} className={className}><path d="m5 12 5 5 9-10" /></svg>
);
export const ClockIcon = ({ className = "size-5" }: IconProps) => (
  <svg {...base} className={className}><circle cx="12" cy="12" r="8" /><path d="M12 8v4l3 2" /></svg>
);
export const BoxIcon = ({ className = "size-5" }: IconProps) => (
  <svg {...base} className={className}><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z" /><path d="m3 7.5 9 4.5 9-4.5M12 12v9" /></svg>
);
export const ArrowRightIcon = ({ className = "size-4" }: IconProps) => (
  <svg {...base} className={className}><path d="M5 12h14m-5-5 5 5-5 5" /></svg>
);
export const TrashIcon = ({ className = "size-4" }: IconProps) => (
  <svg {...base} className={className}><path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13" /></svg>
);
