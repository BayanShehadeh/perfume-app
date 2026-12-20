import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import { inventoryRepository, shopRepository } from '@/db/repositories';
import { prepareDatabase } from '@/db/client';

jest.mock('expo-sqlite', () => jest.requireActual('@/test/expo-sqlite-mock'));
jest.mock('expo-font', () => ({
  ...jest.requireActual('expo-font'),
  useFonts: () => [true, null],
}));

// These tests load the whole app, which is slow on a cold start.
jest.setTimeout(60_000);

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const type = async (label: string, text: string) =>
  fireEvent.changeText(await screen.findByLabelText(label), text);

beforeAll(async () => {
  await prepareDatabase();
  shopRepository.setUp({
    name: 'Layali',
    logoUri: null,
    defaultMarginBp: 10_000,
    roundingStepCents: 50,
    roundingMode: 'up',
    bottleVolumesMilli: [50_000],
  });
});

test('adds a material, buys it, corrects its stock and archives it', async () => {
  await renderRouter('src/app', { initialUrl: '/inventory' });
  await screen.findByText('No materials yet');
  await fireEvent.press(screen.getAllByRole('button', { name: 'Add material' })[0]);

  // Validation keeps the form open.
  await screen.findByText('New material');
  await press('Save');
  expect(await screen.findByText('Enter a name.')).toBeOnTheScreen();

  await type('Name', 'Oud oil');
  await type('Low stock limit (ml)', '20');
  await press('Save');

  // The new item opens, with no stock and no known cost.
  expect(await screen.findByText('0 ml')).toBeOnTheScreen();
  expect(screen.getByText('Cost unknown')).toBeOnTheScreen();
  expect(screen.getByText('0 formulas')).toBeOnTheScreen();

  await press('Record purchase');
  await type('Quantity (ml)', '0');
  await press('Save');
  expect(await screen.findByText('Enter a quantity above 0.')).toBeOnTheScreen();
  await type('Quantity (ml)', '100');
  await type('Total cost ($)', '200');
  await type('Supplier (optional)', 'Al Noor');
  await press('Save');

  expect(await screen.findByText('100 ml')).toBeOnTheScreen();
  expect(screen.getByText('$2.00 per ml')).toBeOnTheScreen();
  expect(screen.getByText('In stock')).toBeOnTheScreen();
  expect(screen.getByText(/\$200\.00 · Al Noor/)).toBeOnTheScreen();

  await press('Adjust stock');
  await screen.findByText('Current stock: 100 ml');
  await type('Counted amount (ml)', '100');
  await press('Save');
  expect(await screen.findByText('This is already the current stock.')).toBeOnTheScreen();
  await type('Counted amount (ml)', '18.5');
  await press('Save');

  expect(await screen.findByText('18.5 ml')).toBeOnTheScreen();
  expect(screen.getByText('-81.5 ml')).toBeOnTheScreen();
  expect(screen.getByText('Low stock')).toBeOnTheScreen();

  // The unit is now fixed, and archiving asks first.
  await press('Edit');
  expect(await screen.findByText(/The unit cannot change/)).toBeOnTheScreen();
  await press('Back');

  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await fireEvent.press(await screen.findByRole('button', { name: 'Archive' }));
  expect(alert).toHaveBeenCalledWith('Archive Oud oil?', expect.any(String), expect.any(Array));
  await act(async () => alert.mock.calls[0][2]?.[1].onPress?.());

  expect(await screen.findByText('This item is archived.')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Record purchase' })).not.toBeOnTheScreen();
});

test('separates packaging, and filters low and archived items', async () => {
  const shopId = shopRepository.currentShop().run()!.id;
  const add = (name: string, kind: 'alcohol' | 'packaging', unit: 'ml' | 'piece') => {
    const id = inventoryRepository.createMaterial(shopId, {
      name,
      kind,
      unit,
      dropsPerMl: 20,
      densityGPerMlMilli: 1_000,
      lowStockThresholdMilli: 0,
      defaultUnitCostMicros: 20_000,
    });
    return id;
  };
  const alcohol = add('Alcohol', 'alcohol', 'ml');
  inventoryRepository.adjustStock({
    materialId: alcohol,
    type: 'adjustment',
    quantityMilli: 5_000,
    note: null,
  });
  add('50 ml bottle', 'packaging', 'piece');

  await renderRouter('src/app', { initialUrl: '/inventory' });
  expect(await screen.findByText('Alcohol')).toBeOnTheScreen();
  expect(screen.getByText('Alcohol · $0.02 per ml')).toBeOnTheScreen();
  expect(screen.queryByText('Oud oil')).not.toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('checkbox', { name: 'Low stock' }));
  expect(await screen.findByText('Nothing is running low')).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('checkbox', { name: 'Archived' }));
  expect(await screen.findByText('Oud oil')).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('checkbox', { name: 'Archived' }));
  await fireEvent.press(screen.getByRole('radio', { name: 'Packaging' }));
  expect(await screen.findByText('50 ml bottle')).toBeOnTheScreen();
  expect(screen.getByText('0 pieces')).toBeOnTheScreen();

  // The list follows the database while it is open.
  const [bottle] = inventoryRepository
    .materials(shopId)
    .run()
    .filter((material) => material.kind === 'packaging');
  await act(async () =>
    inventoryRepository.adjustStock({
      materialId: bottle.id,
      type: 'adjustment',
      quantityMilli: 1_000,
      note: null,
    }),
  );
  await waitFor(() => expect(screen.getByText('1 piece')).toBeOnTheScreen());
});

test('cancels a wrong purchase and links a bottle to its size', async () => {
  const shopId = shopRepository.currentShop().run()!.id;
  const id = inventoryRepository.createMaterial(shopId, {
    name: 'Round bottle',
    kind: 'packaging',
    unit: 'piece',
    dropsPerMl: 20,
    densityGPerMlMilli: 1_000,
    lowStockThresholdMilli: 0,
    defaultUnitCostMicros: null,
  });
  inventoryRepository.recordPurchase({
    materialId: id,
    quantityMilli: 10_000,
    totalCostMicros: 15_000_000,
    supplier: null,
    note: null,
    occurredAt: new Date(),
  });

  await renderRouter('src/app', { initialUrl: `/material/${id}` });
  expect(await screen.findByText('$1.50 per piece')).toBeOnTheScreen();

  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  alert.mockClear();
  await press('Cancel purchase');
  expect(screen.getByText('10 pieces')).toBeOnTheScreen();
  await act(async () => alert.mock.calls[0][2]?.[1].onPress?.());

  expect(await screen.findByText('Purchase cancelled')).toBeOnTheScreen();
  expect(screen.getByText('Cancelled')).toBeOnTheScreen();
  expect(screen.getByText('Cost unknown')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Cancel purchase' })).not.toBeOnTheScreen();

  const linked = () => shopRepository.bottleSizes(shopId).run()[0].packagingMaterialId;
  await fireEvent.press(screen.getByRole('checkbox', { name: '50 ml' }));
  expect(linked()).toBe(id);
  expect(await screen.findByRole('checkbox', { name: '50 ml', checked: true })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('checkbox', { name: '50 ml' }));
  expect(linked()).toBeNull();
});
