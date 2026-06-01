export class NATTraversalManager {
  private static instance: NATTraversalManager;
  private natType: string | null;
  private publicIp: string | null;
  private localIp: string | null;

  private constructor() {
    this.natType = null;
    this.publicIp = null;
    this.localIp = null;
  }

  public static getInstance(): NATTraversalManager {
    if (!NATTraversalManager.instance) {
      NATTraversalManager.instance = new NATTraversalManager();
    }
    return NATTraversalManager.instance;
  }

  public async detectNATType(): Promise<string> {
    return new Promise((resolve) => {
      const pc = new RTCPeerConnection({ iceServers: [] });
      let resolved = false;

      pc.onicecandidate = (event) => {
        if (event.candidate && !resolved) {
          const candidate = event.candidate.candidate;
          if (candidate.includes("typ host")) {
            this.natType = "Host";
            resolved = true;
            resolve("Host (No NAT)");
          } else if (candidate.includes("typ srflx")) {
            this.natType = "Full Cone NAT";
            resolved = true;
            resolve("Full Cone NAT");
          } else if (candidate.includes("typ relay")) {
            this.natType = "Symmetric NAT";
            resolved = true;
            resolve("Symmetric NAT");
          }
        }
      };

      pc.createDataChannel("test");
      pc.createOffer()
        .then(offer => pc.setLocalDescription(offer))
        .catch(() => {
          if (!resolved) {
            this.natType = "Unknown";
            resolve("Unknown");
          }
        });

      setTimeout(() => {
        if (!resolved) {
          this.natType = "Unknown";
          resolve("Unknown");
          pc.close();
        }
      }, 3000);
    });
  }

  public async getPublicIp(): Promise<string> {
    if (this.publicIp) {
      return this.publicIp;
    }

    const response = await fetch("https://api.ipify.org?format=json");
    const data = await response.json();
    this.publicIp = data.ip;
    return this.publicIp;
  }

  public async getLocalIp(): Promise<string> {
    return new Promise((resolve) => {
      const pc = new RTCPeerConnection({ iceServers: [] });
      
      pc.createDataChannel("");
      pc.createOffer()
        .then(offer => pc.setLocalDescription(offer))
        .catch(() => {});

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          const match = event.candidate.candidate.match(/([0-9]{1,3}\.){3}[0-9]{1,3}/);
          if (match) {
            this.localIp = match[0];
            resolve(this.localIp);
            pc.close();
          }
        }
      };

      setTimeout(() => {
        if (!this.localIp) {
          this.localIp = "127.0.0.1";
          resolve(this.localIp);
          pc.close();
        }
      }, 1000);
    });
  }

  public canP2PConnect(natType: string): boolean {
    const restrictiveNATs = ["Symmetric NAT", "Port Restricted Cone NAT"];
    return !restrictiveNATs.includes(natType);
  }

  public async getHairpinningSupport(): Promise<boolean> {
    const pc1 = new RTCPeerConnection({ iceServers: [] });
    const pc2 = new RTCPeerConnection({ iceServers: [] });
    
    return new Promise((resolve) => {
      let signalingCompleted = false;
      
      pc1.onicecandidate = (event) => {
        if (event.candidate && !signalingCompleted) {
          pc2.addIceCandidate(event.candidate);
        }
      };
      
      pc2.onicecandidate = (event) => {
        if (event.candidate && !signalingCompleted) {
          pc1.addIceCandidate(event.candidate);
        }
      };
      
      pc1.oniceconnectionstatechange = () => {
        if (pc1.iceConnectionState === "connected" && !signalingCompleted) {
          signalingCompleted = true;
          resolve(true);
          pc1.close();
          pc2.close();
        }
      };
      
      pc2.oniceconnectionstatechange = () => {
        if (pc2.iceConnectionState === "connected" && !signalingCompleted) {
          signalingCompleted = true;
          resolve(true);
          pc1.close();
          pc2.close();
        }
      };
      
      pc1.createDataChannel("test");
      pc1.createOffer()
        .then(offer => pc1.setLocalDescription(offer))
        .then(() => pc2.setRemoteDescription(pc1.localDescription!))
        .then(() => pc2.createAnswer())
        .then(answer => pc2.setLocalDescription(answer))
        .then(() => pc1.setRemoteDescription(pc2.localDescription!))
        .catch(() => resolve(false));
        
      setTimeout(() => {
        if (!signalingCompleted) {
          resolve(false);
          pc1.close();
          pc2.close();
        }
      }, 5000);
    });
  }
}