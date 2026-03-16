/**
 * Centralized Google Drive API service.
 *
 * This module provides a single set of primitives for folder management,
 * file CRUD, and content upload/download that the rest of the app can use
 * instead of calling `gapi.client.drive.*` directly. It standardizes:
 *
 *   - **Folder find-or-create** (with localStorage caching + cross-tab locks)
 *   - **File content upload** (two-step: create empty → PATCH media)
 *   - **File content read / list / delete**
 *   - **Error handling** (delegates to {@link handleApiRequest})
 *
 * Existing service modules (`combatService`, `partyService`, etc.) can
 * gradually migrate to these helpers to eliminate duplicated Drive logic.
 *
 * @module driveService
 */

import { handleApiRequest } from '../logic/utils/apiRequestHandler';
import { getAccessToken } from '../logic/utils/authTokenUtils';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Minimal representation of a Google Drive file. */
export interface DriveFile {
  id: string;
  name: string;
  mimeType?: string;
  modifiedTime?: string;
  parents?: string[];
}

interface GapiFile {
  id?: string | null;
  name?: string;
  mimeType?: string;
  modifiedTime?: string;
  parents?: string[];
}

/** Shape returned by gapi.client.drive method calls. */
interface GapiResponse<T = Record<string, unknown>> {
  result: T;
  body: string;
  headers: Record<string, string>;
  status: number;
}

/** Options for {@link findOrCreateFolder}. */
interface FolderOptions {
  /** Human-readable name. */
  name: string;
  /** Parent folder ID — omit for root-level folders. */
  parentId?: string;
  /** localStorage key for caching the folder ID. */
  cacheKey?: string;
  /** Whether to verify the cached ID is still valid. Default `true`. */
  verifyCached?: boolean;
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

const DRIVE_FOLDER_MIME = 'application/vnd.google-apps.folder';

/** Build the `'folderId' in parents and name = '…' and trashed = false` query. */
function buildParentQuery(parentId: string, name: string, mimeType?: string): string {
  let q = `'${parentId}' in parents and name = '${name}' and trashed = false`;
  if (mimeType) q += ` and mimeType = '${mimeType}'`;
  return q;
}

/** Safe accessor for the global gapi client. */
function gapi(): typeof window.gapi {
  if (!window.gapi?.client?.drive) {
    throw new Error('Google API client is not loaded');
  }
  return window.gapi;
}

// ---------------------------------------------------------------------------
// Folder operations
// ---------------------------------------------------------------------------

/**
 * Find an existing folder by name (inside an optional parent) or create it.
 *
 * Results are optionally cached in `localStorage` so subsequent calls avoid
 * an API round-trip. Set `cacheKey` to enable caching.
 */
export async function findOrCreateFolder(opts: FolderOptions): Promise<string> {
  const { name, parentId, cacheKey, verifyCached = true } = opts;

  // 1. Check cache
  if (cacheKey) {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      if (!verifyCached) return cached;
      // Verify the folder still exists
      try {
        const info = await handleApiRequest(() =>
          gapi().client.drive.files.get({ fileId: cached, fields: 'id,name,mimeType' }),
        ) as GapiResponse<GapiFile>;
        if (info.result?.id) return cached;
      } catch {
        localStorage.removeItem(cacheKey);
      }
    }
  }

  // 2. Search
  const query = parentId
    ? buildParentQuery(parentId, name, DRIVE_FOLDER_MIME)
    : `name = '${name}' and mimeType = '${DRIVE_FOLDER_MIME}' and trashed = false`;

  const res = await handleApiRequest(() =>
    gapi().client.drive.files.list({ q: query, fields: 'files(id,name)', spaces: 'drive' }),
  ) as GapiResponse<{ files?: GapiFile[] }>;
  const existing = res.result?.files ?? [];
  if (existing.length > 0 && existing[0].id) {
    const id = existing[0].id;
    if (cacheKey) localStorage.setItem(cacheKey, id);
    return id;
  }

  // 3. Create
  const meta: Record<string, unknown> = { name, mimeType: DRIVE_FOLDER_MIME };
  if (parentId) meta.parents = [parentId];

  const created = await handleApiRequest(() =>
    gapi().client.drive.files.create({ resource: meta as object, fields: 'id' }),
  ) as GapiResponse<GapiFile>;
  const newId = created.result?.id;
  if (!newId) throw new Error(`Failed to create folder "${name}"`);
  if (cacheKey) localStorage.setItem(cacheKey, newId);
  return newId;
}

// ---------------------------------------------------------------------------
// File listing
// ---------------------------------------------------------------------------

/**
 * List files inside a given folder.
 *
 * @param folderId - The parent folder ID.
 * @param extraQuery - Additional query fragment appended with `and`.
 * @param fields - Drive fields to return. Defaults to core metadata.
 */
export async function listFiles(
  folderId: string,
  extraQuery?: string,
  fields = 'files(id,name,mimeType,modifiedTime)',
): Promise<DriveFile[]> {
  let q = `'${folderId}' in parents and trashed = false`;
  if (extraQuery) q += ` and ${extraQuery}`;

  const res = await handleApiRequest(() =>
    gapi().client.drive.files.list({
      q,
      fields,
      spaces: 'drive',
      orderBy: 'modifiedTime desc',
    }),
  ) as GapiResponse<{ files?: GapiFile[] }>;
  return (res.result?.files ?? []).filter(
    (f): f is DriveFile => typeof f.id === 'string',
  );
}

// ---------------------------------------------------------------------------
// File read
// ---------------------------------------------------------------------------

/**
 * Read the content of a Drive file and parse it as JSON.
 *
 * @returns The parsed content, or `null` if the file is empty.
 */
export async function readFile<T = unknown>(fileId: string): Promise<T | null> {
  const res = await handleApiRequest(() =>
    gapi().client.drive.files.get({ fileId, alt: 'media' }),
  ) as GapiResponse;
  if (!res.body) return null;
  try {
    return JSON.parse(res.body) as T;
  } catch {
    return res.result as T;
  }
}

/**
 * Read raw text content from a Drive file.
 */
export async function readFileRaw(fileId: string): Promise<string> {
  const res = await handleApiRequest(() =>
    gapi().client.drive.files.get({ fileId, alt: 'media' }),
  ) as GapiResponse;
  return res.body ?? '';
}

// ---------------------------------------------------------------------------
// File create
// ---------------------------------------------------------------------------

/**
 * Create a new file in the specified folder.
 *
 * Uses the standardized two-step upload: create metadata → PATCH content.
 *
 * @param name - Filename (e.g. `"party.json"`).
 * @param content - The object/string to serialize and store.
 * @param folderId - Parent folder Drive ID.
 * @param mimeType - MIME type of the content. Default `text/plain`.
 * @returns The new file's ID.
 */
export async function createFile(
  name: string,
  content: unknown,
  folderId: string,
  mimeType = 'text/plain',
): Promise<string> {
  // 1. Create metadata-only file
  const meta = await handleApiRequest(() =>
    gapi().client.drive.files.create({
      resource: { name, parents: [folderId] } as object,
      fields: 'id',
    }),
  ) as GapiResponse<GapiFile>;
  const fileId = meta.result?.id;
  if (!fileId) throw new Error(`Failed to create file "${name}"`);

  // 2. Upload content
  const body = typeof content === 'string' ? content : JSON.stringify(content);
  await handleApiRequest(() =>
    gapi().client.request({
      path: `/upload/drive/v3/files/${fileId}`,
      method: 'PATCH',
      params: { uploadType: 'media' },
      headers: { 'Content-Type': mimeType },
      body,
    }),
  );

  return fileId;
}

// ---------------------------------------------------------------------------
// File update
// ---------------------------------------------------------------------------

/**
 * Update the content of an existing Drive file.
 *
 * @param fileId - The file to update.
 * @param content - New content (serialized as JSON unless it's already a string).
 * @param mimeType - MIME type of the content. Default `text/plain`.
 */
export async function updateFile(
  fileId: string,
  content: unknown,
  mimeType = 'text/plain',
): Promise<void> {
  const body = typeof content === 'string' ? content : JSON.stringify(content);
  await handleApiRequest(() =>
    gapi().client.request({
      path: `/upload/drive/v3/files/${fileId}`,
      method: 'PATCH',
      params: { uploadType: 'media' },
      headers: { 'Content-Type': mimeType },
      body,
    }),
  );
}

// ---------------------------------------------------------------------------
// File delete
// ---------------------------------------------------------------------------

/**
 * Permanently delete a Drive file.
 */
export async function deleteFile(fileId: string): Promise<void> {
  await handleApiRequest(() =>
    gapi().client.drive.files.delete({ fileId }),
  );
}

/**
 * Trash a Drive file (soft-delete).
 */
export async function trashFile(fileId: string): Promise<void> {
  await handleApiRequest(() =>
    gapi().client.drive.files.update({ fileId, resource: { trashed: true } as object }),
  );
}

// ---------------------------------------------------------------------------
// File move
// ---------------------------------------------------------------------------

/**
 * Move a file from one folder to another.
 */
export async function moveFile(
  fileId: string,
  newParentId: string,
): Promise<void> {
  // Get current parents
  const file = await handleApiRequest(() =>
    gapi().client.drive.files.get({ fileId, fields: 'parents' }),
  ) as GapiResponse<GapiFile>;
  const oldParents = (file.result?.parents ?? []).join(',');

  await handleApiRequest(() =>
    gapi().client.drive.files.update({
      fileId,
      addParents: newParentId,
      removeParents: oldParents,
      fields: 'id,parents',
    }),
  );
}

// ---------------------------------------------------------------------------
// Sharing
// ---------------------------------------------------------------------------

/**
 * Share a Drive file with another user.
 */
export async function shareFile(
  fileId: string,
  email: string,
  role: 'reader' | 'writer' | 'commenter' = 'writer',
): Promise<void> {
  const token = getAccessToken();
  if (!token) throw new Error('No access token available');

  await fetch(
    `https://www.googleapis.com/drive/v3/files/${fileId}/permissions`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ type: 'user', role, emailAddress: email }),
    },
  );
}

// ---------------------------------------------------------------------------
// Multipart upload (used by monster system)
// ---------------------------------------------------------------------------

/**
 * Upload a file using multipart upload (metadata + content in one request).
 *
 * This is more efficient than the two-step approach for larger files.
 */
export async function createFileMultipart(
  name: string,
  content: unknown,
  folderId: string,
  contentType = 'application/json',
): Promise<string> {
  const token = getAccessToken();
  if (!token) throw new Error('No access token available');

  const metadata = { name, parents: [folderId] };
  const body = typeof content === 'string' ? content : JSON.stringify(content);

  const boundary = '---wordsmith-boundary';
  const multipartBody =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: ${contentType}\r\n\r\n` +
    `${body}\r\n` +
    `--${boundary}--`;

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
    },
  );

  if (!res.ok) {
    throw new Error(`Multipart upload failed: ${res.status} ${res.statusText}`);
  }
  const json = (await res.json()) as { id?: string };
  if (!json.id) throw new Error('Multipart upload returned no file ID');
  return json.id;
}

// ---------------------------------------------------------------------------
// Image upload (binary blob multipart)
// ---------------------------------------------------------------------------

/**
 * Upload a binary image file to Google Drive using multipart upload.
 *
 * Unlike {@link createFileMultipart} which handles text/JSON content, this
 * function accepts a `Blob` and sends it as a proper binary multipart body
 * using the Fetch API's `FormData`-style approach with manual boundary
 * construction.
 *
 * @param name - Filename (e.g. `"portrait.webp"`).
 * @param blob - The image blob to upload.
 * @param folderId - Parent folder Drive ID.
 * @returns The new file's Drive ID.
 */
export async function uploadImageFile(
  name: string,
  blob: Blob,
  folderId: string,
): Promise<string> {
  const token = getAccessToken();
  if (!token) throw new Error('No access token available');

  const metadata = JSON.stringify({ name, parents: [folderId] });

  // Build a multipart/related body with the metadata JSON part and binary blob part
  const boundary = '---wordsmith-img-boundary';
  const metaPart =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${metadata}\r\n`;
  const blobHeader =
    `--${boundary}\r\nContent-Type: ${blob.type}\r\n\r\n`;
  const closing = `\r\n--${boundary}--`;

  // Combine text parts with the binary blob into a single body
  const body = new Blob(
    [metaPart, blobHeader, blob, closing],
    { type: `multipart/related; boundary=${boundary}` },
  );

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body,
    },
  );

  if (!res.ok) {
    throw new Error(`Image upload failed: ${res.status} ${res.statusText}`);
  }
  const json = (await res.json()) as { id?: string };
  if (!json.id) throw new Error('Image upload returned no file ID');
  return json.id;
}

// ---------------------------------------------------------------------------
// Image download (fetch as blob URL)
// ---------------------------------------------------------------------------

/**
 * Fetch an image from Google Drive by file ID and return a blob object URL
 * suitable for use in an `<img src>` attribute.
 *
 * The caller is responsible for revoking the URL via `URL.revokeObjectURL()`
 * when the image is no longer needed to avoid memory leaks.
 *
 * @param fileId - The Drive file ID of the image.
 * @returns A blob object URL, or `null` if the fetch fails.
 */
export async function getImageBlobUrl(fileId: string): Promise<string | null> {
  const token = getAccessToken();
  if (!token) return null;

  try {
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
      {
        headers: { Authorization: `Bearer ${token}` },
      },
    );
    if (!res.ok) return null;
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}
