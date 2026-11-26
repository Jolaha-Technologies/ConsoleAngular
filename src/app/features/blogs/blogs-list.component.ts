import { Component, computed, signal } from '@angular/core';
import { Router } from '@angular/router';
import { DataTableColumn, DataTableComponent } from '../../shared/components/data-table/data-table.component';
import { FilterBarComponent, ListFilter } from '../../shared/components/filter-bar/filter-bar.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { PreviewModalComponent } from '../../shared/components/preview-modal/preview-modal.component';
import { WebsiteContextService } from '../../core/website-context/website-context.service';
import { resolveMediaUrl } from '../../shared/utils/media-url';
import { BlogItem } from './blog.model';
import { BlogStoreService } from './blog-store.service';

@Component({
  selector: 'app-blogs-list',
  standalone: true,
  imports: [PageHeaderComponent, FilterBarComponent, DataTableComponent, PreviewModalComponent],
  templateUrl: './blogs-list.component.html',
  styleUrl: './blogs-list.component.scss',
})
export class BlogsListComponent {
  readonly columns: DataTableColumn[] = [
    { key: 'blogTitle', label: 'Title' },
    { key: 'pageUrlText', label: 'Slug' },
    { key: 'createdBy', label: 'Author' },
    { key: 'createdOn', label: 'Created On', type: 'date' },
    { key: 'isActive', label: 'Status', type: 'status' },
  ];

  readonly filter = signal<ListFilter>({ search: '', status: '' });
  readonly actionError = signal('');

  readonly previewOpen = signal(false);
  readonly previewLoading = signal(false);
  private readonly previewData = signal<BlogItem | null>(null);
  readonly previewTitle = computed(() => this.previewData()?.blogTitle ?? '');
  readonly previewImage = computed(() => {
    const blog = this.previewData();
    if (!blog) return null;
    return resolveMediaUrl(blog.imageUrl, this.websiteContext.getDomain(blog.websiteId));
  });
  readonly previewContent = computed(() => this.previewData()?.blogContent ?? '');

  constructor(
    private readonly router: Router,
    readonly store: BlogStoreService,
    private readonly websiteContext: WebsiteContextService,
  ) {}

  // store.all() is already scoped to the selected website.
  readonly rows = computed(() => {
    const { search, status } = this.filter();
    const q = search.toLowerCase();

    return this.store
      .all()
      .filter((b) => !q || b.blogTitle.toLowerCase().includes(q) || b.pageUrlText.toLowerCase().includes(q))
      .filter((b) => !status || (status === 'active' ? b.isActive : !b.isActive));
  });

  onAdd(): void {
    this.router.navigate(['/blogs/new']);
  }

  onEdit(row: BlogItem): void {
    this.router.navigate(['/blogs', row.autoId, 'edit']);
  }

  // Renders the blog in-page (an iframe of the live SPA never finishes loading when framed).
  onPreview(row: BlogItem): void {
    this.previewOpen.set(true);
    this.previewLoading.set(true);
    this.previewData.set(null);

    this.store.getDetail(row.websiteId, row.autoId).subscribe({
      next: (detail) => {
        this.previewData.set(detail);
        this.previewLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to load blog preview', err);
        this.previewLoading.set(false);
      },
    });
  }

  closePreview(): void {
    this.previewOpen.set(false);
    this.previewData.set(null);
  }

  onRemove(row: BlogItem): void {
    this.actionError.set('');
    this.store.remove(row.autoId).subscribe({
      error: (err) => {
        console.error('Failed to delete blog', err);
        this.actionError.set('Failed to delete - please try again.');
      },
    });
  }

  onBulkAction(event: { action: string; rows: BlogItem[] }): void {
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
