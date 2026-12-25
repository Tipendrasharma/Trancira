import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Sun,
  Moon,
  Printer,
  CaretDown,
} from "@phosphor-icons/react";
import LandingNavbar from "../../components/landing/LandingNavbar";

/* -------------------------------------------------------------------------
   Shared layout for Privacy Policy, Terms of Service and any future legal page.

   Props
   - title:       page heading
   - effective:   effective date string
   - sections:    [{ id, title, blocks: [{t:"p",text} | {t:"ul",items} | {t:"table",head,rows}] }]
   - highlights:  optional [{ icon, title, text }] cards shown above the first section
   - brand:       product name (header and footer)
   Inline formatting inside text: **bold** and `code`
   ------------------------------------------------------------------------- */

function Inline({ text }) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
    if (part.startsWith("**")) {
      return (
        <strong
          key={i}
          className="font-semibold text-zinc-900 dark:text-zinc-100"
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`")) {
      return (
        <code
          key={i}
          className="rounded bg-zinc-100 px-1 py-0.5 font-mono text-[13px] text-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function Block({ block }) {
  if (block.t === "p") {
    return (
      <p className="text-[15px] leading-7 text-zinc-600 dark:text-zinc-400">
        <Inline text={block.text} />
      </p>
    );
  }
  if (block.t === "ul") {
    return (
      <ul className="list-disc space-y-2.5 pl-5 text-[15px] leading-7 text-zinc-600 marker:text-zinc-400 dark:text-zinc-400 dark:marker:text-zinc-600">
        {block.items.map((item, i) => (
          <li key={i}>
            <Inline text={item} />
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
      <LandingNavbar />

      <table className="w-full min-w-[480px] text-left text-sm">
        <thead className="bg-[#f0eee9] text-zinc-700 dark:bg-[#121216] dark:text-zinc-300">
          <tr>
            {block.head.map((h) => (
              <th key={h} className="px-4 py-2.5 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-200 text-zinc-600 dark:divide-zinc-800 dark:text-zinc-400">
          {block.rows.map((row, r) => (
            <tr key={r} className="align-top">
              {row.map((cell, c) => (
                <td
                  key={c}
                  className={`px-4 py-3 leading-6 ${c === 0 ? "font-medium text-zinc-900 dark:text-zinc-100" : ""}`}
                >
                  <Inline text={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function LegalLayout({
  title,
  brand = "Trancira",
  effective,
  sections,
  highlights = [],
}) {
  const [active, setActive] = useState(sections[0].id);
  const [isDark, setIsDark] = useState(
    () =>
      typeof document !== "undefined" &&
      document.documentElement.classList.contains("dark"),
  );

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
  };

  useEffect(() => {
    document.title = `${title} | ${brand}`;
  }, [title, brand]);

  // Deep links such as /terms#refunds
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;
    const t = setTimeout(
      () => document.getElementById(id)?.scrollIntoView(),
      60,
    );
    return () => clearTimeout(t);
  }, []);

  // Highlight the section currently being read
  useEffect(() => {
    const els = sections
      .map((s) => document.getElementById(s.id))
      .filter(Boolean);
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-90px 0px -65% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [sections]);

  const goTo = (id) => (e) => {
    e.preventDefault();
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    document.getElementById(id)?.scrollIntoView({
      behavior: reduce ? "auto" : "smooth",
      block: "start",
    });
    window.history.replaceState(null, "", `#${id}`);
    setActive(id);
  };

  const tocLink = (s, i) => (
    <a
      key={s.id}
      href={`#${s.id}`}
      onClick={goTo(s.id)}
      className={`block rounded-lg px-3 py-1.5 text-sm transition-colors ${
        active === s.id
          ? "bg-[#f0eee9] font-medium text-zinc-900 dark:bg-[#121216] dark:text-white"
          : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
      }`}
    >
      {i + 1}. {s.title}
    </a>
  );

  return (
    <div className="min-h-screen bg-white text-[#09090b] antialiased transition-colors duration-150 dark:bg-[#08080a] dark:text-white">
      <main className="mx-auto max-w-6xl px-6 pb-24 pt-14 lg:pt-20">
        <div className="mt-8 flex max-w-3xl flex-col">
          <h1 className="text-4xl font-bold leading-[1.08] tracking-tight sm:text-4xl">
            {title}
          </h1>

          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm text-zinc-500 dark:text-zinc-400">
            <span>Effective {effective}</span>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-16">
          <aside className="print:hidden">
            <details className="group rounded-xl border border-zinc-200 dark:border-zinc-800 lg:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium">
                On this page
                <CaretDown
                  size={16}
                  className="transition-transform group-open:rotate-180"
                />
              </summary>
              <nav
                aria-label="Table of contents"
                className="space-y-0.5 px-2 pb-3"
              >
                {sections.map((s, i) => tocLink(s, i))}
              </nav>
            </details>

            <nav
              aria-label="Table of contents"
              className="sticky top-8 hidden space-y-0.5 lg:block"
            >
              <p className="mb-2 px-3 text-sm font-semibold">On this page</p>
              {sections.map((s, i) => tocLink(s, i))}
            </nav>
          </aside>

          <article className="max-w-3xl">
            {highlights.length > 0 && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {highlights.map(({ icon: Icon, title: t, text }) => (
                  <div
                    key={t}
                    className="flex items-start gap-3 rounded-2xl bg-[#f0eee9] p-4 dark:bg-[#121216]"
                  >
                    <Icon size={20} className="mt-0.5 shrink-0 text-zinc-500" />
                    <div className="text-sm">
                      <p className="font-semibold">{t}</p>
                      <p className="mt-0.5 leading-6 text-zinc-600 dark:text-zinc-400">
                        {text}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-12 space-y-14">
              {sections.map((s, i) => (
                <section
                  key={s.id}
                  id={s.id}
                  className="scroll-mt-24 space-y-4"
                >
                  <h2 className="text-2xl font-semibold tracking-tight">
                    {i + 1}. {s.title}
                  </h2>
                  {s.blocks.map((b, j) => (
                    <Block key={j} block={b} />
                  ))}
                </section>
              ))}
            </div>
          </article>
        </div>
      </main>

      <footer className="border-t border-zinc-200/80 px-6 py-8 text-sm text-zinc-500 dark:border-zinc-800/60 dark:text-zinc-400 print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <span>
            © {new Date().getFullYear()} {brand}
          </span>
          <div className="flex flex-wrap gap-5">
            <Link
              to="/privacy"
              className="transition-colors hover:text-black dark:hover:text-white"
            >
              Privacy
            </Link>
            <Link
              to="/terms"
              className="transition-colors hover:text-black dark:hover:text-white"
            >
              Terms
            </Link>
            <Link
              to="/terms#refunds"
              className="transition-colors hover:text-black dark:hover:text-white"
            >
              Refunds
            </Link>
            <Link
              to="/contact"
              className="transition-colors hover:text-black dark:hover:text-white"
            >
              Contact
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
