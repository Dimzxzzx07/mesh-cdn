import { IntegrityVerifier } from "../crypto/integrity";

export class PoisoningDetector {
  private static instance: PoisoningDetector;
  private blacklist: Map<string, BlacklistEntry>;
  private reputation: Map<string, number>;
  private integrityVerifier: IntegrityVerifier;

  private constructor() {
    this.blacklist = new Map();
    this.reputation = new Map();
    this.integrityVerifier = new IntegrityVerifier();
  }

  public static getInstance(): PoisoningDetector {
    if (!PoisoningDetector.instance) {
      PoisoningDetector.instance = new PoisoningDetector();
    }
    return PoisoningDetector.instance;
  }

  public async detectPoisonedChunk(chunk: Uint8Array, expectedHash: string, peerId: string): Promise<boolean> {
    const isValid = await this.integrityVerifier.verifyChunk(chunk, expectedHash);
    
    if (!isValid) {
      this.reportMaliciousPeer(peerId, "invalid_hash");
      return true;
    }

    const maliciousPatterns = [
      /<script[\s\S]*?>[\s\S]*?<\/script>/gi,
      /javascript:/gi,
      /onload\s*=/gi,
      /onerror\s*=/gi,
      /eval\s*\(/gi,
      /document\.write\s*\(/gi,
      /\.innerHTML\s*=/gi,
      /\.outerHTML\s*=/gi,
      /__proto__/gi,
      /constructor/gi,
      /<iframe/gi,
      /<object/gi,
      /<embed/gi,
      /data:text\/html/gi,
      /vbscript:/gi,
      /expression\s*\(/gi,
      /url\s*\(/gi
    ];

    const chunkText = new TextDecoder().decode(chunk);
    
    for (const pattern of maliciousPatterns) {
      if (pattern.test(chunkText)) {
        this.reportMaliciousPeer(peerId, "malicious_content");
        return true;
      }
    }

    this.updateReputation(peerId, 1);
    return false;
  }

  public async detectSizeAnomaly(chunkSize: number, expectedSize: number, peerId: string): Promise<boolean> {
    const deviation = Math.abs(chunkSize - expectedSize) / expectedSize;
    
    if (deviation > 0.1) {
      this.reportMaliciousPeer(peerId, `size_anomaly:${deviation}`);
      return true;
    }
    
    return false;
  }

  public async detectTimingAttack(peerId: string, transferTimeMs: number, expectedTimeMs: number): Promise<boolean> {
    const ratio = transferTimeMs / expectedTimeMs;
    
    if (ratio > 10) {
      this.reportMaliciousPeer(peerId, `timing_anomaly:${ratio}`);
      return true;
    }
    
    return false;
  }

  public reportMaliciousPeer(peerId: string, reason: string): void {
    const entry = this.blacklist.get(peerId);
    const now = Date.now();
    
    if (entry) {
      entry.reasons.push(reason);
      entry.timestamp = now;
      entry.count++;
    } else {
      this.blacklist.set(peerId, {
        peerId,
        reasons: [reason],
        timestamp: now,
        count: 1
      });
    }
    
    this.updateReputation(peerId, -10);
    
    if (this.getBlacklistCount(peerId) >= 3) {
      this.permanentBan(peerId);
    }
  }

  public isBlacklisted(peerId: string): boolean {
    const entry = this.blacklist.get(peerId);
    if (!entry) return false;
    
    if (Date.now() - entry.timestamp > 3600000 && entry.count < 3) {
      this.blacklist.delete(peerId);
      return false;
    }
    
    return true;
  }

  public getBlacklistCount(peerId: string): number {
    const entry = this.blacklist.get(peerId);
    return entry ? entry.count : 0;
  }

  private updateReputation(peerId: string, delta: number): void {
    const current = this.reputation.get(peerId) || 0;
    const newRep = Math.max(-100, Math.min(100, current + delta));
    this.reputation.set(peerId, newRep);
  }

  public getReputation(peerId: string): number {
    return this.reputation.get(peerId) || 0;
  }

  public isTrusted(peerId: string): boolean {
    const rep = this.getReputation(peerId);
    return rep > 50 && !this.isBlacklisted(peerId);
  }

  private permanentBan(peerId: string): void {
    this.reputation.set(peerId, -100);
    console.warn(`Peer ${peerId} has been permanently banned for poisoning attacks`);
  }

  public getBlacklist(): BlacklistEntry[] {
    return Array.from(this.blacklist.values());
  }

  public clearBlacklist(): void {
    this.blacklist.clear();
  }

  public async validateManifestIntegrity(manifest: any, signature: string, publicKey: string): Promise<boolean> {
    try {
      const encoder = new TextEncoder();
      const manifestData = encoder.encode(JSON.stringify(manifest));
      const signatureBuffer = Uint8Array.from(atob(signature), c => c.charCodeAt(0));
      const keyBuffer = Uint8Array.from(atob(publicKey), c => c.charCodeAt(0));
      
      const cryptoKey = await crypto.subtle.importKey(
        "spki",
        keyBuffer,
        { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
        false,
        ["verify"]
      );
      
      return await crypto.subtle.verify(
        "RSASSA-PKCS1-v1_5",
        cryptoKey,
        signatureBuffer,
        manifestData
      );
    } catch {
      return false;
    }
  }
}

interface BlacklistEntry {
  peerId: string;
  reasons: string[];
  timestamp: number;
  count: number;
}