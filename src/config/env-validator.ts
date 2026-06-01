export class EnvValidator {
  private static instance: EnvValidator;
  private errors: string[];
  private warnings: string[];

  private constructor() {
    this.errors = [];
    this.warnings = [];
  }

  public static getInstance(): EnvValidator {
    if (!EnvValidator.instance) {
      EnvValidator.instance = new EnvValidator();
    }
    return EnvValidator.instance;
  }

  public validateNodeEnv(): boolean {
    const nodeEnv = process.env.NODE_ENV;
    
    if (!nodeEnv) {
      this.warnings.push("NODE_ENV not set, defaulting to 'development'");
      return true;
    }
    
    if (!["development", "production", "test"].includes(nodeEnv)) {
      this.errors.push(`Invalid NODE_ENV: ${nodeEnv}. Must be development, production, or test`);
      return false;
    }
    
    return true;
  }

  public validateSignalingUrl(): boolean {
    const url = process.env.SIGNALING_URL || DEFAULT_CONFIG.signalingUrl;
    
    try {
      new URL(url);
      return true;
    } catch {
      this.errors.push(`Invalid SIGNALING_URL: ${url}`);
      return false;
    }
  }

  public validatePort(): boolean {
    const port = parseInt(process.env.PORT || "8080", 10);
    
    if (isNaN(port) || port < 1 || port > 65535) {
      this.errors.push(`Invalid PORT: ${process.env.PORT}. Must be between 1 and 65535`);
      return false;
    }
    
    return true;
  }

  public validateMaxPeers(): boolean {
    const maxPeers = parseInt(process.env.MAX_PEERS || "10", 10);
    
    if (isNaN(maxPeers) || maxPeers < 1 || maxPeers > 50) {
      this.errors.push(`Invalid MAX_PEERS: ${process.env.MAX_PEERS}. Must be between 1 and 50`);
      return false;
    }
    
    return true;
  }

  public validateChunkSize(): boolean {
    const chunkSize = parseInt(process.env.CHUNK_SIZE || "16384", 10);
    
    if (isNaN(chunkSize) || chunkSize < 1024 || chunkSize > 65536) {
      this.errors.push(`Invalid CHUNK_SIZE: ${process.env.CHUNK_SIZE}. Must be between 1024 and 65536`);
      return false;
    }
    
    return true;
  }

  public validateCacheSize(): boolean {
    const cacheSize = parseInt(process.env.CACHE_SIZE || "524288000", 10);
    
    if (isNaN(cacheSize) || cacheSize < 1048576 || cacheSize > 1073741824) {
      this.errors.push(`Invalid CACHE_SIZE: ${process.env.CACHE_SIZE}. Must be between 1MB and 1GB`);
      return false;
    }
    
    return true;
  }

  public validateTurnServers(): boolean {
    const turnServers = process.env.TURN_SERVERS;
    
    if (turnServers) {
      try {
        const servers = JSON.parse(turnServers);
        if (!Array.isArray(servers)) {
          throw new Error();
        }
      } catch {
        this.errors.push("Invalid TURN_SERVERS: Must be valid JSON array");
        return false;
      }
    }
    
    return true;
  }

  public validateAll(): ValidationReport {
    this.errors = [];
    this.warnings = [];
    
    this.validateNodeEnv();
    this.validateSignalingUrl();
    this.validatePort();
    this.validateMaxPeers();
    this.validateChunkSize();
    this.validateCacheSize();
    this.validateTurnServers();
    
    return {
      valid: this.errors.length === 0,
      errors: this.errors,
      warnings: this.warnings
    };
  }

  public getRequiredEnvVars(): string[] {
    return [
      "NODE_ENV",
      "SIGNALING_URL",
      "PORT"
    ];
  }

  public getOptionalEnvVars(): string[] {
    return [
      "MAX_PEERS",
      "CHUNK_SIZE",
      "CACHE_SIZE",
      "CACHE_EXPIRY",
      "RETRY_ATTEMPTS",
      "TIMEOUT_MS",
      "BANDWIDTH_LIMIT",
      "TURN_SERVERS",
      "STUN_SERVERS",
      "LOG_LEVEL",
      "ENABLE_METRICS",
      "DEBUG_MODE"
    ];
  }

  public sanitizeEnv(env: Record<string, string>): Record<string, string> {
    const sanitized: Record<string, string> = {};
    
    for (const [key, value] of Object.entries(env)) {
      if (key.includes("KEY") || key.includes("SECRET") || key.includes("PASSWORD")) {
        sanitized[key] = "***REDACTED***";
      } else if (key.includes("URL") && value) {
        try {
          const url = new URL(value);
          if (url.password) {
            url.password = "***";
          }
          sanitized[key] = url.toString();
        } catch {
          sanitized[key] = value;
        }
      } else {
        sanitized[key] = value;
      }
    }
    
    return sanitized;
  }
}

export interface ValidationReport {
  valid: boolean;
  errors: string[];
  warnings: string[];
}