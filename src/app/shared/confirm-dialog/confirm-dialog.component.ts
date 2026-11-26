import { Component } from '@angular/core';
import { ConfirmDialogService } from './confirm-dialog.service';

// Mounted once in the shell - every delete action awaits confirmDialog.confirm() first.
@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  templateUrl: './confirm-dialog.component.html',
  styleUrl: './confirm-dialog.component.scss',
})
export class ConfirmDialogComponent {
  constructor(readonly dialog: ConfirmDialogService) {}
}
