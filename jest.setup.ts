import '@shopify/flash-list/jestSetup';

// The native random generator does not exist in Node.
jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

jest.mock('react-native-sortables', () => jest.requireActual('./src/test/sortables-mock'));
