import { formulaRepository, type FormulaInput, type FormulaWithLines } from '@/db/repositories';
import { deleteImage, getImageUri, saveImage } from '@/lib/image-storage';

import type { FormulaValues } from './schemas';

type SaveFormulaInput = {
  shopId: string;
  /** The formula being edited; null creates a new one. */
  existing: FormulaWithLines | null;
  parentFormulaId: string | null;
  values: FormulaValues;
};

/**
 * Saves the photo first, then the formula, and returns its id.
 * A photo taken over from another formula is copied, so deleting one never breaks the other.
 */
export async function saveFormula({
  shopId,
  existing,
  parentFormulaId,
  values: { image, ...values },
}: SaveFormulaInput): Promise<string> {
  const oldImage = existing?.imageUri ?? null;
  const unchanged = oldImage !== null && image === getImageUri(oldImage);
  const imageUri = unchanged ? oldImage : image && (await saveImage(image, 'formulas'));
  const input: FormulaInput = { ...values, parentFormulaId, imageUri };

  let id: string;
  try {
    if (existing) {
      id = existing.id;
      formulaRepository.updateFormula(id, input);
    } else {
      id = formulaRepository.createFormula(shopId, input);
    }
  } catch (error) {
    if (imageUri && !unchanged) deleteImage(imageUri);
    throw error;
  }

  if (oldImage && !unchanged) deleteImage(oldImage);
  return id;
}
