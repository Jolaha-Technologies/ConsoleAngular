import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ConfirmDialogService } from '../../confirm-dialog/confirm-dialog.service';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';
import { formatDate } from '../../utils/date-format';

export type DataTableColumnType = 'text' | 'badge' | 'date' | 'status';

export interface DataTableColumn {
  key: string;
  label: string;
  type?: DataTableColumnType;
}

// Generic list table shared by every feature page - only columns/rows change per entity.
@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [CommonModule, FormsModule, StatusBadgeComponent],
  templateUrl: './data-table.component.html',
  styleUrl: './data-table.component.scss',
})
export class DataTableComponent<T extends { autoId: number; isActive?: boolean }> {
  @Input() columns: DataTableColumn[] = [];
  @Input() rows: T[] = [];
  @Input() addLabel = 'Add New';
  @Input() loading = false;
  // Opt-in per feature - off by default.
  @Input() showPreview = false;

  @Output() add = new EventEmitter<void>();
  @Output() edit = new EventEmitter<T>();
  @Output() remove = new EventEmitter<T>();
  @Output() preview = new EventEmitter<T>();
  @Output() bulkAction = new EventEmitter<{ action: string; rows: T[] }>();

  selectedIds = new Set<number>();
  bulkActionValue = '';

  constructor(private readonly confirmDialog: ConfirmDialogService) {}

  cell(row: T, col: DataTableColumn): unknown {
    const value = (row as unknown as Record<string, unknown>)[col.key];
    return col.type === 'date' ? formatDate(value as string) : value;
  }

  toggleAll(checked: boolean): void {
    this.selectedIds = checked ? new Set(this.rows.map((r) => r.autoId)) : new Set();
  }

  toggleRow(autoId: number, checked: boolean): void {
    if (checked) this.selectedIds.add(autoId);
    else this.selectedIds.delete(autoId);
  }

  get allSelected(): boolean {
    return this.rows.length > 0 && this.selectedIds.size === this.rows.length;
  }

  async onRemoveClick(row: T): Promise<void> {
    const ok = await this.confirmDialog.confirm('Are you sure you want to delete this? This cannot be undone.');
    if (ok) this.remove.emit(row);
  }

  async runBulkAction(): Promise<void> {
    if (!this.bulkActionValue || this.selectedIds.size === 0) return;

    if (this.bulkActionValue === 'delete') {
      const ok = await this.confirmDialog.confirm(
        `Are you sure you want to delete ${this.selectedIds.size} selected item(s)? This cannot be undone.`,
      );
      if (!ok) return;
    }

    const rows = this.rows.filter((r) => this.selectedIds.has(r.autoId));
    this.bulkAction.emit({ action: this.bulkActionValue, rows });
    this.bulkActionValue = '';
  }
}
