import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ConfirmDialogService {
  readonly visible = signal(false);
  readonly message = signal('');

  private resolver: ((result: boolean) => void) | null = null;

  confirm(message: string): Promise<boolean> {
    this.message.set(message);
    this.visible.set(true);
    return new Promise((resolve) => {
      this.resolver = resolve;
    });
  }

  respond(result: boolean): void {
    this.visible.set(false);
    this.resolver?.(result);
    this.resolver = null;
  }
}
