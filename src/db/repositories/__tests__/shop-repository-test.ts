import { bottleSizes, materials, shops } from '../../schema';
import { createTestDatabase } from '../../test-database';
import { createShopRepository, type SetUpShopInput } from '../shop-repository';

const input: SetUpShopInput = {
  name: 'Layali Perfumes',
  logoUri: null,
  defaultMarginBp: 10000,
  roundingStepCents: 50,
  roundingMode: 'up',
  bottleVolumesMilli: [100000, 12000, 50000],
};

function setup() {
  const db = createTestDatabase();
  return { db, repository: createShopRepository(db) };
}

describe('shop repository', () => {
  test('has no shop before setup', () => {
    expect(setup().repository.currentShopQuery().all()).toEqual([]);
  });

  test('saves the shop with its defaults', () => {
    const { repository } = setup();
    const id = repository.setUp(input);

    expect(repository.currentShopQuery().all()).toEqual([
      expect.objectContaining({
        id,
        name: 'Layali Perfumes',
        currency: 'USD',
        defaultMarginBp: 10000,
        roundingStepCents: 50,
        roundingMode: 'up',
        isDemo: false,
        createdAt: expect.any(Date),
      }),
    ]);
  });

  test('saves bottle sizes from smallest to largest, without duplicates', () => {
    const { repository } = setup();
    const id = repository.setUp({ ...input, bottleVolumesMilli: [100000, 12000, 100000, 50000] });

    const volumes = repository.bottleSizesQuery(id).all();
    expect(volumes.map((size) => size.volumeMlMilli)).toEqual([12000, 50000, 100000]);
  });

  test('refuses to create a second shop', () => {
    const { db, repository } = setup();
    repository.setUp(input);

    expect(() => repository.setUp(input)).toThrow('A shop already exists');
    expect(db.select().from(shops).all()).toHaveLength(1);
  });

  test('leaves nothing behind when saving fails halfway', () => {
    const { db, repository } = setup();
    const invalid = [12000, null as unknown as number];

    expect(() => repository.setUp({ ...input, bottleVolumesMilli: invalid })).toThrow();
    expect(db.select().from(shops).all()).toEqual([]);
    expect(db.select().from(bottleSizes).all()).toEqual([]);
  });

  test('rejects records of a shop that does not exist', () => {
    const { db } = setup();

    expect(() =>
      db
        .insert(materials)
        .values({ id: 'm1', shopId: 'missing', name: 'Oud oil', kind: 'oil', unit: 'ml' })
        .run(),
    ).toThrow(/FOREIGN KEY/);
  });
});
