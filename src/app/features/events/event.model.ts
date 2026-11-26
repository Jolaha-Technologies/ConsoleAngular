export interface EventItem {
  autoId: number;
  websiteId: number;
  eventTitle: string;
  eventDescription: string;
  eventDate: string;
  coverImageUrl: string | null;
  category: string;
  images: string[];
  isActive: boolean;
  sortOrder: number;
}
