import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

// The purple section-title bar from the legacy admin, reused as every feature page's header.
@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="page-header">
      <i class="bi" [ngClass]="icon"></i>
      <span>{{ title }}</span>
      <span class="page-header-subtitle" *ngIf="subtitle">{{ subtitle }}</span>
    </div>
  `,
  styles: [
    `
      .page-header {
        display: flex;
        align-items: center;
        gap: 0.6rem;
        background: #5b3ea6;
        color: #fff;
        font-weight: 600;
        font-size: 1rem;
        padding: 0.75rem 1.1rem;
        border-radius: 0.4rem;
        margin-bottom: 1.1rem;
      }
      .page-header-subtitle {
        font-weight: 400;
        font-size: 0.85rem;
        opacity: 0.8;
      }
    `,
  ],
})
export class PageHeaderComponent {
  @Input() title = '';
  @Input() icon = 'bi-list-ul';
  /** Secondary info next to the title (e.g. which website/level is being edited). */
  @Input() subtitle = '';
}
