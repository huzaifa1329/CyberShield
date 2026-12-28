
import app from "../src/app.js";
import mongoose from "mongoose";
import { connectDatabase } from "../src/config/database.js";

let dbPromise;

export default async function handler(req, res) {
  try {
    if (mongoose.connection.readyState !== 1) {
      if (!dbPromise) {
        dbPromise = connectDatabase().catch((error) => {
          dbPromise = null;
          throw error;
        });
      }

      await dbPromise;
    }

    return app(req, res);
  } catch (error) {
    console.error("CyberShield API initialization failed:", error.message);

    return res.status(503).json({
      success: false,
      message: "API temporarily unavailable.",
    });
  }
}
