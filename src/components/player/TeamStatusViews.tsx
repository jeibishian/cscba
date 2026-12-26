import { Dribbble, Plus, RotateCcw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";

interface TeamLoadingViewProps {
  message?: string;
}

/** 球队档案专用加载状态，带篮球脉动与高质感骨架屏 */
export function TeamLoadingView({
  message = "正在加载山政网安学院篮球队档案...",
}: TeamLoadingViewProps) {
  return (
    <div className="space-y-6">
      {/* 动态提示条 */}
      <div className="flex items-center justify-center gap-3 rounded-lg border border-border/80 bg-card/60 p-5 shadow-sm">
        <div className="relative flex h-9 w-9 items-center justify-center">
          <div className="absolute inset-0 animate-ping rounded-full bg-primary/20" />
          <Dribbble className="h-6 w-6 animate-spin text-primary duration-1000" />
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-medium text-foreground">{message}</span>
          <span className="text-xs text-muted-foreground">
            正在读取球员六维能力与体测指标...
          </span>
        </div>
      </div>

      {/* 骨架屏卡片流 */}
      <div className="space-y-4">
        {[1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="rounded-lg border border-border bg-card p-5 shadow-card"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 animate-pulse rounded-full bg-muted" />
                <div className="space-y-2">
                  <div className="h-4 w-28 animate-pulse rounded bg-muted" />
                  <div className="h-3 w-40 animate-pulse rounded bg-muted/60" />
                </div>
              </div>
              <div className="h-6 w-12 animate-pulse rounded bg-muted" />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="h-12 animate-pulse rounded bg-muted/40" />
              <div className="h-12 animate-pulse rounded bg-muted/40" />
              <div className="h-12 animate-pulse rounded bg-muted/40" />
              <div className="h-12 animate-pulse rounded bg-muted/40" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

interface TeamEmptyViewProps {
  isFiltered: boolean;
  search?: string;
  position?: string;
  canManage?: boolean;
  onResetFilters: () => void;
  onAddPlayer: () => void;
}

/** 球队档案空状态：区分「全队暂无档案」与「条件筛选无匹配」 */
export function TeamEmptyView({
  isFiltered,
  search,
  position,
  canManage,
  onResetFilters,
  onAddPlayer,
}: TeamEmptyViewProps) {
  if (isFiltered) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card p-10 text-center shadow-sm md:p-14">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-muted/80 text-muted-foreground">
          <Search className="h-6 w-6" />
        </div>
        <h3 className="text-base font-semibold text-foreground">
          未找到符合条件的队员档案
        </h3>
        <p className="mt-1.5 max-w-sm text-xs text-muted-foreground">
          当前检索
          {search ? `「${search}」` : ""}
          {position && position !== "all" ? ` 位置「${position}」` : ""}
          下暂无匹配球员，请尝试更换关键词或重置筛选条件。
        </p>
        <div className="mt-5 flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={onResetFilters}>
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
            重置筛选条件
          </Button>
          {canManage && (
            <Button size="sm" onClick={onAddPlayer}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              录入该球员档案
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card p-10 text-center shadow-sm md:p-16">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-border bg-secondary text-foreground">
        <Dribbble className="h-8 w-8" />
      </div>
      <h3 className="text-lg font-semibold text-foreground">
        山政网安学院篮球队 · 暂无队员档案
      </h3>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        档案库中尚未录入球员信息。录入后系统将自动生成体测矩阵、六维能力雷达图及全队数据看板。
      </p>
      {canManage ? (
        <div className="mt-6">
          <Button onClick={onAddPlayer}>
            <Plus className="mr-1.5 h-4 w-4" />
            录入首位队员档案
          </Button>
        </div>
      ) : (
        <p className="mt-4 text-xs text-muted-foreground">
          请联系教练或管理员（admin / owner）录入队员档案
        </p>
      )}
    </div>
  );
}
