export interface JobItem {
  autoId: number;
  websiteId: number;
  jobTitle: string;
  jobType: string;
  city: string; // display-only, derived from the public list's combined "City, Country" string
  country: string; // display-only, same
  designationId: number | null;
  region: string | null; // country code (e.g. "AE") - Location's dropdown depends on this
  location: number | null; // Emirates autoid when region = "AE", else an Indian State autoid
  postedOn: string;
  pageUrl: string;
  careerTypeId: number | null;
  department: string; // display-only - derived server-side from designationId, not saved directly
  jobContent: string;
  jobResponsibility: string;
  jobRequirements: string;
  metaTitle: string;
  metaDescription: string;
  keyword: string;
  isActive: boolean;
}

export const JOB_TYPES = ['Full-time', 'Part-time', 'Internship', 'Contract'];

// Ids match the public site's own CAREER_TYPE_IDS mapping (careers.service.ts) - keep in sync.
export const CAREER_TYPES: { id: number; name: string }[] = [
  { id: 1, name: 'Student' },
  { id: 2, name: 'Experienced' },
  { id: 3, name: 'Graduate' },
];

export interface IdNameOption {
  id: string;
  name: string;
}

export interface DesignationOption extends IdNameOption {
  department: string | null;
}
