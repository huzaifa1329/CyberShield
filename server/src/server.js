
import app from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase } from "./config/database.js";

let server;

const startServer = async () => {
  try {
    await connectDatabase();

    server = app.listen(env.PORT, () => {
      console.log("-----------------------------------");
      console.log("       CYBERSHIELD API");
      console.log("-----------------------------------");
      console.log(`Environment: ${env.NODE_ENV}`);
      console.log(`Server: http://localhost:${env.PORT}`);
      console.log(`Health: http://localhost:${env.PORT}/api/v1/health`);
      console.log("-----------------------------------");
    });
  } catch (error) {
    console.error("Failed to start CyberShield:", error.message);
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  console.log(`\n${signal} received. Shutting down...`);

  if (server) {
    server.close();
  }

  const mongoose = await import("mongoose");
  await mongoose.default.disconnect();

  process.exit(0);
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

startServer();
