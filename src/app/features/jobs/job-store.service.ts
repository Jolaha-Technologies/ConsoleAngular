import { HttpClient } from '@angular/common/http';
import { Injectable, effect, inject, signal } from '@angular/core';
import { Observable, forkJoin, map, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { WebsiteContextService } from '../../core/website-context/website-context.service';
import { DesignationOption, IdNameOption, JobItem } from './job.model';

// List endpoint - content fields are null here, detail endpoint only.
interface ApiJob {
  autoId: number;
  jobTitle: string;
  jobType: string;
  postedOn: string;
  location: string; // "City, Country"
  active: number; // 1/0
  pageURL: string;
  careerTypeId: number | null;
  jobContent: string | null;
  jobResponsibility: string | null;
  jobRequirements: string | null;
}

// api/careers/jobs/{autoId}/admin - edit-form shape with raw FK ids for the dropdowns.
interface ApiJobAdmin {
  autoId: number;
  websiteId: number;
  jobTitle: string;
  jobType: string;
  designationId: number | null;
  designationName: string | null;
  department: string | null;
  region: string | null;
  regionName: string | null;
  location: number | null;
  locationName: string | null;
  postedDate: string | null;
  pageUrl: string;
  pageTitle: string | null;
  metaDescription: string | null;
  keyword: string | null;
  careerTypeId: number | null;
  jobContent: string | null;
  jobResponsibility: string | null;
  jobRequirements: string | null;
  isActive: boolean;
}

interface ApiIdName {
  id: string;
  name: string;
}

interface ApiDesignationOption extends ApiIdName {
  department: string | null;
}

interface JobWritePayload {
  websiteId: number;
  jobTitle: string;
  jobType: string;
  designationId: number | null;
  region: string | null;
  location: number | null;
  postedDate: string | null;
  pageUrl: string;
  pageTitle: string;
  metaDescription: string;
  keyword: string;
  careerTypeId: number | null;
  jobContent: string;
  jobResponsibility: string;
  jobRequirements: string;
  isActive: boolean;
}

function mapApiJob(j: ApiJob, websiteId: number): JobItem {
  const [city, country] = (j.location ?? '').split(',').map((s) => s.trim());
  return {
    autoId: j.autoId,
    websiteId,
    jobTitle: j.jobTitle,
    jobType: j.jobType,
    city: city ?? '',
    country: country ?? '',
    designationId: null,
    region: null,
    location: null,
    postedOn: j.postedOn,
    pageUrl: j.pageURL,
    careerTypeId: j.careerTypeId,
    jobContent: j.jobContent ?? '',
    jobResponsibility: j.jobResponsibility ?? '',
    jobRequirements: j.jobRequirements ?? '',
    isActive: j.active === 1,
    // Not returned by the list endpoint - getDetail() below fills these in for editing.
    department: '',
    metaTitle: '',
    metaDescription: '',
    keyword: '',
  };
}

@Injectable({ providedIn: 'root' })
export class JobStoreService {
  private readonly http = inject(HttpClient);
  private readonly websiteContext = inject(WebsiteContextService);

  private readonly rows = signal<JobItem[]>([]);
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
    this.http.get<ApiJob[]>(`${environment.apiUrl}api/careers/jobs?websiteId=${websiteId}`).subscribe({
      next: (apiRows) => {
        this.rows.set(apiRows.map((j) => mapApiJob(j, websiteId)));
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load jobs', err);
        this.rows.set([]);
        this.loading.set(false);
      },
    });
  }

  getById(autoId: number): JobItem | undefined {
    return this.rows().find((j) => j.autoId === autoId);
  }

  private reload(): void {
    this.load(this.websiteContext.selectedWebsiteId());
  }

  // Full content + raw dropdown ids for the edit form.
  getDetail(websiteId: number, autoId: number): Observable<JobItem> {
    return this.http.get<ApiJobAdmin>(`${environment.apiUrl}api/careers/jobs/${autoId}/admin`, { params: { websiteId } }).pipe(
      map((j) => {
        const existing = this.getById(j.autoId);
        return {
          autoId: j.autoId,
          websiteId: j.websiteId,
          jobTitle: j.jobTitle,
          jobType: j.jobType,
          city: existing?.city ?? '',
          country: existing?.country ?? '',
          designationId: j.designationId,
          region: j.region,
          location: j.location,
          postedOn: j.postedDate ?? '',
          pageUrl: j.pageUrl,
          careerTypeId: j.careerTypeId,
          department: j.department ?? '',
          jobContent: j.jobContent ?? '',
          jobResponsibility: j.jobResponsibility ?? '',
          jobRequirements: j.jobRequirements ?? '',
          metaTitle: j.pageTitle ?? '',
          metaDescription: j.metaDescription ?? '',
          keyword: j.keyword ?? '',
          isActive: j.isActive,
        };
      }),
    );
  }

  getDesignations(): Observable<DesignationOption[]> {
    const websiteId = this.websiteContext.selectedWebsiteId();
    return this.http.get<ApiDesignationOption[]>(`${environment.apiUrl}api/careers/designations`, {
      params: { websiteId },
    });
  }

  getRegions(): Observable<IdNameOption[]> {
    const websiteId = this.websiteContext.selectedWebsiteId();
    return this.http.get<ApiIdName[]>(`${environment.apiUrl}api/careers/regions`, { params: { websiteId } });
  }

  getEmirates(): Observable<IdNameOption[]> {
    const websiteId = this.websiteContext.selectedWebsiteId();
    return this.http.get<ApiIdName[]>(`${environment.apiUrl}api/careers/emirates`, { params: { websiteId } });
  }

  getIndianStates(): Observable<IdNameOption[]> {
    const websiteId = this.websiteContext.selectedWebsiteId();
    return this.http.get<ApiIdName[]>(`${environment.apiUrl}api/careers/indian-states`, { params: { websiteId } });
  }

  private saveRaw(job: Omit<JobItem, 'autoId'> & { autoId?: number }): Observable<unknown> {
    const payload: JobWritePayload = {
      websiteId: job.websiteId,
      jobTitle: job.jobTitle,
      jobType: job.jobType,
      designationId: job.designationId,
      region: job.region,
      location: job.location,
      postedDate: job.postedOn || null,
      pageUrl: job.pageUrl,
      pageTitle: job.metaTitle,
      metaDescription: job.metaDescription,
      keyword: job.keyword,
      careerTypeId: job.careerTypeId,
      jobContent: job.jobContent,
      jobResponsibility: job.jobResponsibility,
      jobRequirements: job.jobRequirements,
      isActive: job.isActive,
    };

    return job.autoId
      ? this.http.put<void>(`${environment.apiUrl}api/careers/jobs/${job.autoId}`, payload)
      : this.http.post<{ autoId: number }>(`${environment.apiUrl}api/careers/jobs`, payload);
  }

  save(job: Omit<JobItem, 'autoId'> & { autoId?: number }): Observable<void> {
    return this.saveRaw(job).pipe(
      tap(() => this.reload()),
      map(() => undefined),
    );
  }

  remove(autoId: number): Observable<void> {
    const websiteId = this.websiteContext.selectedWebsiteId();
    return this.http.delete<void>(`${environment.apiUrl}api/careers/jobs/${autoId}`, { params: { websiteId } }).pipe(
      tap(() => this.reload()),
      map(() => undefined),
    );
  }

  bulkSetActive(ids: number[], isActive: boolean): Observable<void> {
    const targets = ids.map((id) => this.getById(id)).filter((j): j is JobItem => !!j);
    if (targets.length === 0) return of(undefined);

    const requests = targets.map((j) => this.saveRaw({ ...j, isActive }));
    return forkJoin(requests).pipe(
      tap(() => this.reload()),
      map(() => undefined),
    );
  }

  bulkRemove(ids: number[]): Observable<void> {
    if (ids.length === 0) return of(undefined);

    const websiteId = this.websiteContext.selectedWebsiteId();
    const requests = ids.map((id) =>
      this.http.delete<void>(`${environment.apiUrl}api/careers/jobs/${id}`, { params: { websiteId } }),
    );
    return forkJoin(requests).pipe(
      tap(() => this.reload()),
      map(() => undefined),
    );
  }
}
