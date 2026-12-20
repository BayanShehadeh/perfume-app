import { shopRepository } from '@/db/repositories';
import { deleteImage, saveImage } from '@/lib/image-storage';

import type { ShopSetupValues } from './schemas';

export async function setUpShop({ logo, margin, ...values }: ShopSetupValues) {
  const logoUri = logo ? await saveImage(logo, 'logos') : null;
  try {
    shopRepository.setUp({ ...values, logoUri, defaultMarginBp: margin });
  } catch (error) {
    if (logoUri) deleteImage(logoUri);
    throw error;
  }
}
