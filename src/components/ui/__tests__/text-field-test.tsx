import { fireEvent, render, screen } from '@testing-library/react-native';

import { TextField } from '../text-field';

describe('<TextField />', () => {
  test('shows the label and exposes it as the input name', async () => {
    await render(<TextField label="Formula name" />);

    expect(screen.getByText('Formula name')).toBeOnTheScreen();
    expect(screen.getByLabelText('Formula name')).toBeOnTheScreen();
  });

  test('reports typed text through onChangeText', async () => {
    const onChangeText = jest.fn();
    await render(<TextField label="Formula name" onChangeText={onChangeText} />);

    await fireEvent.changeText(screen.getByLabelText('Formula name'), 'Layali');

    expect(onChangeText).toHaveBeenCalledWith('Layali');
  });

  test('shows the helper text when there is no error', async () => {
    await render(<TextField label="Name" helperText="Shown on receipts." />);

    expect(screen.getByText('Shown on receipts.')).toBeOnTheScreen();
  });

  test('replaces the helper text with the error message', async () => {
    await render(<TextField label="Size" helperText="In ml." error="Enter a size above 0." />);

    expect(screen.getByText('Enter a size above 0.')).toBeOnTheScreen();
    expect(screen.queryByText('In ml.')).not.toBeOnTheScreen();
  });
});
