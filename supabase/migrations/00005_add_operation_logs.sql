-- 操作日志表：记录管理员对球员档案的新增/修改/删除操作（不记录服主）
CREATE TABLE public.operation_logs (
  id SERIAL PRIMARY KEY,
  operator_id INTEGER REFERENCES public.users(id),
  operator_name TEXT NOT NULL,
  operator_role TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('新增档案', '编辑档案', '删除档案')),
  player_id INTEGER,
  player_name TEXT,
  detail TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.operation_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "no_anon_operation_logs" ON public.operation_logs
  FOR ALL TO anon USING (false) WITH CHECK (false);