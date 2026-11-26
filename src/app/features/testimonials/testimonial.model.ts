export interface Testimonial {
  autoId: number;
  websiteId: number;
  clientName: string;
  companyName: string;
  designation: string;
  title: string;
  image: string | null;
  rating: number;
  isActive: boolean;
  sortOrder: number;
  createdOn: string;
}
