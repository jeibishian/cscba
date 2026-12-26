-- 为用户表添加最后上线时间字段（登录/注册时自动记录）
ALTER TABLE public.users
  ADD COLUMN last_login_at TIMESTAMPTZ;