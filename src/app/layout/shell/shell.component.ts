import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NgSelectModule } from '@ng-select/ng-select';
import { AuthService } from '../../core/auth/auth.service';
import { WebsiteContextService } from '../../core/website-context/website-context.service';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';

interface NavItem {
  path: string;
  label: string;
  icon: string;
}

const NAV_ITEMS: NavItem[] = [
  { path: '/dashboard', label: 'Dashboard', icon: 'bi-speedometer2' },
  { path: '/testimonials', label: 'Testimonials', icon: 'bi-chat-quote' },
  { path: '/events', label: 'Events', icon: 'bi-calendar-event' },
  { path: '/offices', label: 'Offices', icon: 'bi-geo-alt' },
  { path: '/menu', label: 'Site Menu', icon: 'bi-diagram-3' },
  { path: '/jobs', label: 'Jobs', icon: 'bi-person-workspace' },
  { path: '/blogs', label: 'Blogs', icon: 'bi-journal-text' },
  { path: '/lookups', label: 'Lookups', icon: 'bi-list-ul' },
];

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, FormsModule, NgSelectModule, ConfirmDialogComponent],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
})
export class ShellComponent {
  readonly navItems = NAV_ITEMS;

  // Off-canvas on narrow screens only - ignored by CSS above the mobile breakpoint.
  readonly sidebarOpen = signal(false);

  constructor(
    readonly websiteContext: WebsiteContextService,
    readonly auth: AuthService,
    private readonly router: Router,
  ) {}

  onWebsiteChange(id: number): void {
    this.websiteContext.selectWebsite(id);
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  toggleSidebar(): void {
    this.sidebarOpen.update((open) => !open);
  }

  closeSidebar(): void {
    this.sidebarOpen.set(false);
  }
}
