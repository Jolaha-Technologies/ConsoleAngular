import { Component, computed, signal } from '@angular/core';
import { Router } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { DataTableColumn, DataTableComponent } from '../../shared/components/data-table/data-table.component';
import { FilterBarComponent, ListFilter } from '../../shared/components/filter-bar/filter-bar.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { PreviewModalComponent } from '../../shared/components/preview-modal/preview-modal.component';
import { OfficeItem } from './office.model';
import { OfficeStoreService } from './office-store.service';

@Component({
  selector: 'app-offices-list',
  standalone: true,
  imports: [PageHeaderComponent, FilterBarComponent, DataTableComponent, PreviewModalComponent],
  template: `
    <app-page-header title="Offices" icon="bi-geo-alt"></app-page-header>
    <app-filter-bar searchLabel="Search by office name" (filterChange)="filter.set($event)"></app-filter-bar>
    @if (actionError()) {
      <div class="alert alert-danger py-2 mb-3">{{ actionError() }}</div>
    }
    <app-data-table
      [columns]="columns"
      [rows]="rows()"
      [loading]="store.loading()"
      [showPreview]="true"
      addLabel="Add Office"
      (add)="onAdd()"
      (edit)="onEdit($event)"
      (remove)="onRemove($event)"
      (preview)="onPreview($event)"
      (bulkAction)="onBulkAction($event)"
    ></app-data-table>

    <app-preview-modal [open]="previewOpen()" [title]="previewData()?.officeName ?? ''" (closed)="closePreview()">
      <div class="preview-meta">{{ previewData()?.addressLine }}</div>
      <p><i class="bi bi-telephone"></i> {{ previewData()?.phone }}</p>
      @if (previewData()?.whatsAppNumber) {
        <p><i class="bi bi-whatsapp"></i> {{ previewData()?.whatsAppNumber }}</p>
      }
      @if (previewData()?.email) {
        <p><i class="bi bi-envelope"></i> {{ previewData()?.email }}</p>
      }
      @if (previewData()?.officeHours) {
        <p><i class="bi bi-clock"></i> {{ previewData()?.officeHours }}</p>
      }
      @if (previewData()?.mapEmbedUrl) {
        <iframe [src]="previewMapUrl()" style="width: 100%; height: 300px; border: 0;"></iframe>
      }
    </app-preview-modal>
  `,
})
export class OfficesListComponent {
  readonly columns: DataTableColumn[] = [
    { key: 'officeName', label: 'Office Name' },
    { key: 'phone', label: 'Phone' },
    { key: 'email', label: 'Email' },
    { key: 'isHeadOffice', label: 'Head Office', type: 'status' },
    { key: 'isActive', label: 'Status', type: 'status' },
  ];

  readonly filter = signal<ListFilter>({ search: '', status: '' });
  readonly actionError = signal('');

  // List already has every field - preview just shows the loaded row.
  readonly previewData = signal<OfficeItem | null>(null);
  readonly previewOpen = computed(() => this.previewData() !== null);
  readonly previewMapUrl = computed<SafeResourceUrl | null>(() => {
    const url = this.previewData()?.mapEmbedUrl;
    return url ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : null;
  });

  constructor(
    private readonly router: Router,
    readonly store: OfficeStoreService,
    private readonly sanitizer: DomSanitizer,
  ) {}

  // store.all() is already scoped to the selected website.
  readonly rows = computed(() => {
    const { search, status } = this.filter();
    const q = search.toLowerCase();

    return this.store
      .all()
      .filter((o) => !q || o.officeName.toLowerCase().includes(q))
      .filter((o) => !status || (status === 'active' ? o.isActive : !o.isActive));
  });

  onAdd(): void {
    this.router.navigate(['/offices/new']);
  }

  onEdit(row: OfficeItem): void {
    this.router.navigate(['/offices', row.autoId, 'edit']);
  }

  onPreview(row: OfficeItem): void {
    this.previewData.set(row);
  }

  closePreview(): void {
    this.previewData.set(null);
  }

  onRemove(row: OfficeItem): void {
    this.actionError.set('');
    this.store.remove(row.autoId).subscribe({
      error: (err) => {
        console.error('Failed to delete office', err);
        this.actionError.set('Failed to delete - please try again.');
      },
    });
  }

  onBulkAction(event: { action: string; rows: OfficeItem[] }): void {
    const ids = event.rows.map((r) => r.autoId);
    this.actionError.set('');
    const error = (err: unknown) => {
      console.error('Bulk action failed', err);
      this.actionError.set('Bulk action failed - please try again.');
    };

    if (event.action === 'activate') this.store.bulkSetActive(ids, true).subscribe({ error });
    if (event.action === 'deactivate') this.store.bulkSetActive(ids, false).subscribe({ error });
    if (event.action === 'delete') this.store.bulkRemove(ids).subscribe({ error });
  }
}
