import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { WebsiteContextService } from '../../core/website-context/website-context.service';
import { ImageUploadComponent } from '../../shared/components/image-upload/image-upload.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { RichTextEditorComponent } from '../../shared/components/rich-text-editor/rich-text-editor.component';
import { BlogItem, BlogServiceOption } from './blog.model';
import { BlogStoreService } from './blog-store.service';

// Lowercase, single hyphens - a blog's Page URL is never external.
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

@Component({
  selector: 'app-blogs-form',
  standalone: true,
  imports: [FormsModule, PageHeaderComponent, ImageUploadComponent, RichTextEditorComponent],
  templateUrl: './blogs-form.component.html',
})
export class BlogsFormComponent implements OnInit {
  isEdit = false;
  detailLoading = false;
  saving = false;
  saveError = '';
  serviceOptions: BlogServiceOption[] = [];
  model: Omit<BlogItem, 'autoId' | 'createdOn'> & { autoId?: number };

  /** Set when the Page URL is badly formed, or already used by another post on this website. */
  pageUrlError = '';

  /** Set when this Blog Title already belongs to another post on this website. */
  titleError = '';

  /** Set only on Save with no Service Category picked. */
  serviceCategoryError = '';

  /** Set only on Save with no cover image - ImageURL is non-nullable. */
  imageError = '';

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly store: BlogStoreService,
    readonly websiteContext: WebsiteContextService,
  ) {
    this.model = {
      websiteId: this.websiteContext.selectedWebsiteId(),
      blogTitle: '',
      pageUrlText: '',
      pageTitle: '',
      keyword: '',
      description: '',
      imageUrl: null,
      blogContent: '',
      serviceId: null,
      createdBy: null,
      isActive: true,
    };
  }

  /** Shown as plain text - redundant with the page-level website selector. */
  get currentWebsiteName(): string {
    return this.websiteContext.websites.find((w) => w.id === this.model.websiteId)?.name ?? '';
  }

  ngOnInit(): void {
    this.store.getServiceOptions(this.model.websiteId).subscribe({
      next: (options) => (this.serviceOptions = options),
      error: (err) => console.error('Failed to load blog service options', err),
    });

    const idParam = this.route.snapshot.paramMap.get('id');
    if (!idParam) return;

    const existing = this.store.getById(Number(idParam));
    if (!existing) return;

    this.isEdit = true;
    this.model = { ...existing };

    // List endpoint omits BlogContent - fetch the detail for editing.
    this.detailLoading = true;
    this.store.getDetail(existing.websiteId, existing.autoId).subscribe({
      next: (detail) => {
        this.model = { ...detail };
        this.detailLoading = false;
      },
      error: (err) => {
        console.error('Failed to load blog detail', err);
        this.detailLoading = false;
      },
    });
  }

  /** Format check, then duplicate check - case/slash-insensitive. */
  onPageUrlChange(): void {
    const raw = (this.model.pageUrlText || '').trim();
    if (!raw) {
      this.pageUrlError = '';
      return;
    }

    // Case kept here so a bad-case slug still fails this check.
    const stripped = raw.replace(/^\/+|\/+$/g, '');
    if (!SLUG_PATTERN.test(stripped)) {
      this.pageUrlError = 'Use lowercase letters, numbers and single hyphens only (e.g. "my-blog-title").';
      return;
    }

    const normalized = this.normalizePageUrl(raw);
    const dup = this.store
      .all()
      .find(
        (b) =>
          b.autoId !== this.model.autoId &&
          b.websiteId === this.model.websiteId &&
          this.normalizePageUrl(b.pageUrlText) === normalized,
      );
    this.pageUrlError = dup ? `This URL is already used by "${dup.blogTitle}".` : '';
  }

  private normalizePageUrl(url: string): string {
    return (url || '').trim().replace(/^\/+|\/+$/g, '').toLowerCase();
  }

  /** Case-insensitive, same website only. */
  onTitleChange(): void {
    const normalized = (this.model.blogTitle || '').trim().toLowerCase();
    if (!normalized) {
      this.titleError = '';
      return;
    }

    const dup = this.store
      .all()
      .find(
        (b) =>
          b.autoId !== this.model.autoId &&
          b.websiteId === this.model.websiteId &&
          b.blogTitle.trim().toLowerCase() === normalized,
      );
    this.titleError = dup ? `This title is already used by another post.` : '';
  }

  save(): void {
    if (!this.model.serviceId) {
      this.serviceCategoryError = 'Service Category is required.';
      return;
    }
    this.serviceCategoryError = '';

    if (!this.model.imageUrl) {
      this.imageError = 'Cover Image is required.';
      return;
    }
    this.imageError = '';

    this.saving = true;
    this.saveError = '';

    // A leading/trailing slash would get percent-encoded into the router link and break it.
    this.model.pageUrlText = this.model.pageUrlText.trim().replace(/^\/+|\/+$/g, '');

    this.store.save(this.model).subscribe({
      next: () => this.router.navigate(['/blogs']),
      error: (err) => {
        console.error('Failed to save blog', err);
        this.saveError = 'Failed to save - please try again.';
        this.saving = false;
      },
    });
  }

  cancel(): void {
    this.router.navigate(['/blogs']);
  }
}
