import { environment } from '../../../environments/environment';

// Legacy PortalAMCA-uploaded images - resolve against its own host, not this API's.
const PORTAL_MEDIA_HOST = 'https://portal.jolaha.com';

// This API's own upload folder - a relative path, resolved against environment.apiUrl.
const API_UPLOADS_PREFIX = 'uploads/images/';

export function resolveMediaUrl(path: string | null | undefined, domain: string | null | undefined): string | null {
  if (!path) return null;
  if (/^(https?:|blob:|data:)/i.test(path)) return path;

  const trimmed = path.replace(/^\/+/, '');
  if (trimmed.startsWith('UploadedFile/')) return `${PORTAL_MEDIA_HOST}/${trimmed}`;
  if (trimmed.startsWith(API_UPLOADS_PREFIX)) return `${environment.apiUrl.replace(/\/+$/, '')}/${trimmed}`;

  // Legacy bundled assets - resolve against the public site's own domain.
  if (!domain) return null;
  return `https://${domain}/${trimmed}`;
}
