import type { Player } from "@/types/types";
import { GradeTag } from "@/components/common/GradeTag";
import { TalentRadarChart } from "@/components/player/TalentRadarChart";
import { getMainPosition, parsePositions } from "@/types/types";
import { cn } from "@/lib/utils";

function parseList(text: string): string[] {
  if (!text?.trim()) return [];
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*\d+[.、)]\s*/, "").trim())
    .filter(Boolean);
}

function SectionCard({
  title,
  index,
  children,
}: {
  title: string;
  index: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="mb-3 flex items-center gap-3">
        <span className="text-xs font-semibold tracking-widest text-muted-foreground">
          {index}
        </span>
        <h3 className="text-base font-semibold text-foreground">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function TemplateNameCard({
  title,
  name,
  color,
}: {
  title: string;
  name: string;
  color: "upper" | "normal" | "lower";
}) {
  const config =
    color === "upper"
      ? { badge: "上限", badgeClass: "bg-tpl-upper/15 text-tpl-upper border-tpl-upper/40", dot: "bg-tpl-upper" }
      : color === "normal"
        ? { badge: "适配", badgeClass: "bg-tpl-normal/15 text-tpl-normal border-tpl-normal/40", dot: "bg-tpl-normal" }
        : { badge: "下限", badgeClass: "bg-tpl-lower/15 text-tpl-lower border-tpl-lower/40", dot: "bg-tpl-lower" };
  return (
    <div className="rounded-md border border-border bg-background/60 p-4">
      <div className="mb-2 flex items-center gap-2">
        <span className={cn("h-2 w-2 shrink-0 rounded-full", config.dot)} />
        <span className="text-sm font-medium text-foreground">{title}</span>
        <span
          className={cn(
            "ml-auto shrink-0 rounded-sm border px-1.5 py-0.5 text-[11px] font-semibold leading-none",
            config.badgeClass,
          )}
        >
          {config.badge}
        </span>
      </div>
      <p className="text-sm font-semibold text-foreground">{name || "—"}</p>
    </div>
  );
}

export function PlayerDetailContent({
  player,
  players = [],
}: {
  player: Player;
  players?: Player[];
}) {
  const advantages = parseList(player.advantages);
  const disadvantages = parseList(player.disadvantages);
  const mainPosition = getMainPosition(player.position);
  const secondaryPositions = parsePositions(player.position).slice(1);

  return (
    <div className="space-y-5 md:space-y-4">
      {/* 1. 基础信息 */}
      <SectionCard title="球员基础信息" index="01">
        <div className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm md:grid-cols-3 md:gap-y-3">
          <InfoItem label="姓名" value={player.name} />
          <InfoItem label="球衣号码" value={player.jersey_num} />
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-muted-foreground">主位置</span>
            <span className="font-medium text-foreground">{mainPosition}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-muted-foreground">副位置</span>
            <span className="font-medium text-foreground">
              {secondaryPositions.length > 0
                ? secondaryPositions.join("、")
                : "无"}
            </span>
          </div>
          <InfoItem label="身高" value={player.height} />
          <InfoItem label="体重" value={player.weight} />
          <InfoItem label="臂展" value={player.arm_span} />
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">静态天赋</span>
            <GradeTag grade={player.static_grade} />
          </div>
        </div>
      </SectionCard>

      {/* 2. 动态天赋 */}
      <SectionCard title="动态天赋评级" index="02">
        <div className="grid grid-cols-1 gap-x-8 gap-y-2 md:grid-cols-3">
          <div>
            <GradeTag grade={player.power_grade} label="爆发力" />
          </div>
          <div>
            <GradeTag grade={player.stamina_grade} label="耐力" />
          </div>
          <div>
            <GradeTag grade={player.coord_grade} label="协调性" />
          </div>
        </div>
      </SectionCard>

      {/* 3. 专项技术能力 */}
      <SectionCard title="专项技术能力评级" index="03">
        <div className="mb-4">
          <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground">
            进攻技术
          </p>
          <div className="grid grid-cols-1 gap-x-8 gap-y-2 md:grid-cols-2">
            <GradeTag grade={player.three_grade} label="三分投射" />
            <GradeTag grade={player.mid_range_grade} label="中距离投射" />
            <GradeTag grade={player.dribble_grade} label="持球运球" />
            <GradeTag grade={player.pass_grade} label="传球组织" />
            <GradeTag grade={player.drive_grade} label="突破能力" />
            <GradeTag grade={player.finish_grade} label="篮下终结" />
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground">
            防守技术
          </p>
          <div className="grid grid-cols-1 gap-x-8 gap-y-2 md:grid-cols-2">
            <GradeTag grade={player.defend_one_grade} label="单防能力" />
            <GradeTag grade={player.defend_team_grade} label="协防能力" />
          </div>
        </div>
      </SectionCard>

      {/* 4. 赛场素养 */}
      <SectionCard title="赛场素养评级" index="04">
        <div className="mb-4">
          <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground">
            战术素养
          </p>
          <div className="grid grid-cols-1 gap-x-8 gap-y-2 md:grid-cols-2">
            <GradeTag grade={player.tactics_grade} label="战术执行" />
            <GradeTag grade={player.judge_grade} label="局势判断" />
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground">
            心理素质
          </p>
          <div className="grid grid-cols-1 gap-x-8 gap-y-2 md:grid-cols-2">
            <GradeTag grade={player.score_resist} label="抗压能力" />
            <GradeTag grade={player.score_emotion} label="情绪管理" />
          </div>
        </div>
      </SectionCard>

      {/* 六维能力雷达图 */}
      <TalentRadarChart player={player} candidates={players} />

      {/* 5. 核心优势 */}
      <SectionCard title="球员核心优势" index="05">
        <OrderedList items={advantages} />
      </SectionCard>

      {/* 6. 现存短板 */}
      <SectionCard title="球员现存短板" index="06">
        <OrderedList items={disadvantages} />
      </SectionCard>

      {/* 7. 模板定位 */}
      <SectionCard title="球员模板定位" index="07">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <TemplateNameCard title="上限模板" name={player.upper_name} color="upper" />
          <TemplateNameCard title="合理适配模板" name={player.normal_name} color="normal" />
          <TemplateNameCard title="下限参考模板" name={player.lower_name} color="lower" />
        </div>
      </SectionCard>

      {/* 8. 综合总结 */}
      <SectionCard title="综合评估" index="08">
        <Paragraph text={player.summary} />
      </SectionCard>

      {/* 9. 培养方向 */}
      <SectionCard title="培养方向" index="09">
        <Paragraph text={player.train_direction} />
      </SectionCard>

      {/* 10. 球队定位 */}
      <SectionCard title="球队定位" index="10">
        <Paragraph text={player.team_position} />
      </SectionCard>
    </div>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="font-medium text-foreground">{value || "—"}</span>
    </div>
  );
}

function OrderedList({ items }: { items: string[] }) {
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">暂无数据</p>;
  }
  return (
    <ol className="space-y-2">
      {items.map((item, i) => (
        <li key={i} className="flex gap-3 text-sm leading-relaxed text-foreground">
          <span className="shrink-0 font-semibold text-muted-foreground">
            {String(i + 1).padStart(2, "0")}
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ol>
  );
}

function Paragraph({ text }: { text: string }) {
  return (
    <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
      {text || "暂无数据"}
    </p>
  );
}