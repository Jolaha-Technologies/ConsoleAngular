import { Component, computed, signal } from '@angular/core';
import { Router } from '@angular/router';
import { DataTableColumn, DataTableComponent } from '../../shared/components/data-table/data-table.component';
import { FilterBarComponent, ListFilter } from '../../shared/components/filter-bar/filter-bar.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { PreviewModalComponent } from '../../shared/components/preview-modal/preview-modal.component';
import { WebsiteContextService } from '../../core/website-context/website-context.service';
import { formatDate } from '../../shared/utils/date-format';
import { resolveMediaUrl } from '../../shared/utils/media-url';
import { EventItem } from './event.model';
import { EventStoreService } from './event-store.service';

@Component({
  selector: 'app-events-list',
  standalone: true,
  imports: [PageHeaderComponent, FilterBarComponent, DataTableComponent, PreviewModalComponent],
  template: `
    <app-page-header title="Events" icon="bi-calendar-event"></app-page-header>
    <app-filter-bar searchLabel="Search by title or category" (filterChange)="filter.set($event)"></app-filter-bar>
    @if (actionError()) {
      <div class="alert alert-danger py-2 mb-3">{{ actionError() }}</div>
    }
    <app-data-table
      [columns]="columns"
      [rows]="rows()"
      [loading]="store.loading()"
      [showPreview]="true"
      addLabel="Add Event"
      (add)="onAdd()"
      (edit)="onEdit($event)"
      (remove)="onRemove($event)"
      (preview)="onPreview($event)"
      (bulkAction)="onBulkAction($event)"
    ></app-data-table>

    <app-preview-modal
      [open]="previewOpen()"
      [title]="previewData()?.eventTitle ?? ''"
      [loading]="previewLoading()"
      (closed)="closePreview()"
    >
      @if (previewCoverImage(); as img) {
        <img [src]="img" class="preview-image" alt="" />
      }
      <div class="preview-meta">
        {{ previewData()?.category }}
        @if (previewData()?.eventDate) {
          · {{ formatDate(previewData()?.eventDate) }}
        }
      </div>
      <div class="rich-content mb-3" [innerHTML]="previewData()?.eventDescription"></div>
      @if (previewGalleryImages().length) {
        <h5>Gallery</h5>
        <div class="gallery-grid">
          @for (img of previewGalleryImages(); track img) {
            <img [src]="img" alt="" style="width: 100%; border-radius: 0.375rem;" />
          }
        </div>
      }
    </app-preview-modal>
  `,
})
export class EventsListComponent {
  readonly formatDate = formatDate;

  readonly columns: DataTableColumn[] = [
    { key: 'eventTitle', label: 'Title' },
    { key: 'category', label: 'Category' },
    { key: 'eventDate', label: 'Event Date', type: 'date' },
    { key: 'isActive', label: 'Status', type: 'status' },
  ];

  readonly filter = signal<ListFilter>({ search: '', status: '' });
  readonly actionError = signal('');

  readonly previewOpen = signal(false);
  readonly previewLoading = signal(false);
  readonly previewData = signal<EventItem | null>(null);
  readonly previewCoverImage = computed(() => {
    const event = this.previewData();
    if (!event) return null;
    return resolveMediaUrl(event.coverImageUrl, this.websiteContext.getDomain(event.websiteId));
  });
  readonly previewGalleryImages = computed(() => {
    const event = this.previewData();
    if (!event) return [];
    const domain = this.websiteContext.getDomain(event.websiteId);
    return event.images.map((img) => resolveMediaUrl(img, domain)).filter((img): img is string => !!img);
  });

  constructor(
    private readonly router: Router,
    readonly store: EventStoreService,
    private readonly websiteContext: WebsiteContextService,
  ) {}

  // store.all() is already scoped to the selected website.
  readonly rows = computed(() => {
    const { search, status } = this.filter();
    const q = search.toLowerCase();

    return this.store
      .all()
      .filter((e) => !q || e.eventTitle.toLowerCase().includes(q) || e.category.toLowerCase().includes(q))
      .filter((e) => !status || (status === 'active' ? e.isActive : !e.isActive));
  });

  onAdd(): void {
    this.router.navigate(['/events/new']);
  }

  onEdit(row: EventItem): void {
    this.router.navigate(['/events', row.autoId, 'edit']);
  }

  // getDetail() uses the /admin variant so the gallery loads even for inactive events.
  onPreview(row: EventItem): void {
    this.previewOpen.set(true);
    this.previewLoading.set(true);
    this.previewData.set(null);

    this.store.getDetail(row.websiteId, row.autoId).subscribe({
      next: (detail) => {
        this.previewData.set(detail);
        this.previewLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to load event preview', err);
        this.previewLoading.set(false);
      },
    });
  }

  closePreview(): void {
    this.previewOpen.set(false);
    this.previewData.set(null);
  }

  onRemove(row: EventItem): void {
    this.actionError.set('');
    this.store.remove(row.autoId).subscribe({
      error: (err) => {
        console.error('Failed to delete event', err);
        this.actionError.set('Failed to delete - please try again.');
      },
    });
  }

  onBulkAction(event: { action: string; rows: EventItem[] }): void {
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
