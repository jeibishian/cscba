export type UserRole = "owner" | "admin" | "guest";

export interface AuthUser {
  username: string;
  role: UserRole;
}

export interface Player {
  id: number;
  name: string;
  jersey_num: string;
  position: string;
  height: string;
  weight: string;
  arm_span: string;
  static_grade: string;
  power_grade: string;
  stamina_grade: string;
  coord_grade: string;
  three_grade: string;
  mid_range_grade: string;
  dribble_grade: string;
  pass_grade: string;
  drive_grade: string;
  finish_grade: string;
  defend_one_grade: string;
  defend_team_grade: string;
  tactics_grade: string;
  judge_grade: string;
  score_resist: string;
  score_emotion: string;
  advantages: string;
  disadvantages: string;
  upper_name: string;
  normal_name: string;
  lower_name: string;
  summary: string;
  train_direction: string;
  team_position: string;
  create_time: string;
  update_time: string;
}

export type PlayerInput = Omit<Player, "id" | "create_time" | "update_time">;

export interface UserAccount {
  id: number;
  username: string;
  role: UserRole;
  password?: string;
  create_time: string;
  last_login_at: string | null;
}

export const GRADE_OPTIONS = [
  "A+",
  "A",
  "A-",
  "B+",
  "B",
  "B-",
  "C+",
  "C",
  "C-",
  "D+",
  "D",
  "D-",
] as const;

export const POSITION_OPTIONS = [
  "控球后卫",
  "得分后卫",
  "小前锋",
  "大前锋",
  "中锋",
] as const;

/** 解析多位置字段（中文全称逗号分隔，如「控球后卫,得分后卫」，第一个为主位置） */
export function parsePositions(
  position: string | null | undefined,
): string[] {
  if (!position?.trim()) return [];
  return position
    .split(/[,，、/]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** 主位置（多位置球员的首选位置，中文全称；无位置时显示「未分配」） */
export function getMainPosition(
  position: string | null | undefined,
): string {
  return parsePositions(position)[0] ?? "未分配";
}

/** 全部胜任位置（中文全称、「」分隔，含主位置与副位置） */
export function formatAllPositions(
  position: string | null | undefined,
): string {
  const positions = parsePositions(position);
  if (positions.length === 0) return "未分配";
  return positions.join("、");
}

export const ROLE_LABELS: Record<UserRole, string> = {
  owner: "服主",
  admin: "管理员",
  guest: "访客",
};