import { render, screen } from '@testing-library/react-native';

import { lightTheme } from '@/theme';

import { Text } from '../text';

describe('<Text />', () => {
  test('uses the body style and text color by default', async () => {
    await render(<Text>Hello</Text>);

    expect(screen.getByText('Hello')).toHaveStyle({
      fontFamily: lightTheme.typography.body.fontFamily,
      fontSize: 15,
      color: lightTheme.colors.text,
    });
  });

  test('applies the requested variant and color token', async () => {
    await render(
      <Text variant="h2" color="danger">
        Out of stock
      </Text>,
    );

    expect(screen.getByText('Out of stock')).toHaveStyle({
      fontSize: lightTheme.typography.h2.fontSize,
      color: lightTheme.colors.danger,
    });
  });

  test('marks heading variants as headers for screen readers', async () => {
    await render(<Text variant="h1">Formulas</Text>);

    expect(screen.getByRole('header', { name: 'Formulas' })).toBeOnTheScreen();
  });

  test('uses tabular digits when requested', async () => {
    await render(<Text tabular>$54.78</Text>);

    expect(screen.getByText('$54.78')).toHaveStyle({ fontVariant: ['tabular-nums'] });
  });
});
