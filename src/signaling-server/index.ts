import { WebSocketServer, WebSocket } from "ws";
import { createServer, Server } from "http";

interface SignalingServerConfig {
  port: number;
  host: string;
  ssl: boolean;
  sslKey?: string;
  sslCert?: string;
  maxConnections: number;
  heartbeatInterval: number;
  rateLimit: { windowMs: number; maxRequests: number };
  messageLimit: { perSecond: number; perMinute: number };
}

export class SignalingServer {
  private wss: WebSocketServer | null;
  private config: SignalingServerConfig;
  private httpServer: Server;
  
  constructor(config: SignalingServerConfig) {
    this.config = config;
    this.wss = null;
    this.httpServer = createServer();
  }
  
  public async start(): Promise<void> {
    this.wss = new WebSocketServer({ server: this.httpServer });
    
    this.wss.on("connection", (ws: WebSocket, req: any) => {
      this.handleConnection(ws, req);
    });
    
    this.httpServer.listen(this.config.port, this.config.host, () => {
      console.log(`Signaling server running on ${this.config.host}:${this.config.port}`);
    });
  }
  
  private handleConnection(ws: WebSocket, req: any): void {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const peerId = url.searchParams.get("peerId");
    
    if (!peerId) {
      ws.close(1008, "Missing peerId");
      return;
    }
    
    console.log(`Peer ${peerId} connected`);
    
    ws.on("message", (data: Buffer) => {
      try {
        const message = JSON.parse(data.toString());
        console.log(`Message from ${peerId}:`, message.type);
      } catch (error) {
        console.error("Failed to parse message:", error);
      }
    });
    
    ws.on("close", () => {
      console.log(`Peer ${peerId} disconnected`);
    });
    
    ws.send(JSON.stringify({ type: "peers", peers: [] }));
  }
  
  public stop(): void {
    if (this.wss) {
      this.wss.close();
      this.wss = null;
    }
    this.httpServer.close();
  }
}
