import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { uuid } from '@/lib/uuid';

/** Enough for a phone or tablet screen, and small enough to go inside a backup file. */
const MAX_SIZE = 1024;

/**
 * Shrinks a picked image and keeps it in permanent storage.
 * Returns its path relative to documents, because the absolute path can change between app updates.
 */
export async function saveImage(pickedUri: string, folder: 'logos' | 'formulas'): Promise<string> {
  // PNG keeps the transparent background that logos often have.
  const isPng = new File(pickedUri).extension.toLowerCase() === '.png';
  const image = await ImageManipulator.manipulate(pickedUri, {
    maxWidth: MAX_SIZE,
    maxHeight: MAX_SIZE,
  }).renderAsync();
  const { uri } = await image.saveAsync({
    format: isPng ? SaveFormat.PNG : SaveFormat.JPEG,
    compress: 0.8,
  });

  new Directory(Paths.document, folder).create({ intermediates: true, idempotent: true });
  const relativePath = `${folder}/${uuid()}${isPng ? '.png' : '.jpg'}`;
  await new File(uri).move(new File(Paths.document, relativePath));
  return relativePath;
}

export function deleteImage(relativePath: string) {
  const file = new File(Paths.document, relativePath);
  if (file.exists) file.delete();
}

export const getImageUri = (relativePath: string) => new File(Paths.document, relativePath).uri;
