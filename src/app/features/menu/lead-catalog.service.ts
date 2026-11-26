import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface LeadCatalogOption {
  id: number;
  name: string;
  isActive: boolean;
}

interface LeadSubServiceApi {
  id: number;
  name: string;
}

// Site Menu's "Services" picker - Lead's shared catalog, read-only (link only, never create/rename).
@Injectable({ providedIn: 'root' })
export class LeadCatalogService {
  private readonly http = inject(HttpClient);

  // Category picker - ServiceTypeMaster rows tagged for this website.
  getAllServiceTypes(websiteId: number): Observable<LeadCatalogOption[]> {
    return this.http.get<LeadCatalogOption[]>(`${environment.apiUrl}api/Lead/services/admin`, {
      params: { websiteId },
    });
  }

  // Sub-Service picker - ServiceMaster rows under one category, scoped to this website.
  getSubServices(serviceTypeAutoid: number, websiteId: number): Observable<LeadCatalogOption[]> {
    return this.http
      .get<LeadSubServiceApi[]>(`${environment.apiUrl}api/Lead/subservices/${serviceTypeAutoid}`, {
        params: { websiteId },
      })
      .pipe(map((rows) => rows.map((r) => ({ id: r.id, name: r.name, isActive: true }))));
  }
}
