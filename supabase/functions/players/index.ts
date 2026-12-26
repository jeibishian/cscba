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

const PLAYER_COLUMNS =
  "id, name, jersey_num, position, height, weight, arm_span, static_grade, power_grade, stamina_grade, coord_grade, three_grade, mid_range_grade, dribble_grade, pass_grade, drive_grade, finish_grade, defend_one_grade, defend_team_grade, tactics_grade, judge_grade, score_resist, score_emotion, advantages, disadvantages, upper_name, normal_name, lower_name, summary, train_direction, team_position, create_time, update_time";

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

  const canManage = user.role === "owner" || user.role === "admin";

  try {
    // GET /players (列表，支持 name 搜索、position 筛选)
    if (path === "players" && req.method === "GET") {
      let query = supabase.from("players").select(PLAYER_COLUMNS);
      const name = url.searchParams.get("name");
      const position = url.searchParams.get("position");
      if (name && name.trim()) {
        query = query.ilike("name", `%${name.trim()}%`);
      }
      if (position && position.trim() && position !== "all") {
        // 多位置球员以逗号分隔存储，使用包含匹配
        query = query.ilike("position", `%${position.trim()}%`);
      }
      const { data, error } = await query
        .order("create_time", { ascending: false })
        .limit(200);
      if (error) return json({ code: 500, msg: error.message }, 500);
      return json({ code: 0, msg: "ok", data: Array.isArray(data) ? data : [] });
    }

    // GET /players/:id
    const detailMatch = path.match(/^players\/(\d+)$/);
    if (detailMatch && req.method === "GET") {
      const id = Number(detailMatch[1]);
      const { data, error } = await supabase
        .from("players")
        .select(PLAYER_COLUMNS)
        .eq("id", id)
        .maybeSingle();
      if (error) return json({ code: 500, msg: error.message }, 500);
      if (!data) return json({ code: 404, msg: "球员报告不存在" }, 404);
      return json({ code: 0, msg: "ok", data });
    }

    // POST /players (新增)
    if (path === "players" && req.method === "POST") {
      if (!canManage) return json({ code: 403, msg: "无权限操作" }, 403);
      const body = await req.json();
      const { data, error } = await supabase
        .from("players")
        .insert(body)
        .select(PLAYER_COLUMNS)
        .maybeSingle();
      if (error) return json({ code: 500, msg: error.message }, 500);
      // 记录操作日志（仅记录管理员，不记录服主）
      if (user.role === "admin") {
        await supabase.from("operation_logs").insert({
          operator_id: user.id,
          operator_name: user.username,
          operator_role: user.role,
          action: "新增档案",
          player_id: data?.id,
          player_name: data?.name,
          detail: `新增球员档案「${data?.name ?? ""}」`,
        });
      }
      return json({ code: 0, msg: "新增成功", data });
    }

    // PUT /players/:id (修改)
    const editMatch = path.match(/^players\/(\d+)$/);
    if (editMatch && req.method === "PUT") {
      if (!canManage) return json({ code: 403, msg: "无权限操作" }, 403);
      const id = Number(editMatch[1]);
      const body = await req.json();
      const { data, error } = await supabase
        .from("players")
        .update({ ...body, update_time: new Date().toISOString() })
        .eq("id", id)
        .select(PLAYER_COLUMNS)
        .maybeSingle();
      if (error) return json({ code: 500, msg: error.message }, 500);
      if (!data) return json({ code: 404, msg: "球员报告不存在" }, 404);
      // 记录操作日志（仅记录管理员，不记录服主）
      if (user.role === "admin") {
        await supabase.from("operation_logs").insert({
          operator_id: user.id,
          operator_name: user.username,
          operator_role: user.role,
          action: "编辑档案",
          player_id: id,
          player_name: data?.name,
          detail: `编辑球员档案「${data?.name ?? ""}」`,
        });
      }
      return json({ code: 0, msg: "修改成功", data });
    }

    // DELETE /players/:id (删除)
    const delMatch = path.match(/^players\/(\d+)$/);
    if (delMatch && req.method === "DELETE") {
      if (!canManage) return json({ code: 403, msg: "无权限操作" }, 403);
      const id = Number(delMatch[1]);
      // 记录操作日志（仅记录管理员，不记录服主）
      if (user.role === "admin") {
        const { data: target } = await supabase
          .from("players")
          .select("id, name")
          .eq("id", id)
          .maybeSingle();
        await supabase.from("operation_logs").insert({
          operator_id: user.id,
          operator_name: user.username,
          operator_role: user.role,
          action: "删除档案",
          player_id: id,
          player_name: target?.name,
          detail: `删除球员档案「${target?.name ?? id}」`,
        });
      }
      const { error } = await supabase.from("players").delete().eq("id", id);
      if (error) return json({ code: 500, msg: error.message }, 500);
      return json({ code: 0, msg: "删除成功" });
    }

    return json({ code: 404, msg: "接口不存在" }, 404);
  } catch (e) {
    return json({ code: 500, msg: String(e) }, 500);
  }
});