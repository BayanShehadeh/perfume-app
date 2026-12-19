import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '../button';

describe('<Button />', () => {
  test('renders its title as an accessible button', async () => {
    await render(<Button title="Save" onPress={() => {}} />);

    expect(screen.getByRole('button', { name: 'Save' })).toBeOnTheScreen();
  });

  test('calls onPress when pressed', async () => {
    const onPress = jest.fn();
    await render(<Button title="Save" onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('does not call onPress when disabled', async () => {
    const onPress = jest.fn();
    await render(<Button title="Save" onPress={onPress} disabled />);

    const button = screen.getByRole('button', { name: 'Save' });
    await fireEvent.press(button);

    expect(onPress).not.toHaveBeenCalled();
    expect(button).toBeDisabled();
  });

  test('shows a spinner, reports busy and blocks presses while loading', async () => {
    const onPress = jest.fn();
    await render(<Button title="Save" onPress={onPress} loading />);

    const button = screen.getByRole('button', { name: 'Save' });
    await fireEvent.press(button);

    expect(screen.getByTestId('button-spinner')).toBeOnTheScreen();
    expect(button).toBeBusy();
    expect(onPress).not.toHaveBeenCalled();
  });
});
