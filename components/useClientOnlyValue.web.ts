// On web, prefer the client value after hydration without setState-in-effect.
export function useClientOnlyValue<S, C>(_server: S, client: C): S | C {
  return client;
}
