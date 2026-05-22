"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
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
    if (!title.trim()) return;
    setSubmitting(true);

    const project = createProject({
      title: title.trim(),
      description: description.trim(),
      category,
    });

    router.push(`/projects/${project.id}`);
  }

  const inputClasses =
    "w-full rounded-lg border border-border-default bg-bg-surface px-4 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition";

  return (
    <main className="flex-1 px-6 py-12 max-w-2xl mx-auto w-full">
      {/* Back link */}
      <Link
        href="/projects"
        className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-text-primary transition mb-8"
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

      <h1 className="text-3xl font-bold text-text-primary">New Project</h1>
      <p className="mt-2 text-text-secondary text-sm">
        Describe what you are building. You will design its architecture next.
      </p>

      <form onSubmit={handleSubmit} className="mt-10 space-y-6">
        {/* Title */}
        <div>
          <label
            htmlFor="title"
            className="block text-sm font-medium text-text-primary mb-1.5"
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
            className="block text-sm font-medium text-text-primary mb-1.5"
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
            className="block text-sm font-medium text-text-primary mb-1.5"
          >
            Category
          </label>
          <select
            id="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={`${inputClasses} appearance-none cursor-pointer`}
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 pt-4">
          <button
            type="submit"
            disabled={!title.trim() || submitting}
            className="rounded-lg bg-accent px-6 py-2.5 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            {submitting ? "Creating..." : "Create Project"}
          </button>
          <Link
            href="/projects"
            className="rounded-lg border border-border-default px-6 py-2.5 text-sm font-medium text-text-secondary hover:bg-bg-hover transition"
          >
            Cancel
          </Link>
        </div>
      </form>
    </main>
  );
}
