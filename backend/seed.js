// Creates the admin account, the starter services and (optionally) demo professionals.
// Safe to run more than once: the Docker image runs it on every start.
import "dotenv/config";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import User from "./models/User.js";
import Service from "./models/Service.js";

const services = [
  { name: "AC General Service", category: "ac", minPrice: 500, maxPrice: 900 },
  { name: "Home Deep Cleaning", category: "cleaning", minPrice: 1500, maxPrice: 3000 },
  { name: "Wall Painting (per room)", category: "painting", minPrice: 2000, maxPrice: 4000 },
  { name: "Tap and Leak Repair", category: "plumbing", minPrice: 200, maxPrice: 500 },
  { name: "Fan and Switch Repair", category: "electrical", minPrice: 200, maxPrice: 500 },
  { name: "Washing Machine Repair", category: "appliance", minPrice: 400, maxPrice: 800 }
];
// Approved professionals so a fresh database can take bookings straight away (prd.md section 10).
const demoPros = [
  { name: "Ravi Kumar", email: "ravi.kumar@homeease.demo", phone: "9845012345", experienceYears: 6,
    pincodes: ["560001", "560002", "560034"], offers: [["AC General Service", 650], ["Washing Machine Repair", 600]] },
  { name: "Suresh Babu", email: "suresh.babu@homeease.demo", phone: "9886023456", experienceYears: 4,
    pincodes: ["560001", "560038"], offers: [["Tap and Leak Repair", 350], ["Fan and Switch Repair", 300], ["Home Deep Cleaning", 2200]] },
  { name: "Meena Iyer", email: "meena.iyer@homeease.demo", phone: "9731034567", experienceYears: 8,
    pincodes: ["560001", "560002"], offers: [["Wall Painting (per room)", 3000], ["Home Deep Cleaning", 2000]] }
];

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const demoPassword = process.env.DEMO_PASSWORD;
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password ||
    password === "replace_with_a_private_password" || Buffer.byteLength(password, "utf8") > 72) {
  throw new Error("Set ADMIN_EMAIL and a private ADMIN_PASSWORD (at most 72 UTF-8 bytes) before seeding");
}
if (demoPassword && (demoPassword.length < 8 || Buffer.byteLength(demoPassword, "utf8") > 72)) {
  throw new Error("DEMO_PASSWORD must be 8 characters to 72 UTF-8 bytes, or left empty to skip demo professionals");
}
try {
  await connectDB();
  await User.init();
  const existing = await User.findOne({ email });
  if (existing && existing.role !== "admin") throw new Error("ADMIN_EMAIL belongs to a non-admin account; choose another email");
  if (!existing) {
    await User.create({ name: "Admin", email, phone: "0000000000", password: await bcrypt.hash(password, 10), role: "admin" });
    console.log("Admin created");
  }
  // Fill the catalog only when it is empty, so a service an admin later renames is never recreated.
  if (await Service.countDocuments() === 0) {
    await Service.insertMany(services);
    console.log("Services seeded: " + services.length);
  }
  // Demo professionals only when DEMO_PASSWORD is set; existing accounts are never changed.
  if (demoPassword) {
    const ids = new Map((await Service.find()).map((s) => [s.name, s._id]));
    const hash = await bcrypt.hash(demoPassword, 10);
    for (const { offers, ...pro } of demoPros) {
      const result = await User.updateOne({ email: pro.email }, { $setOnInsert: { ...pro, password: hash,
        role: "professional", approvalStatus: "approved", workingDays: [0, 1, 2, 3, 4, 5, 6],
        services: offers.filter(([name]) => ids.has(name)).map(([name, price]) => ({ service: ids.get(name), price })) } },
      { upsert: true });
      if (result.upsertedCount) console.log("Demo professional created: " + pro.name);
    }
  }
} finally {
  await mongoose.disconnect();
}
