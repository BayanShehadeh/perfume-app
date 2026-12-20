import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import { db } from '@/db/client';
import { bottleSizes, shops } from '@/db/schema';

jest.mock('expo-sqlite', () => jest.requireActual('@/test/expo-sqlite-mock'));
jest.mock('expo-font', () => ({
  ...jest.requireActual('expo-font'),
  useFonts: () => [true, null],
}));

// These tests load the whole app, which is slow on a cold start.
jest.setTimeout(60_000);

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

async function openApp() {
  await renderRouter('src/app');
}

afterEach(() => {
  db.delete(bottleSizes).run();
  db.delete(shops).run();
});

describe('first launch', () => {
  test('goes from Welcome through the three setup steps to Home', async () => {
    await openApp();
    await screen.findByText('Set up my shop');
    await press('Set up my shop');

    await fireEvent.changeText(await screen.findByLabelText('Shop name'), '  Layali Perfumes ');
    await press('Next');

    await fireEvent.changeText(await screen.findByLabelText('Profit margin (%)'), '80.5');
    await fireEvent.press(screen.getByRole('radio', { name: '$1.00' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Nearest' }));
    await press('Next');

    await fireEvent.changeText(await screen.findByLabelText('Another size (ml)'), '7.5');
    await press('Add size');
    await fireEvent.press(screen.getByRole('checkbox', { name: '30 ml' }));
    await press('Finish setup');

    expect(await screen.findByText('Layali Perfumes')).toBeOnTheScreen();
    expect(screen.getByText('80.5%')).toBeOnTheScreen();
    expect(screen.getByText('$1.00 · Nearest')).toBeOnTheScreen();
    expect(await screen.findByText('7.5 ml · 50 ml · 100 ml')).toBeOnTheScreen();
    expect(screen.queryByText('Finish setup')).not.toBeOnTheScreen();

    expect(db.select().from(shops).all()).toEqual([
      expect.objectContaining({
        name: 'Layali Perfumes',
        defaultMarginBp: 8050,
        roundingStepCents: 100,
        roundingMode: 'nearest',
      }),
    ]);
  });

  test('does not leave a step with invalid values, and keeps values when going back', async () => {
    await openApp();
    await screen.findByText('Set up my shop');
    await press('Set up my shop');
    await screen.findByLabelText('Shop name');

    await press('Next');
    expect(await screen.findByText('Enter your shop name.')).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText('Shop name'), 'Layali');
    await press('Next');
    await fireEvent.changeText(await screen.findByLabelText('Profit margin (%)'), 'abc');
    await press('Next');
    expect(await screen.findByText('Enter a margin between 0 and 1000.')).toBeOnTheScreen();

    await press('Back');
    expect(await screen.findByDisplayValue('Layali')).toBeOnTheScreen();
  });

  test('requires at least one bottle size and rejects an invalid one', async () => {
    await openApp();
    await screen.findByText('Set up my shop');
    await press('Set up my shop');
    await fireEvent.changeText(await screen.findByLabelText('Shop name'), 'Layali');
    await press('Next');
    await screen.findByLabelText('Profit margin (%)');
    await press('Next');

    await fireEvent.changeText(await screen.findByLabelText('Another size (ml)'), '0');
    await press('Add size');
    expect(screen.getByText('Enter a size above 0 and up to 500 ml.')).toBeOnTheScreen();

    for (const name of ['30 ml', '50 ml', '100 ml']) {
      await fireEvent.press(screen.getByRole('checkbox', { name }));
    }
    await press('Finish setup');
    expect(await screen.findByText('Select at least one size.')).toBeOnTheScreen();
    expect(db.select().from(shops).all()).toEqual([]);
  });
});

describe('next launches', () => {
  test('opens Home directly when the shop exists, and every tab works', async () => {
    await openApp();
    await screen.findByText('Set up my shop');
    await act(async () => {
      db.insert(shops)
        .values({
          id: 'shop-1',
          name: 'Saved shop',
          defaultMarginBp: 10000,
          roundingStepCents: 50,
          roundingMode: 'up',
        })
        .run();
    });

    await screen.unmount();
    await openApp();

    await waitFor(() => expect(screen.getByText('Saved shop')).toBeOnTheScreen());
    expect(screen.queryByText('Set up my shop')).not.toBeOnTheScreen();

    for (const [tab, message] of [
      ['Formulas', 'Your house and customer formulas will be here.'],
      ['Sell', 'You will fill and sell bottles from here.'],
      ['Customers', 'Your customers and their purchases will be here.'],
      ['Inventory', 'Your materials, bottles and stock will be here.'],
    ]) {
      await fireEvent.press(screen.getByLabelText(new RegExp(`^${tab}`)));
      expect(await screen.findByText(message)).toBeOnTheScreen();
    }
  });
});
