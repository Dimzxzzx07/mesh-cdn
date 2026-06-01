import { SignalingServer } from "../../signaling-server";

export async function startSignalingCommand(options: {
  port: string;
  host: string;
  ssl: boolean;
  sslKey?: string;
  sslCert?: string;
}): Promise<void> {
  const port = parseInt(options.port, 10);
  
  const server = new SignalingServer({
    port: port,
    host: options.host,
    ssl: options.ssl,
    sslKey: options.sslKey,
    sslCert: options.sslCert,
    maxConnections: 10000,
    heartbeatInterval: 30000,
    rateLimit: { windowMs: 60000, maxRequests: 100 },
    messageLimit: { perSecond: 50, perMinute: 500 }
  });
  
  try {
    await server.start();
    console.log("Signaling server started on " + options.host + ":" + port);
  } catch (error) {
    console.error("Failed to start signaling server:", error);
    process.exit(1);
  }
}
