import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CKEditorModule } from 'ckeditor4-angular';
import type { CKEditor4 } from 'ckeditor4-angular';

// No toolbar override - default toolbar already has every plugin; a 'Full' preset would silently fail.
const CONFIG: CKEditor4.Config = {
  height: 320,
  // Pinned pre-LTS version - suppresses the upgrade nag banner.
  versionCheck: false,
  // Stops CKEditor stripping pasted tables/icons/styles not tied to a toolbar button.
  allowedContent: true,
  // Stops CKEditor 4's default apostrophe -> "&#39;" encoding (was showing as literal text
  // wherever a sibling site renders this field as plain text, not [innerHTML]).
  entities_additional: '',
};

// CKEditor 4, served from /ckeditor4/ (static asset, pinned to 4.22.1, pre-LTS licensing).
@Component({
  selector: 'app-rich-text-editor',
  standalone: true,
  imports: [FormsModule, CKEditorModule],
  template: `
    <label class="form-label">{{ label }}</label>
    <ckeditor
      [(ngModel)]="value"
      [config]="config"
      [editorUrl]="editorUrl"
      (ngModelChange)="valueChange.emit($event)"
    ></ckeditor>
  `,
})
export class RichTextEditorComponent {
  @Input() label = 'Content';
  @Input() value = '';
  @Output() valueChange = new EventEmitter<string>();

  readonly config = CONFIG;
  readonly editorUrl = 'ckeditor4/ckeditor.js';
}
