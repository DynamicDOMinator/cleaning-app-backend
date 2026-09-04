const mongoose = require('mongoose');
require('dotenv').config();
const Setting = require('./src/models/Setting');
async function fix() {
  await mongoose.connect(process.env.MONGODB_URI);
  await Setting.findOneAndUpdate({ key: 'instapay_number' }, { value: '01011112222', isPublic: true }, { upsert: true });
  console.log('Fixed');
  process.exit(0);
}
fix();
