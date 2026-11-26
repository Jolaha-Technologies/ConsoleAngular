export interface LookupGroupMeta {
  key: string;
  label: string;
  icon: string;
  // Service Types differ per website; Hear-About-Us is shared (not a bug).
  sharedAcrossWebsites: boolean;
  supportsAddRemove: boolean;
}

export interface LookupValue {
  autoId: number;
  groupKey: string;
  name: string;
  isActive: boolean;
}

export const LOOKUP_GROUPS: LookupGroupMeta[] = [
  {
    key: 'hear-about',
    label: 'How did you hear about us?',
    icon: 'bi-megaphone',
    sharedAcrossWebsites: true,
    supportsAddRemove: true,
  },
  {
    key: 'service-type',
    label: 'Service Types',
    icon: 'bi-tags',
    sharedAcrossWebsites: false,
    // Read-only - add/remove only from Site Menu now.
    supportsAddRemove: false,
  },
];
