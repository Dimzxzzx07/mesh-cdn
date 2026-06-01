import { z } from "zod";

export class ValidationMiddleware {
  private static instance: ValidationMiddleware;

  private constructor() {}

  public static getInstance(): ValidationMiddleware {
    if (!ValidationMiddleware.instance) {
      ValidationMiddleware.instance = new ValidationMiddleware();
    }
    return ValidationMiddleware.instance;
  }

  public readonly registerSchema = z.object({
    type: z.literal("register"),
    peerId: z.string().min(1).max(64),
    roomId: z.string().min(1).max(64).default("default"),
    capabilities: z.object({
      maxPeers: z.number().min(1).max(50),
      chunkSize: z.number().min(1024).max(65536),
      supportedFormats: z.array(z.string()),
      encryption: z.boolean(),
      compression: z.boolean()
    }).optional()
  });

  public readonly signalSchema = z.object({
    type: z.literal("signal"),
    targetPeerId: z.string().min(1).max(64),
    signalData: z.any()
  });

  public readonly announceFileSchema = z.object({
    type: z.literal("announce_file"),
    fileId: z.string().min(1).max(128),
    totalChunks: z.number().min(1).max(65536),
    fileHash: z.string().length(64),
    timestamp: z.number().positive()
  });

  public readonly announceChunksSchema = z.object({
    type: z.literal("announce_chunks"),
    fileId: z.string().min(1).max(128),
    chunkIds: z.array(z.number().min(0).max(65535))
  });

  public readonly pingSchema = z.object({
    type: z.literal("ping"),
    timestamp: z.number().positive()
  });

  public validateMessage(message: any): ValidationResult {
    if (!message || typeof message !== "object") {
      return { valid: false, error: "Invalid message format" };
    }

    try {
      switch (message.type) {
        case "register":
          this.registerSchema.parse(message);
          break;
        case "signal":
          this.signalSchema.parse(message);
          break;
        case "announce_file":
          this.announceFileSchema.parse(message);
          break;
        case "announce_chunks":
          this.announceChunksSchema.parse(message);
          break;
        case "ping":
          this.pingSchema.parse(message);
          break;
        default:
          return { valid: false, error: `Unknown message type: ${message.type}` };
      }
      return { valid: true };
    } catch (error) {
      if (error instanceof z.ZodError) {
        return { valid: false, error: error.errors.map(e => e.message).join(", ") };
      }
      return { valid: false, error: String(error) };
    }
  }

  public validatePeerId(peerId: string): boolean {
    const pattern = /^[a-zA-Z0-9\-_]{1,64}$/;
    return pattern.test(peerId);
  }

  public validateRoomId(roomId: string): boolean {
    const pattern = /^[a-zA-Z0-9\-_]{1,64}$/;
    return pattern.test(roomId);
  }

  public validateFileId(fileId: string): boolean {
    const pattern = /^[a-zA-Z0-9\-_]{1,128}$/;
    return pattern.test(fileId);
  }

  public sanitizeMessage(message: any): any {
    const sanitized = { ...message };
    
    if (sanitized.peerId) {
      sanitized.peerId = this.sanitizeString(sanitized.peerId);
    }
    
    if (sanitized.roomId) {
      sanitized.roomId = this.sanitizeString(sanitized.roomId);
    }
    
    if (sanitized.fileId) {
      sanitized.fileId = this.sanitizeString(sanitized.fileId);
    }
    
    if (sanitized.signalData && typeof sanitized.signalData === "object") {
      sanitized.signalData = this.sanitizeObject(sanitized.signalData);
    }
    
    return sanitized;
  }

  private sanitizeString(str: string): string {
    return str.replace(/[<>"'&]/g, (match) => {
      const escape: Record<string, string> = {
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#x27;",
        "&": "&amp;"
      };
      return escape[match];
    });
  }

  private sanitizeObject(obj: any): any {
    if (typeof obj === "string") {
      return this.sanitizeString(obj);
    }
    
    if (Array.isArray(obj)) {
      return obj.map(item => this.sanitizeObject(item));
    }
    
    if (obj && typeof obj === "object") {
      const result: any = {};
      for (const key of Object.keys(obj)) {
        result[key] = this.sanitizeObject(obj[key]);
      }
      return result;
    }
    
    return obj;
  }
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}