// Environment variable of the Edge runtime, readable from shared code type-checked by Node too
export function denoEnv(name: string): string | undefined {
  return (globalThis as { Deno?: { env: { get(n: string): string | undefined } } }).Deno?.env.get(
    name,
  );
}
