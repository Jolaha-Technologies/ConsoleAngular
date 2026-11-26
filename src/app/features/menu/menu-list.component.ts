import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { WebsiteContextService } from '../../core/website-context/website-context.service';
import { ConfirmDialogService } from '../../shared/confirm-dialog/confirm-dialog.service';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { PreviewModalComponent } from '../../shared/components/preview-modal/preview-modal.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { resolveMediaUrl } from '../../shared/utils/media-url';
import { MenuItem } from './menu.model';
import { MenuStoreService } from './menu-store.service';

interface SubRow extends MenuItem {
  children: MenuItem[];
}

interface ParentRow extends MenuItem {
  subs: SubRow[];
}

interface FlatRow extends MenuItem {
  path: string;
}

@Component({
  selector: 'app-menu-list',
  standalone: true,
  imports: [FormsModule, PageHeaderComponent, StatusBadgeComponent, PreviewModalComponent],
  templateUrl: './menu-list.component.html',
})
export class MenuListComponent {
  search = signal('');
  status = signal<'' | 'active' | 'inactive'>('');

  readonly previewOpen = signal(false);
  readonly previewLoading = signal(false);
  readonly previewData = signal<MenuItem | null>(null);
  readonly previewImage = computed(() => {
    const item = this.previewData();
    if (!item) return null;
    return resolveMediaUrl(item.image, this.websiteContext.getDomain(item.websiteId));
  });

  constructor(
    private readonly router: Router,
    private readonly confirmDialog: ConfirmDialogService,
    readonly store: MenuStoreService,
    readonly websiteContext: WebsiteContextService,
  ) {}

  private matchesStatus(item: MenuItem): boolean {
    const s = this.status();
    return !s || (s === 'active' ? item.isActive : !item.isActive);
  }

  // Default view: the real Parent > Sub > Child nav tree, indented.
  readonly tree = computed<ParentRow[]>(() => {
    const websiteId = this.websiteContext.selectedWebsiteId();

    return this.store
      .getParents(websiteId)
      .filter((p) => this.matchesStatus(p))
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((parent) => ({
        ...parent,
        subs: this.store
          .getSubs(websiteId, parent.autoId)
          .filter((s) => this.matchesStatus(s))
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((sub) => ({
            ...sub,
            children: this.store
              .getChildren(websiteId, sub.autoId)
              .filter((c) => this.matchesStatus(c))
              .sort((a, b) => a.sortOrder - b.sortOrder),
          })),
      }));
  });

  // Search mode: flat, path-labelled matches instead of the nested tree.
  readonly flatMatches = computed<FlatRow[]>(() => {
    const websiteId = this.websiteContext.selectedWebsiteId();
    const q = this.search().trim().toLowerCase();

    return this.store
      .all()
      .filter((m) => m.websiteId === websiteId)
      .filter((m) => m.name.toLowerCase().includes(q) || m.pageUrl.toLowerCase().includes(q))
      .filter((m) => this.matchesStatus(m))
      .map((m) => ({ ...m, path: this.store.pathFor(m) }));
  });

  resetFilters(): void {
    this.search.set('');
    this.status.set('');
  }

  addParent(): void {
    this.router.navigate(['/menu/new'], { queryParams: { level: 'Parent' } });
  }

  addSub(parent: MenuItem): void {
    this.router.navigate(['/menu/new'], { queryParams: { level: 'Sub', parentId: parent.autoId } });
  }

  addChild(sub: MenuItem): void {
    this.router.navigate(['/menu/new'], {
      queryParams: { level: 'Child', parentId: sub.parentId, subId: sub.autoId },
    });
  }

  onEdit(item: MenuItem): void {
    this.router.navigate(['/menu', item.autoId, 'edit'], { queryParams: { level: item.level } });
  }

  // Tree response omits Description/SEO - fetch via getDetail(), same as the edit form.
  onPreview(item: MenuItem): void {
    this.previewOpen.set(true);
    this.previewLoading.set(true);
    this.previewData.set(null);

    this.store.getDetail(item.websiteId, item.autoId).subscribe({
      next: (detail) => {
        this.previewData.set(detail);
        this.previewLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to load menu item preview', err);
        this.previewLoading.set(false);
      },
    });
  }

  closePreview(): void {
    this.previewOpen.set(false);
    this.previewData.set(null);
  }

  async onRemove(item: MenuItem): Promise<void> {
    const ok = await this.confirmDialog.confirm(`Delete "${item.name}"? This cannot be undone.`);
    if (ok) {
      this.store.remove(item).subscribe({
        error: (err) => console.error('Failed to delete menu item', err),
      });
    }
  }
}
