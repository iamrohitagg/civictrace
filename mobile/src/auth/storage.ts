type KeyStore = {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
};
type Manifest = { slot: string; count: number };
function manifest(raw: string | null): Manifest {
  // Legacy sessions stored a bare count and used the unprefixed chunk keys.
  const [slot, count] = raw?.includes(':') ? raw.split(':') : ['', raw];
  const n = Number(count);
  return {
    slot: slot ?? '',
    count: Number.isSafeInteger(n) && n > 0 && n <= 100 ? n : 0,
  };
}
export function sessionStorage(store: KeyStore) {
  const chunkSize = 450;
  let pending = Promise.resolve();
  function serial<T>(operation: () => Promise<T>) {
    const next = pending.then(operation);
    pending = next.then(
      () => {},
      () => {},
    );
    return next;
  }
  function chunk(key: string, m: Manifest, i: number) {
    return [key, m.slot, i].filter((v) => v !== '').join('.');
  }
  async function removeChunks(key: string, m: Manifest) {
    for (let i = 0; i < m.count; i++)
      await store.deleteItemAsync(chunk(key, m, i));
  }
  return {
    getItem: (key: string) =>
      serial(async () => {
        const m = manifest(await store.getItemAsync(key));
        if (!m.count) return null;
        let encoded = '';
        for (let i = 0; i < m.count; i++) {
          const part = await store.getItemAsync(chunk(key, m, i));
          if (part === null) return null;
          encoded += part;
        }
        return decodeURIComponent(encoded);
      }),
    setItem: (key: string, value: string) =>
      serial(async () => {
        const encoded = encodeURIComponent(value);
        const previous = manifest(await store.getItemAsync(key));
        const next = {
          slot: previous.slot === 'a' ? 'b' : 'a',
          count: Math.max(1, Math.ceil(encoded.length / chunkSize)),
        };
        if (next.count > 100)
          throw new Error('Session exceeds secure storage capacity.');
        try {
          for (let i = 0; i < next.count; i++)
            await store.setItemAsync(
              chunk(key, next, i),
              encoded.slice(i * chunkSize, (i + 1) * chunkSize),
            );
          await store.setItemAsync(key, next.slot + ':' + next.count);
        } catch (e) {
          await removeChunks(key, next);
          throw e;
        }
        await removeChunks(key, previous);
      }),
    removeItem: (key: string) =>
      serial(async () => {
        const previous = manifest(await store.getItemAsync(key));
        await store.deleteItemAsync(key);
        await removeChunks(key, previous);
      }),
  };
}
