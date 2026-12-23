import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { isDirectDownload, RECOMMENDATIONS, TAGS, type PublicCatalog, type PublicCategory, type PublicSoftware } from "../../shared/catalog";
import { Footer } from "../components/Footer";
import { Header, type HeaderNavItem } from "../components/Header";
import { Icon } from "../components/Icon";
import { SidebarDirectory } from "../components/SidebarDirectory";
import { CategoryIcon } from "../components/CategoryIcon";
import { ManualIllustration } from "../components/ManualIllustration";
import { SoftwareCard } from "../components/SoftwareCard";
import { loadPublicCatalog } from "../lib/api";
import { classifySource, extractDomain, PICKS_KEY, readPicks, writePicks, type SourceKind } from "../lib/picks";

type SourceFilter = "all" | SourceKind;

const SOURCE_OPTIONS: Array<{ value: SourceFilter; label: string }> = [
  { value: "all", label: "全部来源" },
  { value: "official", label: "官方页面" },
  { value: "direct", label: "安装包直链" },
  { value: "repo", label: "开源发布" },
];

const PICK_OPTIONS: Array<{ value: "all" | "picked"; label: string }> = [
  { value: "all", label: "全部软件" },
  { value: "picked", label: "我的装机单" },
];

export function HomePage() {
  const [initial] = useState(() => new URLSearchParams(window.location.search));
  const [catalog, setCatalog] = useState<PublicCatalog | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState(initial.get("q") ?? "");
  const [category, setCategory] = useState(initial.get("c") ?? "");
  const [tag, setTag] = useState(() => TAGS.find(value => value === initial.get("tag")) ?? "");
  const [collection, setCollection] = useState<string>(() => RECOMMENDATIONS.find(value => value === initial.get("rec")) ?? "");
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>(() =>
    SOURCE_OPTIONS.find(opt => opt.value === initial.get("source"))?.value ?? "all",
  );
  const [pickFilter, setPickFilter] = useState<"all" | "picked">(
    initial.get("list") === "picked" ? "picked" : "all",
  );
  const [picks, setPicks] = useState<string[]>(() => readPicks());
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem("soft-sidebar-collapsed") === "true";
    } catch {
      return false;
    }
  });
  const [mobileRailOpen, setMobileRailOpen] = useState(false);
  const [scrollSlug, setScrollSlug] = useState("");
  const [inspecting, setInspecting] = useState<PublicSoftware | null>(null);
  const [toast, setToast] = useState("");
  const inspect = useCallback((item: PublicSoftware) => {
    setToast("");
    setInspecting(item);
  }, []);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!mobileRailOpen) return;
    const media = window.matchMedia("(max-width: 1024px)");
    const close = () => setMobileRailOpen(false);
    media.addEventListener("change", close);
    document.querySelector<HTMLElement>(".rail-mobile-close")?.focus();
    return () => {
      media.removeEventListener("change", close);
      document.querySelector<HTMLElement>(".rail-drawer-trigger")?.focus({ preventScroll: true });
    };
  }, [mobileRailOpen]);

  function toggleSidebar() {
    setSidebarCollapsed((current) => {
      const next = !current;
      try {
        localStorage.setItem("soft-sidebar-collapsed", String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 520);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadPublicCatalog()
      .then((data) => {
        if (!cancelled) setCatalog(data);
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : "目录暂时没有加载出来");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (category) params.set("c", category);
    if (tag) params.set("tag", tag);
    if (collection) params.set("rec", collection);
    if (query) params.set("q", query);
    if (pickFilter === "picked") params.set("list", "picked");
    if (sourceFilter !== "all") params.set("source", sourceFilter);
    const search = params.toString();
    const next = search ? `/?${search}` : "/";
    const current = `${window.location.pathname}${window.location.search}`;
    if (window.location.pathname === "/" && current !== next) {
      window.history.replaceState({}, "", next);
    }
  }, [category, query, pickFilter, sourceFilter, tag, collection]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (inspecting || event.isComposing) return;
      if (mobileRailOpen) {
        if (event.key === "Escape") setMobileRailOpen(false);
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (event.key === "/") {
        event.preventDefault();
        focusSearch();
      } else if (event.key === "[") {
        event.preventDefault();
        toggleSidebar();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [inspecting, mobileRailOpen]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const pickSet = useMemo(() => new Set(picks), [picks]);

  const validPickCount = useMemo(() => {
    if (!catalog) return picks.length;
    const ids = new Set(catalog.software.map((item) => item.id));
    return picks.filter((id) => ids.has(id)).length;
  }, [catalog, picks]);

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (!event.key || event.key === PICKS_KEY) setPicks(readPicks());
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const togglePick = useCallback((id: string) => {
    const exists = picks.includes(id);
    const next = exists ? picks.filter(entry => entry !== id) : [...picks, id];
    setPicks(next);
    const name = catalog?.software.find(entry => entry.id === id)?.name;
    if (!writePicks(next)) setToast("无法保存到浏览器，改动仅在当前页面有效");
    else setToast((exists ? "已移除 · " : "已加入装机单 · ") + name);
  }, [catalog, picks]);

  function clearAllPicks() {
    if (!window.confirm("清空本机装机单里的全部软件？")) return;
    setPicks([]);
    setPickFilter("all");
    setToast(writePicks([]) ? "已清空本地装机单" : "无法清除浏览器中的记录");
  }

  function openList(scope: "all" | "picked", keyword = "", slug = "") {
    setQuery(keyword);
    setTag("");
    setCollection("");
    setSourceFilter("all");
    setCategory(slug);
    setPickFilter(scope);
    scrollToId("catalog");
  }

  function focusSearch() {
    const input = searchRef.current;
    if (!input) return;
    input.focus({ preventScroll: true });
    input.scrollIntoView({ block: "center" });
  }

  function scrollToId(id: string) {
    document.getElementById(id)?.scrollIntoView({ block: "start" });
  }

  function openRandomSoftware() {
    if (!catalog || catalog.software.length === 0) return;
    const pool = catalog.software;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    if (chosen) inspect(chosen);
  }

  async function copyPickManifest() {
    if (!catalog) return;
    const selected = catalog.software.filter((item) => pickSet.has(item.id));
    if (selected.length === 0) return;
    const lines = selected.map((item, idx) => `${idx + 1}. ${item.name} — ${item.downloadUrl}`);
    const content = `Windows 装机清单（共 ${selected.length} 款）\n${lines.join("\n")}`;
    try {
      await navigator.clipboard.writeText(content);
      setToast(`已复制 ${selected.length} 款软件的官方下载清单`);
    } catch {
      setToast("复制失败，请手动查看链接");
    }
  }

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    if (!catalog) return map;
    for (const item of catalog.software) {
      map.set(item.categoryId, (map.get(item.categoryId) ?? 0) + 1);
    }
    return map;
  }, [catalog]);

  const filteredGroups = useMemo(() => {
    if (!catalog) return [];
    const keyword = query.trim().toLowerCase();
    const selected = catalog.categories.find((item) => item.slug === category);
    const categories = selected ? [selected] : catalog.categories;
    const hasFilter = Boolean(keyword || tag || collection) || sourceFilter !== "all" || pickFilter === "picked";

    return categories
      .map((cat) => ({
        category: cat,
        software: catalog.software.filter((entry) => {
          if (entry.categoryId !== cat.id) return false;
          if (tag && !entry.tags?.includes(tag)) return false;
          if (collection && entry.recommendation !== collection) return false;
          if (pickFilter === "picked" && !pickSet.has(entry.id)) return false;
          if (sourceFilter !== "all" && classifySource(entry).kind !== sourceFilter) return false;
          return matchesKeyword(entry, cat, keyword);
        }),
      }))
      .filter((group) => (hasFilter ? group.software.length > 0 : true));
  }, [catalog, query, category, sourceFilter, pickFilter, pickSet, tag, collection]);

  const totalVisible = filteredGroups.reduce((sum, group) => sum + group.software.length, 0);
  const activeCategory = catalog?.categories.find((item) => item.slug === category);
  const hasAnyFilter =
    Boolean(query.trim() || tag || collection || category) || sourceFilter !== "all" || pickFilter !== "all";

  useEffect(() => {
    if (category || pickFilter === "picked") {
      setScrollSlug("");
      return;
    }
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>(".catalog-group[data-category-slug]"),
    );
    if (sections.length === 0) {
      setScrollSlug("");
      return;
    }

    const updateActiveOnScroll = () => {
      const catalogEl = document.getElementById("catalog");
      if (!catalogEl || catalogEl.getBoundingClientRect().top > 220) {
        setScrollSlug("");
        return;
      }
      let current = "";
      for (const section of sections) {
        const rect = section.getBoundingClientRect();
        if (rect.top <= 160) {
          current = section.dataset.categorySlug ?? "";
        } else {
          break;
        }
      }
      if (!current && sections[0]) {
        current = sections[0].dataset.categorySlug ?? "";
      }
      setScrollSlug(current);
    };

    updateActiveOnScroll();
    window.addEventListener("scroll", updateActiveOnScroll, { passive: true });
    return () => window.removeEventListener("scroll", updateActiveOnScroll);
  }, [filteredGroups, category, pickFilter]);

  function handleSidebarCategory(slug: string) {
    if (!category && pickFilter === "all") {
      const target = document.getElementById(`group-${slug}`);
      if (target) {
        setScrollSlug(slug);
        target.scrollIntoView({ block: "start" });
        return;
      }
    }
    if (pickFilter === "picked") {
      setPickFilter("all");
      setCategory("");
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          const target = document.getElementById(`group-${slug}`);
          if (target) {
            setScrollSlug(slug);
            target.scrollIntoView({ block: "start" });
          } else {
            scrollToId("catalog");
          }
        });
      });
      return;
    }
    if (category === slug) {
      setCategory("");
      return;
    }
    setCategory(slug);
    scrollToId("catalog");
  }

  const navItems: HeaderNavItem[] = [
    {
      id: "overview",
      label: "首页",
      href: "#top",
      active: pickFilter === "all" && !category,
      onClick: () => {
        setPickFilter("all");
        window.scrollTo({ top: 0 });
      },
    },
    {
      id: "topics",
      label: "分类导览",
      href: "#topics",
      onClick: () => scrollToId("topics"),
    },
    {
      id: "catalog",
      label: "软件名录",
      href: "#catalog",
      onClick: () => openList("all"),
    },
    {
      id: "picks",
      label: "装机单",
      href: "#catalog",
      badge: validPickCount,
      active: pickFilter === "picked",
      onClick: () => openList("picked"),
    },
    {
      id: "admin",
      label: "管理",
      href: "/admin",
    },
  ];

  const updatedDate = useMemo(() => {
    if (!catalog?.updatedAt) return "持续维护";
    const parsed = new Date(catalog.updatedAt);
    if (Number.isNaN(parsed.getTime()) || parsed.getFullYear() < 2020) return "官方源校验";
    return `${parsed.getFullYear()}.${String(parsed.getMonth() + 1).padStart(2, "0")}`;
  }, [catalog]);

  const inspectingCategory = inspecting
    ? catalog?.categories.find((cat) => cat.id === inspecting.categoryId)?.name
    : undefined;

  return (
    <div
      id="top"
      className={
        sidebarCollapsed ? "workspace-shell is-rail-collapsed" : "workspace-shell"
      }
    >
      <a className="skip" href="#content">
        跳到主要内容
      </a>

      <SidebarDirectory
        categories={catalog?.categories ?? []}
        categoryCounts={categoryCounts}
        totalCount={catalog?.software.length ?? 0}
        pickedCount={validPickCount}
        activeSlug={category || scrollSlug}
        isPickedView={pickFilter === "picked"}
        isFilteredCategory={Boolean(category)}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileRailOpen}
        onToggleCollapse={toggleSidebar}
        onCloseMobile={() => setMobileRailOpen(false)}
        onSelectAll={() => openList("all")}
        onSelectPicks={() => openList("picked")}
        onSelectCategory={handleSidebarCategory}
      />

      <div className="page-shell workspace-main" inert={mobileRailOpen}>
        <Header
          navItems={navItems}
          onQuickSearch={focusSearch}
          onOpenDirectory={() => setMobileRailOpen(true)}
        />

        <main id="content">
        <section className="hero-section" aria-label="站点导览">
          <div className="container hero-grid">
            <div className="hero-copy-col">
              <p className="manual-label">Windows 装机手册</p>
              <h1 className="hero-display">新装系统，<br /><span>先装这些。</span></h1>
              <p className="hero-lead">按用途挑选常用软件，直达官网或开源发布页。</p>
              <form className="manual-search" role="search" aria-label="搜索全部软件" onSubmit={event => {
                event.preventDefault();
                const keyword = new FormData(event.currentTarget).get("keyword");
                openList("all", String(keyword ?? "").trim());
              }}>
                <input type="search" name="keyword" placeholder="搜索软件、用途或域名" aria-label="搜索全部软件" enterKeyHint="search" />
                <button className="btn btn-primary">搜索</button>
              </form>
              <div className="hero-actions">
                <button type="button" onClick={() => openList("all")}>浏览全部软件 →</button>
                <button type="button" onClick={openRandomSoftware} disabled={!catalog?.software.length}>随机看一款 ↗</button>
              </div>
            </div>
            <figure className="hero-art">
              <ManualIllustration />
              <figcaption>{catalog ? `收录 ${catalog.software.length} 款软件 · ${catalog.categories.length} 个分类 · ${updatedDate}` : error ? "目录加载失败" : "正在读取目录…"}</figcaption>
            </figure>
          </div>
        </section>

        <section className="principles-band" aria-label="装机单使用说明">
          <div className="container guide-line">
            <span><CategoryIcon slug="browser" /> 查看下载域名与来源</span>
            <span><CategoryIcon slug="picks" /> 点「+」加入本地装机单</span>
            <button type="button" onClick={() => openList("picked")}>查看装机单（{validPickCount}） →</button>
          </div>
        </section>

        {catalog && <div className="container recommendations">
          {RECOMMENDATIONS.map(title => {
            const items = catalog.software.filter(item => item.recommendation === title);
            if (!items.length) return null;
            return (
              <section className="recommendation-row" key={title} aria-label={title}>
                <h2>{title}</h2>
                <div className="recommendation-items">
                  {items.map(item => <button type="button" key={item.id} onClick={() => inspect(item)} aria-haspopup="dialog">
                    <span className="icon-plate tiny"><Icon src={item.icon} name={item.name} /></span>
                    {item.name}
                  </button>)}
                </div>
              </section>
            );
          })}
        </div>}

        <section id="topics" className="section section-tinted" aria-labelledby="topics-heading">
          <div className="container">
            <div className="section-header">
              <div>
                <h2 id="topics-heading" className="section-title">
                  按用途浏览
                </h2>
              </div>
              <p className="section-lead">
                选择分类查看软件，再次选择可返回全部。
              </p>
            </div>

            <div className="topic-grid">
              {catalog?.categories.map((cat, idx) => {
                const count = categoryCounts.get(cat.id) ?? 0;
                const active = category === cat.slug;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    className={active ? "topic-card is-active" : "topic-card"}
                    aria-pressed={active}
                    onClick={() => openList("all", "", active ? "" : cat.slug)}
                  >
                    <div className="topic-card-top">
                      <span className="topic-badge">
                        <CategoryIcon slug={cat.slug} />
                        <span className="topic-serial">{String(idx + 1).padStart(2, "0")}</span>
                      </span>
                      <span className="topic-count">{count} 款</span>
                    </div>
                    <h3 className="topic-name">{cat.name}</h3>
                    <p className="topic-desc">{cat.description}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 软件名录与专业筛选工具栏（致敬 nm.fs.kg /interpretations/ 目录页） */}
        <section id="catalog" className="section catalog-section" aria-labelledby="catalog-heading">
          <div className="container">
            <div className="section-header">
              <div>
                <p className="kicker">SOFTWARE DIRECTORY · 完整名录</p>
                <h2 id="catalog-heading" className="section-title">
                  {pickFilter === "picked"
                    ? "我的本地装机单"
                    : activeCategory
                      ? activeCategory.name
                      : "全部必备软件"}
                </h2>
              </div>
              <div className="section-meta-actions">
                {validPickCount > 0 ? (
                  <button type="button" className="btn btn-sm btn-outline" onClick={() => void copyPickManifest()}>
                    复制装机单链接（{validPickCount}）
                  </button>
                ) : null}
              </div>
            </div>

            <div className="catalog-toolbar">
              <div className="toolbar-row-main">
                <form
                  className="catalog-search"
                  role="search"
                  onSubmit={(event) => event.preventDefault()}
                >
                  <label className="sr-only" htmlFor="site-search">
                    搜索软件名称、用途或域名
                  </label>
                  <svg viewBox="0 0 24 24" aria-hidden="true" className="catalog-search-icon">
                    <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.7" />
                    <path
                      d="M16 16.2 20 20.2"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="square"
                    />
                  </svg>
                  <input
                    ref={searchRef}
                    id="site-search"
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="搜索名称、用途或域名"
                    enterKeyHint="search"
                    autoComplete="off"
                  />
                  {query ? (
                    <button
                      type="button"
                      className="search-clear"
                      aria-label="清空搜索词"
                      onClick={() => setQuery("")}
                    >
                      ×
                    </button>
                  ) : null}
                </form>

                <div className="toolbar-selects">
                  <CustomSelect label="软件标签" value={tag} onChange={setTag}
                    options={[{ value: "", label: "全部标签" }, ...TAGS.map(value => ({ value, label: value }))]} />
                  <CustomSelect label="推荐栏目" value={collection} onChange={setCollection}
                    options={[{ value: "", label: "不限推荐" }, ...RECOMMENDATIONS.map(value => ({ value, label: value }))]} />
                  <CustomSelect
                    label="来源类型"
                    value={sourceFilter}
                    options={SOURCE_OPTIONS}
                    onChange={setSourceFilter}
                  />
                  <CustomSelect
                    label="清单范围"
                    value={pickFilter}
                    options={PICK_OPTIONS.map((opt) =>
                      opt.value === "picked"
                        ? { ...opt, label: `我的装机单 (${validPickCount})` }
                        : opt,
                    )}
                    onChange={setPickFilter}
                  />
                </div>
              </div>

              <div className="toolbar-row-chips">
                <div className="chip-scroll" role="group" aria-label="按分类筛选">
                  <button
                    type="button"
                    aria-pressed={!category}
                    className={!category ? "chip is-active" : "chip"}
                    onClick={() => setCategory("")}
                  >
                    <CategoryIcon slug="all" />
                    <span>全部</span>
                  </button>
                  {catalog?.categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      aria-pressed={category === cat.slug}
                      className={category === cat.slug ? "chip is-active" : "chip"}
                      onClick={() => setCategory(category === cat.slug ? "" : cat.slug)}
                    >
                      <CategoryIcon slug={cat.slug} />
                      <span>{cat.name}</span>
                    </button>
                  ))}
                </div>

                <div className="result-summary">
                  <span className="result-count" role="status">
                    {catalog ? `共 ${totalVisible} 款软件` : "正在读取…"}
                  </span>
                  {hasAnyFilter ? (
                    <button
                      type="button"
                      className="reset-filter-btn"
                      onClick={() => openList("all")}
                    >
                      重置筛选
                    </button>
                  ) : null}
                </div>
              </div>
            </div>

            {!catalog && !error ? <SkeletonGrid /> : null}

            {error ? (
              <div className="state-box">
                <p className="state-title">名录读取未完成</p>
                <p className="state-desc">{error}</p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => window.location.reload()}
                >
                  重新加载
                </button>
              </div>
            ) : null}

            {catalog && totalVisible === 0 ? (
              <div className="state-box">
                <p className="state-title">
                  {pickFilter === "picked" && validPickCount === 0
                    ? "你的本地装机单还是空的"
                    : `没有找到匹配「${query.trim() || activeCategory?.name || "当前筛选"}」的软件`}
                </p>
                <p className="state-desc">
                  {pickFilter === "picked" && validPickCount === 0
                    ? "浏览全部名录时点击软件卡片右上角的「+」按钮，即可将常用工具收入装机单。"
                    : "试试缩短关键词、切换分类，或重置筛选条件。"}
                </p>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => openList("all")}
                >
                  查看全部软件
                </button>
              </div>
            ) : null}

            {catalog && totalVisible > 0 ? (
              <div className="catalog-groups">
                {filteredGroups.map((group) => (
                  <section
                    key={group.category.id}
                    id={`group-${group.category.slug}`}
                    data-category-slug={group.category.slug}
                    className="catalog-group"
                    aria-labelledby={`cat-${group.category.slug}`}
                  >
                    <div className="group-header">
                      <div className="group-header-main">
                        <span className="group-seal" aria-hidden="true">
                          <CategoryIcon slug={group.category.slug} />
                        </span>
                        <div>
                          <h3 id={`cat-${group.category.slug}`}>{group.category.name}</h3>
                          <p>{group.category.description}</p>
                        </div>
                      </div>
                      <span className="group-count">{group.software.length} 款</span>
                    </div>

                    {group.software.length === 0 ? (
                      <p className="group-empty">该分类下暂无启用的软件条目。</p>
                    ) : (
                      <div className="cards-grid">
                        {group.software.map((item, idx) => (
                          <SoftwareCard
                            key={item.id}
                            item={item}
                            index={idx}
                            categoryName={
                              (query.trim() || pickFilter === "picked" || sourceFilter !== "all") &&
                              !activeCategory
                                ? group.category.name
                                : undefined
                            }
                            picked={pickSet.has(item.id)}
                            onTogglePick={togglePick}
                            onInspect={inspect}
                          />
                        ))}
                      </div>
                    )}
                  </section>
                ))}
              </div>
            ) : null}
          </div>
        </section>
      </main>

        <Footer
          savedCount={validPickCount}
          onClearSaved={clearAllPicks}
          onViewSaved={() => openList("picked")}
        />
      </div>

      {inspecting ? (
        <SoftwareDetailModal
          feedback={toast}
          item={inspecting}
          categoryName={inspectingCategory}
          picked={pickSet.has(inspecting.id)}
          onTogglePick={() => togglePick(inspecting.id)}
          onClose={() => setInspecting(null)}
          onCopyUrl={async (url) => {
            try {
              await navigator.clipboard.writeText(url);
              setToast("已复制官方链接");
            } catch {
              setToast("复制失败，请右键链接复制");
            }
          }}
        />
      ) : null}

      <div className={toast ? "toast is-visible" : "toast"} role="status" aria-live="polite">
        {!inspecting && toast}
      </div>

      {showBackToTop ? (
        <button
          type="button"
          className="back-to-top"
          aria-label="回到页面顶部"
          title="回到顶部"
          onClick={() =>
            window.scrollTo({
              top: 0,
              behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
                ? "auto"
                : "smooth",
            })
          }
        >
          ↑
        </button>
      ) : null}
    </div>
  );
}

function CustomSelect<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (next: T) => void;
}) {
  return (
    <label className="fs-select">
      <span className="sr-only">{label}</span>
      <select className="fs-select-btn" value={value} onChange={event => onChange(event.target.value as T)}>
        {options.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
      </select>
      <span className="fs-select-caret" aria-hidden="true" />
    </label>
  );
}

function SoftwareDetailModal({
  feedback,
  item,
  categoryName,
  picked,
  onTogglePick,
  onClose,
  onCopyUrl,
}: {
  feedback: string;
  item: PublicSoftware;
  categoryName?: string;
  picked: boolean;
  onTogglePick: () => void;
  onClose: () => void;
  onCopyUrl: (url: string) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const source = classifySource(item);
  const downloadDomain = extractDomain(item.downloadUrl);
  const homeDomain = item.homepage ? extractDomain(item.homepage) : "";
  const same = !item.homepage || item.homepage === item.downloadUrl;
  const primaryLabel = same && !isDirectDownload(item.downloadUrl) ? "前往官方页面" : "前往官方下载";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();

    // Fallback for browsers without declarative `closedby="any"` support (e.g. Safari)
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const onBackdropClick = (event: MouseEvent) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const inside =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (!inside) dialog.close();
      };
      dialog.addEventListener("click", onBackdropClick);
      return () => dialog.removeEventListener("click", onBackdropClick);
    }
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="entry-modal"
      aria-labelledby="detail-modal-title"
      onClose={onClose}
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <div className="entry-modal-panel">
        <div className="entry-modal-top">
          <p className="kicker">SOFTWARE ENTRY · 条目核验</p>
          <button
            type="button"
            className="icon-close-btn"
            onClick={() => dialogRef.current?.close()}
            aria-label="关闭弹窗"
          >
            ×
          </button>
        </div>

        <div className="entry-modal-hero">
          <div className="icon-plate large">
            <Icon src={item.icon} name={item.name} />
          </div>
          <div className="entry-modal-heading">
            <div className="entry-modal-badges">
              {categoryName ? <span className="meta-tag">{categoryName}</span> : null}
              <span className={`source-badge source-${source.kind}`}>{source.label}</span>
            </div>
            <h2 id="detail-modal-title">{item.name}</h2>
            <p className="software-tags">{[item.recommendation, ...(item.tags ?? [])].filter(Boolean).join(" · ")}</p>
          </div>
        </div>

        <p className="entry-modal-desc">{item.description}</p>

        <div className="entry-verify-box">
          <div className="verify-row">
            <span className="verify-label">下载源域名</span>
            <code className="verify-value">{downloadDomain || item.downloadUrl}</code>
          </div>
          <div className="verify-row">
            <span className="verify-label">目标地址</span>
            <span className="verify-url">{item.downloadUrl}</span>
          </div>
          {!same && item.homepage ? (
            <div className="verify-row">
              <span className="verify-label">官方网站</span>
              <span className="verify-url">{homeDomain || item.homepage}</span>
            </div>
          ) : null}
        </div>

        <div className="entry-modal-actions">
          <a
            className="btn btn-primary"
            href={item.downloadUrl}
            target="_blank"
            rel="noreferrer"
          >
            <span>{primaryLabel}</span>
            <span aria-hidden="true">↗</span>
          </a>
          {!same && item.homepage ? (
            <a
              className="btn btn-outline"
              href={item.homepage}
              target="_blank"
              rel="noreferrer"
            >
              打开官网 ↗
            </a>
          ) : null}
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => onCopyUrl(item.downloadUrl)}
          >
            复制链接
          </button>
          <button
            type="button"
            className={picked ? "btn btn-gold" : "btn btn-ghost"}
            onClick={onTogglePick}
          >
            {picked ? "✓ 已在装机单" : "+ 加入装机单"}
          </button>
        </div>
        <p role="status" className="modal-feedback">{feedback}</p>
      </div>
    </dialog>
  );
}

function matchesKeyword(item: PublicSoftware, category: PublicCategory, keyword: string): boolean {
  if (!keyword) return true;
  const domain = `${extractDomain(item.homepage || "")} ${extractDomain(item.downloadUrl)}`;
  return [item.name, item.slug, item.description, category.name, domain, item.recommendation, ...(item.tags ?? [])].join(" ")
    .toLowerCase()
    .includes(keyword);
}

function SkeletonGrid() {
  return (
    <div className="cards-grid" aria-hidden="true">
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="soft-card skeleton-card" />
      ))}
    </div>
  );
}
