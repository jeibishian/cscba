import { useEffect, useMemo, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
} from "recharts";
import { Check, GitCompareArrows, Search, Users, X } from "lucide-react";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import type { ChartConfig } from "@/components/ui/chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { GRADE_OPTIONS } from "@/types/types";
import type { Player } from "@/types/types";
import { cn } from "@/lib/utils";

/** 最多可额外添加的对比球员数（当前球员 + 2 = 3 名同屏对比） */
const MAX_COMPARE = 2;

/** 评级字母 → 数值映射（满分 100） */
const GRADE_SCORE: Record<string, number> = GRADE_OPTIONS.reduce(
  (acc, grade, idx) => {
    // A+ → 100，D- → 30，依次递减
    acc[grade] = Math.round(100 - (idx / (GRADE_OPTIONS.length - 1)) * 70);
    return acc;
  },
  {} as Record<string, number>,
);

function toScore(grade: string | undefined | null): number | null {
  if (!grade) return null;
  return GRADE_SCORE[grade] ?? null;
}

function avg(grades: (string | undefined | null)[]): number | null {
  const scores = grades.map(toScore).filter((s): s is number => s !== null);
  if (scores.length === 0) return null;
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}

function toLetter(score: number | null): string {
  if (score === null) return "—";
  let best: string = GRADE_OPTIONS[0];
  let bestDiff = Number.POSITIVE_INFINITY;
  for (const g of GRADE_OPTIONS) {
    const diff = Math.abs(GRADE_SCORE[g] - score);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = g;
    }
  }
  return best;
}

/** 汇总球员各评级字段为六维数据 */
function buildDimensions(player: Player) {
  return (
    [
      { dimension: "静态天赋", score: avg([player.static_grade]) },
      {
        dimension: "动态天赋",
        score: avg([
          player.power_grade,
          player.stamina_grade,
          player.coord_grade,
        ]),
      },
      {
        dimension: "进攻技术",
        score: avg([
          player.three_grade,
          player.mid_range_grade,
          player.dribble_grade,
          player.pass_grade,
          player.drive_grade,
          player.finish_grade,
        ]),
      },
      {
        dimension: "防守技术",
        score: avg([player.defend_one_grade, player.defend_team_grade]),
      },
      {
        dimension: "战术素养",
        score: avg([player.tactics_grade, player.judge_grade]),
      },
      {
        dimension: "心理素质",
        score: avg([player.score_resist, player.score_emotion]),
      },
    ] as { dimension: string; score: number | null }[]
  ).map((d) => ({ ...d, letter: toLetter(d.score) }));
}

function overallOf(dims: { score: number | null }[]): number | null {
  const scores = dims.map((d) => d.score).filter((s): s is number => s !== null);
  if (scores.length === 0) return null;
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}

/** 对比系列颜色（CSS 变量，亮暗模式自适应） */
const STROKE_COLORS = [
  "hsl(var(--radar-1))",
  "hsl(var(--radar-2))",
  "hsl(var(--radar-3))",
];
const DOT_CLASSES = ["bg-radar-1", "bg-radar-2", "bg-radar-3"];
const TEXT_CLASSES = ["text-radar-1", "text-radar-2", "text-radar-3"];
const SELECTED_ROW_CLASSES = [
  "border-radar-1/50 bg-radar-1/10",
  "border-radar-2/50 bg-radar-2/10",
  "border-radar-3/50 bg-radar-3/10",
];

export function TalentRadarChart({
  player,
  candidates = [],
}: {
  player: Player;
  candidates?: Player[];
}) {
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");
  /** 是否叠加全队平均基准线 */
  const [showTeamAvg, setShowTeamAvg] = useState(false);

  // 切换查看的球员时清空对比选择与基准
  useEffect(() => {
    setCompareIds([]);
    setShowTeamAvg(false);
  }, [player.id]);

  const mainDims = useMemo(() => buildDimensions(player), [player]);
  const mainOverall = useMemo(() => overallOf(mainDims), [mainDims]);
  const mainLetter = toLetter(mainOverall);

  /** 全队平均基准样本 */
  const benchmarkPlayers = useMemo(
    () => (showTeamAvg ? candidates : []),
    [showTeamAvg, candidates],
  );

  /** 平均基准六维（虚线多边形叠加层） */
  const benchmarkDims = useMemo(() => {
    if (benchmarkPlayers.length === 0) return null;
    const allDims = benchmarkPlayers.map((p) => buildDimensions(p));
    return mainDims.map((d, idx) => {
      const scores = allDims
        .map((dims) => dims[idx].score)
        .filter((s): s is number => s !== null);
      const score =
        scores.length > 0
          ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
          : null;
      return { dimension: d.dimension, score, letter: toLetter(score) };
    });
  }, [benchmarkPlayers, mainDims]);

  const benchmarkLabel = "全队平均";

  /** 雷达图系列：当前球员 + 已选对比球员 */
  const series = useMemo(() => {
    const list = [
      {
        key: "s0",
        colorIndex: 0,
        player,
        dims: mainDims,
        overall: mainOverall,
        letter: mainLetter,
      },
    ];
    compareIds.slice(0, MAX_COMPARE).forEach((id, i) => {
      const p = candidates.find((c) => c.id === id);
      if (!p) return;
      const dims = buildDimensions(p);
      const overall = overallOf(dims);
      list.push({
        key: `s${i + 1}`,
        colorIndex: i + 1,
        player: p,
        dims,
        overall,
        letter: toLetter(overall),
      });
    });
    return list;
  }, [player, mainDims, mainOverall, mainLetter, compareIds, candidates]);

  const chartData = useMemo(
    () =>
      mainDims.map((d, idx) => {
        const row: Record<string, string | number | null> = {
          dimension: d.dimension,
        };
        for (const s of series) row[s.key] = s.dims[idx].score;
        if (benchmarkDims) row.benchmark = benchmarkDims[idx].score;
        return row;
      }),
    [mainDims, series, benchmarkDims],
  );

  const chartConfig = useMemo(() => {
    const cfg: ChartConfig = {};
    for (const s of series) {
      cfg[s.key] = { label: s.player.name, color: STROKE_COLORS[s.colorIndex] };
    }
    if (benchmarkDims) {
      cfg.benchmark = {
        label: benchmarkLabel,
        color: "hsl(var(--muted-foreground))",
      };
    }
    return cfg;
  }, [series, benchmarkDims, benchmarkLabel]);

  // 综合评分数值滚动动效（初次加载 0 → 目标值）
  const score = useMotionValue(0);
  const displayScore = useTransform(score, (v) => Math.round(v));
  useEffect(() => {
    const controls = animate(score, mainOverall ?? 0, {
      duration: 1.2,
      delay: 0.2,
      ease: "easeOut",
    });
    return () => controls.stop();
  }, [mainOverall, score]);

  const toggleCompare = (id: number) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= MAX_COMPARE) {
        toast.warning(`最多支持 ${MAX_COMPARE + 1} 名球员同时对比`);
        return prev;
      }
      return [...prev, id];
    });
  };

  const removeCompare = (id: number) => {
    setCompareIds((prev) => prev.filter((x) => x !== id));
  };

  /** 对比弹窗内可选球员列表（排除当前球员，支持搜索） */
  const pickerList = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return candidates
      .filter(
        (c) => c.id !== player.id && (!q || c.name.toLowerCase().includes(q)),
      )
      .map((c) => ({
        player: c,
        letter: toLetter(overallOf(buildDimensions(c))),
      }));
  }, [candidates, pickerSearch, player.id]);

  const comparing = series.length > 1;
  const full = compareIds.length >= MAX_COMPARE;
  const hasCandidates = candidates.some((c) => c.id !== player.id);
  const overallColorClass =
    (mainOverall ?? 0) >= 85
      ? "text-primary"
      : (mainOverall ?? 0) >= 65
        ? "text-chart-2"
        : "text-destructive";

  return (
    <Card className="border-border bg-card">
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0 p-4 md:p-6">
        <CardTitle className="text-base font-semibold text-foreground">
          六维能力雷达图
        </CardTitle>
        <motion.div
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1.1, type: "spring", stiffness: 320, damping: 22 }}
          className="flex shrink-0 items-center gap-2 rounded-md bg-primary/10 px-3 py-1.5"
        >
          <span className="text-xs font-medium text-muted-foreground">
            综合评级
          </span>
          <span className={cn("text-lg font-bold leading-none", overallColorClass)}>
            {mainLetter}
          </span>
          {mainOverall !== null && (
            <span className="text-xs font-medium tabular-nums text-muted-foreground">
              <motion.span>{displayScore}</motion.span> 分
            </span>
          )}
        </motion.div>
      </CardHeader>
      <CardContent className="px-4 pb-4 md:px-6 md:pb-6">
        {/* 图例徽章与对比入口 */}
        <div className="mb-1 flex flex-wrap items-center gap-2">
          {series.map((s, i) => (
            <motion.span
              key={s.key}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + i * 0.12, duration: 0.35, ease: "easeOut" }}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/70 py-1 pl-2.5 pr-2 text-xs font-medium text-foreground"
            >
              <span
                className={cn("h-2 w-2 shrink-0 rounded-full", DOT_CLASSES[s.colorIndex])}
              />
              <span className="max-w-28 truncate">{s.player.name}</span>
              <span className={cn("font-bold", TEXT_CLASSES[s.colorIndex])}>
                {s.letter}
              </span>
              {i > 0 && (
                <button
                  type="button"
                  onClick={() => removeCompare(s.player.id)}
                  aria-label={`移除对比：${s.player.name}`}
                  className="-mr-1 rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </motion.span>
          ))}
          {benchmarkDims && (
            <motion.span
              key="benchmark-badge"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border bg-background/70 py-1 pl-2.5 pr-2 text-xs font-medium text-muted-foreground"
            >
              <span className="h-2 w-2 shrink-0 rounded-full bg-muted-foreground/60" />
              {benchmarkLabel}（{benchmarkPlayers.length} 人）
            </motion.span>
          )}
          {/* 平均基准切换 */}
          {/* 已移除：基准切换按钮组（改为对比列表内选择全队平均） */}
          {series.length < 1 + MAX_COMPARE && hasCandidates && (
            <Button
              variant="outline"
              size="sm"
              className="h-7 rounded-full px-2.5 text-xs"
              onClick={() => setPickerOpen(true)}
            >
              <GitCompareArrows className="mr-1 h-3.5 w-3.5" />
              添加对比
            </Button>
          )}
        </div>

        {/* 雷达图（多边形自中心展开动效） */}
        <ChartContainer
          config={chartConfig}
          className="mt-1 h-[300px] w-full min-w-0"
        >
          <RadarChart data={chartData} outerRadius="70%">
            <PolarGrid stroke="hsl(var(--border))" />
            <PolarAngleAxis
              dataKey="dimension"
              tick={{ fontSize: 12, fill: "hsl(var(--foreground))" }}
            />
            <PolarRadiusAxis
              angle={90}
              domain={[0, 100]}
              tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
              tickCount={5}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            {series.map((s) => (
              <Radar
                key={s.key}
                name={s.player.name}
                dataKey={s.key}
                stroke={`var(--color-${s.key})`}
                fill={`var(--color-${s.key})`}
                fillOpacity={s.colorIndex === 0 ? 0.22 : 0.16}
                strokeWidth={2}
                isAnimationActive
                animationBegin={200}
                animationDuration={1100}
                animationEasing="ease-out"
              />
            ))}
            {benchmarkDims && (
              <Radar
                name={benchmarkLabel}
                dataKey="benchmark"
                stroke="hsl(var(--muted-foreground))"
                fill="hsl(var(--muted-foreground))"
                fillOpacity={0.04}
                strokeWidth={2}
                strokeDasharray="5 3"
                isAnimationActive
                animationBegin={400}
                animationDuration={1100}
                animationEasing="ease-out"
              />
            )}
          </RadarChart>
        </ChartContainer>

        {/* 六维评级对照（对比时展示各球员字母评级） */}
        <div
          className={cn(
            "mt-4 grid gap-3",
            comparing ? "grid-cols-1 md:grid-cols-3" : "grid-cols-2 md:grid-cols-3",
          )}
        >
          {mainDims.map((d, i) => (
            <motion.div
              key={d.dimension}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 + i * 0.08, duration: 0.4, ease: "easeOut" }}
              className="flex items-center justify-between gap-2 rounded-md border border-border bg-background/60 px-3 py-2"
            >
              <span className="min-w-0 truncate text-xs font-medium text-muted-foreground">
                {d.dimension}
              </span>
              <span className="flex shrink-0 items-center gap-2">
                {series.map((s) => (
                  <span key={s.key} className="flex items-center gap-1">
                    <span
                      className={cn("h-1.5 w-1.5 rounded-full", DOT_CLASSES[s.colorIndex])}
                    />
                    <span
                      className={cn(
                        "text-sm font-bold leading-none",
                        TEXT_CLASSES[s.colorIndex],
                      )}
                    >
                      {s.dims[i].letter}
                    </span>
                  </span>
                ))}
                {benchmarkDims && (
                  <span className="flex items-center gap-1" title={benchmarkLabel}>
                    <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60" />
                    <span className="text-sm font-bold leading-none text-muted-foreground">
                      {benchmarkDims[i].letter}
                    </span>
                  </span>
                )}
              </span>
            </motion.div>
          ))}
        </div>
      </CardContent>

      {/* 对比球员选择弹窗 */}
      <Dialog
        open={pickerOpen}
        onOpenChange={(o) => {
          setPickerOpen(o);
          if (!o) setPickerSearch("");
        }}
      >
        <DialogContent className="max-h-[85dvh] max-w-[calc(100%-2rem)] overflow-y-auto p-4 md:max-w-md md:p-6">
          <DialogHeader>
            <DialogTitle>选择对比球员</DialogTitle>
            <DialogDescription>
              最多可选择 {MAX_COMPARE} 名球员与当前球员进行雷达图对比
            </DialogDescription>
          </DialogHeader>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={pickerSearch}
              onChange={(e) => setPickerSearch(e.target.value)}
              placeholder="搜索球员姓名"
              className="pl-9"
            />
          </div>
          {/* 全队平均基准选项 */}
          <button
            type="button"
            onClick={() => setShowTeamAvg((v) => !v)}
            className={cn(
              "flex w-full items-center gap-3 rounded-md border border-dashed px-3 py-2.5 text-left transition-colors",
              showTeamAvg
                ? "border-muted-foreground/60 bg-muted/40"
                : "border-border bg-background hover:bg-muted/60",
            )}
          >
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-dashed border-muted-foreground/60">
              <Users className="h-3 w-3 text-muted-foreground" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-foreground">
                全队平均
              </span>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                全队六维能力均值基准线（用于数据对比参考）
              </span>
            </span>
            {showTeamAvg && <Check className="h-4 w-4 shrink-0 text-foreground" />}
          </button>
          <div className="max-h-72 space-y-2 overflow-y-auto">
            {pickerList.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                未找到可对比的球员
              </p>
            ) : (
              pickerList.map(({ player: p, letter }) => {
                const selIdx = compareIds.indexOf(p.id);
                const selected = selIdx >= 0;
                const colorIndex = selected
                  ? selIdx + 1
                  : full
                    ? -1
                    : compareIds.length + 1;
                return (
                  <button
                    type="button"
                    key={p.id}
                    onClick={() => toggleCompare(p.id)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-md border px-3 py-2.5 text-left transition-colors",
                      selected
                        ? SELECTED_ROW_CLASSES[colorIndex]
                        : "border-border bg-background hover:bg-muted/60",
                      !selected && full && "cursor-not-allowed opacity-50",
                    )}
                  >
                    <span
                      className={cn(
                        "h-2.5 w-2.5 shrink-0 rounded-full",
                        colorIndex >= 0
                          ? DOT_CLASSES[colorIndex]
                          : "bg-muted-foreground/40",
                      )}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">
                        {p.name}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        #{p.jersey_num} · {p.position}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "shrink-0 text-sm font-bold",
                        colorIndex >= 0
                          ? TEXT_CLASSES[colorIndex]
                          : "text-muted-foreground",
                      )}
                    >
                      {letter}
                    </span>
                    {selected && <Check className="h-4 w-4 shrink-0 text-foreground" />}
                  </button>
                );
              })
            )}
          </div>
          <DialogFooter>
            <Button onClick={() => setPickerOpen(false)}>完成</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}