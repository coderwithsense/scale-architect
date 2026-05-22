import Link from "next/link";

export default function Home() {
  return (
    <main className="flex-1 flex flex-col items-center justify-center px-6 py-24">
      {/* Hero */}
      <div className="flex flex-col items-center max-w-2xl text-center">
        <span className="inline-block rounded-full border border-border-default bg-bg-surface px-4 py-1.5 text-xs font-medium tracking-wide text-text-secondary uppercase mb-8">
          System Design Playground
        </span>

        <h1 className="text-5xl sm:text-6xl font-bold tracking-tight text-text-primary">
          Scale Architect
        </h1>

        <p className="mt-5 text-lg leading-relaxed text-text-secondary max-w-xl">
          Describe your idea. Design the architecture. Then scale it from 100
          users to 1&nbsp;million&nbsp;&mdash; one level at a time.
        </p>

        {/* CTAs */}
        <div className="mt-10 flex gap-4">
          <Link
            href="/projects/new"
            className="rounded-lg bg-accent px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-accent/20 hover:bg-accent-hover transition-colors"
          >
            Start a Project
          </Link>
          <Link
            href="/projects"
            className="rounded-lg border border-border-default bg-bg-surface px-6 py-3 text-sm font-semibold text-text-primary hover:bg-bg-hover transition-colors"
          >
            My Projects
          </Link>
        </div>
      </div>

      {/* 3-step flow */}
      <div className="mt-24 grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-3xl w-full">
        {[
          {
            step: "01",
            title: "Describe",
            desc: "Tell us what you\u2019re building. Chat app? E-commerce? Streaming?",
          },
          {
            step: "02",
            title: "Design",
            desc: "Drag and drop components to build your architecture diagram.",
          },
          {
            step: "03",
            title: "Scale",
            desc: "Answer challenges, evolve your design, get AI feedback at each level.",
          },
        ].map((item) => (
          <div
            key={item.step}
            className="rounded-xl border border-border-default bg-bg-surface p-6 text-center hover:border-accent/40 transition-colors"
          >
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-accent-muted text-accent text-sm font-bold mb-4">
              {item.step}
            </div>
            <h3 className="font-semibold text-text-primary">{item.title}</h3>
            <p className="text-sm text-text-secondary mt-2 leading-relaxed">
              {item.desc}
            </p>
          </div>
        ))}
      </div>
    </main>
  );
}
