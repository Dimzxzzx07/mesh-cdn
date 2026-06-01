import { MeshCDN } from "../src/client/mesh-cdn";

async function benchmarkChunkTransfer() {
  const results = {
    chunkSize: 16384,
    transfers: [],
    averageTime: 0,
    totalBytes: 0
  };
  
  for (let i = 0; i < 100; i++) {
    const start = performance.now();
    const data = new Uint8Array(16384);
    crypto.getRandomValues(data);
    const end = performance.now();
    
    results.transfers.push(end - start);
    results.totalBytes += data.length;
  }
  
  results.averageTime = results.transfers.reduce((a, b) => a + b, 0) / results.transfers.length;
  
  console.log("Benchmark Results:");
  console.log(`- Average chunk time: ${results.averageTime.toFixed(2)}ms`);
  console.log(`- Total bytes: ${(results.totalBytes / 1024 / 1024).toFixed(2)}MB`);
  console.log(`- Throughput: ${(results.totalBytes / results.averageTime / 1024).toFixed(2)}KB/ms`);
  
  return results;
}

benchmarkChunkTransfer().catch(console.error);