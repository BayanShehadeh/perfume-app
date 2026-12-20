import { formulaLines, formulas } from '../../schema';
import { createTestDatabase } from '../../test-database';
import { createInventoryRepository, type MaterialInput } from '../inventory-repository';
import { createShopRepository } from '../shop-repository';

const oud: MaterialInput = {
  name: 'Oud oil',
  kind: 'oil',
  unit: 'ml',
  dropsPerMl: 20,
  densityGPerMlMilli: 1_000,
  lowStockThresholdMilli: 10_000,
  defaultUnitCostMicros: null,
};

function setup() {
  const db = createTestDatabase();
  const shopId = createShopRepository(db).setUp({
    name: 'Layali',
    logoUri: null,
    defaultMarginBp: 10_000,
    roundingStepCents: 50,
    roundingMode: 'up',
    bottleVolumesMilli: [50_000],
  });
  const repository = createInventoryRepository(db);
  const get = (id: string) => repository.material(id).run();
  const purchase = (materialId: string, quantityMilli: number, totalCostMicros: number) =>
    repository.recordPurchase({
      materialId,
      quantityMilli,
      totalCostMicros,
      supplier: null,
      note: null,
      occurredAt: new Date(),
    });
  const useInFormula = (materialId: string) => {
    db.insert(formulas)
      .values({ id: 'f1', shopId, name: 'F', type: 'house', referenceVolumeMlMilli: 50_000 })
      .run();
    db.insert(formulaLines)
      .values({
        id: 'l1',
        shopId,
        formulaId: 'f1',
        materialId,
        mode: 'percent',
        value: 10_000,
        sortOrder: 0,
      })
      .run();
  };
  return { db, shopId, repository, get, purchase, useInFormula };
}

describe('inventory repository', () => {
  test('a new material has no stock and an unknown cost', () => {
    const { shopId, repository, get } = setup();
    const id = repository.createMaterial(shopId, oud);

    expect(get(id)).toMatchObject({ ...oud, onHandMilli: 0, unitCostMicros: null });
    expect(get('missing')).toBeNull();
  });

  test('purchases add stock and set the weighted average cost', () => {
    const { shopId, repository, get, purchase } = setup();
    const id = repository.createMaterial(shopId, { ...oud, defaultUnitCostMicros: 9_000_000 });
    expect(get(id)?.unitCostMicros).toBe(9_000_000);

    purchase(id, 100_000, 200_000_000);
    purchase(id, 300_000, 300_000_000);

    expect(get(id)).toMatchObject({ onHandMilli: 400_000, unitCostMicros: 1_250_000 });
  });

  test('adjustments and waste change the stock but not the cost', () => {
    const { shopId, repository, get, purchase } = setup();
    const id = repository.createMaterial(shopId, oud);
    purchase(id, 100_000, 200_000_000);
    const adjust = (type: 'adjustment' | 'waste', quantityMilli: number) =>
      repository.adjustStock({ materialId: id, type, quantityMilli, note: null });

    adjust('adjustment', 5_000);
    adjust('waste', -110_000);

    expect(get(id)).toMatchObject({ onHandMilli: -5_000, unitCostMicros: 2_000_000 });
    expect(
      repository
        .movements(id)
        .run()
        .map((movement) => movement.type)
        .sort(),
    ).toEqual(['adjustment', 'purchase', 'waste']);
  });

  test('a cancelled purchase stays in the history but leaves the stock and the cost', () => {
    const { shopId, repository, get, purchase } = setup();
    const id = repository.createMaterial(shopId, { ...oud, defaultUnitCostMicros: 9_000_000 });
    const history = () => repository.movements(id).run();
    purchase(id, 100_000, 200_000_000);
    const good = history()[0].id;
    purchase(id, 100_000, 999_000_000);
    const wrong = history().find((movement) => movement.id !== good)!.id;

    repository.cancelPurchase(wrong);

    expect(get(id)).toMatchObject({ onHandMilli: 100_000, unitCostMicros: 2_000_000 });
    expect(history()).toHaveLength(3);
    expect(history().find((movement) => movement.type === 'void')).toMatchObject({
      quantityMilli: -100_000,
      totalCostMicros: -999_000_000,
      reversesMovementId: wrong,
    });

    // Without any purchase left, the manual cost is used again.
    repository.cancelPurchase(good);
    expect(get(id)).toMatchObject({ onHandMilli: 0, unitCostMicros: 9_000_000 });
  });

  test('only a purchase can be cancelled, and only once', () => {
    const { shopId, repository, get, purchase } = setup();
    const id = repository.createMaterial(shopId, oud);
    purchase(id, 100_000, 0);
    const [bought] = repository.movements(id).run();
    repository.cancelPurchase(bought.id);
    const reversal = repository
      .movements(id)
      .run()
      .find((movement) => movement.type === 'void')!;

    expect(() => repository.cancelPurchase(bought.id)).toThrow();
    expect(() => repository.cancelPurchase(reversal.id)).toThrow('Only a purchase');
    expect(() => repository.cancelPurchase('missing')).toThrow('Only a purchase');
    expect(get(id)?.onHandMilli).toBe(0);
  });

  test('refuses movements that change nothing', () => {
    const { shopId, repository, purchase } = setup();
    const id = repository.createMaterial(shopId, oud);

    expect(() => purchase(id, 0, 1)).toThrow();
    expect(() =>
      repository.adjustStock({ materialId: id, type: 'waste', quantityMilli: 0, note: null }),
    ).toThrow();
  });

  test('lists materials by name, each with its own stock', () => {
    const { shopId, repository, purchase } = setup();
    const musk = repository.createMaterial(shopId, { ...oud, name: 'white musk' });
    const amber = repository.createMaterial(shopId, { ...oud, name: 'Amber' });
    purchase(musk, 7_000, 0);
    purchase(amber, 3_000, 0);

    expect(
      repository
        .materials(shopId)
        .run()
        .map(({ name, onHandMilli }) => [name, onHandMilli]),
    ).toEqual([
      ['Amber', 3_000],
      ['white musk', 7_000],
    ]);
  });

  test('the unit is fixed once there is stock', () => {
    const { shopId, repository, get, purchase } = setup();
    const id = repository.createMaterial(shopId, oud);
    repository.updateMaterial(id, { ...oud, unit: 'g' });
    expect(get(id)?.unit).toBe('g');

    purchase(id, 1_000, 0);

    expect(repository.isUnitLocked(id)).toBe(true);
    expect(() => repository.updateMaterial(id, oud)).toThrow('cannot change');
    repository.updateMaterial(id, { ...oud, unit: 'g', name: 'Aged oud' });
    expect(get(id)?.name).toBe('Aged oud');
  });

  test('the unit is fixed once a formula uses the material', () => {
    const { shopId, repository, useInFormula } = setup();
    const id = repository.createMaterial(shopId, oud);
    expect(repository.formulaCount(id).run()).toBe(0);

    useInFormula(id);

    expect(repository.formulaCount(id).run()).toBe(1);
    expect(repository.isUnitLocked(id)).toBe(true);
  });

  test('a name is unique among active materials, ignoring case', () => {
    const { shopId, repository } = setup();
    const id = repository.createMaterial(shopId, oud);

    expect(repository.isNameTaken(shopId, ' OUD oil ')).toBe(true);
    expect(repository.isNameTaken(shopId, 'Oud oil', id)).toBe(false);

    repository.setArchived(id, true);
    expect(repository.isNameTaken(shopId, 'Oud oil')).toBe(false);
  });

  test('archiving keeps the material and its history', () => {
    const { shopId, repository, get, purchase } = setup();
    const id = repository.createMaterial(shopId, oud);
    purchase(id, 1_000, 0);

    repository.setArchived(id, true);
    expect(get(id)).toMatchObject({ onHandMilli: 1_000, archivedAt: expect.any(Date) });

    repository.setArchived(id, false);
    expect(get(id)?.archivedAt).toBeNull();
  });
});
