import { Component, EventEmitter, Input, Output } from '@angular/core';

// Generic read-only popup chrome - body content passed in via ng-content per feature.
@Component({
  selector: 'app-preview-modal',
  standalone: true,
  templateUrl: './preview-modal.component.html',
  styleUrl: './preview-modal.component.scss',
})
export class PreviewModalComponent {
  @Input() open = false;
  @Input() title = '';
  @Input() loading = false;
  @Output() closed = new EventEmitter<void>();

  onClose(): void {
    this.closed.emit();
  }
}
