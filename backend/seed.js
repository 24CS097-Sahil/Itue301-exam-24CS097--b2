require('dotenv').config();
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Hub = require('./models/Hub');
const Customer = require('./models/Customer');

const SEED_HUBS = [
  { name: 'Anand Central Hub', city: 'Anand', pincode: '388001', isOperational: true },
  { name: 'Ahmedabad West Hub', city: 'Ahmedabad', pincode: '380015', isOperational: true },
  { name: 'Surat Ring Hub', city: 'Surat', pincode: '395002', isOperational: true },
  { name: 'Vadodara North Hub', city: 'Vadodara', pincode: '390002', isOperational: false },
];

async function seed() {
  await connectDB();

  for (const hubData of SEED_HUBS) {
    await Hub.findOneAndUpdate(
      { name: hubData.name },
      { $setOnInsert: hubData },
      { upsert: true, returnDocument: 'after' }
    );
  }

  const customerExists = await Customer.findOne({ email: 'customer@swiftparcel.in' });
  if (!customerExists) {
    const hashedPassword = await bcrypt.hash('customer123', 10);
    await Customer.create({
      name: 'Sahil Customer',
      email: 'customer@swiftparcel.in',
      password: hashedPassword,
      phone: '9876543210',
      role: 'customer',
    });
  }

  const agentExists = await Customer.findOne({ email: 'agent@swiftparcel.in' });
  if (!agentExists) {
    const hashedPassword = await bcrypt.hash('agent123', 10);
    await Customer.create({
      name: 'Delivery Agent',
      email: 'agent@swiftparcel.in',
      password: hashedPassword,
      phone: '9876500001',
      role: 'agent',
    });
  }

  console.log('Seed completed: Hubs, demo customer, and demo agent ready.');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
