import { WebSocketServer as WSServer, WebSocket } from "ws";
import { IncomingMessage } from "http";
import { ConnectionManager } from "./connection";
import { RoomManager } from "../handlers/room-handler";

export class WebSocketServer {
  private wss: WSServer | null;
  private connectionManager: ConnectionManager;
  private roomManager: RoomManager;
  private port: number;
  private host: string;

  constructor(port: number = 8080, host: string = "0.0.0.0") {
    this.port = port;
    this.host = host;
    this.wss = null;
    this.connectionManager = new ConnectionManager();
    this.roomManager = new RoomManager();
  }

  public start(): void {
    this.wss = new WSServer({ port: this.port, host: this.host });
    
    this.wss.on("connection", (ws: WebSocket, req: IncomingMessage) => {
      this.handleConnection(ws, req);
    });
    
    this.wss.on("error", (error: Error) => {
      console.error("WebSocket server error:", error);
    });
    
    console.log(`WebSocket server started on ${this.host}:${this.port}`);
  }

  private handleConnection(ws: WebSocket, req: IncomingMessage): void {
    const url = new URL(req.url || "/", `http://${req.headers.host}`);
    const peerId = url.searchParams.get("peerId");
    const roomId = url.searchParams.get("roomId") || "default";
    
    if (!peerId) {
      ws.close(1008, "Missing peerId");
      return;
    }
    
    const connection = this.connectionManager.addConnection(ws, peerId, roomId);
    
    ws.on("message", (data: Buffer) => {
      this.handleMessage(connection, data);
    });
    
    ws.on("close", () => {
      this.connectionManager.removeConnection(peerId);
      this.roomManager.broadcastPeerLeft(roomId, peerId);
    });
    
    ws.on("error", (error: Error) => {
      console.error(`WebSocket error for peer ${peerId}:`, error);
    });
    
    this.roomManager.addToRoom(roomId, peerId, connection);
    this.roomManager.broadcastPeerJoined(roomId, peerId);
    this.sendExistingPeers(ws, roomId, peerId);
  }

  private handleMessage(connection: any, data: Buffer): void {
    try {
      const message = JSON.parse(data.toString());
      connection.lastHeartbeat = Date.now();
      
      switch (message.type) {
        case "signal":
          this.roomManager.forwardSignal(connection.roomId, connection.peerId, message.targetPeerId, message.signalData);
          break;
        case "announce_file":
          this.roomManager.announceFile(connection.roomId, connection.peerId, message);
          break;
        case "announce_chunks":
          this.roomManager.announceChunks(connection.roomId, connection.peerId, message);
          break;
        case "get_peers":
          this.sendPeersList(connection.ws, connection.roomId, connection.peerId);
          break;
        case "ping":
          connection.ws.send(JSON.stringify({ type: "pong", timestamp: Date.now() }));
          break;
      }
    } catch (error) {
      console.error("Failed to parse message:", error);
    }
  }

  private sendExistingPeers(ws: WebSocket, roomId: string, excludePeerId: string): void {
    const peers = this.roomManager.getPeersInRoom(roomId).filter(p => p !== excludePeerId);
    
    if (peers.length > 0) {
      ws.send(JSON.stringify({ type: "peers", peers: peers }));
    }
  }

  private sendPeersList(ws: WebSocket, roomId: string, peerId: string): void {
    const peers = this.roomManager.getPeersInRoom(roomId).filter(p => p !== peerId);
    ws.send(JSON.stringify({ type: "peers", peers: peers }));
  }

  public stop(): void {
    if (this.wss) {
      this.wss.close();
      this.wss = null;
    }
  }
}