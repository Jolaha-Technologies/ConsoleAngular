import { Component, computed, signal } from '@angular/core';
import { Router } from '@angular/router';
import { DataTableColumn, DataTableComponent } from '../../shared/components/data-table/data-table.component';
import { FilterBarComponent, ListFilter } from '../../shared/components/filter-bar/filter-bar.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { PreviewModalComponent } from '../../shared/components/preview-modal/preview-modal.component';
import { JobItem } from './job.model';
import { JobStoreService } from './job-store.service';

@Component({
  selector: 'app-jobs-list',
  standalone: true,
  imports: [PageHeaderComponent, FilterBarComponent, DataTableComponent, PreviewModalComponent],
  template: `
    <app-page-header title="Jobs" icon="bi-person-workspace"></app-page-header>
    <app-filter-bar searchLabel="Search by title or department" (filterChange)="filter.set($event)"></app-filter-bar>
    @if (actionError()) {
      <div class="alert alert-danger py-2 mb-3">{{ actionError() }}</div>
    }
    <app-data-table
      [columns]="columns"
      [rows]="rows()"
      [loading]="store.loading()"
      [showPreview]="true"
      addLabel="Add Job"
      (add)="onAdd()"
      (edit)="onEdit($event)"
      (remove)="onRemove($event)"
      (preview)="onPreview($event)"
      (bulkAction)="onBulkAction($event)"
    ></app-data-table>

    <app-preview-modal
      [open]="previewOpen()"
      [title]="previewData()?.jobTitle ?? ''"
      [loading]="previewLoading()"
      (closed)="closePreview()"
    >
      <div class="preview-meta">
        {{ previewData()?.department }}
        @if (previewData()?.city) {
          · {{ previewData()?.city }}, {{ previewData()?.country }}
        }
        · {{ previewData()?.jobType }}
      </div>
      @if (previewData()?.jobContent) {
        <h5>Job Description</h5>
        <div class="rich-content mb-3" [innerHTML]="previewData()?.jobContent"></div>
      }
      @if (previewData()?.jobResponsibility) {
        <h5>Responsibilities</h5>
        <div class="rich-content mb-3" [innerHTML]="previewData()?.jobResponsibility"></div>
      }
      @if (previewData()?.jobRequirements) {
        <h5>Requirements</h5>
        <div class="rich-content mb-3" [innerHTML]="previewData()?.jobRequirements"></div>
      }
    </app-preview-modal>
  `,
})
export class JobsListComponent {
  readonly columns: DataTableColumn[] = [
    { key: 'jobTitle', label: 'Title' },
    { key: 'department', label: 'Department' },
    { key: 'city', label: 'City' },
    { key: 'jobType', label: 'Type' },
    { key: 'isActive', label: 'Status', type: 'status' },
  ];

  readonly filter = signal<ListFilter>({ search: '', status: '' });
  readonly actionError = signal('');

  readonly previewOpen = signal(false);
  readonly previewLoading = signal(false);
  readonly previewData = signal<JobItem | null>(null);

  constructor(
    private readonly router: Router,
    readonly store: JobStoreService,
  ) {}

  // store.all() is already scoped to the selected website.
  readonly rows = computed(() => {
    const { search, status } = this.filter();
    const q = search.toLowerCase();

    return this.store
      .all()
      .filter((j) => !q || j.jobTitle.toLowerCase().includes(q) || j.department.toLowerCase().includes(q))
      .filter((j) => !status || (status === 'active' ? j.isActive : !j.isActive));
  });

  onAdd(): void {
    this.router.navigate(['/jobs/new']);
  }

  onEdit(row: JobItem): void {
    this.router.navigate(['/jobs', row.autoId, 'edit']);
  }

  onPreview(row: JobItem): void {
    this.previewOpen.set(true);
    this.previewLoading.set(true);
    this.previewData.set(null);

    this.store.getDetail(row.websiteId, row.autoId).subscribe({
      next: (detail) => {
        this.previewData.set(detail);
        this.previewLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to load job preview', err);
        this.previewLoading.set(false);
      },
    });
  }

  closePreview(): void {
    this.previewOpen.set(false);
    this.previewData.set(null);
  }

  onRemove(row: JobItem): void {
    this.actionError.set('');
    this.store.remove(row.autoId).subscribe({
      error: (err) => {
        console.error('Failed to delete job', err);
        this.actionError.set('Failed to delete - please try again.');
      },
    });
  }

  onBulkAction(event: { action: string; rows: JobItem[] }): void {
    const ids = event.rows.map((r) => r.autoId);
    this.actionError.set('');
    const error = (err: unknown) => {
      console.error('Bulk action failed', err);
      this.actionError.set('Action failed - please try again.');
    };

    if (event.action === 'activate') this.store.bulkSetActive(ids, true).subscribe({ error });
    if (event.action === 'deactivate') this.store.bulkSetActive(ids, false).subscribe({ error });
    if (event.action === 'delete') this.store.bulkRemove(ids).subscribe({ error });
  }
}
