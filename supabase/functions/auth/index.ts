import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

// 简单 token：base64(username:role:timestamp)
function makeToken(username: string, role: string): string {
  const payload = `${username}:${role}:${Date.now()}`;
  return btoa(unescape(encodeURIComponent(payload)));
}

function parseToken(token: string): { username: string; role: string } | null {
  try {
    const decoded = decodeURIComponent(escape(atob(token)));
    const parts = decoded.split(":");
    if (parts.length >= 2) {
      return { username: parts[0], role: parts[1] };
    }
  } catch {
    return null;
  }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/+|\/+$/g, "");
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  try {
    // POST /auth/login
    if (path === "auth/login" && req.method === "POST") {
      const { username, password } = await req.json();
      if (!username || !password) {
        return json({ code: 400, msg: "请输入账号和密码" }, 400);
      }
      const { data } = await supabase
        .from("users")
        .select("id, username, password, role")
        .eq("username", username)
        .maybeSingle();

      if (!data || data.password !== password) {
        return json({ code: 401, msg: "账号或密码错误" }, 200);
      }
      // 记录最后上线时间（非阻塞，失败不影响登录）
      await supabase
        .from("users")
        .update({ last_login_at: new Date().toISOString() })
        .eq("id", data.id);
      const token = makeToken(data.username, data.role);
      return json({
        code: 0,
        msg: "登录成功",
        data: { token, username: data.username, role: data.role },
      });
    }

    // GET /auth/current
    if (path === "auth/current" && req.method === "GET") {
      const auth = req.headers.get("Authorization") || "";
      const token = auth.replace(/^Bearer\s+/i, "");
      const info = parseToken(token);
      if (!info) {
        return json({ code: 401, msg: "未登录或登录已失效" }, 401);
      }
      const { data } = await supabase
        .from("users")
        .select("username, role")
        .eq("username", info.username)
        .eq("role", info.role)
        .maybeSingle();
      if (!data) {
        return json({ code: 401, msg: "用户不存在" }, 401);
      }
      return json({ code: 0, msg: "ok", data });
    }

    // POST /auth/register 注册（初始角色 guest，注册即登录）
    if (path === "auth/register" && req.method === "POST") {
      const { username, password } = await req.json();
      const name = (username || "").trim();
      const pwd = password || "";
      if (!name || !pwd) {
        return json({ code: 400, msg: "请输入用户名和密码" }, 400);
      }
      if (name.toLowerCase() === "owner") {
        return json({ code: 400, msg: "该用户名禁止注册" }, 400);
      }
      if (pwd.length < 6) {
        return json({ code: 400, msg: "密码长度至少为 6 位" }, 400);
      }
      const { data: exist } = await supabase
        .from("users")
        .select("id")
        .eq("username", name)
        .maybeSingle();
      if (exist) {
        return json({ code: 400, msg: "该用户名已被注册" }, 400);
      }
      const { data: created, error: insErr } = await supabase
        .from("users")
        .insert({
          username: name,
          password: pwd,
          role: "guest",
          last_login_at: new Date().toISOString(),
        })
        .select("id, username, role")
        .maybeSingle();
      if (insErr || !created) {
        return json({ code: 500, msg: insErr?.message || "注册失败" }, 500);
      }
      const token = makeToken(created.username, created.role);
      return json({
        code: 0,
        msg: "注册成功",
        data: { token, username: created.username, role: created.role },
      });
    }

    // POST /auth/logout
    if (path === "auth/logout" && req.method === "POST") {
      return json({ code: 0, msg: "已登出" });
    }

    return json({ code: 404, msg: "接口不存在" }, 404);
  } catch (e) {
    return json({ code: 500, msg: String(e) }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}