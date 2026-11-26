import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `
    <span class="status-badge" [class.is-active]="isActive" [class.is-inactive]="!isActive">
      {{ isActive ? 'Active' : 'Inactive' }}
    </span>
  `,
  styles: [
    `
      .status-badge {
        display: inline-block;
        padding: 0.2rem 0.65rem;
        border-radius: 999px;
        font-size: 0.75rem;
        font-weight: 600;
      }
      .is-active {
        background: #e6f7ec;
        color: #1a7f3c;
      }
      .is-inactive {
        background: #fdeaea;
        color: #c62828;
      }
    `,
  ],
})
export class StatusBadgeComponent {
  @Input() isActive = false;
}
