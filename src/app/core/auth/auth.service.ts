import { HttpClient } from '@angular/common/http';
import { Injectable, computed, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthSession } from './auth.model';

const STORAGE_KEY = 'console.session';

// Single-call login; session kept in localStorage so a refresh doesn't log out.
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly session = signal<AuthSession | null>(readStoredSession());
  // Logged in only while the token's still within its expiry window.
  readonly isLoggedIn = computed(() => {
    const session = this.session();
    return session !== null && new Date(session.expiresAt).getTime() > Date.now();
  });
  readonly currentName = computed(() => this.session()?.name ?? '');

  constructor(private readonly http: HttpClient) {}

  login(employeeId: string, password: string): Observable<AuthSession> {
    return this.http.post<AuthSession>(`${environment.apiUrl}api/auth/login`, { employeeId, password }).pipe(
      tap((result) => {
        this.session.set(result);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(result));
      }),
    );
  }

  logout(): void {
    this.session.set(null);
    localStorage.removeItem(STORAGE_KEY);
  }

  getToken(): string | null {
    return this.session()?.token ?? null;
  }
}

function readStoredSession(): AuthSession | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}
