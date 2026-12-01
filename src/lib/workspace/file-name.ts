import type { WorkspaceFile } from '@/lib/db/schemas';
import { isSameFilename } from '@/agent/workspace';

export type FileRenameResult = { ok: true; name: string } | { ok: false; error: string };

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
  if (hasCollision) return { ok: false, error: `A file named "${name}" already exists.` };

  return { ok: true, name };
}
