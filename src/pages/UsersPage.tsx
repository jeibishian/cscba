import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { listUsers, setUserRole, deleteUser, fetchLogs } from "@/services/api";
import type { OperationLog } from "@/services/api";
import type { UserAccount } from "@/types/types";
import { ROLE_LABELS } from "@/types/types";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
  Dribbble,
  ArrowLeft,
  LogOut,
  ShieldCheck,
  ShieldOff,
  User,
  Users,
  UserX,
  Eye,
  EyeOff,
  FileClock,
} from "lucide-react";

/** 待确认的角色变更操作 */
interface PendingChange {
  user: UserAccount;
  nextRole: "admin" | "guest";
}

export default function UsersPage() {
  const navigate = useNavigate();
  const { user, isOwner, loading: authLoading, clearSession } = useAuth();
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState<PendingChange | null>(null);
  const [changing, setChanging] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<UserAccount | null>(null);
  const [deleting, setDeleting] = useState(false);
  /** 已切换为明文显示密码的用户 id 集合 */
  const [visiblePasswordIds, setVisiblePasswordIds] = useState<number[]>([]);
  /** 操作日志列表（仅服主可见） */
  const [logs, setLogs] = useState<OperationLog[]>([]);

  useEffect(() => {
    if (!authLoading && isOwner) {
      fetchLogs()
        .then(setLogs)
        .catch(() => {});
    }
  }, [authLoading, isOwner]);

  const togglePasswordVisibility = (id: number) => {
    setVisiblePasswordIds((prev) =>
      prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id],
    );
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listUsers();
      setUsers(data);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "加载失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && isOwner) {
      load();
    }
  }, [authLoading, isOwner, load]);

  // 非服主访问时拦截回主页
  useEffect(() => {
    if (!authLoading && !isOwner) {
      toast.error("仅服主可访问用户管理");
      navigate("/", { replace: true });
    }
  }, [authLoading, isOwner, navigate]);

  const confirmChange = async () => {
    if (!pending) return;
    setChanging(true);
    try {
      const updated = await setUserRole(pending.user.id, pending.nextRole);
      toast.success(pending.nextRole === "admin" ? "任命成功" : "卸任成功");
      setUsers((prev) =>
        prev.map((u) => (u.id === updated.id ? { ...u, ...updated } : u)),
      );
      setPending(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "操作失败");
    } finally {
      setChanging(false);
    }
  };

  /** 服主销户确认：彻底删除该用户账号，无法登录 */
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteUser(deleteTarget.id);
      toast.success(`账号「${deleteTarget.username}」已销户`);
      setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "销户失败");
    } finally {
      setDeleting(false);
    }
  };

  const handleLogout = async () => {
    await clearSession();
    navigate("/login", { replace: true });
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "-";
    return d.toLocaleString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (authLoading || (!authLoading && !isOwner)) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-secondary">
      {/* 顶部导航 */}
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Dribbble className="h-6 w-6 shrink-0 text-foreground" />
            <h1 className="truncate text-lg font-semibold tracking-tight text-foreground">
              用户管理
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <div className="hidden items-center gap-2 text-sm text-muted-foreground sm:flex">
              <User className="h-4 w-4" />
              <span className="font-medium text-foreground">{user?.username}</span>
              <span className="rounded-sm bg-muted px-1.5 py-0.5 text-xs">
                {user ? ROLE_LABELS[user.role] : ""}
              </span>
            </div>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="mr-1 h-4 w-4" />
              登出
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-6">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/")}
              className="shrink-0"
            >
              <ArrowLeft className="mr-1 h-4 w-4" />
              返回
            </Button>
            <h2 className="flex items-center gap-2 truncate text-base font-semibold text-foreground md:text-lg">
              <Users className="h-5 w-5 shrink-0 text-primary" />
              账号列表与角色管理
            </h2>
          </div>
          <span className="shrink-0 text-sm text-muted-foreground">
            共 {users.length} 个账号
          </span>
        </div>

        <div className="rounded-lg border border-border bg-card">
          {loading ? (
            <div className="space-y-3 p-4">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-10 animate-pulse rounded-sm bg-muted" />
              ))}
            </div>
          ) : (
            <div className="w-full max-w-full overflow-x-auto">
              <Table className="[&>div]:max-w-full">
                <TableHeader>
                  <TableRow>
                    <TableHead className="whitespace-nowrap">用户ID</TableHead>
                    <TableHead className="whitespace-nowrap">用户名</TableHead>
                    <TableHead className="whitespace-nowrap">当前角色</TableHead>
                    <TableHead className="whitespace-nowrap">创建时间</TableHead>
                    <TableHead className="whitespace-nowrap">最后上线时间</TableHead>
                    <TableHead className="whitespace-nowrap">登录密码</TableHead>
                    <TableHead className="whitespace-nowrap text-right">
                      角色变更
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((u) => {
                    const isOwnerRow = u.role === "owner";
                    const isPasswordVisible = visiblePasswordIds.includes(u.id);
                    return (
                      <TableRow key={u.id}>
                        <TableCell className="whitespace-nowrap text-muted-foreground">
                          {u.id}
                        </TableCell>
                        <TableCell className="whitespace-nowrap font-medium text-foreground">
                          {u.username}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <Badge variant="outline">{ROLE_LABELS[u.role]}</Badge>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">
                          {formatDate(u.create_time)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">
                          {u.last_login_at ? formatDate(u.last_login_at) : (
                            <span className="text-muted-foreground/70">尚未上线</span>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {isOwnerRow ? (
                            <span className="text-xs text-muted-foreground/70">
                              不可查看
                            </span>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-sm text-foreground">
                                {isPasswordVisible
                                  ? (u.password ?? "—")
                                  : "••••••••"}
                              </span>
                              <button
                                type="button"
                                onClick={() => togglePasswordVisibility(u.id)}
                                aria-label={isPasswordVisible ? "隐藏密码" : "显示密码"}
                                className="flex h-7 w-7 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:text-foreground focus:outline-none"
                              >
                                {isPasswordVisible ? (
                                  <EyeOff className="h-3.5 w-3.5" />
                                ) : (
                                  <Eye className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right">
                          {isOwnerRow ? (
                            <span className="text-xs text-muted-foreground">
                              不可变更
                            </span>
                          ) : (
                            <div className="flex justify-end gap-2">
                              {u.role === "guest" ? (
                                <Button
                                  size="sm"
                                  onClick={() =>
                                    setPending({ user: u, nextRole: "admin" })
                                  }
                                >
                                  <ShieldCheck className="mr-1 h-4 w-4" />
                                  任命管理员
                                </Button>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() =>
                                    setPending({ user: u, nextRole: "guest" })
                                  }
                                >
                                  <ShieldOff className="mr-1 h-4 w-4" />
                                  卸任管理员
                                </Button>
                              )}
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setDeleteTarget(u)}
                                className="text-destructive hover:text-destructive"
                                title="销户"
                              >
                                <UserX className="h-4 w-4" />
                                <span className="sr-only md:not-sr-only md:ml-1">
                                  销户
                                </span>
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </div>

        {/* 操作日志审计（仅服主可见，仅记录管理员操作） */}
        <div className="mt-8">
          <div className="mb-4 flex items-center gap-2">
            <FileClock className="h-5 w-5 text-primary" />
            <h2 className="text-base font-semibold text-foreground md:text-lg">
              操作日志审计
            </h2>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
              仅记录管理员操作 · 共 {logs.length} 条
            </span>
          </div>
          <div className="rounded-lg border border-border bg-card">
            {logs.length === 0 ? (
              <div className="py-12 text-center">
                <FileClock className="mx-auto mb-3 h-8 w-8 text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground">
                  暂无操作日志
                </p>
                <p className="mt-1 text-xs text-muted-foreground/70">
                  管理员新增、编辑或删除球员档案后将自动记录在此
                </p>
              </div>
            ) : (
              <div className="w-full max-w-full overflow-x-auto">
                <Table className="[&>div]:max-w-full">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="whitespace-nowrap">操作人</TableHead>
                      <TableHead className="whitespace-nowrap">操作类型</TableHead>
                      <TableHead className="whitespace-nowrap">涉及球员</TableHead>
                      <TableHead className="whitespace-nowrap">操作详情</TableHead>
                      <TableHead className="whitespace-nowrap">操作时间</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="whitespace-nowrap font-medium text-foreground">
                          {log.operator_name}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <Badge
                            variant="outline"
                            className={
                              log.action === "删除档案"
                                ? "border-destructive/30 bg-destructive/5 text-destructive"
                                : log.action === "新增档案"
                                  ? "border-primary/30 bg-primary/5 text-primary"
                                  : "border-border text-muted-foreground"
                            }
                          >
                            {log.action}
                          </Badge>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-foreground">
                          {log.player_name ?? "—"}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">
                          {log.detail}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">
                          {formatDate(log.created_at)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* 任命/卸任二次确认 */}
      <AlertDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
      >
        <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pending?.nextRole === "admin" ? "任命管理员" : "卸任管理员"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pending
                ? pending.nextRole === "admin"
                  ? `确认任命账号「${pending.user.username}」为管理员？任命后该账号可新增、编辑、删除球员报告。`
                  : `确认卸任账号「${pending.user.username}」的管理员身份？卸任后该账号仅可浏览球员报告。`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={changing}>取消</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); confirmChange(); }} disabled={changing}>
              {changing ? "处理中…" : "确认"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 销户二次确认 */}
      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>确认销户账号</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget
                ? `确定要为账号「${deleteTarget.username}」销户吗？此操作不可撤销，销户后该用户将被彻底删除且无法再登录系统。`
                : ""}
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
              {deleting ? "销户中..." : "确认销户"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
