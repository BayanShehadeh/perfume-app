import { Directory, File, Paths } from 'expo-file-system';

import { uuid } from '@/lib/uuid';

const LOGO_FOLDER = 'logos';

/** Copies a picked image into permanent storage and returns its path relative to documents. */
export async function saveLogo(pickedUri: string): Promise<string> {
  const picked = new File(pickedUri);
  new Directory(Paths.document, LOGO_FOLDER).create({ intermediates: true, idempotent: true });

  const relativePath = `${LOGO_FOLDER}/${uuid()}${picked.extension || '.jpg'}`;
  await picked.copy(new File(Paths.document, relativePath));
  return relativePath;
}

export function deleteLogo(relativePath: string) {
  const file = new File(Paths.document, relativePath);
  if (file.exists) file.delete();
}

export const getLogoUri = (relativePath: string) => new File(Paths.document, relativePath).uri;
