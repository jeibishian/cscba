import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useDebounce } from "@/hooks/use-debounce";
import {
  fetchPlayers,
  deletePlayer,
} from "@/services/api";
import type { Player } from "@/types/types";
import { POSITION_OPTIONS, ROLE_LABELS, getMainPosition } from "@/types/types";
import { GradeTag } from "@/components/common/GradeTag";
import { PlayerDetailContent } from "@/components/player/PlayerDetailContent";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  LogOut,
  User,
  Users,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { TeamDashboard } from "@/components/team/TeamDashboard";
import { LineupSimulationDialog } from "@/components/team/LineupSimulationDialog";
import { TeamEmptyView, TeamLoadingView } from "@/components/player/TeamStatusViews";
import { sortPlayers } from "@/lib/player-stats";
import type { SortKey, SortOrder } from "@/lib/player-stats";

export default function HomePage() {
  const navigate = useNavigate();
  const { user, canManage, isOwner, clearSession } = useAuth();
  const [players, setPlayers] = useState<Player[]>([]);
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const [position, setPosition] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("jersey");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [selected, setSelected] = useState<Player | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Player | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [lineupOpen, setLineupOpen] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const data = await fetchPlayers();
      setAllPlayers(data);
    } catch {
      // ignore
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchPlayers({
        name: debouncedSearch,
        position,
      });
      setPlayers(data);
      if (!debouncedSearch && (!position || position === "all")) {
        setAllPlayers(data);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "加载失败");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, position]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    load();
  }, [load]);

  const openDetail = (p: Player) => {
    setSelected(p);
    setDetailOpen(true);
  };

  const handleEdit = (p: Player) => {
    setDetailOpen(false);
    navigate(`/players/${p.id}/edit`);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deletePlayer(deleteTarget.id);
      toast.success("删除成功");
      setDeleteTarget(null);
      load();
      loadAll();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "删除失败");
    } finally {
      setDeleting(false);
    }
  };

  const handleLogout = async () => {
    await clearSession();
    navigate("/login", { replace: true });
  };

  const positions = useMemo(() => POSITION_OPTIONS, []);

  /** 档案列表排序：支持按球衣号、评级、身高、体重、姓名自定义多维度升降序 */
  const sortedPlayers = useMemo(() => {
    return sortPlayers(players, sortKey, sortOrder);
  }, [players, sortKey, sortOrder]);

  const isFiltered = Boolean(debouncedSearch.trim() || (position && position !== "all"));

  const handleResetFilters = () => {
    setSearch("");
    setPosition("all");
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-secondary">
      {/* 顶部导航 */}
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {/* 学院院徽品牌标识 */}
            <img
              src="https://miaoda-edit-image.cdn.bcebos.com/ehxk0sz1id4y/IMG-f2dur5nsn4sg.jpg"
              alt="网络空间安全学院院徽"
              className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-primary/20"
              onError={(e) => {
                // 院徽加载失败时回退为图标，保留品牌占位
                (e.target as HTMLImageElement).style.display = "none";
              }}
              data-editor-config="%7B%22defaultSrc%22%3A%22https%3A%2F%2Fmiaoda-edit-image.cdn.bcebos.com%2Fehxk0sz1id4y%2FIMG-f2dur5nsn4sg.jpg%22%7D" />
            <h1 className="truncate text-lg font-semibold tracking-tight text-foreground">
              网络空间安全学院
              <span className="hidden font-normal text-muted-foreground md:inline">
                · 篮球队球员档案
              </span>
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <div className="hidden items-center gap-2 text-sm text-muted-foreground md:flex">
              <User className="h-4 w-4" />
              <span className="font-medium text-foreground">{user?.username}</span>
              <span className="rounded-sm bg-muted px-1.5 py-0.5 text-xs">
                {user ? ROLE_LABELS[user.role] : ""}
              </span>
            </div>
            {isOwner && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/users")}
              >
                <Users className="mr-1 h-4 w-4" />
                <span className="hidden md:inline">用户管理</span>
                <span className="sr-only md:hidden">用户管理</span>
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="mr-1 h-4 w-4" />
              登出
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 md:px-6 md:py-6">
        {/* 球队数据看板 */}
        <TeamDashboard players={allPlayers.length > 0 ? allPlayers : players} />

        {/* 工具栏与排序控制区 */}
        <div className="mb-6 flex flex-col gap-3 rounded-lg border border-border bg-card p-3 shadow-sm md:p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            {/* 搜索与位置筛选 */}
            <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="搜索球员姓名..."
                  className="pl-9"
                />
              </div>
              <Select value={position} onValueChange={setPosition}>
                <SelectTrigger className="w-full sm:w-40">
                  <SelectValue placeholder="场上位置" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部位置</SelectItem>
                  {positions.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 新增按钮 */}
            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant="outline"
                onClick={() => setLineupOpen(true)}
                className="shrink-0"
              >
                <Users className="mr-1.5 h-4 w-4" />
                阵容推演
              </Button>
              {canManage && (
                <Button
                  onClick={() => navigate("/players/new")}
                  className="shrink-0"
                >
                  <Plus className="mr-1.5 h-4 w-4" />
                  新增球员档案
                </Button>
              )}
            </div>
          </div>

          {/* 自定义排序规则控制条 */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <ArrowUpDown className="h-3.5 w-3.5 text-primary" />
              <span className="font-medium text-foreground">排序规则:</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={sortKey}
                onValueChange={(val) => setSortKey(val as SortKey)}
              >
                <SelectTrigger className="h-8 w-32 text-xs">
                  <SelectValue placeholder="排序维度" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="jersey">球衣号码</SelectItem>
                  <SelectItem value="grade">综合评级</SelectItem>
                  <SelectItem value="height">球员身高</SelectItem>
                  <SelectItem value="weight">球员体重</SelectItem>
                  <SelectItem value="name">球员姓名</SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
                }
                className="h-8 gap-1.5 px-2.5 text-xs font-normal"
                title={`当前为${sortOrder === "asc" ? "升序" : "降序"}，点击切换`}
              >
                {sortOrder === "asc" ? (
                  <>
                    <ArrowUp className="h-3.5 w-3.5 text-primary" />
                    <span>升序</span>
                  </>
                ) : (
                  <>
                    <ArrowDown className="h-3.5 w-3.5 text-primary" />
                    <span>降序</span>
                  </>
                )}
              </Button>

              <span className="hidden text-xs text-muted-foreground sm:inline">
                共 {sortedPlayers.length} 份档案
              </span>
            </div>
          </div>
        </div>

        {/* 列表渲染与空/加载状态 */}
        {loading ? (
          <TeamLoadingView />
        ) : sortedPlayers.length === 0 ? (
          <TeamEmptyView
            isFiltered={isFiltered}
            search={debouncedSearch}
            position={position}
            canManage={canManage}
            onResetFilters={handleResetFilters}
            onAddPlayer={() => navigate("/players/new")}
          />
        ) : (
          <div className="space-y-4">
            {sortedPlayers.map((p) => (
              <PlayerCard
                key={p.id}
                player={p}
                canManage={canManage}
                onClick={() => openDetail(p)}
                onEdit={() => handleEdit(p)}
                onDelete={() => setDeleteTarget(p)}
              />
            ))}
          </div>
        )}
      </main>
      {/* 页脚：学院品牌展示 */}
      <footer className="mt-auto border-t border-border bg-primary text-primary-foreground">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-2 px-4 py-6 text-center md:flex-row md:justify-between md:px-6 md:text-left">
          <div className="flex items-center gap-3">
            <img
              src="https://miaoda-edit-image.cdn.bcebos.com/ehxk0sz1id4y/IMG-f2dv18phd88w.jpg"
              alt="网络空间安全学院院徽"
              className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-white/40"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
              data-editor-config="%7B%22defaultSrc%22%3A%22https%3A%2F%2Fmiaoda-edit-image.cdn.bcebos.com%2Fehxk0sz1id4y%2FIMG-f2dv18phd88w.jpg%22%7D" />
            <div>
              <p className="text-sm font-semibold">网络空间安全学院</p>
              <p className="text-xs opacity-80">篮球队球员档案管理系统</p>
            </div>
          </div>
          <p className="text-xs opacity-70">{"© 2026 山东政法学院 · 网络空间安全学院篮球队球员档案"}</p>
        </div>
      </footer>
      {/* 阵容模拟推演弹窗 */}
      <LineupSimulationDialog
        open={lineupOpen}
        onOpenChange={setLineupOpen}
        players={allPlayers.length > 0 ? allPlayers : players}
      />
      {/* 详情弹窗 */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-h-[90dvh] max-w-[calc(100%-2rem)] overflow-y-auto p-4 md:max-w-3xl md:p-6">
          <DialogHeader>
            <DialogTitle className="text-xl">
              {selected?.name} · 球员档案
            </DialogTitle>
          </DialogHeader>
          {selected && (
            <PlayerDetailContent player={selected} players={sortedPlayers} />
          )}
          {canManage && selected && (
            <div className="mt-2 flex justify-end border-t border-border pt-4">
              <Button onClick={() => handleEdit(selected)}>
                <Pencil className="mr-1 h-4 w-4" />
                编辑档案
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
      {/* 删除确认 */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
      >
        <AlertDialogContent className="max-w-[calc(100%-2rem)] p-4 md:max-w-md md:p-6">
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除球员「{deleteTarget?.name}」的档案吗？此操作不可撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                confirmDelete();
              }}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? "删除中..." : "确认删除"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function PlayerCard({
  player,
  canManage,
  onClick,
  onEdit,
  onDelete,
}: {
  player: Player;
  canManage: boolean;
  onClick: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className="group cursor-pointer rounded-lg border border-border bg-card p-5 shadow-card transition-[transform,box-shadow,border-color,filter] duration-200 ease-in-out hover:-translate-y-1 hover:shadow-hover hover:border-foreground/15 hover:brightness-[1.01] hover:will-change-transform active:translate-y-0 active:scale-[0.995]"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3">
            <h3 className="truncate text-lg font-semibold text-foreground transition-colors duration-200 group-hover:text-primary">
              {player.name}
            </h3>
            <span className="shrink-0 rounded-sm bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
              #{player.jersey_num}
            </span>
            <span className="shrink-0 text-xs text-muted-foreground">
              {getMainPosition(player.position)}
            </span>
          </div>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm md:mt-3 text-muted-foreground">
            <span>
              身高 <span className="font-medium text-foreground">{player.height}</span>
            </span>
            <span>
              体重 <span className="font-medium text-foreground">{player.weight}</span>
            </span>
            <span>
              臂展 <span className="font-medium text-foreground">{player.arm_span}</span>
            </span>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 md:mt-3">
            <span className="text-xs text-muted-foreground">静态天赋</span>
            <GradeTag grade={player.static_grade} />
          </div>
        </div>

        {canManage && (
          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
            >
              <Pencil className="h-3.5 w-3.5 md:mr-1" />
              <span className="sr-only md:not-sr-only">编辑</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="text-destructive hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5 md:mr-1" />
              <span className="sr-only md:not-sr-only">删除</span>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}