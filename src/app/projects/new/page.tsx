"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { createProject } from "@/lib/store";

const CATEGORIES = [
  { value: "messaging", label: "Messaging" },
  { value: "ecommerce", label: "E-Commerce" },
  { value: "streaming", label: "Streaming" },
  { value: "social", label: "Social" },
  { value: "saas", label: "SaaS" },
  { value: "gaming", label: "Gaming" },
  { value: "other", label: "Other" },
];

export default function NewProjectPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("saas");
  const [submitting, setSubmitting] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Title is required");
      return;
    }
    setSubmitting(true);

    const project = createProject({
      title: title.trim(),
      description: description.trim(),
      category,
    });

    toast.success("Project created!");
    router.push(`/projects/${project.id}`);
  }

  const inputClasses =
    "w-full rounded-lg border border-border-default bg-bg-elevated px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/50 transition-all";

  return (
    <main className="flex-1 flex items-start justify-center px-6 py-12">
      <div className="w-full max-w-lg">
        {/* Back link */}
        <Link
          href="/projects"
          className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text-primary transition-colors mb-8"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
          Back to projects
        </Link>

        {/* Form card */}
        <div className="rounded-xl border border-border-default bg-bg-surface p-8">
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">
            Create Project
          </h1>
          <p className="mt-2 text-text-secondary text-sm leading-relaxed">
            Describe what you are building. You will design its architecture
            next.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {/* Title */}
            <div>
              <label
                htmlFor="title"
                className="block text-sm font-medium text-text-secondary mb-2"
              >
                Project Title
              </label>
              <input
                id="title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Real-time Chat Platform"
                className={inputClasses}
              />
            </div>

            {/* Description */}
            <div>
              <label
                htmlFor="description"
                className="block text-sm font-medium text-text-secondary mb-2"
              >
                Description
              </label>
              <textarea
                id="description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Briefly describe what the system does and who it serves..."
                className={`${inputClasses} resize-none`}
              />
            </div>

            {/* Category */}
            <div>
              <label
                htmlFor="category"
                className="block text-sm font-medium text-text-secondary mb-2"
              >
                Category
              </label>
              <div className="relative">
                <select
                  id="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={`${inputClasses} appearance-none cursor-pointer pr-10`}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-text-muted"
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </div>
            </div>

            {/* Submit */}
            <div className="pt-3">
              <button
                type="submit"
                disabled={!title.trim() || submitting}
                className="w-full rounded-lg bg-accent py-2.5 text-sm font-semibold text-white shadow-lg shadow-accent/20 hover:bg-accent-hover disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none transition-all"
              >
                {submitting ? "Creating..." : "Create Project"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
