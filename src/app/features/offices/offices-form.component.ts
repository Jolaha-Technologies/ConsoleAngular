import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { WebsiteContextService } from '../../core/website-context/website-context.service';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { OfficeItem } from './office.model';
import { OfficeStoreService } from './office-store.service';

@Component({
  selector: 'app-offices-form',
  standalone: true,
  imports: [FormsModule, PageHeaderComponent],
  templateUrl: './offices-form.component.html',
})
export class OfficesFormComponent implements OnInit {
  isEdit = false;
  saving = false;
  saveError = '';
  model: Omit<OfficeItem, 'autoId'> & { autoId?: number };

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly store: OfficeStoreService,
    readonly websiteContext: WebsiteContextService,
  ) {
    this.model = {
      websiteId: this.websiteContext.selectedWebsiteId(),
      officeName: '',
      addressLine: '',
      mapEmbedUrl: '',
      phone: '',
      whatsAppNumber: '',
      email: '',
      officeHours: '',
      isHeadOffice: false,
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
      next: () => this.router.navigate(['/offices']),
      error: (err) => {
        console.error('Failed to save office', err);
        this.saveError = 'Failed to save - please try again.';
        this.saving = false;
      },
    });
  }

  cancel(): void {
    this.router.navigate(['/offices']);
  }
}
