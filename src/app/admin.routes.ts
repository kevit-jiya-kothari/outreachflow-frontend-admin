import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth-guard';
import { superAdminGuard } from './core/guards/super-admin.guard';

export const adminRoutes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login-admin/login-admin').then((m) => m.LoginAdmin),
    data: { portal: 'admin' },
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./features/auth/forgot-password/forgot-password').then((m) => m.ForgotPassword),
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./features/auth/reset-password/reset-password').then((m) => m.ResetPassword),
  },
  {
    path: 'admin',
    canActivate: [authGuard, superAdminGuard],
    loadComponent: () =>
      import('./features/admin/admin-layout/admin-layout').then((m) => m.AdminLayout),
    children: [
      {
        path: 'my-account',
        loadComponent: () =>
          import('./shared/components/my-account/my-account').then((m) => m.MyAccount),
      },
      {
        path: 'add-user',
        loadComponent: () => import('./features/admin/add-user/add-user').then((m) => m.AddUser),
      },
      {
        path: 'workspaces',
        loadComponent: () =>
          import('./features/admin/workspaces/workspaces').then((m) => m.Workspaces),
      },
      {
        path: 'workspace-users',
        loadComponent: () =>
          import('./features/admin/workspace-users/workspace-users').then((m) => m.WorkspaceUsers),
      },
      { path: '', redirectTo: 'workspaces', pathMatch: 'full' },
    ],
  },
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' },
];
