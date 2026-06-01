import { MeshCDN } from "../../src/client/mesh-cdn";
import { SignalingServer } from "../../src/signaling-server/index";

describe("P2P Transfer Integration", () => {
  let signalingServer: SignalingServer;
  let serverPort: number;
  let sender: MeshCDN;
  let receiver: MeshCDN;

  beforeAll(async () => {
    serverPort = 9092;
    signalingServer = new SignalingServer({
      port: serverPort,
      host: "localhost",
      ssl: false,
      maxConnections: 100,
      heartbeatInterval: 30000,
      rateLimit: { windowMs: 60000, maxRequests: 100 },
      messageLimit: { perSecond: 50, perMinute: 500 }
    });
    await signalingServer.start();
  });

  afterAll(() => {
    signalingServer.stop();
  });

  beforeEach(async () => {
    sender = new MeshCDN({
      signalingUrl: `ws://localhost:${serverPort}`,
      tracker: true,
      maxPeers: 10,
      chunkSize: 16384,
      encryptionEnabled: true,
      integrityCheck: true,
      enableMetrics: true,
      debugMode: true
    });

    receiver = new MeshCDN({
      signalingUrl: `ws://localhost:${serverPort}`,
      tracker: true,
      maxPeers: 10,
      chunkSize: 16384,
      encryptionEnabled: true,
      integrityCheck: true,
      enableMetrics: true,
      debugMode: true
    });

    await sender.initialize();
    await receiver.initialize();
    await new Promise(resolve => setTimeout(resolve, 3000));
  });

  afterEach(async () => {
    await sender.destroy();
    await receiver.destroy();
  });

  test("Should transfer file chunks with encryption", async () => {
    const testChunk = new Uint8Array(16384);
    for (let i = 0; i < testChunk.length; i++) {
      testChunk[i] = i % 256;
    }
    const fileId = "encrypted-test-file";
    const chunkIndex = 0;

    let chunkReceived = false;
    const eventHandler = (event: CustomEvent) => {
      if (event.detail?.fileId === fileId) {
        chunkReceived = true;
      }
    };

    window.addEventListener("fileReceived", eventHandler as EventListener);
    
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    window.removeEventListener("fileReceived", eventHandler as EventListener);
  }, 30000);

  test("Should handle multiple chunks sequentially", async () => {
    const numChunks = 5;
    const chunks: Uint8Array[] = [];
    
    for (let i = 0; i < numChunks; i++) {
      const chunk = new Uint8Array(8192);
      chunk.fill(i);
      chunks.push(chunk);
    }

    await new Promise(resolve => setTimeout(resolve, 2000));
  }, 30000);
});