import { useEffect, useMemo, useRef, useState } from "react";
import {
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
  Square,
  Swords,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Streamdown } from "streamdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  buildPlayerDimensions,
  getOverallScore,
  parseNumeric,
} from "@/lib/player-stats";
import { sendStreamRequest } from "@/lib/sse";
import { getMainPosition, parsePositions } from "@/types/types";
import type { Player } from "@/types/types";

const DIM_NAMES = [
  "静态天赋",
  "动态天赋",
  "进攻技术",
  "防守技术",
  "战术素养",
  "心理素质",
];

/** 一组球员的平均六维 */
function avgDimensions(list: Player[]) {
  const allDims = list.map((p) => buildPlayerDimensions(p));
  return DIM_NAMES.map((name, idx) => {
    const scores = allDims
      .map((d) => d[idx].score)
      .filter((s): s is number => s !== null);
    return {
      dimension: name,
      score:
        scores.length > 0
          ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
          : 0,
    };
  });
}

/** 一组球员的体测均值 */
function avgMetric(
  list: Player[],
  get: (p: Player) => string | null | undefined,
) {
  const vals = list
    .map((p) => parseNumeric(get(p)))
    .filter((v): v is number => v !== null);
  return vals.length > 0
    ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10
    : null;
}

/** 一组球员的综合评分均值 */
function overallAvg(list: Player[]) {
  const scores = list
    .map(getOverallScore)
    .filter((s): s is number => s !== null);
  return scores.length > 0
    ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
    : null;
}

/** 队伍战力：综合 0.6 + 进攻 0.2 + 防守 0.2 */
function teamPower(list: Player[]) {
  const dims = avgDimensions(list);
  const offense = dims[2].score;
  const defense = dims[3].score;
  const overall = overallAvg(list) ?? 0;
  return 0.6 * overall + 0.2 * offense + 0.2 * defense;
}

interface LineupSimulationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  players: Player[];
}

/** 阵容模拟推演：模拟比赛 + AI 战术分析 */
export function LineupSimulationDialog({
  open,
  onOpenChange,
  players,
}: LineupSimulationDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] max-w-[calc(100%-2rem)] overflow-y-auto p-4 md:max-w-3xl md:p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Users className="h-5 w-5 text-primary" />
            阵容模拟推演
          </DialogTitle>
        </DialogHeader>
        <MatchTab players={players} />
      </DialogContent>
    </Dialog>
  );
}

/** 模拟比赛：手动分配红蓝两队，对比综合能力并计算模拟胜率 */
function MatchTab({ players }: { players: Player[] }) {
  const [redIds, setRedIds] = useState<number[]>([]);
  const [blueIds, setBlueIds] = useState<number[]>([]);
  const [keyword, setKeyword] = useState("");

  const assign = (id: number, side: "red" | "blue") => {
    if (side === "red") {
      setRedIds((prev) => [...prev, id]);
      setBlueIds((prev) => prev.filter((v) => v !== id));
    } else {
      setBlueIds((prev) => [...prev, id]);
      setRedIds((prev) => prev.filter((v) => v !== id));
    }
  };

  const remove = (id: number) => {
    setRedIds((prev) => prev.filter((v) => v !== id));
    setBlueIds((prev) => prev.filter((v) => v !== id));
  };

  const redPlayers = useMemo(
    () => players.filter((p) => redIds.includes(p.id)),
    [players, redIds],
  );
  const bluePlayers = useMemo(
    () => players.filter((p) => blueIds.includes(p.id)),
    [players, blueIds],
  );
  const pool = useMemo(
    () =>
      players.filter(
        (p) => !redIds.includes(p.id) && !blueIds.includes(p.id),
      ),
    [players, redIds, blueIds],
  );

  const filteredPool = useMemo(() => {
    const kw = keyword.trim();
    if (!kw) return pool;
    return pool.filter((p) => p.name.includes(kw));
  }, [pool, keyword]);

  const result = useMemo(() => {
    if (redPlayers.length === 0 || bluePlayers.length === 0) return null;
    const redDims = avgDimensions(redPlayers);
    const blueDims = avgDimensions(bluePlayers);
    const redPower = teamPower(redPlayers);
    const bluePower = teamPower(bluePlayers);
    // 胜率：战力差 logistic 映射，双方之和恒为 100%
    const rawRate = 1 / (1 + Math.exp(-(redPower - bluePower) / 8));
    const redRate = Math.min(97, Math.max(3, Math.round(rawRate * 100)));
    return {
      redDims,
      blueDims,
      redPower,
      bluePower,
      redRate,
      blueRate: 100 - redRate,
      redOverall: overallAvg(redPlayers),
      blueOverall: overallAvg(bluePlayers),
      redHeight: avgMetric(redPlayers, (p) => p.height),
      blueHeight: avgMetric(bluePlayers, (p) => p.height),
      redWeight: avgMetric(redPlayers, (p) => p.weight),
      blueWeight: avgMetric(bluePlayers, (p) => p.weight),
      redArmSpan: avgMetric(redPlayers, (p) => p.arm_span),
      blueArmSpan: avgMetric(bluePlayers, (p) => p.arm_span),
    };
  }, [redPlayers, bluePlayers]);

  /** 胜率展示值（平滑递增动画用） */
  const [dispRate, setDispRate] = useState({ red: 0, blue: 0 });

  useEffect(() => {
    if (!result) {
      setDispRate({ red: 0, blue: 0 });
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const DUR = 1100;
    const from = { red: 0, blue: 0 };
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / DUR);
      const e = 1 - Math.pow(1 - p, 3); // easeOutCubic
      setDispRate({
        red: Math.round(from.red + (result.redRate - from.red) * e),
        blue: Math.round(from.blue + (result.blueRate - from.blue) * e),
      });
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [result]);

  /** 模拟比分：基于双方战力差线性外推（分差越大比分越悬殊），向高比分靠拢 */
  const redScore = useMemo(() => {
    if (!result) return 0;
    return Math.round(68 + result.redRate * 0.5);
  }, [result]);
  const blueScore = useMemo(() => {
    if (!result) return 0;
    return Math.round(68 + result.blueRate * 0.5);
  }, [result]);

  /** 比分数值滚动动画（数字从 0 平滑递增到最终值） */
  const [dispScore, setDispScore] = useState({ red: 0, blue: 0 });
  useEffect(() => {
    setDispScore({ red: 0, blue: 0 });
    if (!result) return;
    let raf = 0;
    const t0 = performance.now();
    const DUR = 900;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / DUR);
      const e = 1 - Math.pow(1 - p, 3); // easeOutCubic
      setDispScore({
        red: Math.round(redScore * e),
        blue: Math.round(blueScore * e),
      });
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [redScore, blueScore]);

  const reset = () => {
    setRedIds([]);
    setBlueIds([]);
    setKeyword("");
  };

  /* ================= AI 战术分析 ================= */
  const [aiContent, setAiContent] = useState("");
  const [aiStreaming, setAiStreaming] = useState(false);
  const aiContentRef = useRef("");
  const aiAbortRef = useRef<AbortController | null>(null);

  // 阵容变化后中断流式并清空已生成的分析
  useEffect(() => {
    aiAbortRef.current?.abort();
    aiContentRef.current = "";
    setAiContent("");
    setAiStreaming(false);
  }, [redPlayers, bluePlayers]);

  /** 构造 AI 分析提示词（红蓝两队全量卡片数据 + 均值对比） */
  const buildAiPrompt = () => {
    /** 球员单项评级标签（如 三分投射 A） */
    const grade = (label: string, val: string) =>
      val?.trim() ? `${label} ${val.trim()}` : null;
    const describeTeam = (list: Player[]) =>
      list
        .map((p) => {
          const positions = parsePositions(p.position);
          const subs = positions.slice(1);
          // 六维雷达数值（该球员六维各维度得分）
          const dims = buildPlayerDimensions(p);
          const dimText = dims
            .map((d) => `${d.dimension} ${d.score ?? "?"}分`)
            .join("、");
          // 关键单项技能评级（技能标签）
          const skills = [
            grade("静态天赋", p.static_grade),
            grade("爆发力", p.power_grade),
            grade("耐力", p.stamina_grade),
            grade("三分投射", p.three_grade),
            grade("中距离投射", p.mid_range_grade),
            grade("持球运球", p.dribble_grade),
            grade("传球组织", p.pass_grade),
            grade("突破能力", p.drive_grade),
            grade("篮下终结", p.finish_grade),
            grade("单防能力", p.defend_one_grade),
            grade("协防能力", p.defend_team_grade),
            grade("战术执行", p.tactics_grade),
            grade("局势判断", p.judge_grade),
            grade("抗压能力", p.score_resist),
            grade("情绪管理", p.score_emotion),
          ]
            .filter(Boolean)
            .join("，");
          return [
            `${p.name}（${p.jersey_num ? `#${p.jersey_num}，` : ""}主位置：${getMainPosition(p.position)}${subs.length ? `，副位置：${subs.join("、")}` : ""}，身高${p.height || "未知"}，体重${p.weight || "未知"}，综合评分${getOverallScore(p) ?? "未知"}，预测得分${Math.round(68 + (getOverallScore(p) ?? 50) * 0.5)}分）`,
            `　六维：${dimText}`,
            skills ? `　技能评级：${skills}` : null,
            p.upper_name?.trim()
              ? `　模板定位：上限 ${p.upper_name.trim()} / 适配 ${p.normal_name?.trim() || "?"} / 下限 ${p.lower_name?.trim() || "?"}`
              : null,
            p.advantages?.trim()
              ? `　优势：${p.advantages.trim().replace(/\s*\n\s*/g, "；")}`
              : null,
            p.disadvantages?.trim()
              ? `　短板：${p.disadvantages.trim().replace(/\s*\n\s*/g, "；")}`
              : null,
          ]
            .filter(Boolean)
            .join("\n");
        })
        .join("\n");
    const dimsText = (dims: { dimension: string; score: number }[]) =>
      dims.map((d) => `${d.dimension}${Math.round(d.score)}分`).join("、");

    return [
      "你是一位专业的大学篮球队战术分析师。请基于红蓝两队的球员实时档案卡片数据（属性数值、六维评分、技能评级、模板定位、优势与短板），分析两队的攻防优劣势与关键对位，并给出战术打法与人员调整建议。",
      "",
      `【红队】${redPlayers.length} 人，模拟胜率 ${result?.redRate ?? 50}%，预测比分 ${Math.round(68 + (result?.redRate ?? 50) * 0.5)} 分：`,
      describeTeam(redPlayers),
      "",
      `红队六维均值：${dimsText(result?.redDims ?? [])}；平均身高${result?.redHeight ?? "未知"}cm，平均体重${result?.redWeight ?? "未知"}kg，平均臂展${result?.redArmSpan ?? "未知"}cm，综合评分均值${result?.redOverall ?? "未知"}，战力 ${result?.redPower?.toFixed(1) ?? "?"} 点`,
      "",
      `【蓝队】${bluePlayers.length} 人，模拟胜率 ${result?.blueRate ?? 50}%，预测比分 ${Math.round(68 + (result?.blueRate ?? 50) * 0.5)} 分：`,
      describeTeam(bluePlayers),
      "",
      `蓝队六维均值：${dimsText(result?.blueDims ?? [])}；平均身高${result?.blueHeight ?? "未知"}cm，平均体重${result?.blueWeight ?? "未知"}kg，平均臂展${result?.blueArmSpan ?? "未知"}cm，综合评分均值${result?.blueOverall ?? "未知"}，战力 ${result?.bluePower?.toFixed(1) ?? "?"} 点`,
      "",
      "要求：1）先总体判断两队实力对比与胜负关键（结合预测比分与胜率）；2）结合各球员的六维评分、技能评级与优势短板，分别指出红队、蓝队的优势与短板；3）进行关键位置对位分析（如控球后卫对位、中锋对位）；4）分别给出针对性的战术建议与人员调整（换人）建议；5）使用中文，条理清晰，总篇幅控制在 600 字以内。",
    ].join("\n");
  };

  /** 触发/停止 AI 分析 */
  const runAiAnalysis = async () => {
    if (aiStreaming) {
      aiAbortRef.current?.abort();
      setAiStreaming(false);
      return;
    }
    if (!result) return;
    aiContentRef.current = "";
    setAiContent("");
    setAiStreaming(true);
    aiAbortRef.current = new AbortController();

    await sendStreamRequest({
      functionName: "lineup-ai-analysis",
      requestBody: {
        messages: [{ role: "user", content: buildAiPrompt() }],
      },
      onData: (data) => {
        if (data === "[DONE]") return;
        try {
          const parsed = JSON.parse(data);
          const chunk = parsed.choices?.[0]?.delta?.content ?? "";
          if (chunk) {
            aiContentRef.current += chunk;
            setAiContent(aiContentRef.current);
          }
        } catch {
          // 跳过无法解析的帧
        }
      },
      onComplete: () => setAiStreaming(false),
      onError: () => {
        setAiStreaming(false);
        toast.error("AI 分析生成失败，请稍后重试");
      },
      signal: aiAbortRef.current.signal,
    });
  };

  return (
    <div className="space-y-4">
      {/* 球员池 */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜索球员姓名..."
              className="pl-9"
            />
          </div>
          <Button variant="outline" size="sm" onClick={reset} className="shrink-0">
            <RotateCcw className="mr-1 h-3.5 w-3.5" />
            清空
          </Button>
        </div>

        <div className="max-h-44 space-y-1.5 overflow-y-auto rounded-lg border border-border/70 bg-muted/20 p-2">
          {filteredPool.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              {pool.length === 0 ? "所有球员已分配完毕" : "未找到匹配球员"}
            </p>
          ) : (
            filteredPool.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 rounded-md border border-border/70 bg-card px-3 py-1.5"
              >
                <span className="min-w-0 truncate text-sm">
                  <span className="font-medium text-foreground">{p.name}</span>
                  <span className="ml-2 text-xs text-muted-foreground">
                    #{p.jersey_num} · {getMainPosition(p.position)}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 border-destructive/40 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => assign(p.id, "red")}
                  >
                    红队
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 border-primary/40 px-2 text-xs text-primary hover:bg-primary/10 hover:text-primary"
                    onClick={() => assign(p.id, "blue")}
                  >
                    蓝队
                  </Button>
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 两队名单 */}
      <div className="grid grid-cols-2 gap-2">
        {(
          [
            { label: "红队", list: redPlayers, removeIds: setRedIds, tone: "destructive" },
            { label: "蓝队", list: bluePlayers, removeIds: setBlueIds, tone: "primary" },
          ] as const
        ).map((side) => (
          <div
            key={side.label}
            className={`min-w-0 rounded-lg border p-3 ${
              side.label === "红队"
                ? "border-destructive/30 bg-destructive/5"
                : "border-primary/30 bg-primary/5"
            }`}
          >
            <div className="mb-2 flex items-center justify-between">
              <span
                className={`text-sm font-semibold ${
                  side.label === "红队" ? "text-destructive" : "text-primary"
                }`}
              >
                {side.label}
              </span>
              <span className="text-xs text-muted-foreground">
                {side.list.length} 人
              </span>
            </div>
            {side.list.length === 0 ? (
              <p className="py-3 text-center text-xs text-muted-foreground/70">
                未分配球员
              </p>
            ) : (
              <div className="space-y-1">
                {side.list.map((p) => (
                  <span
                    key={p.id}
                    className="flex w-full items-center justify-between gap-1 rounded-md border border-border/60 bg-card px-2 py-1 text-xs text-foreground"
                  >
                    <span className="min-w-0 truncate">
                      {p.name}
                      <span className="ml-1 text-muted-foreground">
                        #{p.jersey_num}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => remove(p.id)}
                      className="shrink-0 rounded-full p-0.5 text-muted-foreground hover:text-destructive"
                      aria-label={`移除${p.name}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* 模拟结果 */}
      {!result ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/10 py-10 text-center">
          <Swords className="mb-3 h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            请为红队与蓝队分别分配球员
          </p>
          <p className="mt-1 text-xs text-muted-foreground/70">
            两队均有球员后自动模拟对战胜率
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* 模拟比分与胜率（比分数字滚动 + 胜率平滑递增） */}
          <div className="rounded-lg border border-border/70 bg-background/40 p-4">
            {/* 比分展示：数字滚动动画 */}
            <div className="mb-4 grid grid-cols-3 items-center text-center">
              <div>
                <div className="text-[11px] font-medium text-destructive">
                  红队
                </div>
                <div className="font-mono text-4xl font-bold tabular-nums text-destructive md:text-5xl">
                  {dispScore.red}
                </div>
              </div>
              <div className="text-xs font-semibold tracking-widest text-muted-foreground">
                VS
                <div className="mt-1 text-[10px] font-normal">预测比分</div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-primary">
                  蓝队
                </div>
                <div className="font-mono text-4xl font-bold tabular-nums text-primary md:text-5xl">
                  {dispScore.blue}
                </div>
              </div>
            </div>

            {/* 胜率：百分比与进度条平滑递增 */}
            <div className="mb-2.5 flex items-center justify-between text-sm font-semibold">
              <span className="tabular-nums text-destructive">
                红队 {dispRate.red}%
              </span>
              <span className="flex items-center gap-1 text-muted-foreground">
                <Trophy className="h-4 w-4" />
                模拟胜率
              </span>
              <span className="tabular-nums text-primary">
                {dispRate.blue}% 蓝队
              </span>
            </div>
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-destructive transition-[width] duration-100 ease-linear"
                style={{ width: `${dispRate.red}%` }}
              />
              <div
                className="h-full bg-primary transition-[width] duration-100 ease-linear"
                style={{ width: `${dispRate.blue}%` }}
              />
            </div>
            <p className="mt-2 text-center text-xs text-muted-foreground">
              {Math.abs(result.redPower - result.bluePower) < 2
                ? "双方战力接近，胜负取决于临场发挥"
                : result.redPower > result.bluePower
                  ? `红队综合占优（领先 ${Math.abs(result.redPower - result.bluePower).toFixed(1)} 点战力），模拟胜率更高`
                  : `蓝队综合占优（领先 ${Math.abs(result.redPower - result.bluePower).toFixed(1)} 点战力），模拟胜率更高`}
            </p>
          </div>

          {/* 综合与体测对比 */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { label: "综合评分", red: result.redOverall, blue: result.blueOverall },
              { label: "平均身高 cm", red: result.redHeight, blue: result.blueHeight },
              { label: "平均体重 kg", red: result.redWeight, blue: result.blueWeight },
              { label: "平均臂展 cm", red: result.redArmSpan, blue: result.blueArmSpan },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-border/70 bg-background/50 p-2.5 text-center"
              >
                <p className="text-[11px] text-muted-foreground">{item.label}</p>
                <p className="mt-1 flex items-baseline justify-center gap-1.5 text-lg font-bold">
                  <span className="text-destructive">{item.red ?? "—"}</span>
                  <span className="text-xs font-normal text-muted-foreground">
                    vs
                  </span>
                  <span className="text-primary">{item.blue ?? "—"}</span>
                </p>
              </div>
            ))}
          </div>

          {/* 六维对比（双向条） */}
          <div className="rounded-lg border border-border/70 bg-background/40 p-4">
            <p className="mb-3 text-sm font-medium text-foreground">
              六维能力对比
            </p>
            <div className="space-y-2.5">
              {DIM_NAMES.map((name, idx) => {
                const red = result.redDims[idx].score;
                const blue = result.blueDims[idx].score;
                return (
                  <div key={name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-destructive">
                        {Math.round(red)}
                      </span>
                      <span className="text-muted-foreground">{name}</span>
                      <span className="font-medium text-primary">
                        {Math.round(blue)}
                      </span>
                    </div>
                    <div className="flex h-1.5 w-full items-center gap-0.5">
                      <div className="flex h-full flex-1 justify-end overflow-hidden rounded-l-full bg-muted">
                        <div
                          className="h-full rounded-l-full bg-destructive transition-all duration-500"
                          style={{ width: `${Math.min(100, red)}%` }}
                        />
                      </div>
                      <div className="h-3 w-px shrink-0 bg-border" />
                      <div className="h-full flex-1 overflow-hidden rounded-r-full bg-muted">
                        <div
                          className="h-full rounded-r-full bg-primary transition-all duration-500"
                          style={{ width: `${Math.min(100, blue)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
              <span>■ 红队（{redPlayers.length} 人）</span>
              <span>■ 蓝队（{bluePlayers.length} 人）</span>
            </div>
          </div>

          {/* AI 战术分析 */}
          <div className="rounded-lg border border-primary/30 bg-primary/5 p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                <Sparkles className="h-4 w-4 text-primary" />
                AI 战术分析
              </span>
              <Button
                size="sm"
                variant={aiStreaming ? "outline" : "default"}
                onClick={runAiAnalysis}
                disabled={!result}
                className="h-8 shrink-0 px-3 text-xs"
              >
                {aiStreaming ? (
                  <>
                    <Square className="mr-1 h-3 w-3" />
                    停止生成
                  </>
                ) : aiContent ? (
                  <>
                    <Sparkles className="mr-1 h-3 w-3" />
                    重新生成
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-1 h-3 w-3" />
                    生成分析
                  </>
                )}
              </Button>
            </div>
            {aiContent ? (
              <div className="rounded-md bg-background/70 p-3 text-sm leading-relaxed">
                <Streamdown
                  parseIncompleteMarkdown
                  isAnimating={aiStreaming}
                >
                  {aiContent}
                </Streamdown>
              </div>
            ) : (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                {aiStreaming ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    正在基于当前红蓝两队阵容生成战术分析与调整建议...
                  </>
                ) : (
                  "基于当前红蓝两队阵容数据，AI 将自动生成战术分析与调整建议"
                )}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
