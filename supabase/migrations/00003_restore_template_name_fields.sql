-- 恢复模板定位的球员名称字段（仅名称，不含风格匹配/差距说明）
ALTER TABLE public.players
  ADD COLUMN upper_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN normal_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN lower_name TEXT NOT NULL DEFAULT '';