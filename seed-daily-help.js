require('dotenv').config();
const mongoose = require('mongoose');
const Service = require('./src/models/Service');
const ServiceCategory = require('./src/models/ServiceCategory');

const run = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  const homeCat = await ServiceCategory.findOne({ name: 'Home Cleaning' });
  if (!homeCat) {
    console.error('Category not found');
    process.exit(1);
  }

  // Check if it already exists
  let dailyHelp = await Service.findOne({ serviceType: 'daily_help' });
  if (!dailyHelp) {
    dailyHelp = await Service.create({
      category: homeCat._id,
      name: 'Daily Home Help',
      nameAr: 'مساعدة منزلية يومية',
      serviceType: 'daily_help',
      basePrice: 1500,
      priceUnit: 'flat',
      isFeatured: true,
      description: 'Daily home assistance for household chores, regular visits at a fixed time each month.',
      descriptionAr: 'خدمة مساعدة منزلية يومية للأعمال والمهام المنزلية، زيارات منتظمة بوقت ثابت شهرياً.',
      cleaningTypes: [
        { key: 'daily_visit', label: 'Daily Visit (Fixed Time)', labelAr: 'زيارة يومية (وقت ثابت)', price: 1500, unit: 'flat' }
      ],
      subscriptionTypes: [
        { key: 'monthly', label: 'Monthly', labelAr: 'شهري', visitsPerMonth: 30, discountPercent: 0 }
      ]
    });
    console.log('Daily Home Help seeded successfully');
  } else {
    console.log('Daily Home Help already exists');
  }
  process.exit(0);
};

run().catch(console.error);
