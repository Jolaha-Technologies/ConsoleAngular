import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { WebsiteContextService } from '../../../core/website-context/website-context.service';
import { ImageUploadComponent } from '../../../shared/components/image-upload/image-upload.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { RichTextEditorComponent } from '../../../shared/components/rich-text-editor/rich-text-editor.component';
import { Testimonial } from '../testimonial.model';
import { TestimonialStoreService } from '../testimonial-store.service';

@Component({
  selector: 'app-testimonial-form',
  standalone: true,
  imports: [FormsModule, PageHeaderComponent, ImageUploadComponent, RichTextEditorComponent],
  templateUrl: './testimonial-form.component.html',
})
export class TestimonialFormComponent implements OnInit {
  isEdit = false;
  saving = false;
  saveError = '';
  model: Omit<Testimonial, 'createdOn'>;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly store: TestimonialStoreService,
    readonly websiteContext: WebsiteContextService,
  ) {
    this.model = {
      autoId: 0,
      websiteId: this.websiteContext.selectedWebsiteId(),
      clientName: '',
      companyName: '',
      designation: '',
      title: '',
      image: null,
      rating: 5,
      isActive: true,
      sortOrder: 1,
    };
  }

  /** Shown as plain text in the header instead of its own dropdown - redundant with the
   *  page-level website selector. */
  get currentWebsiteName(): string {
    return this.websiteContext.websites.find((w) => w.id === this.model.websiteId)?.name ?? '';
  }

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (!idParam) return;

    const existing = this.store.getById(Number(idParam));
    if (!existing) return;

    this.isEdit = true;
    this.model = { ...existing };
  }

  save(): void {
    this.saving = true;
    this.saveError = '';
    this.store.save(this.model).subscribe({
      next: () => this.router.navigate(['/testimonials']),
      error: (err) => {
        console.error('Failed to save testimonial', err);
        this.saveError = 'Failed to save - please try again.';
        this.saving = false;
      },
    });
  }

  cancel(): void {
    this.router.navigate(['/testimonials']);
  }
}
