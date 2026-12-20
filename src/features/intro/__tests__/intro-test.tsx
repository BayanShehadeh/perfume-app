import { fireEvent, render, screen } from '@testing-library/react-native';
import * as Reanimated from 'react-native-reanimated';

import '@/i18n';

import { Intro } from '../intro';

jest.mock('react-native-worklets', () => ({
  scheduleOnRN: <T extends unknown[]>(callback: (...args: T) => void, ...args: T) =>
    callback(...args),
}));
jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual('@/test/reanimated-mock'),
  __esModule: true,
}));
jest.mock('expo-splash-screen', () => ({ hide: jest.fn() }));

test('finishes after the drawing, but not before the app is ready', async () => {
  const onDrawn = jest.fn();
  const onFinish = jest.fn();
  const { rerender } = await render(
    <Intro onDrawn={onDrawn} leaving={false} onFinish={onFinish} />,
  );
  expect(screen.getByText('Tarkeeb')).toBeOnTheScreen();
  expect(onDrawn).toHaveBeenCalledTimes(1);
  expect(onFinish).not.toHaveBeenCalled();

  await rerender(<Intro onDrawn={onDrawn} leaving onFinish={onFinish} />);
  expect(onFinish).toHaveBeenCalledTimes(1);
});

test('a tap skips the drawing', async () => {
  // The drawing is still running: it does not end by itself.
  jest.spyOn(Reanimated, 'withTiming').mockImplementationOnce((value) => value);
  const withDelay = jest.spyOn(Reanimated, 'withDelay');
  const onDrawn = jest.fn();
  const { rerender } = await render(
    <Intro onDrawn={onDrawn} leaving={false} onFinish={jest.fn()} />,
  );
  expect(onDrawn).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByRole('button', { name: 'Tarkeeb' }));
  expect(onDrawn).toHaveBeenCalledTimes(1);

  // It leaves at once, without the pause on the finished drawing.
  await rerender(<Intro onDrawn={onDrawn} leaving onFinish={jest.fn()} />);
  expect(withDelay.mock.calls.map(([delay]) => delay)).toEqual([0]);
});
