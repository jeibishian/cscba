-- 用户表
CREATE TABLE public.users (
  id SERIAL PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner','admin','guest')),
  create_time TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- 球员报告表
CREATE TABLE public.players (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  jersey_num TEXT NOT NULL DEFAULT '',
  position TEXT NOT NULL DEFAULT '',
  height TEXT NOT NULL DEFAULT '',
  weight TEXT NOT NULL DEFAULT '',
  arm_span TEXT NOT NULL DEFAULT '',
  static_grade TEXT NOT NULL DEFAULT '',
  power_grade TEXT NOT NULL DEFAULT '',
  stamina_grade TEXT NOT NULL DEFAULT '',
  coord_grade TEXT NOT NULL DEFAULT '',
  three_grade TEXT NOT NULL DEFAULT '',
  mid_range_grade TEXT NOT NULL DEFAULT '',
  dribble_grade TEXT NOT NULL DEFAULT '',
  pass_grade TEXT NOT NULL DEFAULT '',
  drive_grade TEXT NOT NULL DEFAULT '',
  finish_grade TEXT NOT NULL DEFAULT '',
  defend_one_grade TEXT NOT NULL DEFAULT '',
  defend_team_grade TEXT NOT NULL DEFAULT '',
  tactics_grade TEXT NOT NULL DEFAULT '',
  judge_grade TEXT NOT NULL DEFAULT '',
  score_resist TEXT NOT NULL DEFAULT '',
  score_emotion TEXT NOT NULL DEFAULT '',
  advantages TEXT NOT NULL DEFAULT '',
  disadvantages TEXT NOT NULL DEFAULT '',
  upper_name TEXT NOT NULL DEFAULT '',
  upper_style TEXT NOT NULL DEFAULT '',
  upper_gap TEXT NOT NULL DEFAULT '',
  normal_name TEXT NOT NULL DEFAULT '',
  normal_style TEXT NOT NULL DEFAULT '',
  lower_name TEXT NOT NULL DEFAULT '',
  lower_style TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  train_direction TEXT NOT NULL DEFAULT '',
  team_position TEXT NOT NULL DEFAULT '',
  create_time TIMESTAMPTZ NOT NULL DEFAULT now(),
  update_time TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;

CREATE POLICY "no_anon_users" ON public.users FOR ALL TO anon USING (false) WITH CHECK (false);
CREATE POLICY "no_anon_players" ON public.players FOR ALL TO anon USING (false) WITH CHECK (false);

INSERT INTO public.users (username, password, role) VALUES
  ('owner', 'owner123', 'owner'),
  ('admin', 'admin123', 'admin'),
  ('guest', 'guest123', 'guest');

INSERT INTO public.players (name, jersey_num, position, height, weight, arm_span, static_grade, power_grade, stamina_grade, coord_grade, three_grade, mid_range_grade, dribble_grade, pass_grade, drive_grade, finish_grade, defend_one_grade, defend_team_grade, tactics_grade, judge_grade, score_resist, score_emotion, advantages, disadvantages, upper_name, upper_style, upper_gap, normal_name, normal_style, lower_name, lower_style, summary, train_direction, team_position) VALUES
(
  '陈志远', '23', '得分后卫', '193cm', '88kg', '198cm',
  'A', 'A-', 'B+', 'A', 'A', 'A-', 'B+', 'B', 'A-', 'A-', 'B', 'B+', 'A-', 'B+', 'B+', 'A',
  '1. 出色的静态身体天赋，身高臂展在同位置中优势明显；\n2. 三分投射能力突出，接球投篮命中率稳定；\n3. 比赛阅读能力强，关键时刻情绪管理出色。',
  '1. 持球运球稳定性不足，面对高强度逼抢容易失误；\n2. 协防意识有待加强，轮转补位时机偏慢；\n3. 体能储备在第四节末段出现下滑。',
  '克莱·汤普森', '顶级无球跑动与接球三分', '持球创造能力与防守覆盖面积',
  '丹尼·格林', '3D侧翼打法，接球三分+外线防守',
  '乔·哈里斯', '纯射手定位，防守端贡献有限',
  '陈志远是一名具备出色静态天赋和投射能力的得分后卫，三分球是其最突出的进攻武器。在无球跑动和接球投篮方面表现稳定，关键时刻能够保持冷静。然而持球创造能力和防守覆盖面积仍有较大提升空间，需要通过系统训练加以补强。',
  '1. 强化持球运球训练，提升面对逼抢时的出球能力；\n2. 增加体能储备，保证第四节末段的竞技状态；\n3. 提升协防意识与轮转补位速度。',
  '球队外线核心得分手，承担主要的三分投射任务，同时需要在防守端提供稳定的外线压迫。'
),
(
  '林浩然', '7', '控球后卫', '188cm', '80kg', '192cm',
  'B+', 'B', 'A', 'A', 'B+', 'B', 'A', 'A', 'A', 'B+', 'B+', 'A-', 'A', 'A-', 'B+', 'B+',
  '1. 传球视野开阔，组织进攻能力出色；\n2. 运球基本功扎实，突破分球威胁大；\n3. 局势判断敏锐，能够有效调动全队进攻。',
  '1. 三分投射稳定性不足，空位命中率偏低；\n2. 身体对抗能力较弱，篮下终结效率不高；\n3. 单防能力受限于身体条件。',
  '克里斯·保罗', '顶级组织与中距离掌控', '得分爆发力与身体对抗',
  '迈克·康利', '稳健控卫，组织优先',
  '里基·卢比奥', '传球优先的传统控卫',
  '林浩然是一名组织能力出色的控球后卫，传球视野和运球技术是其核心优势。能够有效梳理球队进攻，局势判断敏锐。但三分投射和身体对抗是其主要短板，需要在训练中重点提升外线稳定性和力量素质。',
  '1. 加强三分投射训练，提升空位命中率；\n2. 增加力量训练，改善身体对抗能力；\n3. 提升篮下终结的技巧与效率。',
  '球队进攻组织核心，负责梳理全队进攻节奏，通过传球调动队友创造得分机会。'
),
(
  '王思源', '11', '小前锋', '201cm', '95kg', '206cm',
  'A', 'A', 'B', 'A-', 'B+', 'B+', 'B+', 'B+', 'A', 'A', 'A', 'A-', 'B+', 'A-', 'B+', 'B',
  '1. 全能型侧翼，攻防两端均有贡献；\n2. 突破能力强，篮下终结效率高；\n3. 身体素质出色，单防能力突出。',
  '1. 三分投射不够稳定，出手选择有待优化；\n2. 传球组织能力一般，持球时间过长；\n3. 体能分配需要更加合理。',
  '吉米·巴特勒', '攻防一体的全能侧翼', '投射稳定性与组织能力',
  'OG·阿努诺比', '3D侧翼，防守+空切',
  '托里·克雷格', '角色侧翼，防守为主',
  '王思源是一名攻防一体的全能型小前锋，突破和篮下终结能力突出，单防能力在同位置中名列前茅。但外线投射稳定性和组织能力仍有提升空间，需要进一步打磨技术细节。',
  '1. 提升三分投射的稳定性与出手选择；\n2. 加强传球意识，减少无效持球；\n3. 优化体能分配策略。',
  '球队攻防核心侧翼，承担主要突破得分任务，同时在防守端负责盯防对方核心得分手。'
),
(
  '赵天宇', '32', '中锋', '208cm', '110kg', '215cm',
  'A', 'B', 'C+', 'B-', 'C', 'B', 'C+', 'B', 'B-', 'A', 'A', 'A', 'B', 'B-', 'B', 'B+',
  '1. 顶级静态身体天赋，身高体重臂展优势巨大；\n2. 篮下终结能力出色，护框效果显著；\n3. 单防与协防能力突出，是内线防守核心。',
  '1. 移动速度偏慢，换防外线能力不足；\n2. 投射范围有限，缺乏中远距离威胁；\n3. 体能与爆发力有待提升。',
  '鲁迪·戈贝尔', '顶级护框与篮下终结', '移动能力与投射范围',
  '克林特·卡佩拉', '吃饼型中锋，护框+篮板',
  '梅森·普拉姆利', '传统蓝领中锋',
  '赵天宇是一名以防守和篮下终结见长的传统型中锋，静态身体天赋顶级，护框能力出色。但移动速度和投射范围限制了其现代篮球适应性，需要通过针对性训练提升机动性和投射能力。',
  '1. 提升移动速度与换防外线能力；\n2. 开发中距离投射，扩大进攻威胁范围；\n3. 加强体能与爆发力训练。',
  '球队内线防守核心，负责护框、篮板保护和篮下终结，是防守体系的最后一道屏障。'
),
(
  '孙明轩', '5', '大前锋', '205cm', '100kg', '210cm',
  'A-', 'A-', 'B+', 'A-', 'B+', 'B+', 'B+', 'B+', 'A-', 'A-', 'A-', 'A-', 'B+', 'B+', 'B+', 'B+',
  '1. 出色的身体天赋与运动能力；\n2. 攻防均衡，内外线均有贡献；\n3. 篮板拼抢积极，二次进攻能力强。',
  '1. 持球技术需要更加细腻；\n2. 三分投射稳定性不足；\n3. 比赛经验相对欠缺。',
  '帕斯卡尔·西亚卡姆', '全能大前锋，内外兼修', '持球技术与投射稳定性',
  '朱利叶斯·兰德尔', '力量型大前锋，内外得分',
  '约翰·科林斯', '运动型大前锋，吃饼+投射',
  '孙明轩是一名运动能力出色的大前锋，攻防均衡，篮板拼抢积极。具备内外线得分能力，但持球技术和投射稳定性仍有提升空间。随着比赛经验积累，有望成长为球队重要轮换核心。',
  '1. 细化持球技术，提升面框进攻能力；\n2. 加强三分投射训练；\n3. 通过更多比赛积累经验。',
  '球队内线重要轮换，承担篮板保护、二次进攻和内外线衔接的任务。'
);