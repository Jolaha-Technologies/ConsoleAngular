import { Component, computed, effect, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { ConfirmDialogService } from '../../shared/confirm-dialog/confirm-dialog.service';
import { WebsiteContextService } from '../../core/website-context/website-context.service';
import { LOOKUP_GROUPS, LookupValue } from './lookup.model';
import { LookupStoreService } from './lookup-store.service';

@Component({
  selector: 'app-lookups-list',
  standalone: true,
  imports: [FormsModule, PageHeaderComponent],
  templateUrl: './lookups-list.component.html',
  styleUrl: './lookups-list.component.scss',
})
export class LookupsListComponent {
  readonly groups = LOOKUP_GROUPS;
  readonly activeKey = signal(this.groups[0].key);

  showAddForm = signal(false);
  newValueName = signal('');

  constructor(
    readonly store: LookupStoreService,
    private readonly confirmDialog: ConfirmDialogService,
    private readonly websiteContext: WebsiteContextService,
  ) {
    // Clear cache on website switch - sub-services are website-scoped.
    effect(
      () => {
        this.websiteContext.selectedWebsiteId();
        this.subServiceCache.clear();
        this.expandedServiceTypeId.set(null);
      },
      { allowSignalWrites: true },
    );
  }

  get activeGroup() {
    return this.groups.find((g) => g.key === this.activeKey())!;
  }

  readonly values = computed(() => this.store.getByGroup(this.activeKey()));

  // Nested Sub-Services, lazy per-row.
  readonly expandedServiceTypeId = signal<number | null>(null);
  private readonly subServiceCache = new Map<number, LookupValue[]>();
  subServicesLoading = false;
  subServicesError = signal('');

  toggleExpand(serviceTypeId: number): void {
    if (this.expandedServiceTypeId() === serviceTypeId) {
      this.expandedServiceTypeId.set(null);
      return;
    }

    this.expandedServiceTypeId.set(serviceTypeId);
    this.subServicesError.set('');
    if (this.subServiceCache.has(serviceTypeId)) {
      return;
    }

    this.subServicesLoading = true;
    this.store.getSubServices(serviceTypeId).subscribe({
      next: (rows) => {
        this.subServiceCache.set(serviceTypeId, rows);
        this.subServicesLoading = false;
      },
      error: (err) => {
        console.error('Failed to load sub-services', err);
        this.subServicesLoading = false;
        // Not cached - so re-expanding this row retries instead of showing "none" forever.
        this.subServicesError.set('Failed to load sub-services - please try again.');
      },
    });
  }

  subServicesFor(serviceTypeId: number): LookupValue[] {
    return this.subServiceCache.get(serviceTypeId) ?? [];
  }

  select(key: string): void {
    this.activeKey.set(key);
    this.showAddForm.set(false);
    this.newValueName.set('');
  }

  openAddForm(): void {
    this.showAddForm.set(true);
  }

  addError = signal('');

  saveNewValue(): void {
    if (!this.newValueName().trim()) return;
    this.addError.set('');
    this.store.add(this.activeKey(), this.newValueName()).subscribe({
      next: () => {
        this.newValueName.set('');
        this.showAddForm.set(false);
      },
      error: (err) => {
        console.error('Failed to add lookup value', err);
        this.addError.set('Failed to save - please try again.');
      },
    });
  }

  cancelAddForm(): void {
    this.showAddForm.set(false);
    this.newValueName.set('');
    this.addError.set('');
  }

  async remove(autoId: number): Promise<void> {
    const ok = await this.confirmDialog.confirm('Delete this value? This cannot be undone.');
    if (ok) {
      this.store.remove(autoId, this.activeKey()).subscribe({
        error: (err) => console.error('Failed to delete lookup value', err),
      });
    }
  }
}
