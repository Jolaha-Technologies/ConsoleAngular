import { HttpClient } from '@angular/common/http';
import { Injectable, effect, inject, signal } from '@angular/core';
import { Observable, forkJoin, map, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { WebsiteContextService } from '../../core/website-context/website-context.service';
import { MenuItem, MenuLevel } from './menu.model';

// Flattened Parent/Sub/Child list - id is unique only within its own level, never globally.
interface ApiMenuAdminItem {
  autoId: number;
  level: MenuLevel;
  parentId: number | null;
  subId: number | null;
  name: string;
  pageUrl: string;
  image: string | null;
  sortOrder: number | null;
  isActive: boolean;
  leadServiceId: number | null;
}

// api/site-menu/{websiteId}/page?id= - one node's full content (not in the admin-list response).
interface ApiMenuPage {
  id: number;
  name: string;
  pageUrl: string;
  description: string | null;
  image: string | null;
  level: MenuLevel;
  metaTitle: string | null;
  metaDescription: string | null;
  keywords: string | null;
  ogImage: string | null;
  ogTitle: string | null;
  ogDescription: string | null;
  leadServiceId: number | null;
}

interface MenuWritePayload {
  websiteId: number;
  level: MenuLevel;
  parentId: number | null;
  subId: number | null;
  name: string;
  pageUrl: string;
  image: string | null;
  sortOrder: number | null;
  isActive: boolean;
  description: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string;
  ogImage: string | null;
  ogTitle: string;
  ogDescription: string;
  leadServiceTypeId: number | null;
  leadServiceId: number | null;
}

function mapAdminItem(i: ApiMenuAdminItem, websiteId: number, index: number): MenuItem {
  return {
    autoId: i.autoId,
    websiteId,
    level: i.level,
    parentId: i.parentId,
    subId: i.subId,
    name: i.name,
    pageUrl: i.pageUrl,
    image: i.image,
    sortOrder: i.sortOrder ?? index + 1,
    isActive: i.isActive,
    description: '',
    metaTitle: '',
    metaDescription: '',
    keywords: '',
    ogImage: null,
    ogTitle: '',
    ogDescription: '',
    leadServiceId: i.leadServiceId,
  };
}

@Injectable({ providedIn: 'root' })
export class MenuStoreService {
  private readonly http = inject(HttpClient);
  private readonly websiteContext = inject(WebsiteContextService);

  private readonly rows = signal<MenuItem[]>([]);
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
    this.http.get<ApiMenuAdminItem[]>(`${environment.apiUrl}api/site-menu/${websiteId}/admin`).subscribe({
      next: (apiRows) => {
        this.rows.set(apiRows.map((i, index) => mapAdminItem(i, websiteId, index)));
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load site menu', err);
        this.rows.set([]);
        this.loading.set(false);
      },
    });
  }

  private reload(): void {
    this.load(this.websiteContext.selectedWebsiteId());
  }

  getById(autoId: number, level?: MenuLevel): MenuItem | undefined {
    return this.rows().find((m) => m.autoId === autoId && (!level || m.level === level));
  }

  // The tree response never returns Description/SEO fields - fetch the page detail for editing.
  getDetail(websiteId: number, autoId: number): Observable<MenuItem> {
    return this.http
      .get<ApiMenuPage>(`${environment.apiUrl}api/site-menu/${websiteId}/page?id=${autoId}`)
      .pipe(
        map((p) => {
          const existing = this.getById(p.id, p.level);
          return {
            autoId: p.id,
            websiteId,
            level: p.level,
            parentId: existing?.parentId ?? null,
            subId: existing?.subId ?? null,
            name: p.name,
            pageUrl: p.pageUrl,
            image: p.image,
            sortOrder: existing?.sortOrder ?? 1,
            isActive: existing?.isActive ?? true,
            description: p.description ?? '',
            metaTitle: p.metaTitle ?? '',
            metaDescription: p.metaDescription ?? '',
            keywords: p.keywords ?? '',
            ogImage: p.ogImage,
            ogTitle: p.ogTitle ?? '',
            ogDescription: p.ogDescription ?? '',
            leadServiceId: p.leadServiceId,
          };
        }),
      );
  }

  getParents(websiteId: number): MenuItem[] {
    return this.rows().filter((m) => m.websiteId === websiteId && m.level === 'Parent');
  }

  getSubs(websiteId: number, parentId: number | null): MenuItem[] {
    return this.rows().filter((m) => m.websiteId === websiteId && m.level === 'Sub' && m.parentId === parentId);
  }

  getChildren(websiteId: number, subId: number | null): MenuItem[] {
    return this.rows().filter((m) => m.websiteId === websiteId && m.level === 'Child' && m.subId === subId);
  }

  /** Builds "Parent > Sub > Child" for display in the list table. */
  pathFor(item: MenuItem): string {
    const all = this.rows();
    const parent = item.parentId ? all.find((m) => m.autoId === item.parentId && m.level === 'Parent') : undefined;
    const sub = item.subId ? all.find((m) => m.autoId === item.subId && m.level === 'Sub') : undefined;
    return [parent?.name, sub?.name, item.name].filter(Boolean).join(' > ');
  }

  private saveRaw(item: Omit<MenuItem, 'autoId'> & { autoId?: number }): Observable<unknown> {
    const payload: MenuWritePayload = {
      websiteId: item.websiteId,
      level: item.level,
      parentId: item.parentId,
      subId: item.subId,
      name: item.name,
      pageUrl: item.pageUrl,
      image: item.image,
      sortOrder: item.sortOrder,
      isActive: item.isActive,
      description: item.description,
      metaTitle: item.metaTitle,
      metaDescription: item.metaDescription,
      keywords: item.keywords,
      ogImage: item.ogImage,
      ogTitle: item.ogTitle,
      ogDescription: item.ogDescription,
      leadServiceTypeId: item.level === 'Sub' ? item.leadServiceId : null,
      leadServiceId: item.level === 'Child' ? item.leadServiceId : null,
    };

    return item.autoId
      ? this.http.put<void>(`${environment.apiUrl}api/site-menu/${item.autoId}`, payload)
      : this.http.post<{ autoId: number }>(`${environment.apiUrl}api/site-menu`, payload);
  }

  save(item: Omit<MenuItem, 'autoId'> & { autoId?: number }): Observable<void> {
    return this.saveRaw(item).pipe(
      tap(() => this.reload()),
      map(() => undefined),
    );
  }

  private removeRaw(item: MenuItem): Observable<void> {
    return this.http.delete<void>(
      `${environment.apiUrl}api/site-menu/${item.autoId}?level=${item.level}&websiteId=${item.websiteId}`,
    );
  }

  remove(item: MenuItem): Observable<void> {
    return this.removeRaw(item).pipe(
      tap(() => this.reload()),
      map(() => undefined),
    );
  }

  bulkSetActive(items: MenuItem[], isActive: boolean): Observable<void> {
    if (items.length === 0) return of(undefined);

    const requests = items.map((i) => this.saveRaw({ ...i, isActive }));
    return forkJoin(requests).pipe(
      tap(() => this.reload()),
      map(() => undefined),
    );
  }

  bulkRemove(items: MenuItem[]): Observable<void> {
    if (items.length === 0) return of(undefined);

    const requests = items.map((i) => this.removeRaw(i));
    return forkJoin(requests).pipe(
      tap(() => this.reload()),
      map(() => undefined),
    );
  }
}
