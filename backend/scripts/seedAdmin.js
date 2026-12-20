const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const { ROLES } = require('../utils/constants');

async function seedAdmin() {
  const name = process.env.ADMIN_NAME;
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error(
      'Set ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD in backend/.env before running seed:admin'
    );
  }

  await connectDB();

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    console.log(`Admin account already exists for ${email} (role: ${existing.role})`);
    return;
  }

  const admin = await User.create({
    name,
    email,
    password,
    role: ROLES.ADMIN,
    jobTitle: 'System Administrator',
  });

  console.log(`Created initial Admin account: ${admin.email}`);
}

seedAdmin()
  .catch((error) => {
    console.error('Seed admin failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB();
  });
