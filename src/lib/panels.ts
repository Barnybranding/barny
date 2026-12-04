// Colours for the filled category panels. Class names are written out in full
// so Tailwind can see them. A category keeps the same colour everywhere: its
// position in the category list picks the panel.
export const PANELS = [
  { panel: "bg-[#4c1d95]", title: "text-white", sub: "text-white/80", pill: "bg-white text-ink" },
  { panel: "bg-[#fdf0e1]", title: "text-[#9a4a00]", sub: "text-ink/65", pill: "bg-white text-ink ring-1 ring-[#f0d7b8]" },
  { panel: "bg-[#f68b1e]", title: "text-ink", sub: "text-ink/80", pill: "bg-white text-ink" },
  { panel: "bg-[#ece4fb]", title: "text-[#4c1d95]", sub: "text-ink/65", pill: "bg-white text-ink ring-1 ring-[#d9cdf3]" },
  { panel: "bg-[#2b2833]", title: "text-white", sub: "text-white/75", pill: "bg-white text-ink" },
  { panel: "bg-[#f4efe3]", title: "text-[#6b4f12]", sub: "text-ink/65", pill: "bg-white text-ink ring-1 ring-[#e6dcc3]" },
] as const;

export const panelFor = (index: number) => PANELS[((index % PANELS.length) + PANELS.length) % PANELS.length];
