import type { WorkspaceFile } from '@/lib/db/schemas';
import { isSameFilename } from '@/agent/workspace';

export type FileRenameResult = { ok: true; name: string } | { ok: false; error: string };

/**
 * Resolves a user-entered name for a newly created workspace file.
 * Trims whitespace and appends `.md` when no extension is present
 * (`Dockerfile` is treated as already complete).
 */
export function resolveCreatedFileName(rawName: string): string {
  const name = rawName.trim();
  if (!name) return name;
  const hasExtension = name.includes('.') || name.toLowerCase() === 'dockerfile';
  return hasExtension ? name : `${name}.md`;
}

function collisionError(name: string): FileRenameResult {
  return { ok: false, error: `A file named "${name}" already exists.` };
}

/**
 * Validates a user-entered replacement name for a workspace file.
 * Rejects empty names and names that collide (case-insensitively) with another file.
 * @param rawName - The name as typed by the user.
 * @param files - All files in the workspace.
 * @param fileId - The id of the file being renamed (excluded from the collision check).
 * @returns The trimmed name, or a user-facing error message.
 */
export function validateFileRename(
  rawName: string,
  files: readonly WorkspaceFile[],
  fileId: string,
): FileRenameResult {
  const name = rawName.trim();
  if (!name) return { ok: false, error: 'File name cannot be empty.' };

  const hasCollision = files.some((f) => f.id !== fileId && isSameFilename(f.name, name));
  if (hasCollision) return collisionError(name);

  return { ok: true, name };
}

/**
 * Validates a user-entered name for a new workspace file.
 * Resolves a missing extension to `.md`, then rejects empty names and collisions.
 */
export function validateFileCreate(
  rawName: string,
  files: readonly WorkspaceFile[],
): FileRenameResult {
  const trimmed = rawName.trim();
  if (!trimmed) return { ok: false, error: 'File name cannot be empty.' };

  const name = resolveCreatedFileName(trimmed);
  const hasCollision = files.some((f) => isSameFilename(f.name, name));
  if (hasCollision) return collisionError(name);

  return { ok: true, name };
}
