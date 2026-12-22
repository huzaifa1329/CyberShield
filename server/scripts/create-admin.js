
import argon2 from "argon2";
import mongoose from "mongoose";

import { connectDatabase } from "../src/config/database.js";
import User from "../src/models/User.js";

const createAdmin = async () => {
  const fullName = process.env.ADMIN_NAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!fullName || fullName.length < 2 || fullName.length > 80) {
    throw new Error("ADMIN_NAME must be between 2 and 80 characters.");
  }

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("A valid ADMIN_EMAIL is required.");
  }

  if (!password || password.length < 12) {
    throw new Error("Admin password must be at least 12 characters.");
  }

  await connectDatabase();

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    if (existingUser.role === "admin") {
      console.log("An admin account with this email already exists.");
      return;
    }

    throw new Error(
      "This email already belongs to a normal user. Choose a different admin email."
    );
  }

  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
  });

  const admin = await User.create({
    fullName,
    email,
    passwordHash,
    role: "admin",
    isActive: true,
  });

  console.log("Administrator created successfully.");
  console.log(`Admin email: ${admin.email}`);
  console.log(`Admin ID: ${admin._id}`);
};

try {
  await createAdmin();
} catch (error) {
  console.error("Admin creation failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect().catch(() => {});
}
