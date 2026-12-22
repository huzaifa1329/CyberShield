
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { getDatabaseStatus } from "../config/database.js";

export const getHealth = (req, res) => {
  res.status(200).json({
    success: true,
    message: "CyberShield API is running.",
    data: {
      application: "CyberShield",
      environment: env.NODE_ENV,
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
};

export const getReadiness = (req, res) => {
  const database = getDatabaseStatus();

  const ready =
    database.connected &&
    mongoose.connection.readyState === 1;

  res.status(ready ? 200 : 503).json({
    success: ready,
    message: ready
      ? "CyberShield is ready."
      : "Database connection is not ready.",
    data: {
      application: "CyberShield",
      database,
      timestamp: new Date().toISOString(),
    },
  });
};
