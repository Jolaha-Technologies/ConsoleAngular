import { HttpClient } from '@angular/common/http';
import { Injectable, effect, inject, signal } from '@angular/core';
import { Observable, forkJoin, map, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { WebsiteContextService } from '../../core/website-context/website-context.service';
import { OfficeItem } from './office.model';

// Admin shape - includes IsActive/SortOrder, dropped by the public DTO.
interface ApiOffice {
  autoId: number;
  officeName: string;
  addressLine: string | null;
  mapEmbedUrl: string | null;
  phone: string | null;
  whatsAppNumber: string | null;
  email: string | null;
  officeHours: string | null;
  isHeadOffice: boolean;
  isActive: boolean;
  sortOrder: number | null;
}

interface OfficeWritePayload {
  websiteId: number;
  officeName: string;
  addressLine: string | null;
  mapEmbedUrl: string | null;
  phone: string | null;
  whatsAppNumber: string | null;
  email: string | null;
  officeHours: string | null;
  isHeadOffice: boolean;
  isActive: boolean;
  sortOrder: number | null;
}

@Injectable({ providedIn: 'root' })
export class OfficeStoreService {
  private readonly http = inject(HttpClient);
  private readonly websiteContext = inject(WebsiteContextService);

  private readonly rows = signal<OfficeItem[]>([]);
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
    this.http.get<ApiOffice[]>(`${environment.apiUrl}api/office/${websiteId}/admin`).subscribe({
      next: (apiRows) => {
        this.rows.set(
          apiRows.map((o, index) => ({
            autoId: o.autoId,
            websiteId,
            officeName: o.officeName,
            addressLine: o.addressLine ?? '',
            mapEmbedUrl: o.mapEmbedUrl ?? '',
            phone: o.phone ?? '',
            whatsAppNumber: o.whatsAppNumber ?? '',
            email: o.email ?? '',
            officeHours: o.officeHours ?? '',
            isHeadOffice: o.isHeadOffice,
            isActive: o.isActive,
            sortOrder: o.sortOrder ?? index + 1,
          })),
        );
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load offices', err);
        this.rows.set([]);
        this.loading.set(false);
      },
    });
  }

  private reload(): void {
    this.load(this.websiteContext.selectedWebsiteId());
  }

  getById(autoId: number): OfficeItem | undefined {
    return this.rows().find((o) => o.autoId === autoId);
  }

  private saveRaw(office: Omit<OfficeItem, 'autoId'> & { autoId?: number }): Observable<unknown> {
    const payload: OfficeWritePayload = {
      websiteId: office.websiteId,
      officeName: office.officeName,
      addressLine: office.addressLine,
      mapEmbedUrl: office.mapEmbedUrl,
      phone: office.phone,
      whatsAppNumber: office.whatsAppNumber,
      email: office.email,
      officeHours: office.officeHours,
      isHeadOffice: office.isHeadOffice,
      isActive: office.isActive,
      sortOrder: office.sortOrder,
    };

    return office.autoId
      ? this.http.put<void>(`${environment.apiUrl}api/office/${office.autoId}`, payload)
      : this.http.post<{ autoId: number }>(`${environment.apiUrl}api/office`, payload);
  }

  save(office: Omit<OfficeItem, 'autoId'> & { autoId?: number }): Observable<void> {
    return this.saveRaw(office).pipe(
      tap(() => this.reload()),
      map(() => undefined),
    );
  }

  remove(autoId: number): Observable<void> {
    const websiteId = this.websiteContext.selectedWebsiteId();
    return this.http.delete<void>(`${environment.apiUrl}api/office/${autoId}`, { params: { websiteId } }).pipe(
      tap(() => this.reload()),
      map(() => undefined),
    );
  }

  bulkSetActive(ids: number[], isActive: boolean): Observable<void> {
    const targets = ids.map((id) => this.getById(id)).filter((o): o is OfficeItem => !!o);
    if (targets.length === 0) return of(undefined);

    const requests = targets.map((o) => this.saveRaw({ ...o, isActive }));
    return forkJoin(requests).pipe(
      tap(() => this.reload()),
      map(() => undefined),
    );
  }

  bulkRemove(ids: number[]): Observable<void> {
    if (ids.length === 0) return of(undefined);

    const websiteId = this.websiteContext.selectedWebsiteId();
    const requests = ids.map((id) =>
      this.http.delete<void>(`${environment.apiUrl}api/office/${id}`, { params: { websiteId } }),
    );
    return forkJoin(requests).pipe(
      tap(() => this.reload()),
      map(() => undefined),
    );
  }
}
