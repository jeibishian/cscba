-- 删除预置的管理员与访客账号（保留服主 owner）
DELETE FROM public.users WHERE username IN ('admin', 'guest');

-- 删除 players 表模板定位相关字段
ALTER TABLE public.players
  DROP COLUMN upper_name,
  DROP COLUMN upper_style,
  DROP COLUMN upper_gap,
  DROP COLUMN normal_name,
  DROP COLUMN normal_style,
  DROP COLUMN lower_name,
  DROP COLUMN lower_style;