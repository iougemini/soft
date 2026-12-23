const paths: Record<string, string> = {
  ai: "M12 3v4M5 7h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V9q0-2 2-2M8 11v2m8-2v2m-6 3h4",
  cloud: "M7 18a5 5 0 0 1-1-10 7 7 0 0 1 13 2 4 4 0 0 1-1 8h-1M12 21V11m-4 4 4-4 4 4",
  design: "M3 21 6 10l10-5 3 3-5 10zM3 21l7-7m0-2a1.5 1.5 0 1 1 0 3 1.5 1.5 0 1 1 0-3M15 4l2-2 5 5-2 2z",
  games: "M7 6h10q3 0 4 6l1 5q-1 5-6-1H8q-5 6-6 1l1-5q1-6 4-6M6 11h4m-2-2v4m7-1h.2m2-2h.2",
  all: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  picks: "M6 4h12v17l-6-4-6 4z M9 10l2 2 4-4",
  system: "M5 5h14v14H5z M9 9h6v6H9z M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3",
  security: "M12 2 4 5v6q0 7 8 11 8-4 8-11V5z M8.5 11.5 11 14l5-5",
  browser: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M3 12h18 M12 3q-8 9 0 18 8-9 0-18",
  media: "M3 5h18v14H3z M10 9l5 3-5 3z",
  chat: "M5 4h14q2 0 2 2v10q0 2-2 2H9l-5 3v-3q-1 0-1-2V6q0-2 2-2z M8 9h8m-8 4h5",
  office: "M6 3h8l5 5v13H6z M14 3v5h5M9 12h7m-7 4h5",
  dev: "M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16",
  archive: "M3 4h18v4H3zM5 8v12h14V8m-10 5h6",
  tools: "M20 8a6 6 0 0 1-7.5 6L6 20.5a2 2 0 0 1-3-3l6.5-6.6A6 6 0 0 1 17 3l-4 4 4 4 3-3z",
  nav: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M16 8l-2.5 5.5L8 16l2.5-5.5z",
};

export function CategoryIcon({ slug }: { slug: string }) {
  return (
    <svg className="category-icon" viewBox="0 0 24 24" width="18" height="18" fill="none"
      stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      <path d={Object.hasOwn(paths, slug) ? paths[slug] : "M3 5h7l2 2h9v12H3z"} />
    </svg>
  );
}
