import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

function parseToken(token: string): { username: string; role: string } | null {
  try {
    const decoded = decodeURIComponent(escape(atob(token)));
    const parts = decoded.split(":");
    if (parts.length >= 2) return { username: parts[0], role: parts[1] };
  } catch {
    return null;
  }
  return null;
}

async function getCurrentUser(supabase: ReturnType<typeof createClient>, req: Request) {
  const auth = req.headers.get("Authorization") || "";
  const token = auth.replace(/^Bearer\s+/i, "");
  const info = parseToken(token);
  if (!info) return null;
  const { data } = await supabase
    .from("users")
    .select("id, username, role")
    .eq("username", info.username)
    .eq("role", info.role)
    .maybeSingle();
  return data;
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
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

  const user = await getCurrentUser(supabase, req);
  if (!user) {
    return json({ code: 401, msg: "未登录或登录已失效" }, 401);
  }

  // 仅服主可管理用户角色
  if (user.role !== "owner") {
    return json({ code: 403, msg: "仅服主可管理管理员" }, 403);
  }

  try {
    // GET /users 账号列表（含最后上线时间与密码，仅服主可见）
    if (path === "users" && req.method === "GET") {
      const { data, error } = await supabase
        .from("users")
        .select("id, username, role, password, create_time, last_login_at")
        .order("id", { ascending: true });
      if (error) return json({ code: 500, msg: error.message }, 500);
      return json({ code: 0, msg: "ok", data: Array.isArray(data) ? data : [] });
    }

    // PUT /users/:id/role 任命/卸任管理员
    const roleMatch = path.match(/^users\/(\d+)\/role$/);
    if (roleMatch && req.method === "PUT") {
      const id = Number(roleMatch[1]);
      const body = await req.json();
      const targetRole = body?.role;

      // 仅允许 guest↔admin 流转
      if (targetRole !== "admin" && targetRole !== "guest") {
        return json({ code: 400, msg: "非法的目标角色" }, 400);
      }

      const { data: target } = await supabase
        .from("users")
        .select("id, username, role")
        .eq("id", id)
        .maybeSingle();
      if (!target) {
        return json({ code: 404, msg: "账号不存在" }, 404);
      }
      if (target.role === "owner") {
        return json({ code: 403, msg: "不能变更服主角色" }, 403);
      }
      if (target.role === targetRole) {
        return json({ code: 400, msg: "该账号已处于此角色" }, 400);
      }

      const { data, error } = await supabase
        .from("users")
        .update({ role: targetRole })
        .eq("id", id)
        .select("id, username, role, create_time, last_login_at")
        .maybeSingle();
      if (error) return json({ code: 500, msg: error.message }, 500);
      return json({
        code: 0,
        msg: targetRole === "admin" ? "任命成功" : "卸任成功",
        data,
      });
    }

    // DELETE /users/:id 销户（删除账号，仅服主可执行，不能删除服主自身）
    const deleteMatch = path.match(/^users\/(\d+)$/);
    if (deleteMatch && req.method === "DELETE") {
      const id = Number(deleteMatch[1]);

      const { data: target } = await supabase
        .from("users")
        .select("id, username, role")
        .eq("id", id)
        .maybeSingle();
      if (!target) {
        return json({ code: 404, msg: "账号不存在" }, 404);
      }
      if (target.role === "owner") {
        return json({ code: 403, msg: "不能删除服主账号" }, 403);
      }
      if (user.id === id) {
        return json({ code: 403, msg: "不能删除当前登录的服主账号" }, 403);
      }

      const { error } = await supabase.from("users").delete().eq("id", id);
      if (error) return json({ code: 500, msg: error.message }, 500);
      return json({ code: 0, msg: "销户成功" });
    }

    // GET /logs 操作日志（仅服主可查，按时间倒序）
    if (path === "logs" && req.method === "GET") {
      const { data, error } = await supabase
        .from("operation_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) return json({ code: 500, msg: error.message }, 500);
      return json({ code: 0, msg: "ok", data: Array.isArray(data) ? data : [] });
    }

    return json({ code: 404, msg: "接口不存在" }, 404);
  } catch (e) {
    return json({ code: 500, msg: String(e) }, 500);
  }
});
