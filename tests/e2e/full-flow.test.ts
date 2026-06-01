import { MeshCDN } from "../../src/client/mesh-cdn";
import { SignalingServer } from "../../src/signaling-server/index";

describe("End-to-End Flow", () => {
  let signalingServer: SignalingServer;
  let serverPort: number;
  let cdnInstance: MeshCDN;

  beforeAll(async () => {
    serverPort = 9093;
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
    cdnInstance = new MeshCDN({
      signalingUrl: `ws://localhost:${serverPort}`,
      tracker: true,
      maxPeers: 10,
      chunkSize: 16384,
      encryptionEnabled: true,
      compressionEnabled: true,
      integrityCheck: true,
      poisoningProtection: true,
      enableMetrics: true,
      debugMode: true,
      allowedFileTypes: ["jpg", "png", "mp4"],
      maxFileSize: 52428800
    });
  });

  afterEach(async () => {
    await cdnInstance.destroy();
  });

  test("Complete initialization workflow", async () => {
    await cdnInstance.initialize();
    expect((cdnInstance as any).signalingClient).toBeDefined();
    expect((cdnInstance as any).dbManager).toBeDefined();
    expect((cdnInstance as any).peerManager).toBeDefined();
  });

  test("Service worker registration", async () => {
    await cdnInstance.initialize();
    
    if ("serviceWorker" in navigator) {
      await cdnInstance.registerServiceWorker();
      const registrations = await navigator.serviceWorker.getRegistrations();
      const hasMeshWorker = registrations.some(r => r.active?.scriptURL.includes("mesh-worker"));
      expect(hasMeshWorker).toBe(true);
    }
  });

  test("Configuration validation", () => {
    const config = (cdnInstance as any).config;
    expect(config.signalingUrl).toBe(`ws://localhost:${serverPort}`);
    expect(config.maxPeers).toBe(10);
    expect(config.chunkSize).toBe(16384);
    expect(config.encryptionEnabled).toBe(true);
    expect(config.integrityCheck).toBe(true);
  });

  test("Destroy cleanup", async () => {
    await cdnInstance.initialize();
    await cdnInstance.destroy();
    expect((cdnInstance as any).signalingClient).toBeNull();
  });
});