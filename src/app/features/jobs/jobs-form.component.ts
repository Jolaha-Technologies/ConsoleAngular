import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { WebsiteContextService } from '../../core/website-context/website-context.service';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { RichTextEditorComponent } from '../../shared/components/rich-text-editor/rich-text-editor.component';
import { CAREER_TYPES, DesignationOption, IdNameOption, JOB_TYPES, JobItem } from './job.model';
import { JobStoreService } from './job-store.service';

// Lowercase, single hyphens, no spaces.
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

@Component({
  selector: 'app-jobs-form',
  standalone: true,
  imports: [FormsModule, PageHeaderComponent, RichTextEditorComponent],
  templateUrl: './jobs-form.component.html',
})
export class JobsFormComponent implements OnInit {
  isEdit = false;
  detailLoading = false;
  saving = false;
  saveError = '';
  readonly jobTypes = JOB_TYPES;
  readonly careerTypes = CAREER_TYPES;
  model: Omit<JobItem, 'autoId'> & { autoId?: number };

  designations: DesignationOption[] = [];
  regions: IdNameOption[] = [];
  emirates: IdNameOption[] = [];
  indianStates: IdNameOption[] = [];

  /** Set when the Page URL is badly formed, or already used by another job on this website. */
  pageUrlError = '';

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly store: JobStoreService,
    readonly websiteContext: WebsiteContextService,
  ) {
    this.model = {
      websiteId: this.websiteContext.selectedWebsiteId(),
      jobTitle: '',
      jobType: JOB_TYPES[0],
      city: '',
      country: '',
      designationId: null,
      region: null,
      location: null,
      postedOn: new Date().toISOString().slice(0, 10),
      pageUrl: '',
      careerTypeId: null,
      department: '',
      jobContent: '',
      jobResponsibility: '',
      jobRequirements: '',
      metaTitle: '',
      metaDescription: '',
      keyword: '',
      isActive: true,
    };
  }

  /** Shown as plain text - redundant with the page-level website selector. */
  get currentWebsiteName(): string {
    return this.websiteContext.websites.find((w) => w.id === this.model.websiteId)?.name ?? '';
  }

  // Region "AE" -> Emirates list, anything else -> Indian States.
  get locationOptions(): IdNameOption[] {
    return this.model.region === 'AE' ? this.emirates : this.indianStates;
  }

  onRegionChange(): void {
    this.model.location = null;
  }

  // Department always follows the picked Designation's own department.
  onDesignationChange(): void {
    const found = this.designations.find((d) => d.id === this.idToStr(this.model.designationId));
    this.model.department = found?.department ?? '';
  }

  // <select> only carries string values - convert to/from the model's numeric ids.
  idToStr(id: number | null): string {
    return id === null ? '' : String(id);
  }

  strToId(value: string): number | null {
    return value === '' ? null : Number(value);
  }

  /** Format check, then duplicate check - case/slash-insensitive. */
  onPageUrlChange(): void {
    const raw = (this.model.pageUrl || '').trim();
    if (!raw) {
      this.pageUrlError = '';
      return;
    }

    // Case kept here so a bad-case slug still fails this check.
    const stripped = raw.replace(/^\/+|\/+$/g, '');
    if (!SLUG_PATTERN.test(stripped)) {
      this.pageUrlError = 'Use lowercase letters, numbers and single hyphens only (e.g. "senior-accountant-dubai").';
      return;
    }

    const normalized = this.normalizePageUrl(raw);
    const dup = this.store
      .all()
      .find(
        (j) =>
          j.autoId !== this.model.autoId &&
          j.websiteId === this.model.websiteId &&
          this.normalizePageUrl(j.pageUrl) === normalized,
      );
    this.pageUrlError = dup ? `This URL is already used by "${dup.jobTitle}".` : '';
  }

  private normalizePageUrl(url: string): string {
    return (url || '').trim().replace(/^\/+|\/+$/g, '').toLowerCase();
  }

  ngOnInit(): void {
    this.store.getDesignations().subscribe({
      next: (options) => (this.designations = options),
      error: (err) => console.error('Failed to load designations', err),
    });
    this.store.getRegions().subscribe({
      next: (options) => (this.regions = options),
      error: (err) => console.error('Failed to load regions', err),
    });
    this.store.getEmirates().subscribe({
      next: (options) => (this.emirates = options),
      error: (err) => console.error('Failed to load emirates', err),
    });
    this.store.getIndianStates().subscribe({
      next: (options) => (this.indianStates = options),
      error: (err) => console.error('Failed to load Indian states', err),
    });

    const idParam = this.route.snapshot.paramMap.get('id');
    if (!idParam) return;

    const existing = this.store.getById(Number(idParam));
    if (!existing) return;

    this.isEdit = true;
    this.model = { ...existing };

    // List endpoint omits content/dropdown ids - fetch the full detail for editing.
    this.detailLoading = true;
    this.store.getDetail(existing.websiteId, existing.autoId).subscribe({
      next: (detail) => {
        this.model = { ...detail };
        this.detailLoading = false;
      },
      error: (err) => {
        console.error('Failed to load job detail', err);
        this.detailLoading = false;
      },
    });
  }

  save(): void {
    this.saving = true;
    this.saveError = '';
    this.store.save(this.model).subscribe({
      next: () => this.router.navigate(['/jobs']),
      error: (err) => {
        console.error('Failed to save job', err);
        this.saveError = 'Failed to save - please try again.';
        this.saving = false;
      },
    });
  }

  cancel(): void {
    this.router.navigate(['/jobs']);
  }
}
