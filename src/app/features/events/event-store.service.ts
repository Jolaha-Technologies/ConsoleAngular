import { HttpClient } from '@angular/common/http';
import { Injectable, effect, inject, signal } from '@angular/core';
import { Observable, forkJoin, map, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { WebsiteContextService } from '../../core/website-context/website-context.service';
import { EventItem } from './event.model';

// List endpoint - all events, no gallery images.
interface ApiEvent {
  autoId: number;
  eventTitle: string;
  eventDescription: string | null;
  eventDate: string | null;
  coverImageUrl: string | null;
  category: string | null;
  isActive: boolean;
  sortOrder: number | null;
}

// api/event/{websiteId}/{eventId} (detail) - same fields plus the image gallery.
interface ApiEventDetail extends ApiEvent {
  images: string[];
}

interface EventWritePayload {
  websiteId: number;
  eventTitle: string;
  eventDescription: string;
  eventDate: string | null;
  coverImageUrl: string | null;
  category: string;
  isActive: boolean;
  sortOrder: number | null;
  images: string[];
}

@Injectable({ providedIn: 'root' })
export class EventStoreService {
  private readonly http = inject(HttpClient);
  private readonly websiteContext = inject(WebsiteContextService);

  private readonly rows = signal<EventItem[]>([]);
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
    this.http.get<ApiEvent[]>(`${environment.apiUrl}api/event/${websiteId}/admin`).subscribe({
      next: (apiRows) => {
        this.rows.set(
          apiRows.map((e, index) => ({
            autoId: e.autoId,
            websiteId,
            eventTitle: e.eventTitle,
            eventDescription: e.eventDescription ?? '',
            eventDate: e.eventDate ?? '',
            coverImageUrl: e.coverImageUrl,
            category: e.category ?? '',
            images: [],
            isActive: e.isActive,
            sortOrder: e.sortOrder ?? index + 1,
          })),
        );
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load events', err);
        this.rows.set([]);
        this.loading.set(false);
      },
    });
  }

  private reload(): void {
    this.load(this.websiteContext.selectedWebsiteId());
  }

  getById(autoId: number): EventItem | undefined {
    return this.rows().find((e) => e.autoId === autoId);
  }

  // Full gallery for editing - /admin variant so inactive events don't 404.
  getDetail(websiteId: number, autoId: number): Observable<EventItem> {
    return this.http
      .get<ApiEventDetail>(`${environment.apiUrl}api/event/${websiteId}/${autoId}/admin`)
      .pipe(
        map((e) => ({
          autoId: e.autoId,
          websiteId,
          eventTitle: e.eventTitle,
          eventDescription: e.eventDescription ?? '',
          eventDate: e.eventDate ?? '',
          coverImageUrl: e.coverImageUrl,
          category: e.category ?? '',
          images: e.images ?? [],
          isActive: this.getById(autoId)?.isActive ?? true,
          sortOrder: this.getById(autoId)?.sortOrder ?? 1,
        })),
      );
  }

  private saveRaw(event: Omit<EventItem, 'autoId'> & { autoId?: number }): Observable<unknown> {
    const payload: EventWritePayload = {
      websiteId: event.websiteId,
      eventTitle: event.eventTitle,
      eventDescription: event.eventDescription,
      eventDate: event.eventDate || null,
      coverImageUrl: event.coverImageUrl,
      category: event.category,
      isActive: event.isActive,
      sortOrder: event.sortOrder,
      images: event.images.filter((img) => !!img),
    };

    return event.autoId
      ? this.http.put<void>(`${environment.apiUrl}api/event/${event.autoId}`, payload)
      : this.http.post<{ autoId: number }>(`${environment.apiUrl}api/event`, payload);
  }

  save(event: Omit<EventItem, 'autoId'> & { autoId?: number }): Observable<void> {
    return this.saveRaw(event).pipe(
      tap(() => this.reload()),
      map(() => undefined),
    );
  }

  remove(autoId: number): Observable<void> {
    const websiteId = this.websiteContext.selectedWebsiteId();
    return this.http.delete<void>(`${environment.apiUrl}api/event/${autoId}`, { params: { websiteId } }).pipe(
      tap(() => this.reload()),
      map(() => undefined),
    );
  }

  bulkSetActive(ids: number[], isActive: boolean): Observable<void> {
    const targets = ids.map((id) => this.getById(id)).filter((e): e is EventItem => !!e);
    if (targets.length === 0) return of(undefined);

    const requests = targets.map((e) => this.saveRaw({ ...e, isActive }));
    return forkJoin(requests).pipe(
      tap(() => this.reload()),
      map(() => undefined),
    );
  }

  bulkRemove(ids: number[]): Observable<void> {
    if (ids.length === 0) return of(undefined);

    const websiteId = this.websiteContext.selectedWebsiteId();
    const requests = ids.map((id) =>
      this.http.delete<void>(`${environment.apiUrl}api/event/${id}`, { params: { websiteId } }),
    );
    return forkJoin(requests).pipe(
      tap(() => this.reload()),
      map(() => undefined),
    );
  }
}
