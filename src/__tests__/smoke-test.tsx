import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

// Smoke test: proves Jest + jest-expo + Testing Library + TypeScript work together.
// Replace with real tests once src/domain exists (milestone M2).
describe('test setup', () => {
  test('renders a React Native component', async () => {
    await render(<Text>Tarkeeb</Text>);

    expect(screen.getByText('Tarkeeb')).toBeOnTheScreen();
  });
});
