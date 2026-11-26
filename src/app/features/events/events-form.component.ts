import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { WebsiteContextService } from '../../core/website-context/website-context.service';
import { ImageUploadComponent } from '../../shared/components/image-upload/image-upload.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { RichTextEditorComponent } from '../../shared/components/rich-text-editor/rich-text-editor.component';
import { EventItem } from './event.model';
import { EventStoreService } from './event-store.service';

@Component({
  selector: 'app-events-form',
  standalone: true,
  imports: [FormsModule, PageHeaderComponent, ImageUploadComponent, RichTextEditorComponent],
  templateUrl: './events-form.component.html',
})
export class EventsFormComponent implements OnInit {
  isEdit = false;
  detailLoading = false;
  saving = false;
  saveError = '';
  model: Omit<EventItem, 'autoId'> & { autoId?: number };

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly store: EventStoreService,
    readonly websiteContext: WebsiteContextService,
  ) {
    this.model = {
      websiteId: this.websiteContext.selectedWebsiteId(),
      eventTitle: '',
      eventDescription: '',
      eventDate: '',
      coverImageUrl: null,
      category: '',
      images: [],
      isActive: true,
      sortOrder: 1,
    };
  }

  /** Shown as plain text - redundant with the page-level website selector. */
  get currentWebsiteName(): string {
    return this.websiteContext.websites.find((w) => w.id === this.model.websiteId)?.name ?? '';
  }

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (!idParam) return;

    const existing = this.store.getById(Number(idParam));
    if (!existing) return;

    this.isEdit = true;
    this.model = { ...existing, images: [...existing.images] };

    // List endpoint omits the gallery - fetch the full detail for editing.
    this.detailLoading = true;
    this.store.getDetail(existing.websiteId, existing.autoId).subscribe({
      next: (detail) => {
        this.model = { ...detail };
        this.detailLoading = false;
      },
      error: (err) => {
        console.error('Failed to load event detail', err);
        this.detailLoading = false;
      },
    });
  }

  setGalleryImage(index: number, url: string | null): void {
    if (url === null) {
      this.model.images = this.model.images.filter((_, i) => i !== index);
      return;
    }
    this.model.images = this.model.images.map((img, i) => (i === index ? url : img));
  }

  addGalleryImage(): void {
    this.model.images = [...this.model.images, ''];
  }

  save(): void {
    this.saving = true;
    this.saveError = '';
    this.store.save(this.model).subscribe({
      next: () => this.router.navigate(['/events']),
      error: (err) => {
        console.error('Failed to save event', err);
        this.saveError = 'Failed to save - please try again.';
        this.saving = false;
      },
    });
  }

  cancel(): void {
    this.router.navigate(['/events']);
  }
}
