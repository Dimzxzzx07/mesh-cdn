import winston from "winston";

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || "info",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json(),
    winston.format.colorize()
  ),
  transports: [
    new winston.transports.File({ filename: "error.log", level: "error" }),
    new winston.transports.File({ filename: "combined.log" }),
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ]
});

export class Logger {
  private context: string;
  
  constructor(context: string) {
    this.context = context;
  }
  
  public info(message: string, meta?: any): void {
    logger.info(`[${this.context}] ${message}`, meta);
  }
  
  public error(message: string, meta?: any): void {
    logger.error(`[${this.context}] ${message}`, meta);
  }
  
  public warn(message: string, meta?: any): void {
    logger.warn(`[${this.context}] ${message}`, meta);
  }
  
  public debug(message: string, meta?: any): void {
    logger.debug(`[${this.context}] ${message}`, meta);
  }
}