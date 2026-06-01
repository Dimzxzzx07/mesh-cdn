import { EventEmitter } from "events";
import WebSocket from "ws";

export class SignalingClient extends EventEmitter {
  private ws: WebSocket | null;
  private url: string;
  private reconnectAttempts: number;
  private maxReconnectAttempts: number;
  private reconnectDelay: number;
  private heartbeatInterval: NodeJS.Timeout | null;
  private peerId: string;
  private roomId: string;
  
  constructor(url: string, peerId: string, roomId: string = "default") {
    super();
    this.url = url;
    this.peerId = peerId;
    this.roomId = roomId;
    this.ws = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 10;
    this.reconnectDelay = 1000;
    this.heartbeatInterval = null;
  }
  
  public connect(): void {
    try {
      this.ws = new WebSocket(`${this.url}?peerId=${this.peerId}&roomId=${this.roomId}`);
      this.setupEventHandlers();
    } catch (error) {
      console.error("Failed to connect to signaling server:", error);
      this.handleReconnect();
    }
  }
  
  private setupEventHandlers(): void {
    if (!this.ws) return;
    
    this.ws.onopen = () => {
      console.log("Connected to signaling server");
      this.reconnectAttempts = 0;
      this.startHeartbeat();
      this.registerPeer();
      this.emit("connected");
    };
    
    this.ws.onmessage = (event: WebSocket.MessageEvent) => {
      try {
        const message = JSON.parse(event.data.toString());
        this.handleMessage(message);
      } catch (error) {
        console.error("Failed to parse signaling message:", error);
      }
    };
    
    this.ws.onerror = (error: WebSocket.ErrorEvent) => {
      console.error("Signaling WebSocket error:", error);
      this.emit("error", error);
    };
    
    this.ws.onclose = () => {
      console.log("Disconnected from signaling server");
      this.stopHeartbeat();
      this.emit("disconnected");
      this.handleReconnect();
    };
  }
  
  private handleMessage(message: any): void {
    switch (message.type) {
      case "peers":
        this.emit("peers", message.peers);
        break;
      case "signal":
        this.emit("signal", message.fromPeerId, message.signalData);
        break;
      case "peer_joined":
        this.emit("peerJoined", message.peerId);
        break;
      case "peer_left":
        this.emit("peerLeft", message.peerId);
        break;
      case "file_announce":
        this.emit("fileAnnounced", message.peerId, message.fileId);
        break;
      case "chunk_announce":
        this.emit("chunkAnnounced", message.peerId, message.fileId, message.chunkIds);
        break;
      case "ping":
        this.sendPong();
        break;
      default:
        console.warn("Unknown message type:", message.type);
    }
  }
  
  private registerPeer(): void {
    this.send({
      type: "register",
      peerId: this.peerId,
      roomId: this.roomId,
      capabilities: {
        maxPeers: 15,
        chunkSize: 16384,
        supportedFormats: ["jpg", "png", "mp4", "webp"],
        encryption: true,
        compression: true
      }
    });
  }
  
  public sendSignal(targetPeerId: string, signalData: any): void {
    this.send({
      type: "signal",
      targetPeerId: targetPeerId,
      signalData: signalData
    });
  }
  
  public announceFile(fileId: string, totalChunks: number, fileHash: string): void {
    this.send({
      type: "announce_file",
      fileId: fileId,
      totalChunks: totalChunks,
      fileHash: fileHash,
      timestamp: Date.now()
    });
  }
  
  public announceChunks(fileId: string, chunkIds: number[]): void {
    this.send({
      type: "announce_chunks",
      fileId: fileId,
      chunkIds: chunkIds
    });
  }
  
  public requestPeers(): void {
    this.send({
      type: "get_peers"
    });
  }
  
  private send(message: any): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    }
  }
  
  private sendPong(): void {
    this.send({ type: "pong", timestamp: Date.now() });
  }
  
  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(() => {
      this.send({ type: "ping", timestamp: Date.now() });
    }, 30000);
  }
  
  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }
  
  private handleReconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
      console.log(`Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      
      setTimeout(() => {
        this.connect();
      }, delay);
    } else {
      console.error("Max reconnection attempts reached");
      this.emit("maxReconnectAttempts");
    }
  }
  
  public disconnect(): void {
    this.stopHeartbeat();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
  
  public isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }
}