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
    const ws = new WebSocket(`ws://localhost:${serverPort}?peerId=test-peer-1&roomId=test-room`);
    
    ws.on("open", () => {
      expect(ws.readyState).toBe(WebSocket.OPEN);
      ws.close();
      done();
    });
    
    ws.on("error", (err) => {
      done(err);
    });
  });

  test("Multiple clients in same room should receive peer list", (done) => {
    const ws1 = new WebSocket(`ws://localhost:${serverPort}?peerId=peer-a&roomId=shared-room`);
    const ws2 = new WebSocket(`ws://localhost:${serverPort}?peerId=peer-b&roomId=shared-room`);
    
    let peerListReceived = false;
    
    ws1.on("message", (data) => {
      const message = JSON.parse(data.toString());
      if (message.type === "peers" && message.peers.includes("peer-b")) {
        peerListReceived = true;
        ws1.close();
        ws2.close();
        expect(peerListReceived).toBe(true);
        done();
      }
    });
    
    ws2.on("open", () => {});
    
    setTimeout(() => {
      if (!peerListReceived) {
        ws1.close();
        ws2.close();
        done(new Error("Peer list not received within timeout"));
      }
    }, 5000);
  });

  test("Signal forwarding between peers should work", (done) => {
    const ws1 = new WebSocket(`ws://localhost:${serverPort}?peerId=sender&roomId=signal-room`);
    const ws2 = new WebSocket(`ws://localhost:${serverPort}?peerId=receiver&roomId=signal-room`);
    
    let signalReceived = false;
    
    ws2.on("message", (data) => {
      const message = JSON.parse(data.toString());
      if (message.type === "signal" && message.fromPeerId === "sender") {
        signalReceived = true;
        expect(message.signalData).toEqual({ test: "hello" });
        ws1.close();
        ws2.close();
        done();
      }
    });
    
    ws1.on("open", () => {
      setTimeout(() => {
        ws1.send(JSON.stringify({
          type: "signal",
          targetPeerId: "receiver",
          signalData: { test: "hello" }
        }));
      }, 500);
    });
    
    setTimeout(() => {
      if (!signalReceived) {
        ws1.close();
        ws2.close();
        done(new Error("Signal not received within timeout"));
      }
    }, 5000);
  });

  test("File announcement should broadcast to room", (done) => {
    const ws1 = new WebSocket(`ws://localhost:${serverPort}?peerId=announcer&roomId=announce-room`);
    const ws2 = new WebSocket(`ws://localhost:${serverPort}?peerId=listener&roomId=announce-room`);
    
    let announcementReceived = false;
    
    ws2.on("message", (data) => {
      const message = JSON.parse(data.toString());
      if (message.type === "file_announce" && message.fileId === "test-file-123") {
        announcementReceived = true;
        expect(message.peerId).toBe("announcer");
        expect(message.totalChunks).toBe(10);
        ws1.close();
        ws2.close();
        done();
      }
    });
    
    ws1.on("open", () => {
      setTimeout(() => {
        ws1.send(JSON.stringify({
          type: "announce_file",
          fileId: "test-file-123",
          totalChunks: 10,
          fileHash: "abcdef1234567890",
          timestamp: Date.now()
        }));
      }, 500);
    });
    
    setTimeout(() => {
      if (!announcementReceived) {
        ws1.close();
        ws2.close();
        done(new Error("File announcement not received within timeout"));
      }
    }, 5000);
  });

  test("Chunk announcement should broadcast to room", (done) => {
    const ws1 = new WebSocket(`ws://localhost:${serverPort}?peerId=chunk-provider&roomId=chunk-room`);
    const ws2 = new WebSocket(`ws://localhost:${serverPort}?peerId=chunk-requester&roomId=chunk-room`);
    
    let chunkAnnounceReceived = false;
    
    ws2.on("message", (data) => {
      const message = JSON.parse(data.toString());
      if (message.type === "chunk_announce" && message.fileId === "chunk-file") {
        chunkAnnounceReceived = true;
        expect(message.chunkIds).toEqual([0, 1, 2, 3, 4]);
        ws1.close();
        ws2.close();
        done();
      }
    });
    
    ws1.on("open", () => {
      setTimeout(() => {
        ws1.send(JSON.stringify({
          type: "announce_chunks",
          fileId: "chunk-file",
          chunkIds: [0, 1, 2, 3, 4]
        }));
      }, 500);
    });
    
    setTimeout(() => {
      if (!chunkAnnounceReceived) {
        ws1.close();
        ws2.close();
        done(new Error("Chunk announcement not received within timeout"));
      }
    }, 5000);
  });

  test("Peer list request should return connected peers", (done) => {
    const ws1 = new WebSocket(`ws://localhost:${serverPort}?peerId=req-peer-1&roomId=req-room`);
    const ws2 = new WebSocket(`ws://localhost:${serverPort}?peerId=req-peer-2&roomId=req-room`);
    
    let peerListResponse = false;
    
    ws1.on("message", (data) => {
      const message = JSON.parse(data.toString());
      if (message.type === "peers" && message.peers.includes("req-peer-2")) {
        peerListResponse = true;
        ws1.close();
        ws2.close();
        expect(peerListResponse).toBe(true);
        done();
      }
    });
    
    ws2.on("open", () => {
      setTimeout(() => {
        ws1.send(JSON.stringify({ type: "get_peers" }));
      }, 500);
    });
    
    setTimeout(() => {
      if (!peerListResponse) {
        ws1.close();
        ws2.close();
        done(new Error("Peer list response not received within timeout"));
      }
    }, 5000);
  });

  test("Heartbeat ping/pong should work", (done) => {
    const ws = new WebSocket(`ws://localhost:${serverPort}?peerId=heartbeat-peer&roomId=heartbeat-room`);
    
    ws.on("open", () => {
      ws.send(JSON.stringify({ type: "ping", timestamp: Date.now() }));
    });
    
    ws.on("message", (data) => {
      const message = JSON.parse(data.toString());
      if (message.type === "pong") {
        expect(message.timestamp).toBeDefined();
        ws.close();
        done();
      }
    });
    
    setTimeout(() => {
      ws.close();
      done(new Error("Pong not received within timeout"));
    }, 3000);
  });

  test("Peer disconnect should broadcast peer_left", (done) => {
    const ws1 = new WebSocket(`ws://localhost:${serverPort}?peerId=leaving-peer&roomId=leave-room`);
    const ws2 = new WebSocket(`ws://localhost:${serverPort}?peerId=observing-peer&roomId=leave-room`);
    
    let leftMessageReceived = false;
    
    ws2.on("message", (data) => {
      const message = JSON.parse(data.toString());
      if (message.type === "peer_left" && message.peerId === "leaving-peer") {
        leftMessageReceived = true;
        ws2.close();
        expect(leftMessageReceived).toBe(true);
        done();
      }
    });
    
    ws1.on("open", () => {
      setTimeout(() => {
        ws1.close();
      }, 500);
    });
    
    setTimeout(() => {
      if (!leftMessageReceived) {
        ws2.close();
        done(new Error("peer_left message not received within timeout"));
      }
    }, 5000);
  });

  test("Invalid peerId should be rejected", (done) => {
    const ws = new WebSocket(`ws://localhost:${serverPort}?roomId=test-room`);
    
    ws.on("close", (code, reason) => {
      expect(code).toBe(1008);
      done();
    });
    
    ws.on("error", () => {});
    
    setTimeout(() => {
      ws.close();
      done(new Error("Connection should have been rejected"));
    }, 2000);
  });

  test("Rate limiting should prevent excessive messages", (done) => {
    const ws = new WebSocket(`ws://localhost:${serverPort}?peerId=rate-limited&roomId=rate-room`);
    let messageCount = 0;
    
    ws.on("open", () => {
      for (let i = 0; i < 200; i++) {
        ws.send(JSON.stringify({ type: "ping", timestamp: Date.now() }));
      }
    });
    
    ws.on("close", () => {
      done();
    });
    
    ws.on("message", (data) => {
      messageCount++;
    });
    
    setTimeout(() => {
      ws.close();
      done(new Error("Should have been rate limited"));
    }, 3000);
  });
});