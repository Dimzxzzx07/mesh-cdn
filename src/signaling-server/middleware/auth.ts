import * as crypto from "crypto";

export class AuthMiddleware {
  private apiKeys: Map<string, ApiKeyInfo>;
  private tokens: Map<string, TokenInfo>;
  
  constructor() {
    this.apiKeys = new Map();
    this.tokens = new Map();
  }
  
  public generateApiKey(name: string, permissions: string[]): string {
    const apiKey = crypto.randomBytes(32).toString("hex");
    this.apiKeys.set(apiKey, {
      name: name,
      permissions: permissions,
      createdAt: Date.now(),
      lastUsed: 0
    });
    return apiKey;
  }
  
  public validateApiKey(apiKey: string): boolean {
    const keyInfo = this.apiKeys.get(apiKey);
    if (!keyInfo) {
      return false;
    }
    
    keyInfo.lastUsed = Date.now();
    return true;
  }
  
  public generateToken(peerId: string, expiresIn: number = 86400000): string {
    const token = crypto.randomBytes(64).toString("hex");
    this.tokens.set(token, {
      peerId: peerId,
      expiresAt: Date.now() + expiresIn,
      createdAt: Date.now()
    });
    return token;
  }
  
  public validateToken(token: string): string | null {
    const tokenInfo = this.tokens.get(token);
    if (!tokenInfo) {
      return null;
    }
    
    if (Date.now() > tokenInfo.expiresAt) {
      this.tokens.delete(token);
      return null;
    }
    
    return tokenInfo.peerId;
  }
  
  public revokeToken(token: string): void {
    this.tokens.delete(token);
  }
  
  public revokeApiKey(apiKey: string): void {
    this.apiKeys.delete(apiKey);
  }
  
  public hasPermission(apiKey: string, permission: string): boolean {
    const keyInfo = this.apiKeys.get(apiKey);
    if (!keyInfo) {
      return false;
    }
    
    return keyInfo.permissions.includes(permission) || keyInfo.permissions.includes("*");
  }
  
  public cleanupExpired(): void {
    const now = Date.now();
    
    for (const [token, info] of this.tokens.entries()) {
      if (now > info.expiresAt) {
        this.tokens.delete(token);
      }
    }
  }
}

interface ApiKeyInfo {
  name: string;
  permissions: string[];
  createdAt: number;
  lastUsed: number;
}

interface TokenInfo {
  peerId: string;
  expiresAt: number;
  createdAt: number;
}