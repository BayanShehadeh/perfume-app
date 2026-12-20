import { formulaLines } from '../../schema';
import { createTestDatabase } from '../../test-database';
import { createCustomerRepository } from '../customer-repository';
import { createFormulaRepository, type FormulaInput } from '../formula-repository';
import { createInventoryRepository } from '../inventory-repository';
import { createShopRepository } from '../shop-repository';

function setup() {
  const db = createTestDatabase();
  const shops = createShopRepository(db);
  const shopId = shops.setUp({
    name: 'Layali',
    logoUri: null,
    defaultMarginBp: 10_000,
    roundingStepCents: 50,
    roundingMode: 'up',
    bottleVolumesMilli: [50_000],
  });
  const inventory = createInventoryRepository(db);
  const addMaterial = (name: string) =>
    inventory.createMaterial(shopId, {
      name,
      kind: 'oil',
      unit: 'ml',
      dropsPerMl: 20,
      densityGPerMlMilli: 1_000,
      lowStockThresholdMilli: 0,
      defaultUnitCostMicros: null,
    });
  const [oud, musk, alcohol] = ['Oud', 'Musk', 'Alcohol'].map(addMaterial);
  const repository = createFormulaRepository(db);
  const customers = createCustomerRepository(db);
  const all = () => repository.formulas(shopId).run();
  const get = (id: string) => all().find((formula) => formula.id === id)!;
  const input: FormulaInput = {
    name: 'Layali',
    type: 'house',
    customerId: null,
    parentFormulaId: null,
    referenceVolumeMlMilli: 50_000,
    marginBpOverride: null,
    imageUri: null,
    notes: null,
    lines: [
      { materialId: oud, mode: 'percent', value: 3_000 },
      { materialId: alcohol, mode: 'amount', value: 35_000 },
    ],
  };
  return { db, shops, shopId, repository, customers, all, get, input, oud, musk, alcohol };
}

describe('formula repository', () => {
  test('saves a formula with its lines in order', () => {
    const { shopId, repository, get, input } = setup();
    const id = repository.createFormula(shopId, input);

    const { lines, ...formula } = get(id);
    expect(formula).toMatchObject({ name: 'Layali', type: 'house', customerName: null });
    expect(lines).toEqual(input.lines.map((line) => expect.objectContaining(line)));
  });

  test('updates, reorders, adds and removes lines, keeping the ids of those that stay', () => {
    const { shopId, repository, get, input, oud, musk, alcohol } = setup();
    const id = repository.createFormula(shopId, input);
    const other = repository.createFormula(shopId, input);
    const alcoholLine = get(id).lines[1].id;

    repository.updateFormula(id, {
      ...input,
      name: 'Layali 2',
      lines: [
        { materialId: alcohol, mode: 'percent', value: 9_000 },
        { materialId: musk, mode: 'percent', value: 1_000 },
      ],
    });

    expect(get(id).name).toBe('Layali 2');
    expect(get(id).lines.map(({ materialId, value }) => [materialId, value])).toEqual([
      [alcohol, 9_000],
      [musk, 1_000],
    ]);
    expect(get(id).lines[0].id).toBe(alcoholLine);
    expect(get(other).lines.map((line) => line.materialId)).toEqual([oud, alcohol]);
  });

  test('a custom formula shows its customer, and loses the link when it becomes house', () => {
    const { shopId, repository, customers, get, input } = setup();
    const customerId = customers.createCustomer(shopId, 'Sara');
    const parentFormulaId = repository.createFormula(shopId, input);
    const custom = { ...input, type: 'custom' as const, customerId, parentFormulaId };
    const id = repository.createFormula(shopId, custom);
    expect(get(id)).toMatchObject({ customerName: 'Sara', parentFormulaId });

    repository.updateFormula(id, { ...custom, type: 'house' });
    expect(get(id)).toMatchObject({ customerName: null, customerId: null, parentFormulaId: null });
  });

  test('saves nothing when the formula is refused', () => {
    const { db, shopId, repository, all, input, oud } = setup();
    const [line] = input.lines;

    expect(() => repository.createFormula(shopId, { ...input, type: 'custom' })).toThrow(
      'needs a customer',
    );
    expect(() => repository.createFormula(shopId, { ...input, lines: [] })).toThrow();
    // The second line fails after the formula and the first line were written.
    expect(() =>
      repository.createFormula(shopId, { ...input, lines: [line, { ...line, materialId: oud }] }),
    ).toThrow();
    expect(() => repository.updateFormula('missing', input)).toThrow('not found');

    expect(all()).toEqual([]);
    expect(db.select().from(formulaLines).all()).toEqual([]);
  });

  test('lists formulas by name, archived ones included', () => {
    const { shopId, repository, all, get, input } = setup();
    repository.createFormula(shopId, { ...input, name: 'oud night' });
    const id = repository.createFormula(shopId, { ...input, name: 'Amber' });

    repository.setArchived(id, true);
    expect(all().map(({ name }) => name)).toEqual(['Amber', 'oud night']);
    expect(get(id).archivedAt).toEqual(expect.any(Date));

    repository.setArchived(id, false);
    expect(get(id).archivedAt).toBeNull();
  });
});

test('customers are listed by name', () => {
  const { shopId, customers } = setup();
  customers.createCustomer(shopId, 'sara');
  customers.createCustomer(shopId, 'Ahmad');

  const names = customers
    .customers(shopId)
    .run()
    .map((customer) => customer.name);
  expect(names).toEqual(['Ahmad', 'sara']);
});

test('a bottle size can be linked to a bottle and unlinked', () => {
  const { shops, shopId, oud } = setup();
  const size = () => shops.bottleSizes(shopId).run()[0];

  shops.linkBottle(size().id, oud);
  expect(size().packagingMaterialId).toBe(oud);
  shops.linkBottle(size().id, null);
  expect(size().packagingMaterialId).toBeNull();
});
