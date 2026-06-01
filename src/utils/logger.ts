export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  NONE = 4
}

export class Logger {
  private static instance: Logger;
  private level: LogLevel;
  private context: string;
  private transports: LogTransport[];

  private constructor() {
    this.level = LogLevel.INFO;
    this.context = "MeshCDN";
    this.transports = [new ConsoleTransport()];
  }

  public static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  public setLevel(level: LogLevel): void {
    this.level = level;
  }

  public setContext(context: string): void {
    this.context = context;
  }

  public addTransport(transport: LogTransport): void {
    this.transports.push(transport);
  }

  public debug(message: string, ...args: any[]): void {
    this.log(LogLevel.DEBUG, message, args);
  }

  public info(message: string, ...args: any[]): void {
    this.log(LogLevel.INFO, message, args);
  }

  public warn(message: string, ...args: any[]): void {
    this.log(LogLevel.WARN, message, args);
  }

  public error(message: string, ...args: any[]): void {
    this.log(LogLevel.ERROR, message, args);
  }

  private log(level: LogLevel, message: string, args: any[]): void {
    if (level < this.level) return;

    const logEntry: LogEntry = {
      timestamp: Date.now(),
      level: LogLevel[level],
      context: this.context,
      message: this.formatMessage(message, args),
      data: args.length > 0 ? args : undefined
    };

    for (const transport of this.transports) {
      transport.log(logEntry);
    }
  }

  private formatMessage(message: string, args: any[]): string {
    if (args.length === 0) return message;
    
    let formatted = message;
    for (let i = 0; i < args.length; i++) {
      const arg = typeof args[i] === "object" 
        ? JSON.stringify(args[i]) 
        : String(args[i]);
      formatted = formatted.replace(new RegExp(`\\{${i}\\}`, "g"), arg);
    }
    return formatted;
  }

  public child(context: string): Logger {
    const childLogger = new Logger();
    childLogger.setLevel(this.level);
    childLogger.setContext(`${this.context}:${context}`);
    childLogger.transports = this.transports;
    return childLogger;
  }
}

export interface LogEntry {
  timestamp: number;
  level: string;
  context: string;
  message: string;
  data?: any[];
}

export interface LogTransport {
  log(entry: LogEntry): void;
}

export class ConsoleTransport implements LogTransport {
  public log(entry: LogEntry): void {
    const prefix = `[${new Date(entry.timestamp).toISOString()}] [${entry.level}] [${entry.context}]`;
    
    switch (entry.level) {
      case "DEBUG":
        console.debug(prefix, entry.message, entry.data || "");
        break;
      case "INFO":
        console.info(prefix, entry.message, entry.data || "");
        break;
      case "WARN":
        console.warn(prefix, entry.message, entry.data || "");
        break;
      case "ERROR":
        console.error(prefix, entry.message, entry.data || "");
        break;
    }
  }
}

export class FileTransport implements LogTransport {
  private logs: LogEntry[] = [];
  private maxSize: number;

  constructor(maxSize: number = 1000) {
    this.maxSize = maxSize;
  }

  public log(entry: LogEntry): void {
    this.logs.push(entry);
    if (this.logs.length > this.maxSize) {
      this.logs.shift();
    }
  }

  public getLogs(): LogEntry[] {
    return [...this.logs];
  }

  public export(): string {
    return JSON.stringify(this.logs, null, 2);
  }

  public clear(): void {
    this.logs = [];
  }
}

export const logger = Logger.getInstance();