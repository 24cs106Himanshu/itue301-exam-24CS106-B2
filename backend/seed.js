require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const SEED_DOCTORS = [
  {
    name: 'Dr. Aarav Mehta',
    specialization: 'Cardiology',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Priya Nair',
    specialization: 'Dermatology',
    consultationFee: 400,
    isAvailable: true,
  },
  {
    name: 'Dr. Rohan Kulkarni',
    specialization: 'Orthopedics',
    consultationFee: 600,
    isAvailable: true,
  },
  {
    name: 'Dr. Sneha Joshi',
    specialization: 'Pediatrics',
    consultationFee: 450,
    isAvailable: false,
  },
];

async function seed() {
  try {
    await connectDB();

    for (const doc of SEED_DOCTORS) {
      await Doctor.findOneAndUpdate(
        { name: doc.name, specialization: doc.specialization },
        { $setOnInsert: doc },
        { upsert: true, returnDocument: 'after' }
      );
    }
    console.log(`Seeded doctors verified (${SEED_DOCTORS.length} doctors in catalog).`);

    const doctorPassword = await bcrypt.hash('Doctor@123', 10);
    await User.findOneAndUpdate(
      { email: 'doctor@medislot.com' },
      {
        $setOnInsert: {
          name: 'Dr. Aarav Mehta',
          email: 'doctor@medislot.com',
          password: doctorPassword,
          phone: '9876543210',
          role: 'doctor',
        },
      },
      { upsert: true, new: true }
    );

    const patientPassword = await bcrypt.hash('Patient@123', 10);
    await User.findOneAndUpdate(
      { email: 'patient@medislot.com' },
      {
        $setOnInsert: {
          name: 'Himanshu Patel',
          email: 'patient@medislot.com',
          password: patientPassword,
          phone: '9876543211',
          role: 'patient',
        },
      },
      { upsert: true, new: true }
    );

    console.log('Seeded accounts ready:');
    console.log('  Doctor  -> doctor@medislot.com / Doctor@123 (role: doctor)');
    console.log('  Patient -> patient@medislot.com / Patient@123 (role: patient)');
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
