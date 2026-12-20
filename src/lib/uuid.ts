import { randomUUID } from 'expo-crypto';

/** Every record id is generated on the device — SPEC §8.2. */
export const uuid = (): string => randomUUID();
