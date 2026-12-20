import { shopRepository } from '@/db/repositories';

import { deleteLogo, saveLogo } from './logo-storage';
import type { ShopSetupValues } from './schemas';

export async function setUpShop({ logo, margin, ...values }: ShopSetupValues) {
  const logoUri = logo ? await saveLogo(logo) : null;
  try {
    shopRepository.setUp({ ...values, logoUri, defaultMarginBp: margin });
  } catch (error) {
    if (logoUri) deleteLogo(logoUri);
    throw error;
  }
}
