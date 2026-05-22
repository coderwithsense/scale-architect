import Link from "next/link";

export default function Home() {
  return (
    <main className="flex-1 flex flex-col items-center justify-center px-6 py-32 sm:py-40 relative overflow-hidden">
      {/* Background glow effect */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] rounded-full bg-accent/[0.07] blur-[120px] pointer-events-none" />
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[200px] rounded-full bg-accent/[0.12] blur-[80px] pointer-events-none" />

      {/* Hero */}
      <div className="relative flex flex-col items-center max-w-3xl text-center">
        <span className="inline-block rounded-full border border-border-subtle bg-bg-surface/80 backdrop-blur-sm px-4 py-1.5 text-xs font-medium tracking-widest text-text-muted uppercase mb-10">
          System Design Playground
        </span>

        <h1 className="text-5xl sm:text-7xl font-bold tracking-tight text-white leading-[1.1]">
          Scale
          <span className="bg-gradient-to-r from-accent to-purple-400 bg-clip-text text-transparent">
            {" "}Architect
          </span>
        </h1>

        <p className="mt-6 text-lg sm:text-xl leading-relaxed text-text-secondary max-w-xl">
          Describe your idea. Design the architecture. Then scale it from 100
          users to 1&nbsp;million&nbsp;&mdash; one level at a time.
        </p>

        {/* CTAs */}
        <div className="mt-12 flex flex-wrap justify-center gap-4">
          <Link
            href="/projects/new"
            className="rounded-xl bg-accent px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-accent/25 hover:bg-accent-hover hover:shadow-accent/35 transition-all duration-200"
          >
            Start a Project
          </Link>
          <Link
            href="/templates"
            className="rounded-xl border border-border-default bg-bg-surface px-7 py-3.5 text-sm font-semibold text-text-primary hover:bg-bg-hover hover:border-accent/30 transition-all duration-200"
          >
            Browse Templates
          </Link>
          <Link
            href="/projects"
            className="rounded-xl border border-border-default bg-bg-surface px-7 py-3.5 text-sm font-semibold text-text-primary hover:bg-bg-hover hover:border-accent/30 transition-all duration-200"
          >
            My Projects
          </Link>
        </div>
      </div>

      {/* 3-step flow */}
      <div className="relative mt-32 grid grid-cols-1 sm:grid-cols-3 gap-5 max-w-4xl w-full">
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
            className="group rounded-xl border border-border-default bg-bg-elevated/60 backdrop-blur-sm p-6 text-center hover:border-accent/40 hover:bg-bg-elevated transition-all duration-200 shadow-sm shadow-black/10"
          >
            <div className="inline-flex items-center justify-center w-11 h-11 rounded-lg bg-accent-muted text-accent text-sm font-bold mb-5 group-hover:bg-accent/20 transition-colors duration-200">
              {item.step}
            </div>
            <h3 className="font-semibold text-white text-base">{item.title}</h3>
            <p className="text-sm text-text-secondary mt-2.5 leading-relaxed">
              {item.desc}
            </p>
          </div>
        ))}
      </div>
    </main>
  );
}
