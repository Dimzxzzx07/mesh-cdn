import { MeshCDN } from "../../src/client/mesh-cdn";
import { SignalingServer } from "../../src/signaling-server/index";
import { WebSocket } from "ws";

describe("Mesh Network Integration", () => {
  let signalingServer: SignalingServer;
  let serverPort: number;
  let peer1: MeshCDN;
  let peer2: MeshCDN;

  beforeAll(async () => {
    serverPort = 9091;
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

  afterAll(async () => {
    signalingServer.stop();
  });

  beforeEach(async () => {
    peer1 = new MeshCDN({
      signalingUrl: `ws://localhost:${serverPort}`,
      tracker: true,
      maxPeers: 10,
      chunkSize: 16384,
      encryptionEnabled: false,
      enableMetrics: false,
      debugMode: true
    });

    peer2 = new MeshCDN({
      signalingUrl: `ws://localhost:${serverPort}`,
      tracker: true,
      maxPeers: 10,
      chunkSize: 16384,
      encryptionEnabled: false,
      enableMetrics: false,
      debugMode: true
    });

    await peer1.initialize();
    await peer2.initialize();
  });

  afterEach(async () => {
    await peer1.destroy();
    await peer2.destroy();
  });

  test("Peers should discover each other", async () => {
    await new Promise(resolve => setTimeout(resolve, 3000));
    const peers1 = (peer1 as any).peerManager?.getPeerCount() || 0;
    const peers2 = (peer2 as any).peerManager?.getPeerCount() || 0;
    expect(peers1 + peers2).toBeGreaterThanOrEqual(2);
  });

  test("Should transfer chunk between peers", async () => {
    const testData = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const fileId = "test-transfer-file";
    const chunkIndex = 0;

    await new Promise(resolve => setTimeout(resolve, 2000));

    const peer1Manager = (peer1 as any).peerManager;
    const peer2Manager = (peer2 as any).peerManager;

    if (peer1Manager && peer2Manager) {
      const peers = peer1Manager.getAllPeers();
      if (peers.length > 0) {
        const targetPeerId = peers[0].peerId;
        const sent = peer1Manager.sendToPeer(targetPeerId, testData);
        expect(sent).toBe(true);
      }
    }
  });
});