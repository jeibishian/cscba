import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { login, register } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dribbble, Eye, EyeOff, LogIn, UserPlus } from "lucide-react";

type Mode = "login" | "register";

export default function LoginPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const [mode, setMode] = useState<Mode>("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const switchMode = (next: Mode) => {
    setMode(next);
    setError("");
    setConfirm("");
    setShowPassword(false);
    setShowConfirm(false);
  };

  const handleSubmit = async () => {
    setError("");
    const name = username.trim();
    if (!name || !password.trim()) {
      setError("请输入账号和密码");
      return;
    }

    if (mode === "register") {
      if (name.toLowerCase() === "owner") {
        setError("该用户名禁止注册");
        return;
      }
      if (password.length < 6) {
        setError("密码长度至少为 6 位");
        return;
      }
      if (password !== confirm) {
        setError("两次输入的密码不一致");
        return;
      }
    }

    setSubmitting(true);
    try {
      const data =
        mode === "login"
          ? await login(name, password)
          : await register(name, password);
      setSession(data.token, { username: data.username, role: data.role as never });
      navigate("/", { replace: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : mode === "login" ? "登录失败" : "注册失败");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-secondary p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-sm border border-border bg-inherit bg-cover bg-center bg-no-repeat bg-[url(https://miaoda-edit-image.cdn.bcebos.com/ehxk0sz1id4y/IMG-f2dvxors1pmo.jpg)]">

          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            山政网安学院篮球队
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            队员球员档案 · {mode === "login" ? "登录" : "注册新账号"}
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card p-8 shadow-card">
          <div className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="username" className="text-sm text-foreground">
                账号
              </Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSubmit();
                }}
                placeholder="请输入账号"
                autoComplete="username"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm text-foreground">
                密码
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSubmit();
                  }}
                  placeholder="请输入密码"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  className="pr-10 [::-ms-reveal]:hidden [::-ms-clear]:hidden"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "隐藏密码" : "显示密码"}
                  className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:text-foreground focus:outline-none"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {mode === "register" && (
              <div className="space-y-2">
                <Label htmlFor="confirm" className="text-sm text-foreground">
                  确认密码
                </Label>
                <div className="relative">
                  <Input
                    id="confirm"
                    type={showConfirm ? "text" : "password"}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSubmit();
                    }}
                    placeholder="请再次输入密码"
                    autoComplete="new-password"
                    className="pr-10 [::-ms-reveal]:hidden [::-ms-clear]:hidden"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label={showConfirm ? "隐藏密码" : "显示密码"}
                    className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:text-foreground focus:outline-none"
                  >
                    {showConfirm ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button className="w-full" onClick={handleSubmit} disabled={submitting}>
              {submitting
                ? mode === "login"
                  ? "登录中..."
                  : "注册中..."
                : mode === "login"
                  ? "登录"
                  : "注册并进入"}
            </Button>
          </div>

          <div className="mt-6 border-t border-border pt-4">
            {mode === "login" ? (
              <button
                type="button"
                onClick={() => switchMode("register")}
                className="flex w-full items-center justify-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                <UserPlus className="h-4 w-4" />
                还没有账号？点击注册
              </button>
            ) : (
              <button
                type="button"
                onClick={() => switchMode("login")}
                className="flex w-full items-center justify-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                <LogIn className="h-4 w-4" />
                已有账号？返回登录
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}