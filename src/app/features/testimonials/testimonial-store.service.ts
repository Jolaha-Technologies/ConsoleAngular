import { HttpClient } from '@angular/common/http';
import { Injectable, effect, inject, signal } from '@angular/core';
import { Observable, forkJoin, map, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { WebsiteContextService } from '../../core/website-context/website-context.service';
import { Testimonial } from './testimonial.model';

// Admin shape - includes fields the public DTO drops.
interface ApiTestimonial {
  autoId: number;
  clientName: string;
  companyName: string | null;
  designation: string | null;
  title: string | null;
  image: string | null;
  rating: number | null;
  isActive: boolean;
  sortOrder: number | null;
}

interface TestimonialWritePayload {
  websiteId: number;
  clientName: string;
  companyName: string;
  designation: string;
  title: string;
  image: string | null;
  isActive: boolean;
  rating: number;
  sortOrder: number;
}

@Injectable({ providedIn: 'root' })
export class TestimonialStoreService {
  private readonly http = inject(HttpClient);
  private readonly websiteContext = inject(WebsiteContextService);

  private readonly rows = signal<Testimonial[]>([]);
  readonly all = this.rows.asReadonly();
  readonly loading = signal(false);

  constructor() {
    effect(
      () => {
        const websiteId = this.websiteContext.selectedWebsiteId();
        this.load(websiteId);
      },
      { allowSignalWrites: true },
    );
  }

  private load(websiteId: number): void {
    this.loading.set(true);
    this.http.get<ApiTestimonial[]>(`${environment.apiUrl}api/testimonial/${websiteId}/admin`).subscribe({
      next: (apiRows) => {
        this.rows.set(
          apiRows.map((t, index) => ({
            autoId: t.autoId,
            websiteId,
            clientName: t.clientName,
            title: t.title ?? '',
            image: t.image,
            companyName: t.companyName ?? '',
            designation: t.designation ?? '',
            rating: t.rating ?? 5,
            isActive: t.isActive,
            sortOrder: t.sortOrder ?? index + 1,
            createdOn: '',
          })),
        );
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load testimonials', err);
        this.rows.set([]);
        this.loading.set(false);
      },
    });
  }

  private reload(): void {
    this.load(this.websiteContext.selectedWebsiteId());
  }

  getById(autoId: number): Testimonial | undefined {
    return this.rows().find((t) => t.autoId === autoId);
  }

  // NOTE: will 500 on live until dbo.TestimonialData's SP is updated there (see live_db_3_procedures.sql).
  private saveRaw(testimonial: Omit<Testimonial, 'autoId' | 'createdOn'> & { autoId?: number }): Observable<unknown> {
    const payload: TestimonialWritePayload = {
      websiteId: testimonial.websiteId,
      clientName: testimonial.clientName,
      companyName: testimonial.companyName,
      designation: testimonial.designation,
      title: testimonial.title,
      image: testimonial.image,
      isActive: testimonial.isActive,
      rating: testimonial.rating,
      sortOrder: testimonial.sortOrder,
    };

    return testimonial.autoId
      ? this.http.put<void>(`${environment.apiUrl}api/testimonial/${testimonial.autoId}`, payload)
      : this.http.post<{ autoId: number }>(`${environment.apiUrl}api/testimonial`, payload);
  }

  save(testimonial: Omit<Testimonial, 'autoId' | 'createdOn'> & { autoId?: number }): Observable<void> {
    return this.saveRaw(testimonial).pipe(
      tap(() => this.reload()),
      map(() => undefined),
    );
  }

  remove(autoId: number): Observable<void> {
    const websiteId = this.websiteContext.selectedWebsiteId();
    return this.http.delete<void>(`${environment.apiUrl}api/testimonial/${autoId}`, { params: { websiteId } }).pipe(
      tap(() => this.reload()),
      map(() => undefined),
    );
  }

  bulkSetActive(ids: number[], isActive: boolean): Observable<void> {
    const targets = ids.map((id) => this.getById(id)).filter((t): t is Testimonial => !!t);
    if (targets.length === 0) return of(undefined);

    const requests = targets.map((t) => this.saveRaw({ ...t, isActive }));
    return forkJoin(requests).pipe(
      tap(() => this.reload()),
      map(() => undefined),
    );
  }

  bulkRemove(ids: number[]): Observable<void> {
    if (ids.length === 0) return of(undefined);

    const websiteId = this.websiteContext.selectedWebsiteId();
    const requests = ids.map((id) =>
      this.http.delete<void>(`${environment.apiUrl}api/testimonial/${id}`, { params: { websiteId } }),
    );
    return forkJoin(requests).pipe(
      tap(() => this.reload()),
      map(() => undefined),
    );
  }
}
