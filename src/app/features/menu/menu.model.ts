export type MenuLevel = 'Parent' | 'Sub' | 'Child';

export interface MenuItem {
  autoId: number;
  websiteId: number;
  level: MenuLevel;
  parentId: number | null; // Parent menu's autoId - required for Sub/Child
  subId: number | null; // Sub menu's autoId - required for Child
  name: string;
  pageUrl: string;
  image: string | null; // Parent menus never have an image (matches MenuParentDto)
  sortOrder: number;
  isActive: boolean;
  description: string; // rich-text HTML - can freely mix multiple headings, images and paragraphs
  metaTitle: string;
  metaDescription: string;
  keywords: string;
  ogImage: string | null;
  ogTitle: string;
  ogDescription: string;
  // Linked Lead catalog row (Sub: ServiceType id, Child: ServiceMaster id) - Services-only.
  leadServiceId: number | null;
}
