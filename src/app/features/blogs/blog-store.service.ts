import { HttpClient } from '@angular/common/http';
import { Injectable, effect, inject, signal } from '@angular/core';
import { Observable, forkJoin, map, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { WebsiteContextService } from '../../core/website-context/website-context.service';
import { LeadCatalogService } from '../menu/lead-catalog.service';
import { BlogItem, BlogServiceOption } from './blog.model';

// List endpoint omits BlogContent/ReadingMinutes - detail only.
interface BlogWritePayload {
  websiteId: number;
  blogTitle: string;
  pageTitle: string;
  keyword: string;
  description: string;
  imageUrl: string | null;
  blogContent: string;
  serviceId: number | null;
  pageUrlText: string;
  createdBy: string | null;
  isActive: boolean;
}

interface ApiBlog {
  autoID: number;
  blogTitle: string;
  pageTitle: string;
  keyword: string;
  description: string;
  imageURL: string;
  createdOn: string;
  blogContent: string;
  pageUrlText: string;
  serviceId: number | null;
  createdBy: string | null;
  isActive: boolean;
}

function mapApiBlog(b: ApiBlog, websiteId: number): BlogItem {
  return {
    autoId: b.autoID,
    websiteId,
    blogTitle: b.blogTitle,
    pageUrlText: b.pageUrlText,
    pageTitle: b.pageTitle,
    keyword: b.keyword,
    description: b.description,
    imageUrl: b.imageURL || null,
    blogContent: b.blogContent ?? '',
    serviceId: b.serviceId,
    createdBy: b.createdBy,
    createdOn: b.createdOn,
    isActive: b.isActive,
  };
}

@Injectable({ providedIn: 'root' })
export class BlogStoreService {
  private readonly http = inject(HttpClient);
  private readonly websiteContext = inject(WebsiteContextService);
  private readonly leadCatalog = inject(LeadCatalogService);

  private readonly rows = signal<BlogItem[]>([]);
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
    this.http.get<ApiBlog[]>(`${environment.apiUrl}api/Blog/list/${websiteId}/admin`).subscribe({
      next: (apiRows) => {
        this.rows.set(apiRows.map((b) => mapApiBlog(b, websiteId)));
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load blogs', err);
        this.rows.set([]);
        this.loading.set(false);
      },
    });
  }

  getById(autoId: number): BlogItem | undefined {
    return this.rows().find((b) => b.autoId === autoId);
  }

  // Full content for editing - returns a one-element array, not a bare object.
  getDetail(websiteId: number, autoId: number): Observable<BlogItem> {
    return this.http
      .get<ApiBlog[]>(`${environment.apiUrl}api/Blog/detail/${websiteId}/${autoId}?opcode=1`)
      .pipe(map((rows) => mapApiBlog(rows[0], websiteId)));
  }

  private reload(): void {
    this.load(this.websiteContext.selectedWebsiteId());
  }

  // Same ServiceTypeMaster catalog Site Menu's picker uses - id space matches.
  getServiceOptions(websiteId: number): Observable<BlogServiceOption[]> {
    return this.leadCatalog.getAllServiceTypes(websiteId);
  }

  private saveRaw(blog: Omit<BlogItem, 'autoId' | 'createdOn'> & { autoId?: number }): Observable<unknown> {
    const payload: BlogWritePayload = {
      websiteId: blog.websiteId,
      blogTitle: blog.blogTitle,
      pageTitle: blog.pageTitle,
      keyword: blog.keyword,
      description: blog.description,
      imageUrl: blog.imageUrl,
      blogContent: blog.blogContent,
      serviceId: blog.serviceId,
      pageUrlText: blog.pageUrlText,
      createdBy: blog.createdBy,
      isActive: blog.isActive,
    };

    return blog.autoId
      ? this.http.put<void>(`${environment.apiUrl}api/Blog/${blog.autoId}`, payload)
      : this.http.post<{ autoId: number }>(`${environment.apiUrl}api/Blog`, payload);
  }

  save(blog: Omit<BlogItem, 'autoId' | 'createdOn'> & { autoId?: number }): Observable<void> {
    return this.saveRaw(blog).pipe(
      tap(() => this.reload()),
      map(() => undefined),
    );
  }

  remove(autoId: number): Observable<void> {
    const websiteId = this.websiteContext.selectedWebsiteId();
    return this.http.delete<void>(`${environment.apiUrl}api/Blog/${autoId}`, { params: { websiteId } }).pipe(
      tap(() => this.reload()),
      map(() => undefined),
    );
  }

  bulkSetActive(ids: number[], isActive: boolean): Observable<void> {
    const targets = ids.map((id) => this.getById(id)).filter((b): b is BlogItem => !!b);
    if (targets.length === 0) return of(undefined);

    const requests = targets.map((b) => this.saveRaw({ ...b, isActive }));
    return forkJoin(requests).pipe(
      tap(() => this.reload()),
      map(() => undefined),
    );
  }

  bulkRemove(ids: number[]): Observable<void> {
    if (ids.length === 0) return of(undefined);

    const websiteId = this.websiteContext.selectedWebsiteId();
    const requests = ids.map((id) =>
      this.http.delete<void>(`${environment.apiUrl}api/Blog/${id}`, { params: { websiteId } }),
    );
    return forkJoin(requests).pipe(
      tap(() => this.reload()),
      map(() => undefined),
    );
  }
}
