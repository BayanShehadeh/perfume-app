import { formulaRepository, type FormulaWithLines } from '@/db/repositories';
import { deleteImage, saveImage } from '@/lib/image-storage';

import { saveFormula } from '../save-formula';

jest.mock('@/db/repositories', () => ({
  formulaRepository: { createFormula: jest.fn(() => 'new'), updateFormula: jest.fn() },
}));
jest.mock('@/lib/image-storage', () => ({
  saveImage: jest.fn(async () => 'formulas/new.jpg'),
  deleteImage: jest.fn(),
  getImageUri: (path: string) => `file:///documents/${path}`,
}));

const existing = { id: 'f1', imageUri: 'formulas/old.jpg' } as FormulaWithLines;
const save = (image: string | null, formula: FormulaWithLines | null = existing) =>
  saveFormula({
    shopId: 'shop',
    existing: formula,
    parentFormulaId: null,
    values: {
      image,
      name: 'Layali',
      type: 'house',
      customerId: null,
      referenceVolumeMlMilli: 50_000,
      marginBpOverride: null,
      notes: null,
      lines: [],
    },
  });
const savedImage = () => jest.mocked(formulaRepository.updateFormula).mock.calls[0][1].imageUri;

beforeEach(() => jest.clearAllMocks());

test('keeps an unchanged photo', async () => {
  await save('file:///documents/formulas/old.jpg');
  expect(savedImage()).toBe('formulas/old.jpg');
  expect(saveImage).not.toHaveBeenCalled();
  expect(deleteImage).not.toHaveBeenCalled();
});

test('deletes the old photo after it is replaced or removed', async () => {
  await save('file:///cache/picked.jpg');
  expect(savedImage()).toBe('formulas/new.jpg');
  expect(deleteImage).toHaveBeenCalledWith('formulas/old.jpg');

  jest.clearAllMocks();
  await save(null);
  expect(savedImage()).toBeNull();
  expect(deleteImage).toHaveBeenCalledWith('formulas/old.jpg');
});

test('a copy gets its own photo file', async () => {
  await save('file:///documents/formulas/old.jpg', null);
  expect(saveImage).toHaveBeenCalledWith('file:///documents/formulas/old.jpg', 'formulas');
  expect(deleteImage).not.toHaveBeenCalled();
});

test('a failed save keeps the old photo and removes the new one', async () => {
  jest.mocked(formulaRepository.updateFormula).mockImplementationOnce(() => {
    throw new Error('disk full');
  });
  await expect(save('file:///cache/picked.jpg')).rejects.toThrow('disk full');
  expect(deleteImage).toHaveBeenCalledTimes(1);
  expect(deleteImage).toHaveBeenCalledWith('formulas/new.jpg');
});
