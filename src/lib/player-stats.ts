import { GRADE_OPTIONS, parsePositions } from "@/types/types";
import type { Player } from "@/types/types";
/** 评级字母 → 数值映射（满分 100） */
export const GRADE_SCORE: Record<string, number> = GRADE_OPTIONS.reduce(
  (acc, grade, idx) => {
    // A+ → 100，D- → 30，依次递减
    acc[grade] = Math.round(100 - (idx / (GRADE_OPTIONS.length - 1)) * 70);
    return acc;
  },
  {} as Record<string, number>,
);

export function toScore(grade: string | undefined | null): number | null {
  if (!grade) return null;
  return GRADE_SCORE[grade] ?? null;
}

export function avg(grades: (string | undefined | null)[]): number | null {
  const scores = grades.map(toScore).filter((s): s is number => s !== null);
  if (scores.length === 0) return null;
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}

export function toLetter(score: number | null): string {
  if (score === null) return "—";
  let best: string = GRADE_OPTIONS[0];
  let bestDiff = Number.POSITIVE_INFINITY;
  for (const g of GRADE_OPTIONS) {
    const diff = Math.abs(GRADE_SCORE[g] - score);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = g;
    }
  }
  return best;
}

/** 汇总单名球员各维度能力得分 */
export function buildPlayerDimensions(player: Player) {
  const dims = [
    { dimension: "静态天赋", score: avg([player.static_grade]) },
    {
      dimension: "动态天赋",
      score: avg([
        player.power_grade,
        player.stamina_grade,
        player.coord_grade,
      ]),
    },
    {
      dimension: "进攻技术",
      score: avg([
        player.three_grade,
        player.mid_range_grade,
        player.dribble_grade,
        player.pass_grade,
        player.drive_grade,
        player.finish_grade,
      ]),
    },
    {
      dimension: "防守技术",
      score: avg([player.defend_one_grade, player.defend_team_grade]),
    },
    {
      dimension: "战术素养",
      score: avg([player.tactics_grade, player.judge_grade]),
    },
    {
      dimension: "心理素质",
      score: avg([player.score_resist, player.score_emotion]),
    },
  ];
  return dims.map((d) => ({ ...d, letter: toLetter(d.score) }));
}

/** 计算单名球员六维综合平均分 */
export function getOverallScore(player: Player): number | null {
  const dims = buildPlayerDimensions(player);
  const scores = dims.map((d) => d.score).filter((s): s is number => s !== null);
  if (scores.length === 0) return null;
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}

/** 计算单名球员综合字母评级 */
export function getOverallLetter(player: Player): string {
  return toLetter(getOverallScore(player));
}

/** 从字符串解析数值（例如 "195cm" -> 195, "85.5kg" -> 85.5） */
export function parseNumeric(value: string | undefined | null): number | null {
  if (!value) return null;
  const match = value.match(/[-+]?\d+(\.\d+)?/);
  if (!match) return null;
  const num = Number.parseFloat(match[0]);
  return Number.isFinite(num) ? num : null;
}

export interface TeamStats {
  total: number;
  avgHeight: number | null;
  avgWeight: number | null;
  avgArmSpan: number | null;
  positionCounts: { position: string; count: number; percentage: number }[];
  dimensionAverages: { dimension: string; score: number; letter: string }[];
  overallTeamScore: number | null;
  overallTeamLetter: string;
  gradeDistribution: {
    tier: string;
    label: string;
    count: number;
    percentage: number;
    colorClass: string;
  }[];
}

/** 计算全队统计指标 */
export function calculateTeamStats(players: Player[]): TeamStats {
  const total = players.length;
  if (total === 0) {
    return {
      total: 0,
      avgHeight: null,
      avgWeight: null,
      avgArmSpan: null,
      positionCounts: [],
      dimensionAverages: [
        { dimension: "静态天赋", score: 0, letter: "—" },
        { dimension: "动态天赋", score: 0, letter: "—" },
        { dimension: "进攻技术", score: 0, letter: "—" },
        { dimension: "防守技术", score: 0, letter: "—" },
        { dimension: "战术素养", score: 0, letter: "—" },
        { dimension: "心理素质", score: 0, letter: "—" },
      ],
      overallTeamScore: null,
      overallTeamLetter: "—",
      gradeDistribution: [],
    };
  }

  // 身高、体重、臂展均值
  const heights = players.map((p) => parseNumeric(p.height)).filter((v): v is number => v !== null);
  const weights = players.map((p) => parseNumeric(p.weight)).filter((v): v is number => v !== null);
  const arms = players.map((p) => parseNumeric(p.arm_span)).filter((v): v is number => v !== null);

  const calcAvg = (list: number[]) =>
    list.length > 0 ? Number((list.reduce((a, b) => a + b, 0) / list.length).toFixed(1)) : null;

  const avgHeight = calcAvg(heights);
  const avgWeight = calcAvg(weights);
  const avgArmSpan = calcAvg(arms);

  // 位置分布（按主位置统计，多位置球员计入首选位置）
  const posMap = new Map<string, number>();
  for (const p of players) {
    const pos = parsePositions(p.position)[0] ?? "未分配";
    posMap.set(pos, (posMap.get(pos) ?? 0) + 1);
  }
  const positionCounts = Array.from(posMap.entries())
    .map(([position, count]) => ({
      position,
      count,
      percentage: Math.round((count / total) * 100),
    }))
    .sort((a, b) => b.count - a.count);

  // 六维能力全队均值
  const allDims = players.map((p) => buildPlayerDimensions(p));
  const dimNames = ["静态天赋", "动态天赋", "进攻技术", "防守技术", "战术素养", "心理素质"];
  const dimensionAverages = dimNames.map((name) => {
    const scores = allDims
      .map((dims) => dims.find((d) => d.dimension === name)?.score)
      .filter((s): s is number => s !== null && s !== undefined);
    const score = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    return {
      dimension: name,
      score,
      letter: toLetter(score),
    };
  });

  const validScores = dimensionAverages.map((d) => d.score).filter((s) => s > 0);
  const overallTeamScore =
    validScores.length > 0
      ? Math.round(validScores.reduce((a, b) => a + b, 0) / validScores.length)
      : null;
  const overallTeamLetter = toLetter(overallTeamScore);

  // 梯队分布 (A/B/C/D)
  const tierCounts: Record<string, number> = { A: 0, B: 0, C: 0, D: 0 };
  for (const p of players) {
    const letter = getOverallLetter(p);
    const tier = letter.charAt(0).toUpperCase();
    if (tier in tierCounts) {
      tierCounts[tier] += 1;
    }
  }

  const gradeDistribution = [
    {
      tier: "A",
      label: "核心精锐 (A档)",
      count: tierCounts.A,
      percentage: Math.round((tierCounts.A / total) * 100),
      colorClass: "bg-emerald-500",
    },
    {
      tier: "B",
      label: "主力轮换 (B档)",
      count: tierCounts.B,
      percentage: Math.round((tierCounts.B / total) * 100),
      colorClass: "bg-blue-500",
    },
    {
      tier: "C",
      label: "轮换潜质 (C档)",
      count: tierCounts.C,
      percentage: Math.round((tierCounts.C / total) * 100),
      colorClass: "bg-amber-500",
    },
    {
      tier: "D",
      label: "储备发展 (D档)",
      count: tierCounts.D,
      percentage: Math.round((tierCounts.D / total) * 100),
      colorClass: "bg-rose-500",
    },
  ];

  return {
    total,
    avgHeight,
    avgWeight,
    avgArmSpan,
    positionCounts,
    dimensionAverages,
    overallTeamScore,
    overallTeamLetter,
    gradeDistribution,
  };
}

export type SortKey = "jersey" | "grade" | "height" | "weight" | "name";
export type SortOrder = "asc" | "desc";

/** 按照自定义排序规则排列球员 */
export function sortPlayers(
  players: Player[],
  key: SortKey,
  order: SortOrder,
): Player[] {
  const result = [...players];

  const compareJersey = (a: Player, b: Player) => {
    const na = parseNumeric(a.jersey_num);
    const nb = parseNumeric(b.jersey_num);
    if (na !== null && nb !== null && na !== nb) {
      return order === "asc" ? na - nb : nb - na;
    }
    if (na !== null && nb === null) return -1;
    if (na === null && nb !== null) return 1;
    return a.name.localeCompare(b.name, "zh-Hans-CN");
  };

  const compareGrade = (a: Player, b: Player) => {
    const sa = getOverallScore(a);
    const sb = getOverallScore(b);
    if (sa !== null && sb !== null && sa !== sb) {
      return order === "asc" ? sa - sb : sb - sa;
    }
    if (sa !== null && sb === null) return -1;
    if (sa === null && sb !== null) return 1;
    return compareJersey(a, b);
  };

  const compareHeight = (a: Player, b: Player) => {
    const ha = parseNumeric(a.height);
    const hb = parseNumeric(b.height);
    if (ha !== null && hb !== null && ha !== hb) {
      return order === "asc" ? ha - hb : hb - ha;
    }
    if (ha !== null && hb === null) return -1;
    if (ha === null && hb !== null) return 1;
    return compareJersey(a, b);
  };

  const compareWeight = (a: Player, b: Player) => {
    const wa = parseNumeric(a.weight);
    const wb = parseNumeric(b.weight);
    if (wa !== null && wb !== null && wa !== wb) {
      return order === "asc" ? wa - wb : wb - wa;
    }
    if (wa !== null && wb === null) return -1;
    if (wa === null && wb !== null) return 1;
    return compareJersey(a, b);
  };

  const compareName = (a: Player, b: Player) => {
    const cmp = a.name.localeCompare(b.name, "zh-Hans-CN");
    if (cmp !== 0) {
      return order === "asc" ? cmp : -cmp;
    }
    return compareJersey(a, b);
  };

  return result.sort((a, b) => {
    switch (key) {
      case "jersey":
        return compareJersey(a, b);
      case "grade":
        return compareGrade(a, b);
      case "height":
        return compareHeight(a, b);
      case "weight":
        return compareWeight(a, b);
      case "name":
        return compareName(a, b);
      default:
        return compareJersey(a, b);
    }
  });
}
