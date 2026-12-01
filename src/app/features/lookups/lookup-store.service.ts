import { HttpClient } from '@angular/common/http';
import { Injectable, effect, inject, signal } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { WebsiteContextService } from '../../core/website-context/website-context.service';
import { LookupValue } from './lookup.model';

interface ApiServiceAdmin {
  id: number;
  name: string;
  isActive: boolean;
}

interface ApiHearAbout {
  autoId: number;
  aboutAMCA: string;
}

@Injectable({ providedIn: 'root' })
export class LookupStoreService {
  private readonly http = inject(HttpClient);
  private readonly websiteContext = inject(WebsiteContextService);

  private readonly rows = signal<LookupValue[]>([]);
  readonly all = this.rows.asReadonly();
  readonly loadingServiceTypes = signal(false);

  constructor() {
    // Shared list, loaded once.
    this.loadHearAbout();

    // Service Types differ per website.
    effect(
      () => {
        const websiteId = this.websiteContext.selectedWebsiteId();
        this.loadServiceTypes(websiteId);
      },
      { allowSignalWrites: true },
    );
  }

  private replaceGroup(groupKey: string, values: LookupValue[]): void {
    this.rows.update((list) => [...list.filter((v) => v.groupKey !== groupKey), ...values]);
  }

  private loadHearAbout(): void {
    const websiteId = this.websiteContext.selectedWebsiteId();
    this.http
      .get<ApiHearAbout[]>(`${environment.apiUrl}api/Lead/hear-about-options`, { params: { websiteId } })
      .subscribe({
      next: (apiRows) => {
        this.replaceGroup(
          'hear-about',
          apiRows.map((o) => ({ autoId: o.autoId, groupKey: 'hear-about', name: o.aboutAMCA, isActive: true })),
        );
      },
      error: (err) => console.error('Failed to load hear-about options', err),
    });
  }

  private loadServiceTypes(websiteId: number): void {
    this.loadingServiceTypes.set(true);
    this.http.get<ApiServiceAdmin[]>(`${environment.apiUrl}api/Lead/services/admin?websiteId=${websiteId}`).subscribe({
      next: (apiRows) => {
        this.replaceGroup(
          'service-type',
          apiRows.map((s) => ({ autoId: s.id, groupKey: 'service-type', name: s.name, isActive: s.isActive })),
        );
        this.loadingServiceTypes.set(false);
      },
      error: (err) => {
        console.error('Failed to load service types', err);
        this.replaceGroup('service-type', []);
        this.loadingServiceTypes.set(false);
      },
    });
  }

  private reloadHearAbout(): void {
    this.loadHearAbout();
  }

  getByGroup(groupKey: string): LookupValue[] {
    return this.all().filter((v) => v.groupKey === groupKey);
  }

  // Fetched on demand when a row expands; not stored in rows/all.
  getSubServices(serviceTypeId: number): Observable<LookupValue[]> {
    const websiteId = this.websiteContext.selectedWebsiteId();
    return this.http
      .get<{ id: number; name: string }[]>(
        `${environment.apiUrl}api/Lead/subservices/${serviceTypeId}?websiteId=${websiteId}`,
      )
      .pipe(
        map((rows) =>
          (rows || []).map((r) => ({ autoId: r.id, groupKey: 'service-type', name: r.name, isActive: true })),
        ),
      );
  }

  // Service Types has supportsAddRemove: false (Site Menu is the only place that adds/removes
  // one) - hear-about is the only group this ever actually runs for.
  add(groupKey: string, name: string): Observable<void> {
    const trimmed = name.trim();

    if (groupKey === 'hear-about') {
      const websiteId = this.websiteContext.selectedWebsiteId();
      return this.http
        .post<{ autoId: number }>(
          `${environment.apiUrl}api/Lead/hear-about-options`,
          { aboutAMCA: trimmed },
          { params: { websiteId } },
        )
        .pipe(
          map(() => {
            this.reloadHearAbout();
          }),
        );
    }

    throw new Error(`Lookup group "${groupKey}" does not support adding values.`);
  }

  remove(autoId: number, groupKey: string): Observable<void> {
    if (groupKey === 'hear-about') {
      const websiteId = this.websiteContext.selectedWebsiteId();
      return this.http
        .delete<void>(`${environment.apiUrl}api/Lead/hear-about-options/${autoId}`, { params: { websiteId } })
        .pipe(
        map(() => {
          this.reloadHearAbout();
        }),
      );
    }

    throw new Error(`Lookup group "${groupKey}" does not support removing values.`);
  }
}
