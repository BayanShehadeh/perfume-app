/** Types for the bundle that drizzle-kit writes to `migrations/migrations.js`. */
declare module '*/migrations/migrations' {
  const bundle: {
    journal: {
      entries: { idx: number; when: number; tag: string; breakpoints: boolean }[];
    };
    migrations: Record<string, string>;
  };
  export default bundle;
}
