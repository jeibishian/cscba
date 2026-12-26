import LoginPage from './pages/LoginPage';
import HomePage from './pages/HomePage';
import PlayerFormPage from './pages/PlayerFormPage';
import UsersPage from './pages/UsersPage';
import type { ReactNode } from 'react';

export interface RouteConfig {
  name: string;
  path: string;
  element: ReactNode;
  visible?: boolean;
  /** Accessible without login. Routes without this flag require authentication. Has no effect when RouteGuard is not in use. */
  public?: boolean;
}

export const routes: RouteConfig[] = [
  {
    name: '登录',
    path: '/login',
    element: <LoginPage />,
    public: true,
  },
  {
    name: '球员报告',
    path: '/',
    element: <HomePage />,
  },
  {
    name: '新增球员报告',
    path: '/players/new',
    element: <PlayerFormPage />,
  },
  {
    name: '编辑球员报告',
    path: '/players/:id/edit',
    element: <PlayerFormPage />,
  },
  {
    name: '用户管理',
    path: '/users',
    element: <UsersPage />,
  },
];
