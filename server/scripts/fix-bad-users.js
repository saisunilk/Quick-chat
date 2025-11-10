import dotenv from 'dotenv';
dotenv.config();

import { connectDB } from '../lib/db.js';
import User from '../models/User.js';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

async function run() {
  await connectDB();

  // Find users with missing/empty/too-short passwords
  const badUsers = await User.find({
    $or: [
      { password: { $exists: false } },
      { password: '' },
      { password: ' ' },
      { $where: 'this.password && this.password.length < 20' }
    ]
  }).lean();

  if (!badUsers.length) {
    console.log('No malformed user records found.');
    process.exit(0);
  }

  console.log(`Found ${badUsers.length} malformed users. Preparing fixes:`);

  for (const u of badUsers) {
    const tempPass = crypto.randomBytes(6).toString('hex'); // 12 chars
    const hashed = await bcrypt.hash(tempPass, 10);

    await User.updateOne({ _id: u._id }, { $set: { password: hashed, needsPasswordReset: true } });
    console.log(`- ${u.email} => temp password: ${tempPass} (user flagged needsPasswordReset=true)`);
  }

  console.log('Done. PLEASE notify the affected users to reset their passwords.');
  process.exit(0);
}

run().catch((e) => {
  console.error('Script error:', e);
  process.exit(1);
});