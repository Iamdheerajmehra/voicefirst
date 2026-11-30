"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Filter,
  Inbox,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { ACTIVE_DOMAIN } from "@/lib/domains";
import {
  FeedbackCategories,
  SavedFeedback,
  SentimentLevel,
} from "@/lib/types";

const SENTIMENT_META: Record<
  SentimentLevel,
  { label: string; dot: string; bar: string }
> = {
  positive: { label: "Positive", dot: "bg-emerald-500", bar: "bg-emerald-500" },
  mixed: { label: "Mixed", dot: "bg-amber-500", bar: "bg-amber-500" },
  neutral: { label: "Neutral", dot: "bg-zinc-400", bar: "bg-zinc-400" },
  negative: { label: "Negative", dot: "bg-red-500", bar: "bg-red-500" },
};

type SourceFilter = "all" | "live" | "demo";
type CategoryKey = keyof FeedbackCategories;

export function DashboardClient() {
  const [items, setItems] = useState<SavedFeedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [sentimentFilter, setSentimentFilter] = useState<SentimentLevel | "all">(
    "all"
  );
  const [categoryFilter, setCategoryFilter] = useState<CategoryKey | "all">(
    "all"
  );
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mutatingDemo, setMutatingDemo] = useState(false);

  const loadFeedback = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/feedback", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to fetch feedback records.");
      const data = (await res.json()) as { items: SavedFeedback[] };
      const fetched = Array.isArray(data.items) ? data.items : [];
      setItems(fetched);
      if (fetched.length > 0) {
        setSelectedId((prev) =>
          prev && fetched.some((i) => i.id === prev) ? prev : fetched[0].id
        );
      } else {
        setSelectedId(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeedback();
  }, []);

  const handleDemoAction = async (action: "clear_demo" | "restore_demo") => {
    setMutatingDemo(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) throw new Error("Failed to update sample records.");
      const data = (await res.json()) as { items: SavedFeedback[] };
      setItems(data.items);
      setSelectedId(data.items[0]?.id || null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update demo samples."
      );
    } finally {
      setMutatingDemo(false);
    }
  };

  const liveCount = useMemo(
    () => items.filter((i) => !i.isDemoSeed).length,
    [items]
  );
  const demoCount = useMemo(
    () => items.filter((i) => i.isDemoSeed).length,
    [items]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (sourceFilter === "live" && item.isDemoSeed) return false;
      if (sourceFilter === "demo" && !item.isDemoSeed) return false;
      if (sentimentFilter !== "all" && item.overallSentiment !== sentimentFilter)
        return false;
      if (categoryFilter !== "all" && !item.categories[categoryFilter])
        return false;

      if (q) {
        const haystack = [
          item.overallPatientExperience,
          item.actionableSummary,
          ...item.positiveAspects,
          ...item.issuesOrComplaints,
          ...item.transcript.map((t) => t.content),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [items, sourceFilter, sentimentFilter, categoryFilter, searchQuery]);

  const selectedItem = useMemo(
    () =>
      filteredItems.find((i) => i.id === selectedId) ||
      filteredItems[0] ||
      null,
    [filteredItems, selectedId]
  );

  const sentimentCounts = useMemo(() => {
    const counts: Record<SentimentLevel, number> = {
      positive: 0,
      mixed: 0,
      neutral: 0,
      negative: 0,
    };
    for (const item of filteredItems) {
      counts[item.overallSentiment] = (counts[item.overallSentiment] || 0) + 1;
    }
    return counts;
  }, [filteredItems]);

  const categoryCounts = useMemo(() => {
    const keys = Object.keys(ACTIVE_DOMAIN.categoryLabels) as CategoryKey[];
    return keys.map((key) => ({
      key,
      label: ACTIVE_DOMAIN.categoryLabels[key],
      count: filteredItems.filter((item) => Boolean(item.categories[key]))
        .length,
    }));
  }, [filteredItems]);

  const commonThemes = useMemo(() => {
    const map = new Map<
      string,
      { text: string; kind: "positive" | "issue"; count: number }
    >();
    for (const item of filteredItems) {
      for (const p of item.positiveAspects) {
        const key = `p:${p.toLowerCase()}`;
        const existing = map.get(key);
        map.set(key, {
          text: p,
          kind: "positive",
          count: (existing?.count || 0) + 1,
        });
      }
      for (const issue of item.issuesOrComplaints) {
        const key = `i:${issue.toLowerCase()}`;
        const existing = map.get(key);
        map.set(key, {
          text: issue,
          kind: "issue",
          count: (existing?.count || 0) + 1,
        });
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [filteredItems]);

  const formatTimestamp = (iso: string) => {
    try {
      return new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Hospital Feedback Analytics
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 mt-0.5">
            Business Insights
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Structured takeaways, category trends, and full conversation
            transcripts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadFeedback}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New feedback</span>
          </Link>
        </div>
      </div>

      {/* Data Transparency Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-xs text-zinc-600">
        <span>
          <span className="font-semibold text-zinc-900">Source breakdown:</span>{" "}
          <span className="tabular-nums font-medium text-zinc-900">
            {liveCount}
          </span>{" "}
          live {liveCount === 1 ? "submission" : "submissions"} ·{" "}
          <span className="tabular-nums font-medium text-zinc-900">
            {demoCount}
          </span>{" "}
          labelled demonstration {demoCount === 1 ? "sample" : "samples"}
        </span>
        <div className="flex items-center gap-2 shrink-0">
          {demoCount > 0 ? (
            <button
              type="button"
              disabled={mutatingDemo}
              onClick={() => handleDemoAction("clear_demo")}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50 cursor-pointer"
            >
              <Trash2 className="h-3 w-3 shrink-0" />
              <span>Hide demo samples</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={mutatingDemo}
              onClick={() => handleDemoAction("restore_demo")}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-medium text-zinc-800 hover:bg-zinc-100 disabled:opacity-50 cursor-pointer"
            >
              <span>Load demo samples</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          {error}
        </div>
      )}

      {/* Top Metrics & Sentiment + Categories */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-12">
        {/* Total */}
        <div className="lg:col-span-3 rounded-xl border border-zinc-200 bg-white p-4 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-zinc-500">
              Total Feedback
            </p>
            <p className="mt-1.5 font-display text-3xl font-bold tracking-tight text-zinc-950 tabular-nums">
              {filteredItems.length}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              {liveCount} live · {demoCount} demo
            </p>
          </div>
          <p className="mt-4 pt-3 border-t border-zinc-100 text-[11px] text-zinc-500 truncate">
            {filteredItems[0]
              ? `Latest: ${formatTimestamp(filteredItems[0].createdAt)}`
              : "No matching records"}
          </p>
        </div>

        {/* Sentiment Breakdown */}
        <div className="lg:col-span-4 rounded-xl border border-zinc-200 bg-white p-4 space-y-3">
          <p className="text-xs font-medium text-zinc-500">
            Sentiment Breakdown
          </p>

          {filteredItems.length > 0 ? (
            <>
              <div className="flex h-2 w-full overflow-hidden rounded-full bg-zinc-100 gap-0.5">
                {(Object.keys(SENTIMENT_META) as SentimentLevel[]).map(
                  (level) => {
                    const count = sentimentCounts[level];
                    if (count === 0) return null;
                    const pct = (count / filteredItems.length) * 100;
                    return (
                      <div
                        key={level}
                        style={{ width: `${pct}%` }}
                        className={SENTIMENT_META[level].bar}
                        title={`${SENTIMENT_META[level].label}: ${count}`}
                      />
                    );
                  }
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(SENTIMENT_META) as SentimentLevel[]).map(
                  (level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() =>
                        setSentimentFilter((prev) =>
                          prev === level ? "all" : level
                        )
                      }
                      className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${
                        sentimentFilter === level
                          ? "border-teal-600 bg-teal-50/50 font-medium text-zinc-950"
                          : "border-zinc-200 hover:bg-zinc-50 text-zinc-700"
                      }`}
                    >
                      <span className="flex items-center gap-1.5 whitespace-nowrap">
                        <span
                          className={`h-2 w-2 rounded-full shrink-0 ${SENTIMENT_META[level].dot}`}
                        />
                        {SENTIMENT_META[level].label}
                      </span>
                      <span className="font-semibold text-zinc-950 tabular-nums shrink-0">
                        {sentimentCounts[level]}
                      </span>
                    </button>
                  )
                )}
              </div>
            </>
          ) : (
            <p className="text-xs text-zinc-500 py-4">No sentiment data.</p>
          )}
        </div>

        {/* Feedback Categories */}
        <div className="md:col-span-2 lg:col-span-5 rounded-xl border border-zinc-200 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-zinc-500">
              Feedback Categories
            </p>
            {categoryFilter !== "all" && (
              <button
                type="button"
                onClick={() => setCategoryFilter("all")}
                className="text-xs font-medium text-teal-700 hover:underline cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {categoryCounts.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() =>
                  setCategoryFilter((prev) =>
                    prev === cat.key ? "all" : cat.key
                  )
                }
                className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                  categoryFilter === cat.key
                    ? "border-teal-600 bg-teal-50/50 font-medium text-zinc-950"
                    : "border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                }`}
              >
                <span className="truncate">{cat.label}</span>
                <span className="font-semibold text-zinc-950 tabular-nums shrink-0">
                  {cat.count}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Common Themes */}
      {commonThemes.length > 0 && (
        <div className="rounded-xl border border-zinc-200 bg-white p-4 space-y-2.5">
          <p className="text-xs font-medium text-zinc-500">Common Themes</p>
          <div className="flex flex-wrap gap-2">
            {commonThemes.map((theme, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs text-zinc-800"
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                    theme.kind === "positive" ? "bg-emerald-500" : "bg-red-500"
                  }`}
                />
                <span>{theme.text}</span>
                {theme.count > 1 && (
                  <span className="text-[11px] font-semibold text-zinc-500 tabular-nums">
                    ({theme.count})
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search summaries, complaints, or transcripts…"
            className="h-9 w-full rounded-lg border border-zinc-300 bg-white pl-9 pr-3 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-teal-700 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-zinc-300 bg-white p-0.5 text-xs">
            {(["all", "live", "demo"] as SourceFilter[]).map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => setSourceFilter(src)}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                  sourceFilter === src
                    ? "bg-zinc-950 text-white"
                    : "text-zinc-600 hover:text-zinc-950"
                }`}
              >
                {src === "all"
                  ? "All"
                  : src === "live"
                    ? "Live Only"
                    : "Demo Samples"}
              </button>
            ))}
          </div>

          {(sentimentFilter !== "all" ||
            categoryFilter !== "all" ||
            searchQuery ||
            sourceFilter !== "all") && (
            <button
              type="button"
              onClick={() => {
                setSentimentFilter("all");
                setCategoryFilter("all");
                setSourceFilter("all");
                setSearchQuery("");
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content: Master-Detail Split */}
      {loading ? (
        <div className="rounded-xl border border-zinc-200 bg-white p-12 text-center text-sm text-zinc-500 flex flex-col items-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-teal-700" />
          <span>Loading feedback…</span>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center space-y-3">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500">
            <Inbox className="h-5 w-5" />
          </div>
          <h2 className="font-display text-base font-semibold text-zinc-950">
            No matching feedback records
          </h2>
          <p className="text-sm text-zinc-600 max-w-md mx-auto">
            {items.length === 0
              ? "No conversations have been submitted yet."
              : "Try clearing your search or filter selections."}
          </p>
          <div className="pt-1 flex flex-wrap justify-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Submit feedback</span>
            </Link>
            {items.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSentimentFilter("all");
                  setCategoryFilter("all");
                  setSourceFilter("all");
                  setSearchQuery("");
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
              >
                <Filter className="h-3.5 w-3.5" />
                <span>Clear filters</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-12 items-start">
          {/* Left List */}
          <div className="lg:col-span-5 rounded-xl border border-zinc-200 bg-white divide-y divide-zinc-200 overflow-hidden">
            {filteredItems.map((item) => {
              const isSelected = selectedItem?.id === item.id;
              const sMeta = SENTIMENT_META[item.overallSentiment];

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    isSelected ? "bg-zinc-50" : "bg-white hover:bg-zinc-50/70"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`h-2 w-2 rounded-full ${sMeta.dot}`}
                        title={sMeta.label}
                      />
                      <span className="text-xs font-medium text-zinc-900">
                        {sMeta.label}
                      </span>
                      <span className="text-zinc-300">·</span>
                      <span className="text-[11px] font-medium text-zinc-500">
                        {item.isDemoSeed ? "Demo Sample" : "Live"}
                      </span>
                    </div>
                    <span className="text-[11px] text-zinc-400">
                      {formatTimestamp(item.createdAt)}
                    </span>
                  </div>

                  <p
                    className={`text-sm line-clamp-2 leading-snug ${
                      isSelected
                        ? "font-medium text-zinc-950"
                        : "text-zinc-700"
                    }`}
                  >
                    {item.overallPatientExperience}
                  </p>

                  <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-500">
                    <span>{item.detectedLanguages.join(", ")}</span>
                    <span>
                      {item.transcript.filter((m) => m.role === "user").length}{" "}
                      turns
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Detail Inspector */}
          {selectedItem && (
            <div className="lg:col-span-7 rounded-xl border border-zinc-200 bg-white p-5 space-y-5 lg:sticky lg:top-20">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-200 pb-3.5">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-950">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          SENTIMENT_META[selectedItem.overallSentiment].dot
                        }`}
                      />
                      {SENTIMENT_META[selectedItem.overallSentiment].label}
                    </span>
                    <span className="text-zinc-300">·</span>
                    <span className="text-zinc-600">
                      {selectedItem.isDemoSeed
                        ? "Demonstration Sample"
                        : "Live Patient Feedback"}
                    </span>
                    <span className="text-zinc-300">·</span>
                    <span className="text-zinc-600">
                      {selectedItem.aiMode === "gemini"
                        ? "Gemini AI"
                        : "Fallback Mode"}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500 mt-1">
                    {formatTimestamp(selectedItem.createdAt)} ·{" "}
                    <span className="font-mono text-[11px]">
                      {selectedItem.id}
                    </span>
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-3.5">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                    Actionable Summary
                  </span>
                  <p className="text-sm text-zinc-950 leading-relaxed">
                    {selectedItem.actionableSummary}
                  </p>
                </div>

                <div className="rounded-lg border border-zinc-200 p-3.5">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                    Overall Patient Experience
                  </span>
                  <p className="text-sm text-zinc-800 leading-relaxed">
                    {selectedItem.overallPatientExperience}
                  </p>
                </div>
              </div>

              {Object.values(selectedItem.categories).some(Boolean) && (
                <div>
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                    Categorized Details
                  </h3>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {(
                      Object.entries(selectedItem.categories) as Array<
                        [CategoryKey, string | null]
                      >
                    )
                      .filter(([, val]) => Boolean(val))
                      .map(([key, val]) => (
                        <div
                          key={key}
                          className="rounded-lg border border-zinc-200 p-3"
                        >
                          <span className="block text-[11px] font-semibold text-teal-700">
                            {ACTIVE_DOMAIN.categoryLabels[key]}
                          </span>
                          <span className="mt-0.5 block text-xs text-zinc-800 leading-relaxed">
                            {val}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-zinc-200 space-y-2.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  Full Conversation Transcript
                </h3>
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {selectedItem.transcript.map((msg) => {
                    const isUser = msg.role === "user";
                    return (
                      <div
                        key={msg.id}
                        className={`rounded-lg px-3.5 py-2.5 text-xs leading-relaxed ${
                          isUser
                            ? "bg-zinc-900 text-white ml-8"
                            : "bg-zinc-100 text-zinc-900 mr-8"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1 opacity-70 text-[10px] font-medium">
                          <span>{isUser ? "Patient" : "VoiceFirst"}</span>
                          {msg.detectedLanguage && (
                            <span>{msg.detectedLanguage}</span>
                          )}
                        </div>
                        <p>{msg.content}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
