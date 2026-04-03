#!/usr/bin/env node
require('dotenv').config();
const mongoose = require('mongoose');
const Transcription = require('../models/transcription');
const User = require('../models/user');

const MONGO = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017/speechtotext';

async function main() {
  await mongoose.connect(MONGO, { useNewUrlParser: true, useUnifiedTopology: true });

  const args = process.argv.slice(2);
  const listOnly = args.includes('--list') || args.length === 0;
  const assignIndex = args.indexOf('--assign');

  if (listOnly) {
    const docs = await Transcription.find({ owner: { $exists: false } }).limit(200).lean();
    console.log(`Found ${docs.length} unowned transcriptions (showing up to 200):`);
    docs.forEach(d => console.log(`${d._id} - ${d.filename || '<no filename>'} - createdAt:${d.createdAt}`));
    await mongoose.disconnect();
    return;
  }

  if (assignIndex !== -1) {
    const userId = args[assignIndex + 1];
    if (!userId) {
      console.error('Provide a userId after --assign');
      process.exit(1);
    }

    const user = await User.findById(userId);
    if (!user) {
      console.error('User not found:', userId);
      process.exit(1);
    }

    const res = await Transcription.updateMany({ owner: { $exists: false } }, { $set: { owner: user._id } });
    // Mongoose returns different shapes depending on version
    const modified = res.modifiedCount ?? res.nModified ?? 0;
    console.log(`Assigned ${modified} transcriptions to user ${userId}`);
    await mongoose.disconnect();
    return;
  }

  console.log('Usage: node scripts/assign_owners.js --list');
  console.log('       node scripts/assign_owners.js --assign <userId>');
  await mongoose.disconnect();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
