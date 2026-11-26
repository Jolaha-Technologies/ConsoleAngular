import { Component, computed } from '@angular/core';
import { WebsiteContextService } from '../../core/website-context/website-context.service';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { TestimonialStoreService } from '../testimonials/testimonial-store.service';
import { EventStoreService } from '../events/event-store.service';
import { OfficeStoreService } from '../offices/office-store.service';
import { JobStoreService } from '../jobs/job-store.service';
import { BlogStoreService } from '../blogs/blog-store.service';
import { MenuStoreService } from '../menu/menu-store.service';

interface StatCard {
  label: string;
  value: number;
  icon: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [PageHeaderComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {
  constructor(
    readonly websiteContext: WebsiteContextService,
    private readonly testimonialStore: TestimonialStoreService,
    private readonly eventStore: EventStoreService,
    private readonly officeStore: OfficeStoreService,
    private readonly jobStore: JobStoreService,
    private readonly blogStore: BlogStoreService,
    private readonly menuStore: MenuStoreService,
  ) {}

  // Each store reloads itself on website change - counts stay live for free.
  readonly stats = computed<StatCard[]>(() => [
    { label: 'Testimonials', value: this.testimonialStore.all().length, icon: 'bi-chat-quote' },
    { label: 'Events', value: this.eventStore.all().length, icon: 'bi-calendar-event' },
    { label: 'Offices', value: this.officeStore.all().length, icon: 'bi-geo-alt' },
    {
      label: 'Open Jobs',
      value: this.jobStore.all().filter((j) => j.isActive).length,
      icon: 'bi-person-workspace',
    },
    { label: 'Blogs', value: this.blogStore.all().length, icon: 'bi-journal-text' },
    { label: 'Site Menu Items', value: this.menuStore.all().length, icon: 'bi-diagram-3' },
  ]);
}
