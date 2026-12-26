import { useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Dribbble,
  Ruler,
  ShieldAlert,
  Users,
  Weight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { calculateTeamStats, getOverallLetter } from "@/lib/player-stats";
import { getMainPosition } from "@/types/types";
import type { Player } from "@/types/types";

interface TeamDashboardProps {
  players: Player[];
}

export function TeamDashboard({ players }: TeamDashboardProps) {
  const [expanded, setExpanded] = useState(false);
  const [drillPosition, setDrillPosition] = useState<string | null>(null);
  const [drillTier, setDrillTier] = useState<string | null>(null);
  const stats = useMemo(() => calculateTeamStats(players), [players]);

  /** 位置下钻名单：主位置为该位置的球员 */
  const positionDetail = useMemo(() => {
    if (!drillPosition) return [];
    return players.filter((p) => getMainPosition(p.position) === drillPosition);
  }, [players, drillPosition]);

  /** 梯队下钻名单：综合评级字母档位匹配的球员 */
  const tierDetail = useMemo(() => {
    if (!drillTier) return [];
    return players.filter(
      (p) => getOverallLetter(p).charAt(0).toUpperCase() === drillTier,
    );
  }, [players, drillTier]);

  /** 球员明细行（下钻展开时展示） */
  const DetailList = ({ list }: { list: Player[] }) => (
    <div className="mt-3 space-y-1.5 rounded-md border border-border/60 bg-card p-2">
      {list.length === 0 ? (
        <p className="py-3 text-center text-xs text-muted-foreground">
          暂无符合条件的球员数据
        </p>
      ) : (
        list.map((p) => (
          <div
            key={p.id}
            className="flex items-center justify-between gap-2 rounded-md bg-background/60 px-2.5 py-1.5 text-xs"
          >
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="truncate font-medium text-foreground">
                {p.name}
              </span>

            </span>

          </div>
        ))
      )}
    </div>
  );

  return (
    <Card className="mb-6 overflow-hidden border-border bg-card shadow-sm transition-all">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 bg-muted/30 px-4 py-3 md:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-primary text-primary-foreground">
            <BarChart3 className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <CardTitle className="text-base font-semibold text-foreground">
                山政网安学院篮球队 · 数据看板
              </CardTitle>
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                在册 {stats.total} 人
              </span>
            </div>
            <p className="hidden text-xs text-muted-foreground md:block">
              全队体测均值、六维量化能力与阵容梯队统计
            </p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setExpanded((v) => !v)}
          className="h-8 gap-1 px-2.5 text-xs text-muted-foreground hover:text-foreground"
        >
          {expanded ? (
            <>
              <span>收起看板</span>
              <ChevronUp className="h-3.5 w-3.5" />
            </>
          ) : (
            <>
              <span>展开看板</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </>
          )}
        </Button>
      </CardHeader>

      {expanded && (
        <CardContent className="space-y-5 p-4 md:p-6">
          {stats.total === 0 ? (
            <div className="py-6 text-center text-sm text-muted-foreground">
              暂无已录入的队员数据，添加队员后将自动生成球队全景统计看板
            </div>
          ) : (
            <>
              {/* 第一行：4 个核心体测与阵容指标卡片 */}
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
                <div className="flex flex-col justify-between rounded-lg border border-border/70 bg-background/50 p-3.5">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="text-xs">球队总阵容</span>
                    <Users className="h-4 w-4" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-2xl font-bold tracking-tight text-foreground">
                      {stats.total}
                    </span>
                    <span className="text-xs text-muted-foreground">名队员</span>
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    涵盖 {stats.positionCounts.length} 个场上位置
                  </p>
                </div>

                <div className="flex flex-col justify-between rounded-lg border border-border/70 bg-background/50 p-3.5">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="text-xs">平均身高</span>
                    <Ruler className="h-4 w-4" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-2xl font-bold tracking-tight text-foreground">
                      {stats.avgHeight ?? "—"}
                    </span>
                    <span className="text-xs text-muted-foreground">cm</span>
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    全队身高基准线
                  </p>
                </div>

                <div className="flex flex-col justify-between rounded-lg border border-border/70 bg-background/50 p-3.5">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="text-xs">平均体重</span>
                    <Weight className="h-4 w-4" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-2xl font-bold tracking-tight text-foreground">
                      {stats.avgWeight ?? "—"}
                    </span>
                    <span className="text-xs text-muted-foreground">kg</span>
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    力量与对抗基础
                  </p>
                </div>

                <div className="flex flex-col justify-between rounded-lg border border-border/70 bg-background/50 p-3.5">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="text-xs">全队平均臂展</span>
                    <Activity className="h-4 w-4" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-2xl font-bold tracking-tight text-foreground">
                      {stats.avgArmSpan ?? "—"}
                    </span>
                    <span className="text-xs text-muted-foreground">cm</span>
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    防守与终结覆盖面
                  </p>
                </div>
              </div>

              {/* 第二行：左侧六维能力均值、右侧位置分布与梯队构成 */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* 六维能力全队平均水平 */}
                <div className="rounded-lg border border-border/70 bg-background/40 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                      <Dribbble className="h-4 w-4 text-primary" />
                      全队六维能力均值
                    </div>
                    {stats.overallTeamScore !== null && (
                      <div className="flex items-center gap-1 text-xs">
                        <span className="text-muted-foreground">综合评级:</span>
                        <span className="font-bold text-primary">
                          {stats.overallTeamLetter}
                        </span>
                        <span className="text-muted-foreground">
                          ({stats.overallTeamScore}分)
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="space-y-2.5">
                    {stats.dimensionAverages.map((dim) => (
                      <div key={dim.dimension} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">
                            {dim.dimension}
                          </span>
                          <span className="font-medium text-foreground">
                            {dim.score > 0 ? `${dim.score} 分` : "—"}{" "}
                            <span className="text-muted-foreground">
                              ({dim.letter})
                            </span>
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary transition-all duration-500"
                            style={{
                              width: `${Math.min(100, Math.max(0, dim.score))}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 场上位置结构与评级梯队 */}
                <div className="space-y-4">
                  {/* 场上位置分布（按主位置统计，点击下钻查看名单） */}
                  <div className="rounded-lg border border-border/70 bg-background/40 p-4">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                        <ShieldAlert className="h-4 w-4 text-primary" />
                        场上位置阵容构成
                      </div>
                      <span className="text-[10px] text-muted-foreground">
                        点击位置查看球员明细
                      </span>
                    </div>
                    {stats.positionCounts.length === 0 ? (
                      <p className="text-xs text-muted-foreground">暂无位置数据</p>
                    ) : (
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {stats.positionCounts.map((pos) => (
                          <div key={pos.position} className="min-w-0">
                            <button
                              type="button"
                              onClick={() =>
                                setDrillPosition((v) =>
                                  v === pos.position ? null : pos.position,
                                )
                              }
                              className={`flex w-full flex-col rounded-md border p-2 text-center transition-colors ${
                                drillPosition === pos.position
                                  ? "border-primary bg-primary/5"
                                  : "border-border/60 bg-card hover:border-primary/40 hover:bg-primary/5"
                              }`}
                            >
                              <span className="truncate text-xs font-medium text-foreground">
                                {pos.position}
                              </span>
                              <span className="mt-0.5 text-base font-bold text-primary">
                                {pos.count}{" "}
                                <span className="text-[10px] font-normal text-muted-foreground">
                                  人 ({pos.percentage}%)
                                </span>
                              </span>
                            </button>
                            {drillPosition === pos.position && (
                              <DetailList list={positionDetail} />
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 综合评级分布（点击下钻查看名单） */}
                  <div className="rounded-lg border border-border/70 bg-background/40 p-4">
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-foreground">
                        综合评级梯队分布
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        点击梯队查看球员明细
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {stats.gradeDistribution.map((tier) => (
                        <div key={tier.tier} className="min-w-0">
                          <button
                            type="button"
                            onClick={() =>
                              setDrillTier((v) =>
                                v === tier.tier ? null : tier.tier,
                              )
                            }
                            className={`w-full rounded-md border p-2 text-center transition-colors ${
                              drillTier === tier.tier
                                ? "border-primary bg-primary/5"
                                : "border-border/60 bg-card hover:border-primary/40 hover:bg-primary/5"
                            }`}
                          >
                            <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                              <span
                                className={`h-2 w-2 rounded-full ${tier.colorClass}`}
                              />
                              <span>{tier.tier} 档</span>
                            </div>
                            <div className="mt-1 text-sm font-bold text-foreground">
                              {tier.count}{" "}
                              <span className="text-[10px] font-normal text-muted-foreground">
                                人
                              </span>
                            </div>
                            <div className="text-[10px] text-muted-foreground">
                              {tier.percentage}%
                            </div>
                          </button>
                          {drillTier === tier.tier && (
                            <DetailList list={tierDetail} />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </CardContent>
      )}
    </Card>
  );
}
