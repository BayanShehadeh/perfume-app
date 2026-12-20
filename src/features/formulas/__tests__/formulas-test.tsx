import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import { prepareDatabase } from '@/db/client';
import { formulaRepository, inventoryRepository, shopRepository } from '@/db/repositories';
import type { MaterialInput } from '@/db/repositories/inventory-repository';

jest.mock('expo-sqlite', () => jest.requireActual('@/test/expo-sqlite-mock'));
jest.mock('expo-font', () => ({
  ...jest.requireActual('expo-font'),
  useFonts: () => [true, null],
}));

// These tests load the whole app, which is slow on a cold start.
jest.setTimeout(60_000);

const press = async (name: string | RegExp) =>
  fireEvent.press(await screen.findByRole('button', { name }));
const type = async (label: string, text: string) =>
  fireEvent.changeText(await screen.findByLabelText(label), text);
const total = () => within(screen.getByTestId('formula-total'));

let shopId: string;
const formulas = () => formulaRepository.formulas(shopId).run();

const addMaterial = (
  name: string,
  kind: MaterialInput['kind'],
  unit: MaterialInput['unit'],
  defaultUnitCostMicros: number | null,
) =>
  inventoryRepository.createMaterial(shopId, {
    name,
    kind,
    unit,
    dropsPerMl: 20,
    densityGPerMlMilli: 1_000,
    lowStockThresholdMilli: 0,
    defaultUnitCostMicros,
  });

beforeAll(async () => {
  await prepareDatabase();
  shopId = shopRepository.setUp({
    name: 'Layali',
    logoUri: null,
    defaultMarginBp: 10_000,
    roundingStepCents: 50,
    roundingMode: 'up',
    bottleVolumesMilli: [12_000, 100_000],
  });
  // Worked example — SPEC §5.8.
  addMaterial('Oud oil', 'oil', 'ml', 2_000_000);
  addMaterial('White musk', 'oil', 'ml', 800_000);
  addMaterial('Alcohol', 'alcohol', 'ml', 20_000);
  addMaterial('Fixative', 'fixative', 'g', 500_000);
  addMaterial('Amber', 'oil', 'drop', 50_000);
  const bottle = addMaterial('Glass bottle', 'packaging', 'piece', 1_500_000);
  const [, large] = shopRepository.bottleSizes(shopId).run();
  shopRepository.linkBottle(large.id, bottle);
});

test('creates a mixed formula and shows it at every size', async () => {
  await renderRouter('src/app', { initialUrl: '/formulas' });
  await screen.findByText('No house formulas yet');
  await fireEvent.press(screen.getAllByRole('button', { name: 'New formula' })[0]);

  await type('Name', 'Layali');
  for (const [name, value] of [
    ['Oud oil', '20'],
    ['White musk', '10'],
    ['Alcohol', '60'],
    ['Fixative', '2'],
    ['Amber', '20'],
  ]) {
    await press('Add material');
    await press(name);
    await type(`${name} amount`, value);
  }

  // 96% is refused; the live total follows every change.
  expect(total().getByText(/Total 96% · 4% remaining/)).toBeOnTheScreen();
  await press('Save');
  expect(await screen.findByText('Check the fields marked in red.')).toBeOnTheScreen();
  expect(formulas()).toEqual([]);

  await type('Amber amount', '2.5');
  await press('Save');
  expect(await screen.findByText('Enter a whole number above 0.')).toBeOnTheScreen();
  await type('Amber amount', '20');
  await type('Alcohol amount', '64');
  expect(await total().findByText(/Total 100% · Complete/)).toBeOnTheScreen();
  await press('Save');

  // The recipe's own 50 ml has no linked bottle.
  expect(await screen.findByText('Recipe for 50 ml')).toBeOnTheScreen();
  expect(screen.getByText(/No bottle is linked/)).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('radio', { name: '100 ml' }));
  expect(await screen.findByText('64 ml')).toBeOnTheScreen();
  expect(screen.getByText('40 drops')).toBeOnTheScreen();
  expect(screen.getByText('Glass bottle')).toBeOnTheScreen();
  // The totals count up to their new value.
  expect(await screen.findByText('$54.78')).toBeOnTheScreen();
  expect(await screen.findByText('$110.00')).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('radio', { name: '12 ml' }));
  expect(await screen.findByText('7.7 ml')).toBeOnTheScreen();
  expect(screen.getByText('5 drops')).toBeOnTheScreen();
});

test('customizes a formula for a new customer and shows what changed', async () => {
  await renderRouter('src/app', { initialUrl: '/formulas' });
  // Alcohol is left out of the main materials.
  expect(await screen.findByText('Oud oil · White musk · Fixative')).toBeOnTheScreen();
  await press(/Layali/);
  await press('Customize for customer');

  await screen.findByText('Customize formula');
  await press('Save');
  expect(await screen.findByText('Choose a customer.')).toBeOnTheScreen();
  await press('Choose customer');
  await type('Customer name', 'Sara');
  await press('Add “Sara”');
  expect(await screen.findByText('Sara')).toBeOnTheScreen();

  await type('Oud oil amount', '30');
  await press('Remove White musk');
  await press('Save');

  expect(await screen.findByText('Changes from Layali')).toBeOnTheScreen();
  expect(screen.getByText('20% → 30%')).toBeOnTheScreen();
  expect(screen.getByText('Removed · 10%')).toBeOnTheScreen();

  const custom = formulas().find((formula) => formula.type === 'custom')!;
  expect(custom).toMatchObject({ name: 'Layali', customerName: 'Sara' });
  expect(formulas().find((formula) => formula.type === 'house')!.lines).toHaveLength(5);
  expect(custom.parentFormulaId).not.toBeNull();
});

test('reorders with screen reader actions, duplicates and searches', async () => {
  const house = formulas().find((formula) => formula.type === 'house')!;
  await renderRouter('src/app', { initialUrl: `/formula/form?copyId=${house.id}` });
  expect(await screen.findByDisplayValue('Layali (copy)')).toBeOnTheScreen();

  await fireEvent(screen.getByLabelText('Reorder Amber'), 'accessibilityAction', {
    nativeEvent: { actionName: 'decrement' },
  });
  await type('Name', 'Night');
  await type('Profit margin for this formula, % (optional)', '50');
  await press('Save');
  expect(await screen.findByText(/Profit margin 50%/)).toBeOnTheScreen();

  const names = new Map(
    inventoryRepository
      .materials(shopId)
      .run()
      .map(({ id, name }) => [id, name]),
  );
  const copy = formulas().find((formula) => formula.name === 'Night')!;
  expect(copy).toMatchObject({ type: 'house', parentFormulaId: null, marginBpOverride: 5_000 });
  expect(copy.lines.map((line) => names.get(line.materialId))).toEqual([
    'Oud oil',
    'White musk',
    'Alcohol',
    'Amber',
    'Fixative',
  ]);

  await renderRouter('src/app', { initialUrl: '/formulas' });
  await type('Name, material or customer', 'NIGHT');
  expect(await screen.findByText('Night')).toBeOnTheScreen();
  expect(screen.queryByText('Layali')).not.toBeOnTheScreen();
  await type('Name, material or customer', 'amber');
  expect(await screen.findByText('Layali')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('radio', { name: 'Custom' }));
  await type('Name, material or customer', 'sara');
  expect(await screen.findByText('Sara')).toBeOnTheScreen();
  await type('Name, material or customer', 'zzz');
  expect(await screen.findByText('Nothing found')).toBeOnTheScreen();
});

test('edits a formula, warns about unknown costs and archives it', async () => {
  addMaterial('Iris', 'oil', 'ml', null);
  const { id } = formulas().find((formula) => formula.name === 'Night')!;
  await renderRouter('src/app', { initialUrl: `/formula/${id}` });

  await press('Edit');
  await press('Remove White musk');
  await press('Add material');
  expect(screen.queryByRole('button', { name: 'Oud oil' })).not.toBeOnTheScreen();
  await press('Iris');
  await type('Iris amount', '10');
  await press('Save');
  expect(await screen.findByText(/Add a cost or a purchase for: Iris/)).toBeOnTheScreen();
  expect(screen.queryByText('Suggested price')).not.toBeOnTheScreen();

  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await press('Archive');
  await act(async () => alert.mock.calls[0][2]?.[1].onPress?.());
  expect(await screen.findByText('This formula is archived.')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Duplicate' })).not.toBeOnTheScreen();
  await press('Restore');
  await waitFor(() =>
    expect(screen.queryByText('This formula is archived.')).not.toBeOnTheScreen(),
  );
});
