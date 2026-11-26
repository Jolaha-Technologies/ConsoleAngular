import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { combineLatest } from 'rxjs';
import { WebsiteContextService } from '../../core/website-context/website-context.service';
import { ImageUploadComponent } from '../../shared/components/image-upload/image-upload.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { RichTextEditorComponent } from '../../shared/components/rich-text-editor/rich-text-editor.component';
import { LeadCatalogOption, LeadCatalogService } from './lead-catalog.service';
import { MenuItem } from './menu.model';
import { MenuStoreService } from './menu-store.service';

// Every spelling of "Services" used as a Parent name across sibling sites.
const SERVICES_PARENT_NAMES = new Set(['Services', 'What We Do']);

// Local slug only - an external link is checked separately (see onPageUrlChange).
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

@Component({
  selector: 'app-menu-form',
  standalone: true,
  imports: [FormsModule, PageHeaderComponent, ImageUploadComponent, RichTextEditorComponent],
  templateUrl: './menu-form.component.html',
})
export class MenuFormComponent implements OnInit {
  isEdit = false;
  detailLoading = false;
  saving = false;
  saveError = '';
  model: Omit<MenuItem, 'autoId'> & { autoId?: number };

  // Services' category picker (ServiceTypeMaster) - links to an existing row only, never creates one.
  categoryOptions: LeadCatalogOption[] = [];
  categoryOptionsLoading = false;
  categoryPick: number | null = null;
  /** Set when a picked category has no Site Menu Sub yet. */
  categoryLinkError = '';
  /** Set when the categories list itself failed to load. */
  categoryOptionsError = '';

  // Services' Child-level picker (ServiceMaster, scoped to categoryPick + website).
  subServiceOptions: LeadCatalogOption[] = [];
  subServiceOptionsLoading = false;
  subServicePick: number | null = null;
  /** Set when the picked sub-service is linked elsewhere already. */
  subServiceLinkError = '';
  /** Set when the sub-services list itself failed to load. */
  subServiceOptionsError = '';

  /** Set when this Page URL is already used by another row on this website. */
  pageUrlError = '';

  /** Set when this Menu Name is already used elsewhere on this website. */
  nameError = '';

  // Snapshot taken on load, for serviceUrlConflictError's own comparison.
  private originalLeadServiceId: number | null = null;
  private originalPageUrl = '';
  private originalName = '';

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly leadCatalog: LeadCatalogService,
    readonly store: MenuStoreService,
    readonly websiteContext: WebsiteContextService,
  ) {
    this.model = this.blankModel();
  }

  private blankModel(): Omit<MenuItem, 'autoId'> & { autoId?: number } {
    return {
      websiteId: this.websiteContext.selectedWebsiteId(),
      level: 'Parent',
      parentId: null,
      subId: null,
      name: '',
      pageUrl: '',
      image: null,
      sortOrder: 1,
      isActive: true,
      description: '',
      metaTitle: '',
      metaDescription: '',
      keywords: '',
      ogImage: null,
      ogTitle: '',
      ogDescription: '',
      leadServiceId: null,
    };
  }

  ngOnInit(): void {
    // Same component instance reused across edit routes - re-read on every param change.
    combineLatest([this.route.paramMap, this.route.queryParamMap]).subscribe(() => this.loadForRoute());
  }

  private loadForRoute(): void {
    this.isEdit = false;
    this.detailLoading = false;
    this.model = this.blankModel();

    const idParam = this.route.snapshot.paramMap.get('id');
    const qp = this.route.snapshot.queryParamMap;
    const levelParam = qp.get('level');
    const level = levelParam === 'Parent' || levelParam === 'Sub' || levelParam === 'Child' ? levelParam : undefined;

    if (idParam) {
      // Level is required too - Parent/Sub/Child each have their own id sequence.
      const existing = this.store.getById(Number(idParam), level);
      if (existing) {
        this.isEdit = true;
        this.model = { ...existing };
        this.originalLeadServiceId = existing.leadServiceId;
        this.originalPageUrl = existing.pageUrl;
        this.originalName = existing.name;
        this.refreshCategoryOptions();
        this.initServicesPickFromModel();

        // Tree response omits Description/SEO - fetch the page detail separately.
        this.detailLoading = true;
        this.store.getDetail(existing.websiteId, existing.autoId).subscribe({
          next: (detail) => {
            this.model = { ...detail };
            this.initServicesPickFromModel();
            this.detailLoading = false;
          },
          error: (err) => {
            console.error('Failed to load menu page detail', err);
            this.detailLoading = false;
          },
        });
        return;
      }
    }

    // Pre-fill from a contextual "+ Sub"/"+ Child" button.
    if (level) this.model.level = level;

    const parentId = qp.get('parentId');
    if (parentId) this.model.parentId = Number(parentId);

    const subId = qp.get('subId');
    if (subId) this.model.subId = Number(subId);

    this.resetServicesPick();
    // "+ Child" already implies the category - derive it instead of re-asking.
    if (this.isServicesLevel) this.initServicesPickFromModel();
  }

  /** Website/Level shown as plain text - always already decided by context. */
  get currentWebsiteName(): string {
    return this.websiteContext.websites.find((w) => w.id === this.model.websiteId)?.name ?? '';
  }

  get levelLabel(): string {
    return `${this.model.level} Menu`;
  }

  get parentOptions() {
    return this.store.getParents(this.model.websiteId);
  }

  get subOptions() {
    return this.model.parentId ? this.store.getSubs(this.model.websiteId, this.model.parentId) : [];
  }

  /** True only for a Sub/Child row under a "Services" Parent. */
  get isServicesLevel(): boolean {
    if (this.model.level !== 'Sub' && this.model.level !== 'Child') return false;
    const parentName = this.parentOptions.find((p) => p.autoId === this.model.parentId)?.name;
    return !!parentName && SERVICES_PARENT_NAMES.has(parentName);
  }

  /** Sub level hides catalog rows already linked elsewhere; Child level doesn't need to. */
  get availableCategoryOptions(): LeadCatalogOption[] {
    if (this.model.level !== 'Sub') return this.categoryOptions;
    return this.categoryOptions.filter((o) => !this.findDuplicateLink('Sub', o.id));
  }

  onParentChange(): void {
    this.model.subId = null;
    this.resetServicesPick();
  }

  /** Format check, then duplicate check - both case/slash-insensitive. */
  onPageUrlChange(): void {
    const raw = (this.model.pageUrl || '').trim();
    if (!raw) {
      this.pageUrlError = '';
      return;
    }

    // Case kept here (unlike normalizePageUrl) so a bad-case slug still fails this check.
    const stripped = raw.replace(/^\/+|\/+$/g, '');
    if (!/^https?:\/\//i.test(raw) && !SLUG_PATTERN.test(stripped)) {
      this.pageUrlError =
        'Use lowercase letters, numbers and single hyphens only (e.g. "accounting-and-bookkeeping") - or a full https:// link for an external page.';
      return;
    }

    // External links never conflict - only two local pages sharing a URL are ambiguous.
    if (/^https?:\/\//i.test(raw)) {
      this.pageUrlError = '';
      return;
    }

    const normalized = this.normalizePageUrl(raw);
    const dup = this.store
      .all()
      .find(
        (item) =>
          item.autoId !== this.model.autoId &&
          item.websiteId === this.model.websiteId &&
          !/^https?:\/\//i.test(item.pageUrl) &&
          this.normalizePageUrl(item.pageUrl) === normalized,
      );
    this.pageUrlError = dup ? `This URL is already used by "${dup.name}" (${dup.level}).` : '';
  }

  private normalizePageUrl(url: string): string {
    return (url || '').trim().replace(/^\/+|\/+$/g, '').toLowerCase();
  }

  /** Compared across every level on this website, not just the same level. */
  onNameChange(): void {
    const normalized = (this.model.name || '').trim().toLowerCase();
    if (!normalized) {
      this.nameError = '';
      return;
    }

    const dup = this.store
      .all()
      .find(
        (item) =>
          item.autoId !== this.model.autoId &&
          item.websiteId === this.model.websiteId &&
          item.name.trim().toLowerCase() === normalized,
      );
    this.nameError = dup ? `This name is already used by "${dup.name}" (${dup.level}).` : '';
  }

  /** Sub: links the picked row directly. Child: resolves to its parent Sub, then loads
   *  that category's own picker. Always links to an existing Lead row - never creates one. */
  onCategoryPickChange(): void {
    this.categoryLinkError = '';
    this.subServiceOptions = [];
    this.subServicePick = null;
    this.model.leadServiceId = null;

    if (this.model.level === 'Sub') {
      this.model.subId = null;
      this.model.leadServiceId = this.categoryPick;
      const picked = this.categoryOptions.find((o) => o.id === this.categoryPick);
      if (picked) this.model.name = picked.name;
      this.onNameChange();

      if (this.categoryPick !== null) {
        const dup = this.findDuplicateLink('Sub', this.categoryPick);
        if (dup) this.categoryLinkError = `This service is already linked to "${dup.name}".`;
      }
      return;
    }

    // Child.
    if (this.categoryPick === null) {
      this.model.subId = null;
      return;
    }

    const matchingSub = this.subOptions.find((s) => s.leadServiceId === this.categoryPick);
    if (!matchingSub) {
      this.model.subId = null;
      this.categoryLinkError = 'This service has no Site Menu category yet - add it at Sub Menu level first.';
      return;
    }
    this.model.subId = matchingSub.autoId;
    this.loadSubServiceOptions();
  }

  onSubServicePickChange(): void {
    this.subServiceLinkError = '';
    this.model.leadServiceId = this.subServicePick;
    const picked = this.subServiceOptions.find((o) => o.id === this.subServicePick);
    if (picked) this.model.name = picked.name;
    this.onNameChange();

    if (this.subServicePick !== null) {
      const dup = this.findDuplicateLink('Child', this.subServicePick);
      if (dup) this.subServiceLinkError = `This service is already linked to "${dup.name}".`;
    }
  }

  /** Switching to a different service without a new URL would overwrite this row's own
   *  page - blocks Save until the URL changes too (see save() for the fork it then takes). */
  get serviceUrlConflictError(): string {
    if (!this.isEdit || !this.isServicesLevel) return '';
    // No prior link - a first-time assignment, not a switch.
    if (this.originalLeadServiceId == null) return '';
    if (this.model.leadServiceId === this.originalLeadServiceId) return '';
    if (this.normalizePageUrl(this.model.pageUrl) !== this.normalizePageUrl(this.originalPageUrl)) return '';
    return `You picked a different service, but the Page URL is still "${this.originalName}"'s own - give this a new Page URL to create a separate page, or pick "${this.originalName}" again to edit it in place.`;
  }

  /** Another row already linked to this Lead id, if any. */
  private findDuplicateLink(level: 'Sub' | 'Child', leadServiceId: number): MenuItem | undefined {
    return this.store
      .all()
      .find((item) => item.level === level && item.leadServiceId === leadServiceId && item.autoId !== this.model.autoId);
  }

  private resetServicesPick(): void {
    this.categoryPick = null;
    this.categoryLinkError = '';
    this.subServicePick = null;
    this.subServiceOptions = [];
    this.subServiceLinkError = '';
    this.subServiceOptionsError = '';
    this.model.leadServiceId = null;
    this.refreshCategoryOptions();
  }

  /** Edit mode: seeds the pickers from the loaded row. */
  private initServicesPickFromModel(): void {
    if (this.model.level === 'Sub') {
      this.categoryPick = this.model.leadServiceId;
      return;
    }
    if (this.model.level === 'Child') {
      this.subServicePick = this.model.leadServiceId;
      const parentSub = this.subOptions.find((s) => s.autoId === this.model.subId);
      this.categoryPick = parentSub?.leadServiceId ?? null;
      if (this.categoryPick !== null) this.loadSubServiceOptions();
    }
  }

  private refreshCategoryOptions(): void {
    this.categoryOptions = [];
    this.categoryOptionsError = '';
    if (!this.isServicesLevel) return;

    this.categoryOptionsLoading = true;
    this.leadCatalog.getAllServiceTypes(this.model.websiteId).subscribe({
      next: (options) => {
        this.categoryOptions = options;
        this.categoryOptionsLoading = false;
      },
      error: (err) => {
        console.error('Failed to load Lead catalog categories', err);
        this.categoryOptions = [];
        this.categoryOptionsLoading = false;
        this.categoryOptionsError = 'Failed to load categories - please try again.';
      },
    });
  }

  private loadSubServiceOptions(): void {
    if (typeof this.categoryPick !== 'number') return;

    this.subServiceOptionsLoading = true;
    this.subServiceOptionsError = '';
    this.leadCatalog.getSubServices(this.categoryPick, this.model.websiteId).subscribe({
      next: (options) => {
        this.subServiceOptions = options;
        this.subServiceOptionsLoading = false;
      },
      error: (err) => {
        console.error('Failed to load Lead catalog sub-services', err);
        this.subServiceOptions = [];
        this.subServiceOptionsLoading = false;
        this.subServiceOptionsError = 'Failed to load sub-services - please try again.';
      },
    });
  }

  save(): void {
    this.saving = true;
    this.saveError = '';

    // Switched to a different service + a new URL -> fork into a new page, don't overwrite this one.
    const isFork =
      this.isEdit &&
      this.isServicesLevel &&
      this.originalLeadServiceId != null &&
      this.model.leadServiceId !== this.originalLeadServiceId &&
      this.normalizePageUrl(this.model.pageUrl) !== this.normalizePageUrl(this.originalPageUrl);

    const toSave = isFork ? { ...this.model, autoId: undefined } : this.model;

    this.store.save(toSave).subscribe({
      next: () => this.router.navigate(['/menu']),
      error: (err) => {
        console.error('Failed to save menu item', err);
        this.saveError = 'Failed to save - please try again.';
        this.saving = false;
      },
    });
  }

  cancel(): void {
    this.router.navigate(['/menu']);
  }
}
