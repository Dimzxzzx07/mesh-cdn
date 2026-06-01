#!/usr/bin/env node

import { Command } from "commander";
import { initCommand } from "./commands/init";
import { startSignalingCommand } from "./commands/start-signaling";
import { bundleCommand } from "./commands/bundle";
import { version } from "../../package.json";

const program = new Command();

program
  .name("mesh-cdn")
  .description("P2P Serverless CDN via WebRTC Mesh Network")
  .version(version);

program
  .command("init")
  .description("Create mesh-cdn.json configuration file")
  .option("-f, --force", "Overwrite existing configuration")
  .action(initCommand);

program
  .command("start-signaling")
  .description("Start WebSocket signaling server")
  .option("-p, --port <port>", "Port to listen on", "8080")
  .option("-h, --host <host>", "Host to bind to", "0.0.0.0")
  .option("--ssl", "Enable SSL/TLS", false)
  .option("--ssl-key <path>", "SSL key file path")
  .option("--ssl-cert <path>", "SSL certificate file path")
  .action(startSignalingCommand);

program
  .command("bundle")
  .description("Bundle mesh client library")
  .option("-i, --input <path>", "Input file path", "./src/index.js")
  .option("-o, --output <path>", "Output file path", "./dist/mesh-worker.js")
  .option("--minify", "Minify output", true)
  .option("--sourcemap", "Generate source maps", true)
  .action(bundleCommand);

program.parse(process.argv);