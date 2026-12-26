import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { createPlayer, fetchPlayer, updatePlayer } from "@/services/api";
import type { PlayerInput } from "@/types/types";
import { GRADE_OPTIONS, POSITION_OPTIONS, parsePositions } from "@/types/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import MultiSelect from "@/components/ui/multi-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { ArrowLeft, Save } from "lucide-react";

const emptyForm: PlayerInput = {
  name: "",
  jersey_num: "",
  position: "",
  height: "",
  weight: "",
  arm_span: "",
  static_grade: "",
  power_grade: "",
  stamina_grade: "",
  coord_grade: "",
  three_grade: "",
  mid_range_grade: "",
  dribble_grade: "",
  pass_grade: "",
  drive_grade: "",
  finish_grade: "",
  defend_one_grade: "",
  defend_team_grade: "",
  tactics_grade: "",
  judge_grade: "",
  score_resist: "",
  score_emotion: "",
  advantages: "",
  disadvantages: "",
  upper_name: "",
  normal_name: "",
  lower_name: "",
  summary: "",
  train_direction: "",
  team_position: "",
};

export default function PlayerFormPage() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const { canManage } = useAuth();
  const [form, setForm] = useState<PlayerInput>({ ...emptyForm });
  /** 已选位置（有序：首个为主位置，其余为副位置） */
  const [selectedPositions, setSelectedPositions] = useState<string[]>([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!canManage) {
      navigate("/", { replace: true });
      return;
    }
    if (isEdit) {
      fetchPlayer(Number(id))
        .then((p) => {
          const { id: _id, create_time: _c, update_time: _u, ...rest } = p;
          setForm(rest);
          setSelectedPositions(parsePositions(p.position));
        })
        .catch((e) => toast.error(e instanceof Error ? e.message : "加载失败"))
        .finally(() => setLoading(false));
    }
  }, [id, isEdit, canManage, navigate]);

  const set = (key: keyof PlayerInput, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      toast.error("请输入球员姓名");
      return;
    }
    if (selectedPositions.length === 0) {
      toast.error("请至少选择一个场上位置");
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, position: selectedPositions.join(",") };
      if (isEdit) {
        await updatePlayer(Number(id), payload);
        toast.success("修改成功");
      } else {
        await createPlayer(payload);
        toast.success("新增成功");
      }
      navigate("/", { replace: true });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "保存失败");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-secondary">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-border border-t-foreground" />
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-secondary">
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-4xl items-center gap-4 px-4 md:px-6">
          <Button variant="ghost" size="sm" onClick={() => navigate("/")}>
            <ArrowLeft className="mr-1 h-4 w-4" />
            返回
          </Button>
          <h1 className="text-lg font-semibold text-foreground">
            {isEdit ? "编辑球员档案" : "新增球员档案"}
          </h1>
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 md:px-6">
        <FormSection title="基础信息">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="球员姓名 *">
              <Input
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="请输入球员姓名"
              />
            </Field>
            <Field label="球衣号码">
              <Input
                value={form.jersey_num}
                onChange={(e) => set("jersey_num", e.target.value)}
                placeholder="如 23"
              />
            </Field>
            <Field label="场上位置 *（首选位置为主位置，可勾选多个副位置）">
              <div className="space-y-2 mr-[2px]">
                <MultiSelect
                  options={POSITION_OPTIONS.map((p) => ({
                    value: p,
                    label: p,
                  }))}
                  value={selectedPositions}
                  onChange={setSelectedPositions}
                />
                {selectedPositions.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="text-muted-foreground">主位置：</span>
                    <span className="rounded-sm bg-primary/10 px-1.5 py-0.5 font-semibold text-primary">
                      {selectedPositions[0]}
                    </span>
                    {selectedPositions.length > 1 && (
                      <>
                        <span className="ml-1 text-muted-foreground">
                          副位置：
                        </span>
                        {selectedPositions.slice(1).map((p) => (
                          <span
                            key={p}
                            className="rounded-sm border border-border bg-muted px-1.5 py-0.5 text-muted-foreground"
                          >
                            {p}
                          </span>
                        ))}
                      </>
                    )}
                  </div>
                )}
              </div>
            </Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="身高">
                <Input
                  value={form.height}
                  onChange={(e) => set("height", e.target.value)}
                  placeholder="193cm"
                />
              </Field>
              <Field label="体重">
                <Input
                  value={form.weight}
                  onChange={(e) => set("weight", e.target.value)}
                  placeholder="88kg"
                />
              </Field>
              <Field label="臂展">
                <Input
                  value={form.arm_span}
                  onChange={(e) => set("arm_span", e.target.value)}
                  placeholder="198cm"
                />
              </Field>
            </div>
          </div>
        </FormSection>

        <FormSection title="静态天赋评级">
          <GradeField label="静态天赋" value={form.static_grade} onChange={(v) => set("static_grade", v)} />
        </FormSection>

        <FormSection title="动态天赋评级">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <GradeField label="爆发力" value={form.power_grade} onChange={(v) => set("power_grade", v)} />
            <GradeField label="耐力" value={form.stamina_grade} onChange={(v) => set("stamina_grade", v)} />
            <GradeField label="协调性" value={form.coord_grade} onChange={(v) => set("coord_grade", v)} />
          </div>
        </FormSection>

        <FormSection title="专项技术能力评级">
          <p className="mb-3 text-xs font-semibold text-muted-foreground">进攻技术</p>
          <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            <GradeField label="三分投射" value={form.three_grade} onChange={(v) => set("three_grade", v)} />
            <GradeField label="中距离投射" value={form.mid_range_grade} onChange={(v) => set("mid_range_grade", v)} />
            <GradeField label="持球运球" value={form.dribble_grade} onChange={(v) => set("dribble_grade", v)} />
            <GradeField label="传球组织" value={form.pass_grade} onChange={(v) => set("pass_grade", v)} />
            <GradeField label="突破能力" value={form.drive_grade} onChange={(v) => set("drive_grade", v)} />
            <GradeField label="篮下终结" value={form.finish_grade} onChange={(v) => set("finish_grade", v)} />
          </div>
          <p className="mb-3 text-xs font-semibold text-muted-foreground">防守技术</p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <GradeField label="单防能力" value={form.defend_one_grade} onChange={(v) => set("defend_one_grade", v)} />
            <GradeField label="协防能力" value={form.defend_team_grade} onChange={(v) => set("defend_team_grade", v)} />
          </div>
        </FormSection>

        <FormSection title="赛场素养评级">
          <p className="mb-3 text-xs font-semibold text-muted-foreground">战术素养</p>
          <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            <GradeField label="战术执行" value={form.tactics_grade} onChange={(v) => set("tactics_grade", v)} />
            <GradeField label="局势判断" value={form.judge_grade} onChange={(v) => set("judge_grade", v)} />
          </div>
          <p className="mb-3 text-xs font-semibold text-muted-foreground">心理素质</p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <GradeField label="抗压能力" value={form.score_resist} onChange={(v) => set("score_resist", v)} />
            <GradeField label="情绪管理" value={form.score_emotion} onChange={(v) => set("score_emotion", v)} />
          </div>
        </FormSection>

        <FormSection title="核心优势与短板">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="球员核心优势（每行一条）">
              <Textarea
                rows={5}
                value={form.advantages}
                onChange={(e) => set("advantages", e.target.value)}
                placeholder={"1. 优势一\n2. 优势二\n3. 优势三"}
              />
            </Field>
            <Field label="球员现存短板（每行一条）">
              <Textarea
                rows={5}
                value={form.disadvantages}
                onChange={(e) => set("disadvantages", e.target.value)}
                placeholder={"1. 短板一\n2. 短板二\n3. 短板三"}
              />
            </Field>
          </div>
        </FormSection>

        <FormSection title="球员模板定位">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Field label="上限模板-球员名称">
              <Input value={form.upper_name} onChange={(e) => set("upper_name", e.target.value)} />
            </Field>
            <Field label="合理适配模板-球员名称">
              <Input value={form.normal_name} onChange={(e) => set("normal_name", e.target.value)} />
            </Field>
            <Field label="下限参考模板-球员名称">
              <Input value={form.lower_name} onChange={(e) => set("lower_name", e.target.value)} />
            </Field>
          </div>
        </FormSection>

        <FormSection title="总结与发展">
          <div className="space-y-4">
            <Field label="综合评估">
              <Textarea
                rows={4}
                value={form.summary}
                onChange={(e) => set("summary", e.target.value)}
                placeholder="请输入综合评估"
              />
            </Field>
            <Field label="培养方向">
              <Textarea
                rows={4}
                value={form.train_direction}
                onChange={(e) => set("train_direction", e.target.value)}
                placeholder="请输入培养方向"
              />
            </Field>
            <Field label="球队定位">
              <Textarea
                rows={3}
                value={form.team_position}
                onChange={(e) => set("team_position", e.target.value)}
                placeholder="请输入球队定位"
              />
            </Field>
          </div>
        </FormSection>

        <div className="sticky bottom-0 flex items-center justify-end gap-3 border-t border-border bg-card/95 py-4 backdrop-blur">
          <Button variant="outline" onClick={() => navigate("/")} disabled={saving}>
            取消
          </Button>
          <Button onClick={handleSubmit} disabled={saving}>
            <Save className="mr-1 h-4 w-4" />
            {saving ? "保存中..." : "保存"}
          </Button>
        </div>
      </main>
    </div>
  );
}

function FormSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-border bg-card p-5">
      <h2 className="mb-4 text-base font-semibold text-foreground">{title}</h2>
      {children}
    </section>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function GradeField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm text-muted-foreground">{label}</Label>
      <Select value={value || "none"} onValueChange={(v) => onChange(v === "none" ? "" : v)}>
        <SelectTrigger>
          <SelectValue placeholder="选择评级" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="none">未评级</SelectItem>
          {GRADE_OPTIONS.map((g) => (
            <SelectItem key={g} value={g}>
              {g}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}