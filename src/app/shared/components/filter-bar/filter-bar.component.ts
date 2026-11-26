import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';

export interface ListFilter {
  search: string;
  status: '' | 'active' | 'inactive';
}

// Mirrors the legacy admin's filter panel: free-text search + status dropdown + Get/Reset.
@Component({
  selector: 'app-filter-bar',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './filter-bar.component.html',
  styleUrl: './filter-bar.component.scss',
})
export class FilterBarComponent {
  @Input() searchLabel = 'Search';
  @Output() filterChange = new EventEmitter<ListFilter>();

  search = '';
  status: ListFilter['status'] = '';

  apply(): void {
    this.filterChange.emit({ search: this.search.trim(), status: this.status });
  }

  reset(): void {
    this.search = '';
    this.status = '';
    this.filterChange.emit({ search: '', status: '' });
  }
}
