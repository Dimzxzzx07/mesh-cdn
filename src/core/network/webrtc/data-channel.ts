export class DataChannelManager {
  private static readonly CHUNK_SIZE = 16384;
  private static readonly MAX_BUFFERED_AMOUNT = 65536;
  private static readonly BACKPRESSURE_THRESHOLD = 50000;
  
  private channels: Map<string, RTCDataChannel>;
  private pendingChunks: Map<string, Map<number, Uint8Array>>;
  private receiveBuffers: Map<string, Map<number, Uint8Array>>;
  
  constructor() {
    this.channels = new Map();
    this.pendingChunks = new Map();
    this.receiveBuffers = new Map();
  }
  
  public createChannel(peerConnection: RTCPeerConnection, label: string): RTCDataChannel {
    const channel = peerConnection.createDataChannel(label, {
      ordered: true,
      maxRetransmits: 3,
      maxPacketLifeTime: 10000,
      negotiated: false,
      protocol: "mesh-cdn-protocol-v1"
    });
    
    this.setupChannelEvents(label, channel);
    this.channels.set(label, channel);
    
    return channel;
  }
  
  private setupChannelEvents(label: string, channel: RTCDataChannel): void {
    channel.onopen = () => {
      console.log(`Data channel ${label} opened`);
      this.flushPendingChunks(label);
    };
    
    channel.onclose = () => {
      console.log(`Data channel ${label} closed`);
      this.channels.delete(label);
    };
    
    channel.onerror = (error) => {
      console.error(`Data channel ${label} error:`, error);
    };
    
    channel.onmessage = (event) => {
      this.handleMessage(label, event.data);
    };
    
    if (channel.bufferedAmountLowThreshold === 0) {
      channel.bufferedAmountLowThreshold = DataChannelManager.BACKPRESSURE_THRESHOLD;
    }
    
    channel.onbufferedamountlow = () => {
      this.resumeSending(label);
    };
  }
  
  private handleMessage(channelLabel: string, data: ArrayBuffer | string): void {
    if (typeof data === "string") {
      try {
        const message = JSON.parse(data);
        if (message.status === "DONE") {
          this.onTransferComplete(channelLabel);
        } else if (message.type === "chunk_request") {
          this.requestChunk(channelLabel, message.chunkId);
        }
      } catch (e) {
        console.error("Failed to parse message:", e);
      }
    } else {
      this.handleBinaryData(channelLabel, new Uint8Array(data));
    }
  }
  
  private handleBinaryData(channelLabel: string, data: Uint8Array): void {
    const header = data.slice(0, 8);
    const chunkId = new DataView(header.buffer).getUint32(0, true);
    const totalChunks = new DataView(header.buffer).getUint32(4, true);
    const payload = data.slice(8);
    
    if (!this.receiveBuffers.has(channelLabel)) {
      this.receiveBuffers.set(channelLabel, new Map());
    }
    
    const buffer = this.receiveBuffers.get(channelLabel)!;
    buffer.set(chunkId, payload);
    
    if (buffer.size === totalChunks) {
      this.assembleFile(channelLabel, buffer);
    }
  }
  
  public sendFileInChunks(channel: RTCDataChannel, fileId: string, arrayBuffer: ArrayBuffer): void {
    const chunks = Math.ceil(arrayBuffer.byteLength / DataChannelManager.CHUNK_SIZE);
    const header = new ArrayBuffer(8);
    const headerView = new DataView(header);
    
    for (let i = 0; i < chunks; i++) {
      const offset = i * DataChannelManager.CHUNK_SIZE;
      const length = Math.min(DataChannelManager.CHUNK_SIZE, arrayBuffer.byteLength - offset);
      const chunk = arrayBuffer.slice(offset, offset + length);
      
      headerView.setUint32(0, i, true);
      headerView.setUint32(4, chunks, true);
      
      const combined = new Uint8Array(8 + length);
      combined.set(new Uint8Array(header), 0);
      combined.set(new Uint8Array(chunk), 8);
      
      if (channel.bufferedAmount > DataChannelManager.MAX_BUFFERED_AMOUNT) {
        this.queueChunk(channel.label, i, combined);
        channel.bufferedAmountLowThreshold = DataChannelManager.BACKPRESSURE_THRESHOLD;
      } else {
        channel.send(combined);
      }
    }
    
    channel.send(JSON.stringify({ status: "DONE", fileId: fileId, chunks: chunks }));
  }
  
  private queueChunk(channelLabel: string, chunkId: number, data: Uint8Array): void {
    if (!this.pendingChunks.has(channelLabel)) {
      this.pendingChunks.set(channelLabel, new Map());
    }
    this.pendingChunks.get(channelLabel)!.set(chunkId, data);
  }
  
  private flushPendingChunks(channelLabel: string): void {
    const pending = this.pendingChunks.get(channelLabel);
    const channel = this.channels.get(channelLabel);
    
    if (pending && channel && channel.readyState === "open") {
      for (const [chunkId, data] of pending) {
        if (channel.bufferedAmount < DataChannelManager.MAX_BUFFERED_AMOUNT) {
          channel.send(data);
          pending.delete(chunkId);
        } else {
          break;
        }
      }
      
      if (pending.size === 0) {
        this.pendingChunks.delete(channelLabel);
      }
    }
  }
  
  private resumeSending(channelLabel: string): void {
    this.flushPendingChunks(channelLabel);
  }
  
  private assembleFile(channelLabel: string, chunks: Map<number, Uint8Array>): void {
    const sortedChunks = Array.from(chunks.entries()).sort((a, b) => a[0] - b[0]);
    let totalSize = 0;
    
    for (const [, chunk] of sortedChunks) {
      totalSize += chunk.length;
    }
    
    const fileBuffer = new Uint8Array(totalSize);
    let offset = 0;
    
    for (const [, chunk] of sortedChunks) {
      fileBuffer.set(chunk, offset);
      offset += chunk.length;
    }
    
    this.receiveBuffers.delete(channelLabel);
    this.onFileAssembled(channelLabel, fileBuffer);
  }
  
  private onFileAssembled(channelLabel: string, fileBuffer: Uint8Array): void {
    const event = new CustomEvent("fileReceived", {
      detail: { channelLabel, fileBuffer }
    });
    window.dispatchEvent(event);
  }
  
  private onTransferComplete(channelLabel: string): void {
    console.log(`Transfer complete on channel ${channelLabel}`);
  }
  
  private requestChunk(channelLabel: string, chunkId: number): void {
    const channel = this.channels.get(channelLabel);
    if (channel && channel.readyState === "open") {
      channel.send(JSON.stringify({ type: "chunk_response", chunkId: chunkId }));
    }
  }
  
  public closeChannel(channelLabel: string): void {
    const channel = this.channels.get(channelLabel);
    if (channel) {
      channel.close();
      this.channels.delete(channelLabel);
      this.pendingChunks.delete(channelLabel);
      this.receiveBuffers.delete(channelLabel);
    }
  }
  
  public getChannel(label: string): RTCDataChannel | undefined {
    return this.channels.get(label);
  }
}