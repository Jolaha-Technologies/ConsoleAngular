import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { ShellComponent } from './layout/shell/shell.component';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent),
  },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'testimonials',
        loadComponent: () =>
          import('./features/testimonials/testimonial-list/testimonial-list.component').then(
            (m) => m.TestimonialListComponent,
          ),
      },
      {
        path: 'testimonials/new',
        loadComponent: () =>
          import('./features/testimonials/testimonial-form/testimonial-form.component').then(
            (m) => m.TestimonialFormComponent,
          ),
      },
      {
        path: 'testimonials/:id/edit',
        loadComponent: () =>
          import('./features/testimonials/testimonial-form/testimonial-form.component').then(
            (m) => m.TestimonialFormComponent,
          ),
      },
      {
        path: 'events',
        loadComponent: () => import('./features/events/events-list.component').then((m) => m.EventsListComponent),
      },
      {
        path: 'events/new',
        loadComponent: () => import('./features/events/events-form.component').then((m) => m.EventsFormComponent),
      },
      {
        path: 'events/:id/edit',
        loadComponent: () => import('./features/events/events-form.component').then((m) => m.EventsFormComponent),
      },
      {
        path: 'offices',
        loadComponent: () => import('./features/offices/offices-list.component').then((m) => m.OfficesListComponent),
      },
      {
        path: 'offices/new',
        loadComponent: () => import('./features/offices/offices-form.component').then((m) => m.OfficesFormComponent),
      },
      {
        path: 'offices/:id/edit',
        loadComponent: () => import('./features/offices/offices-form.component').then((m) => m.OfficesFormComponent),
      },
      {
        path: 'menu',
        loadComponent: () => import('./features/menu/menu-list.component').then((m) => m.MenuListComponent),
      },
      {
        path: 'menu/new',
        loadComponent: () => import('./features/menu/menu-form.component').then((m) => m.MenuFormComponent),
      },
      {
        path: 'menu/:id/edit',
        loadComponent: () => import('./features/menu/menu-form.component').then((m) => m.MenuFormComponent),
      },
      {
        path: 'jobs',
        loadComponent: () => import('./features/jobs/jobs-list.component').then((m) => m.JobsListComponent),
      },
      {
        path: 'jobs/new',
        loadComponent: () => import('./features/jobs/jobs-form.component').then((m) => m.JobsFormComponent),
      },
      {
        path: 'jobs/:id/edit',
        loadComponent: () => import('./features/jobs/jobs-form.component').then((m) => m.JobsFormComponent),
      },
      {
        path: 'blogs',
        loadComponent: () => import('./features/blogs/blogs-list.component').then((m) => m.BlogsListComponent),
      },
      {
        path: 'blogs/new',
        loadComponent: () => import('./features/blogs/blogs-form.component').then((m) => m.BlogsFormComponent),
      },
      {
        path: 'blogs/:id/edit',
        loadComponent: () => import('./features/blogs/blogs-form.component').then((m) => m.BlogsFormComponent),
      },
      {
        path: 'lookups',
        loadComponent: () => import('./features/lookups/lookups-list.component').then((m) => m.LookupsListComponent),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
