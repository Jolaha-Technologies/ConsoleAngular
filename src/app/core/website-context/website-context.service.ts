import { Injectable, computed, signal } from '@angular/core';
import { Website } from './website.model';

const STORAGE_KEY = 'console.selectedWebsiteId';
const FALLBACK_WEBSITE: Website = { id: 0, name: 'Unknown', domain: '' };

// Global selected-website state - initialize() runs once via APP_INITIALIZER before render.
@Injectable({ providedIn: 'root' })
export class WebsiteContextService {
  websites: Website[] = [];

  private readonly selectedId = signal<number>(0);

  readonly selectedWebsiteId = computed(() => this.selectedId());

  readonly selectedWebsite = computed<Website>(
    () => this.websites.find((w) => w.id === this.selectedId()) ?? this.websites[0] ?? FALLBACK_WEBSITE,
  );

  getDomain(id: number): string | null {
    return this.websites.find((w) => w.id === id)?.domain ?? null;
  }

  selectWebsite(id: number): void {
    this.selectedId.set(id);
    try {
      localStorage.setItem(STORAGE_KEY, String(id));
    } catch {
      // Private browsing / storage disabled - selection just won't persist across reloads.
    }
  }

  initialize(websites: Website[]): void {
    this.websites = websites;
    this.selectedId.set(this.restoreSelection());
  }

  private restoreSelection(): number {
    try {
      const stored = Number(localStorage.getItem(STORAGE_KEY));
      if (stored && this.websites.some((w) => w.id === stored)) return stored;
    } catch {
      // ignore
    }
    return this.websites[0]?.id ?? 0;
  }
}
