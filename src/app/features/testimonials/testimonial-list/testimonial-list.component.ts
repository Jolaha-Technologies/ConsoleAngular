import { Component, computed, signal } from '@angular/core';
import { Router } from '@angular/router';
import { DataTableColumn, DataTableComponent } from '../../../shared/components/data-table/data-table.component';
import { FilterBarComponent, ListFilter } from '../../../shared/components/filter-bar/filter-bar.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { PreviewModalComponent } from '../../../shared/components/preview-modal/preview-modal.component';
import { Testimonial } from '../testimonial.model';
import { TestimonialStoreService } from '../testimonial-store.service';

@Component({
  selector: 'app-testimonial-list',
  standalone: true,
  imports: [PageHeaderComponent, FilterBarComponent, DataTableComponent, PreviewModalComponent],
  templateUrl: './testimonial-list.component.html',
})
export class TestimonialListComponent {
  readonly columns: DataTableColumn[] = [
    { key: 'clientName', label: 'Client' },
    { key: 'companyName', label: 'Company' },
    { key: 'designation', label: 'Designation' },
    { key: 'createdOn', label: 'Created On', type: 'date' },
    { key: 'isActive', label: 'Status', type: 'status' },
  ];

  private readonly filter = signal<ListFilter>({ search: '', status: '' });
  readonly actionError = signal('');

  // List already has every field - preview just shows the loaded row.
  readonly previewData = signal<Testimonial | null>(null);
  readonly previewOpen = computed(() => this.previewData() !== null);

  constructor(
    private readonly router: Router,
    readonly store: TestimonialStoreService,
  ) {}

  // store.all() is already scoped to the selected website.
  readonly rows = computed<Testimonial[]>(() => {
    const { search, status } = this.filter();
    const q = search.toLowerCase();

    return this.store
      .all()
      .filter((t) => !q || t.clientName.toLowerCase().includes(q) || t.designation.toLowerCase().includes(q))
      .filter((t) => !status || (status === 'active' ? t.isActive : !t.isActive));
  });

  onFilterChange(filter: ListFilter): void {
    this.filter.set(filter);
  }

  onAdd(): void {
    this.router.navigate(['/testimonials/new']);
  }

  onEdit(row: Testimonial): void {
    this.router.navigate(['/testimonials', row.autoId, 'edit']);
  }

  onPreview(row: Testimonial): void {
    this.previewData.set(row);
  }

  closePreview(): void {
    this.previewData.set(null);
  }

  onRemove(row: Testimonial): void {
    this.actionError.set('');
    this.store.remove(row.autoId).subscribe({
      error: (err) => {
        console.error('Failed to delete testimonial', err);
        this.actionError.set('Failed to delete - please try again.');
      },
    });
  }

  onBulkAction(event: { action: string; rows: Testimonial[] }): void {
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
