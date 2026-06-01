import { IndexedDBManager } from "../../src/core/storage/indexed-db";
import { ChunkStore } from "../../src/core/storage/chunk-store";
import { ManifestStore } from "../../src/core/storage/manifest-store";

describe("Storage Module", () => {
  let dbManager: IndexedDBManager;
  let chunkStore: ChunkStore;
  let manifestStore: ManifestStore;

  beforeEach(async () => {
    dbManager = new IndexedDBManager("MeshCDNTest", 1);
    await dbManager.open();
    chunkStore = new ChunkStore(dbManager);
    manifestStore = new ManifestStore(dbManager);
  });

  afterEach(async () => {
    await dbManager.clear();
    dbManager.close();
  });

  test("Should store and retrieve chunks", async () => {
    const fileId = "test-file";
    const chunkIndex = 0;
    const data = new Uint8Array([10, 20, 30, 40, 50]);
    
    await chunkStore.storeChunk(fileId, chunkIndex, data);
    const retrieved = await chunkStore.getChunk(fileId, chunkIndex);
    
    expect(retrieved).toEqual(data);
  });

  test("Should check chunk existence", async () => {
    const fileId = "test-file";
    const chunkIndex = 0;
    const data = new Uint8Array([1, 2, 3]);
    
    await chunkStore.storeChunk(fileId, chunkIndex, data);
    const exists = await chunkStore.hasChunk(fileId, chunkIndex);
    
    expect(exists).toBe(true);
  });

  test("Should save and retrieve manifest", async () => {
    const manifest = {
      fileId: "test-manifest",
      url: "https://example.com/file.jpg",
      totalSize: 1000,
      totalChunks: 10,
      chunkSize: 100,
      hash: "test-hash",
      chunks: [],
      createdAt: Date.now(),
      expiresAt: Date.now() + 86400000,
      accessCount: 0
    };
    
    await manifestStore.saveManifest(manifest);
    const retrieved = await manifestStore.getManifest(manifest.fileId);
    
    expect(retrieved).toBeDefined();
    expect(retrieved?.fileId).toBe(manifest.fileId);
  });
});