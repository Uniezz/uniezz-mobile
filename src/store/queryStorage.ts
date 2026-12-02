import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";
import { createMMKV } from "react-native-mmkv";

// the part of the query cache kept between launches (shouldPersistQuery). App-private but not
// encrypted: Hermes has no secure random for a key without a native module, and it holds no secrets
const storage = createMMKV({ id: "query-cache" });

export const queryPersister = createSyncStoragePersister({
  storage: {
    getItem: (key) => storage.getString(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => {
      storage.remove(key);
    },
  },
});
