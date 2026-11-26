export interface BlogServiceOption {
  id: number;
  name: string;
}

export interface BlogItem {
  autoId: number;
  websiteId: number;
  blogTitle: string;
  pageUrlText: string;
  pageTitle: string;
  keyword: string;
  description: string;
  imageUrl: string | null;
  blogContent: string;
  serviceId: number | null;
  createdBy: string | null;
  isActive: boolean;
  createdOn: string;
}

