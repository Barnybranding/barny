import { Breadcrumbs } from "./breadcrumbs";

export type LegalSection = { heading: string; body: React.ReactNode };

// Shared layout for the policy pages: readable column, numbered sections.
export function LegalPage({ title, path, updated, intro, sections }: { title: string; path: string; updated: string; intro: React.ReactNode; sections: LegalSection[] }) {
  return (
    <div className="container-page max-w-3xl py-8">
      <Breadcrumbs items={[{ name: title, href: path }]} />
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
      <p className="mt-2 text-sm text-muted">Last updated {updated}</p>
      <div className="mt-6 text-lg leading-relaxed text-muted">{intro}</div>
      <div className="mt-10 space-y-8">
        {sections.map((s, i) => (
          <section key={s.heading} aria-labelledby={`s-${i}`}>
            <h2 id={`s-${i}`} className="text-xl font-bold tracking-tight">{i + 1}. {s.heading}</h2>
            <div className="mt-3 space-y-3 leading-relaxed text-ink/85 [&_a]:font-semibold [&_a]:text-plum [&_a]:underline [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">{s.body}</div>
          </section>
        ))}
      </div>
    </div>
  );
}
