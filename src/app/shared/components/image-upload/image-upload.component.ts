import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { resolveMediaUrl } from '../../utils/media-url';

@Component({
  selector: 'app-image-upload',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './image-upload.component.html',
  styleUrl: './image-upload.component.scss',
})
export class ImageUploadComponent {
  private readonly http = inject(HttpClient);

  @Input() label = 'Image';
  @Input() value: string | null = null;
  // Public site's own domain - existing values are relative to it, not this admin panel.
  @Input() domain: string | null = null;
  @Output() valueChange = new EventEmitter<string | null>();

  uploading = false;
  uploadError = '';

  get resolvedValue(): string | null {
    return resolveMediaUrl(this.value, this.domain);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);
    this.valueChange.emit(previewUrl);

    this.uploading = true;
    this.uploadError = '';

    const formData = new FormData();
    formData.append('file', file);

    this.http.post<{ url: string }>(`${environment.apiUrl}api/image/upload`, formData).subscribe({
      next: (res) => {
        URL.revokeObjectURL(previewUrl);
        this.uploading = false;
        this.valueChange.emit(res.url);
      },
      error: (err) => {
        console.error('Failed to upload image', err);
        this.uploading = false;
        // The backend's own message (e.g. "Image must be 5 MB or smaller.") is more useful than
        // a generic one - fall back to that only when it didn't send one (e.g. network failure).
        this.uploadError = err.error?.message || 'Upload failed - please try again.';
        URL.revokeObjectURL(previewUrl);
        this.valueChange.emit(null);
      },
    });
  }

  clear(): void {
    this.valueChange.emit(null);
  }
}
