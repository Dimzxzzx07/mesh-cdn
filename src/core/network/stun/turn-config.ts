export interface TurnServer {
  urls: string[];
  username: string;
  credential: string;
  credentialType?: "password" | "oauth";
}

export class TurnConfigManager {
  private turnServers: TurnServer[];
  private stunServers: string[];

  constructor() {
    this.turnServers = [];
    this.stunServers = [
      "stun:stun.l.google.com:19302",
      "stun:stun1.l.google.com:19302",
      "stun:stun2.l.google.com:19302",
      "stun:stun3.l.google.com:19302",
      "stun:stun4.l.google.com:19302"
    ];
  }

  public addTurnServer(server: TurnServer): void {
    this.turnServers.push(server);
  }

  public getIceServers(): RTCIceServer[] {
    const servers: RTCIceServer[] = this.stunServers.map(url => ({ urls: url }));
    
    for (const turn of this.turnServers) {
      servers.push({
        urls: turn.urls,
        username: turn.username,
        credential: turn.credential,
        credentialType: turn.credentialType || "password"
      });
    }

    return servers;
  }

  public async testTurnServer(server: TurnServer): Promise<boolean> {
    try {
      const pc = new RTCPeerConnection({ iceServers: [{ urls: server.urls }] });
      const dataChannel = pc.createDataChannel("test");
      
      return new Promise((resolve) => {
        const timeout = setTimeout(() => {
          pc.close();
          resolve(false);
        }, 5000);

        pc.onicecandidate = (event) => {
          if (event.candidate) {
            clearTimeout(timeout);
            pc.close();
            resolve(true);
          }
        };

        pc.createOffer()
          .then(offer => pc.setLocalDescription(offer))
          .catch(() => resolve(false));
      });
    } catch {
      return false;
    }
  }

  public async getOptimalIceServers(): Promise<RTCIceServer[]> {
    const workingServers: RTCIceServer[] = [];
    
    for (const stun of this.stunServers) {
      workingServers.push({ urls: stun });
    }

    for (const turn of this.turnServers) {
      const isWorking = await this.testTurnServer(turn);
      if (isWorking) {
        workingServers.push({
          urls: turn.urls,
          username: turn.username,
          credential: turn.credential
        });
      }
    }

    return workingServers;
  }
}