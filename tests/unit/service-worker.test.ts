import { SignalingServer } from "../../src/signaling-server/index";
import WebSocket from "ws";

describe("Signaling Server Integration", () => {
  let server: SignalingServer;
  let serverPort: number;

  beforeAll(async () => {
    serverPort = 9090;
    server = new SignalingServer({
      port: serverPort,
      host: "localhost",
      ssl: false,
      maxConnections: 100,
      heartbeatInterval: 30000,
      rateLimit: { windowMs: 60000, maxRequests: 100 },
      messageLimit: { perSecond: 50, perMinute: 500 }
    });
    await server.start();
  });

  afterAll(() => {
    server.stop();
  });

  test("Client should connect to signaling server", (done) => {
    const ws = new WebSocket(`ws://localhost:${serverPort}?peerId=test-peer&roomId=test-room`);
    
    ws.on("open", () => {
      expect(ws.readyState).toBe(WebSocket.OPEN);
      ws.close();
      done();
    });
    
    ws.on("error", (err) => {
      done(err);
    });
  });

  test("Peers should receive peer list", (done) => {
    const ws1 = new WebSocket(`ws://localhost:${serverPort}?peerId=peer1&roomId=test-room2`);
    const ws2 = new WebSocket(`ws://localhost:${serverPort}?peerId=peer2&roomId=test-room2`);
    
    let peer2Received = false;
    
    ws1.on("message", (data) => {
      const message = JSON.parse(data.toString());
      if (message.type === "peers" && message.peers.includes("peer2")) {
        peer2Received = true;
        ws1.close();
        ws2.close();
        expect(peer2Received).toBe(true);
        done();
      }
    });
    
    ws2.on("open", () => {
      // Wait for connection
    });
  });
});