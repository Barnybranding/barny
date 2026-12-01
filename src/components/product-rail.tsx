"use client";
import { useRef } from "react";

// Horizontal, swipeable row. Touch devices swipe natively; arrows appear on
// larger screens. Children are the <li> items.
export function ProductRail({ label, children }: { label: string; children: React.ReactNode }) {
  const track = useRef<HTMLUListElement>(null);
  const scrollBy = (dir: 1 | -1) => {
    const el = track.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" });
  };
  return (
    <div className="group/rail relative">
      <ul
        ref={track}
        aria-label={label}
        tabIndex={0}
        className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-4 pb-2 sm:-mx-6 sm:gap-4 sm:px-6 lg:mx-0 lg:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </ul>
      <button
        type="button"
        onClick={() => scrollBy(-1)}
        aria-label={`Scroll ${label} left`}
        className="absolute -left-4 top-[38%] hidden size-10 place-items-center rounded-full bg-surface text-lg shadow-[var(--shadow-card)] hover:bg-brand-soft lg:grid"
      >
        ‹
      </button>
      <button
        type="button"
        onClick={() => scrollBy(1)}
        aria-label={`Scroll ${label} right`}
        className="absolute -right-4 top-[38%] hidden size-10 place-items-center rounded-full bg-surface text-lg shadow-[var(--shadow-card)] hover:bg-brand-soft lg:grid"
      >
        ›
      </button>
    </div>
  );
}
