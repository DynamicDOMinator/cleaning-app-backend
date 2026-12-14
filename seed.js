require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const logger = require('./src/utils/logger');

const User = require('./src/models/User');
const ServiceCategory = require('./src/models/ServiceCategory');
const Service = require('./src/models/Service');
const Banner = require('./src/models/Banner');
const Setting = require('./src/models/Setting');
const { Wallet } = require('./src/models/Wallet');
const Employee = require('./src/models/Employee');
const Package = require('./src/models/Package');
const Review = require('./src/models/Review');
const {
  DEFAULT_TERMS_AND_CONDITIONS,
  DEFAULT_PRIVACY_POLICY,
  DEFAULT_GOV_CONTRACT_SERVICE_FIELDS,
  DEFAULT_COMPOUND_CONTRACT_SERVICE_FIELDS,
} = require('./src/data/defaultSeeds');

const seed = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  logger.info('Connected to MongoDB. Seeding...');

  // Clear existing data
  await Promise.all([
    User.deleteMany({}),
    ServiceCategory.deleteMany({}),
    Service.deleteMany({}),
    Banner.deleteMany({}),
    Setting.deleteMany({}),
    Wallet.deleteMany({}),
    Employee.deleteMany({}),
    Package.deleteMany({}),
    Review.deleteMany({}),
  ]);

  // ─── Users ───────────────────────────────────────────────────────────────
  const password = await bcrypt.hash('Admin@123', 12);

  const superAdmin = await User.create({
    name: 'Super Admin',
    nameAr: 'المدير العام',
    email: 'superadmin@unitedcleaning.com',
    phone: '+966500000001',
    password: 'Admin@123',
    role: 'super_admin',
    isEmailVerified: true,
    isPhoneVerified: true,
  });

  const admin = await User.create({
    name: 'Ahmed Admin',
    nameAr: 'أحمد المدير',
    email: 'admin@unitedcleaning.com',
    phone: '+966500000002',
    password: 'Admin@123',
    role: 'admin',
    isEmailVerified: true,
    isPhoneVerified: true,
  });

  const empUser = await User.create({
    name: 'Mohammed Employee',
    nameAr: 'محمد العامل',
    email: 'employee@unitedcleaning.com',
    phone: '+966500000003',
    password: 'Admin@123',
    role: 'employee',
    isEmailVerified: true,
    isPhoneVerified: true,
  });

  const customer = await User.create({
    name: 'Fatima Customer',
    nameAr: 'فاطمة العميلة',
    email: 'customer@unitedcleaning.com',
    phone: '+966500000004',
    password: 'Admin@123',
    role: 'customer',
    isEmailVerified: true,
    isPhoneVerified: true,
  });

  // Create wallets
  await Wallet.insertMany([
    { user: customer._id, balance: 500 },
    { user: empUser._id, balance: 0 },
  ]);

  // Create employee profile
  await Employee.create({
    user: empUser._id,
    specializations: ['home_cleaning', 'furniture_cleaning', 'carpet_cleaning'],
    baseSalary: 3000,
    contractType: 'full_time',
    department: 'Cleaning Operations',
    joinDate: new Date(),
  });

  // ─── Service Categories ───────────────────────────────────────────────────
  const categories = await ServiceCategory.insertMany([
    { name: 'Home Cleaning', nameAr: 'تنظيف المنازل', icon: 'home-outline', color: '#1677FF', sortOrder: 1 },
    { name: 'Furniture Cleaning', nameAr: 'تنظيف الأثاث', icon: 'bed-outline', color: '#F9C74F', sortOrder: 2 },
    { name: 'Carpet Cleaning', nameAr: 'تنظيف السجاد', icon: 'layers-outline', color: '#2DC653', sortOrder: 3 },
    { name: 'Curtain Cleaning', nameAr: 'تنظيف الستائر', icon: 'copy-outline', color: '#FF6B6B', sortOrder: 4 },
    { name: 'Car Cleaning', nameAr: 'تنظيف السيارات', icon: 'car-sport-outline', color: '#4ECDC4', sortOrder: 5 },
    { name: 'Laundry & Ironing', nameAr: 'غسيل وكي الملابس', icon: 'shirt-outline', color: '#15803D', sortOrder: 6 },
  ]);

  const [homeCat, furnitureCat, carpetCat, curtainCat, carCat, laundryCat] = categories;

  // ─── Services ─────────────────────────────────────────────────────────────
  const servicesData = [
    {
      category: homeCat._id,
      name: 'Daily Home Help',
      nameAr: 'مساعدة منزلية يومية',
      serviceType: 'daily_help',
      icon: 'people-outline',
      color: '#C62828',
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
    },
    {
      category: homeCat._id,
      name: 'Home Cleaning',
      nameAr: 'تنظيف المنازل',
      serviceType: 'home_cleaning',
      icon: 'home-outline',
      color: '#15803D',
      descriptionAr: 'تنظيفة كل يوم! تنظيف غرف النوم، الليفينج، الحمامات، التراسات و البلكونات وأسطح المطبخ مع غسيل الاطباق لمدة 15 دقيقة. أدوات ومواد التنظيف عليك و باقي الشغل علينا!',
      description: 'Everyday cleaning! Bedrooms, living room, bathrooms, balconies and kitchen surfaces with dishwashing for 15 mins. Cleaning tools provided by customer, rest is on us!',
      basePrice: 150,
      priceUnit: 'flat',
      isFeatured: true,
      sameDayFeePercent: 15,
      sameDayCutoffHour: 13,
      urgentFee: 100,
      includedTasksAr: [
        "ترتيب غرف النوم ومسح الأتربة والغبار عن الأسطح والكمود والتسريحة",
        "كنس ومسح أرضيات غرف المعيشة والصالون وترتيب المفروشات والوسائد",
        "تنظيف وتعقيم أطقم الحمامات والمراحيض والأحواض وتلميع المرايا والزجاج",
        "تنظيف ومسح أسطح رخام المطبخ وغسيل الأواني والأطباق لمدة 15 دقيقة",
        "كنس ومسح البلكونات والتراسات الملحقة بالمنزل وإزالة الأتربة",
        "جمع وتفريغ سلات القمامة ووضع أكياس نظيفة جديدة",
      ],
      equipmentNoticeAr: "أدوات ومواد التنظيف (المكانس، المنظفات، الفوط، المماسح) يوفرها العميل، والعمالة مدربة ومحترفة من شركة المتحدة لإتمام باقي الشغل بأعلى مستوى وجودة!",
      cleaningTypes: [
        { key: 'standard_clean', label: 'Standard Cleaning', labelAr: 'تنظيف عادي / دوري', price: 0, unit: 'flat' },
        { key: 'deep_clean', label: 'Deep Cleaning', labelAr: 'تنظيف عميق وشامل', price: 150, unit: 'flat' },
        { key: 'post_renovation', label: 'Post-Construction Clean', labelAr: 'تنظيف بعد التشطيب', price: 250, unit: 'flat' },
      ],
      roomOptions: [
        { key: 'bedroom', label: 'Bedroom', labelAr: 'غرفة نوم', price: 80, unit: 'flat' },
        { key: 'living_room', label: 'Living Room / Salon', labelAr: 'صالون / مجلس', price: 100, unit: 'flat' },
        { key: 'kitchen', label: 'Kitchen', labelAr: 'مطبخ', price: 120, unit: 'flat' },
        { key: 'bathroom', label: 'Bathroom', labelAr: 'حمام', price: 70, unit: 'flat' },
        { key: 'hallway', label: 'Hallway / Dining', labelAr: 'صالة معيشة / سفرة', price: 80, unit: 'flat' },
        { key: 'balcony', label: 'Balcony', labelAr: 'شرفة / بلكونة', price: 50, unit: 'flat' },
      ],
      areaOptions: [
        { key: 'home_80_120', label: 'Home area 80 to 120 sqm', labelAr: 'مساحة منزل من 80 الى 120 متر', subtitle: '2 Bedroom Apartment', subtitleAr: 'شقة 2 غرفة نوم', price: 200, unit: 'flat' },
        { key: 'home_121_200', label: 'Home area 121 to 200 sqm', labelAr: 'مساحة منزل من 121 الى 200 متر', subtitle: '3 Bedroom Apartment', subtitleAr: 'شقة 3 غرفة نوم', price: 320, unit: 'flat' },
        { key: 'home_201_250', label: 'Home area 201 to 250 sqm', labelAr: 'مساحة منزل من 201 الى 250 متر', subtitle: '4 BR Apt or 2 BR Villa', subtitleAr: 'شقة 4 غرفة نوم أو فيلا 2 غرفة نوم', price: 450, unit: 'flat' },
        { key: 'home_251_300', label: 'Home area 251 to 300 sqm', labelAr: 'مساحة منزل من 251 الى 300 متر', subtitle: '5 BR Apt or 3 BR Villa', subtitleAr: 'شقة 5 غرفة نوم أو فيلا 3 غرفة نوم', price: 580, unit: 'flat' },
        { key: 'home_301_350', label: 'Home area 301 to 350 sqm', labelAr: 'مساحة منزل من 301 الى 350 متر', subtitle: '6 BR Apt or 4 BR Villa', subtitleAr: 'شقة 6 غرفة نوم أو فيلا 4 غرفة نوم', price: 700, unit: 'flat' },
      ],
      subscriptionTypes: [
        { key: 'weekly_4', label: '4 Visits / Month (Weekly)', labelAr: 'باقة شهرية (4 زيارات - أسبوعي)', visitsPerMonth: 4, discountPercent: 15 },
        { key: 'biweekly_2', label: '2 Visits / Month', labelAr: 'باقة نصف شهرية (زيارتين)', visitsPerMonth: 2, discountPercent: 10 },
      ]
    },
    {
      category: furnitureCat._id,
      name: 'Furniture Cleaning',
      nameAr: 'تنظيف الأثاث والعفش',
      serviceType: 'furniture_cleaning',
      icon: 'bed-outline',
      color: '#15803D',
      basePrice: 100,
      isFeatured: true,
      noticeAr: 'تنبيه: في حالة توجب زيارة أخرى بسبب صعوبة البقع، يمكن رفع التكلفة بنسبة 50%.',
      notice: 'Notice: If an additional visit is required due to tough stains, the cost may increase by 50%.',
      pricingOptions: [
        { key: 'living_room_set', label: 'Living Room Set', labelAr: 'طقم غرفة جلوس', price: 300 },
        { key: 'salon', label: 'Salon', labelAr: 'صالون', price: 250 },
        { key: 'l_sofa_2', label: 'L-Shape Sofa (2 pcs)', labelAr: 'كنبة L شكل (2 قطع)', price: 200 },
        { key: 'l_sofa_3', label: 'L-Shape Sofa (3 pcs)', labelAr: 'كنبة L شكل (3 قطع)', price: 280 },
        { key: 'l_sofa_4', label: 'L-Shape Sofa (4 pcs)', labelAr: 'كنبة L شكل (4 قطع)', price: 350 },
        { key: 'lazy_boy', label: 'Lazy Boy Set', labelAr: 'طقم كرسي استرخاء', price: 150 },
        { key: 'mattress_small', label: 'Small Mattress', labelAr: 'مرتبة صغيرة', price: 80 },
        { key: 'mattress_medium', label: 'Medium Mattress', labelAr: 'مرتبة متوسطة', price: 120 },
        { key: 'mattress_large', label: 'Large Mattress', labelAr: 'مرتبة كبيرة', price: 160 },
        { key: 'dining_chair_seat', label: 'Dining Chair (Seat only)', labelAr: 'كرسي طعام (مقعد فقط)', price: 30 },
        { key: 'dining_chair_seat_back', label: 'Dining Chair (Seat+Back)', labelAr: 'كرسي طعام (مقعد وظهر)', price: 45 },
      ],
    },
    {
      category: carpetCat._id,
      name: 'Carpet & Moquette Cleaning',
      nameAr: 'تنظيف السجاد والموكيت',
      serviceType: 'carpet_cleaning',
      icon: 'layers-outline',
      color: '#15803D',
      basePrice: 35,
      priceUnit: 'per_piece',
      isFeatured: true,
      description: 'Professional carpet, moquette, and suede cleaning with regular or deep steam wash, pickup and delivery included.',
      descriptionAr: 'خدمة غسيل وتنظيف السجاد والموكيت والشمواه (غسيل عادي أو تنظيف عميق) بأحدث الأجهزة والتعقيم مع الاستلام والتسليم.',
      cleaningTypes: [
        { key: 'regular_wash', label: 'Regular Wash', labelAr: 'غسيل عادي', price: 0, subtitleAr: 'غسيل وتنظيف قياسي للسجاد والموكيت' },
        { key: 'deep_clean', label: 'Deep Clean', labelAr: 'تنظيف عميق', price: 0, subtitleAr: 'تنظيف عميق وتعقيم للبقع والشوائب العميقة' },
      ],
      pricingOptions: [
        // غسيل عادي
        {
          key: 'carpet_reg_standard',
          label: 'Standard Carpet (1 Meter)',
          labelAr: 'سجاد عادي (متر واحد)',
          category: 'regular_wash',
          categoryAr: 'غسيل عادي',
          subtitleAr: 'تنظيف وغسيل قياسي لخامة السجاد العادي',
          price: 35,
          unit: 'per_piece'
        },
        {
          key: 'carpet_reg_moquette',
          label: 'Moquette (1 Meter)',
          labelAr: 'موكيت (متر واحد)',
          category: 'regular_wash',
          categoryAr: 'غسيل عادي',
          subtitleAr: 'تنظيف وغسيل لموكيت الغرف والصالات',
          price: 30,
          unit: 'per_piece'
        },
        {
          key: 'carpet_reg_suede',
          label: 'Suede / Chamois (1 Meter)',
          labelAr: 'شمواه (متر واحد)',
          category: 'regular_wash',
          categoryAr: 'غسيل عادي',
          subtitleAr: 'غسيل لطيف وعناية بخامة الشمواه الحساسة',
          price: 50,
          unit: 'per_piece'
        },
        // تنظيف عميق
        {
          key: 'carpet_deep_standard',
          label: 'Standard Carpet (1 Meter)',
          labelAr: 'سجاد عادي (متر واحد)',
          category: 'deep_clean',
          categoryAr: 'تنظيف عميق',
          subtitleAr: 'تنظيف عميق وإزالة أصعب البقع والتعقيم',
          price: 45,
          unit: 'per_piece'
        },
        {
          key: 'carpet_deep_moquette',
          label: 'Moquette (1 Meter)',
          labelAr: 'موكيت (متر واحد)',
          category: 'deep_clean',
          categoryAr: 'تنظيف عميق',
          subtitleAr: 'تنظيف عميق للموكيت بالبخار والمعدات المتقدمة',
          price: 40,
          unit: 'per_piece'
        },
        {
          key: 'carpet_deep_suede',
          label: 'Suede / Chamois (1 Meter)',
          labelAr: 'شمواه (متر واحد)',
          category: 'deep_clean',
          categoryAr: 'تنظيف عميق',
          subtitleAr: 'تنظيف عميق وحماية متخصصة لأقمشة وخامة الشمواه',
          price: 65,
          unit: 'per_piece'
        }
      ],
      extraCharges: [
        { key: 'heavy_stains', label: 'Heavy Stains', labelAr: 'بقع صعبة', price: 50 },
        { key: 'urgent', label: 'Urgent Service', labelAr: 'خدمة عاجلة', price: 100 },
      ],
    },
    {
      category: curtainCat._id,
      name: 'Curtain Cleaning',
      nameAr: 'تنظيف الستائر',
      serviceType: 'curtain_cleaning',
      icon: 'grid-outline',
      color: '#15803D',
      basePrice: 20,
      priceUnit: 'per_sqm',
      pricingOptions: [
        { key: 'wash_at_home', label: 'Wash at Home', labelAr: 'غسيل في المنزل', price: 20, unit: 'per_sqm' },
        { key: 'pickup', label: 'Pickup & Wash', labelAr: 'استلام وغسيل', price: 25, unit: 'per_sqm' },
        { key: 'wash_iron', label: 'Wash + Iron', labelAr: 'غسيل وكي', price: 35, unit: 'per_sqm' },
      ],
    },
    {
      category: carCat._id,
      name: 'Car Cleaning',
      nameAr: 'تنظيف السيارات',
      serviceType: 'car_cleaning',
      icon: 'car-sport-outline',
      color: '#15803D',
      basePrice: 80,
      isFeatured: true,
      cleaningTypes: [
        { key: 'exterior_polish', label: 'Exterior Polish', labelAr: 'تلميع خارجي', price: 80, unit: 'flat' },
        { key: 'soap_wash', label: 'Soap Wash', labelAr: 'غسيل بالصابون', price: 50, unit: 'flat' },
        { key: 'full_service', label: 'Full Interior+Exterior+Perfume', labelAr: 'خدمة كاملة داخلي وخارجي وعطر', price: 150, unit: 'flat' },
      ],
      vehicleTypes: [
        { key: 'sedan', label: 'Sedan', labelAr: 'سيدان', price: 0 },
        { key: 'suv', label: 'SUV', labelAr: 'دفع رباعي', price: 20 },
        { key: 'pickup', label: 'Pickup', labelAr: 'بيك أب', price: 25 },
        { key: 'van', label: 'Van', labelAr: 'فان', price: 30 },
        { key: 'luxury', label: 'Luxury', labelAr: 'فاخرة', price: 50 },
      ],
      subscriptionTypes: [
        { key: 'monthly', label: 'Monthly', labelAr: 'شهري', visitsPerMonth: 4, discountPercent: 15 },
        { key: 'weekly', label: 'Weekly', labelAr: 'أسبوعي', visitsPerMonth: 4, discountPercent: 10 },
        { key: 'one_time', label: 'One Time', labelAr: 'مرة واحدة', visitsPerMonth: 1, discountPercent: 0 },
      ],
    },
    {
      category: laundryCat._id,
      name: 'Laundry & Ironing',
      nameAr: 'غسيل وكي الملابس',
      serviceType: 'laundry',
      icon: 'shirt-outline',
      color: '#15803D',
      descriptionAr: 'خدمة عناية فائقة بالمنسوجات. بعد الفرز يتم تحديد عدد القطع وطبيعة الخدمة المطلوبة وبالتالي يتم إعادة القطع بعد الخدمة خلال يومين - بالشراكة مع لافيري',
      description: 'Superior fabric care service. After sorting, piece count and required service are confirmed, then returned within 2 days - in partnership with Lavery',
      basePrice: 0,
      priceUnit: 'per_piece',
      isFeatured: true,
      cleaningTypes: [
        {
          key: 'clothes_treatment',
          label: 'Clothes Treatment',
          labelAr: 'معالجة للملابس',
          subtitle: 'Pieces carefully treated to be reusable',
          subtitleAr: 'يتم معالجة القطع بعناية لتصبح صالحة للاستخدام مرة أخرى',
          description: 'Specialized deep treatment for stains and delicate fabrics',
          descriptionAr: 'يتم معالجة القطع بعناية لتصبح صالحة للاستخدام مرة أخرى',
          price: 0,
          unit: 'flat',
        },
        {
          key: 'ironing_only',
          label: 'Ironing Only',
          labelAr: 'كي الملابس',
          subtitle: 'Special steam ironing for clothes and textiles',
          subtitleAr: 'خدمة خاصة لكي الملابس والمنسوجات فقط بالطريقة الأنسب.',
          description: 'Special steam ironing for clothes and textiles in the best suitable manner',
          descriptionAr: 'خدمة خاصة لكي الملابس والمنسوجات فقط بالطريقة الأنسب.',
          price: 0,
          unit: 'flat',
        },
        {
          key: 'wash_and_iron',
          label: 'Wash & Iron',
          labelAr: 'تنظيف وكي الملابس',
          subtitle: 'Stain removal, washing, and steam ironing',
          subtitleAr: 'تغطي الخدمة: إزالة البقع وكي الملابس والمنسوجات',
          description: 'Complete service: stain removal, premium washing and steam ironing for garments and textiles',
          descriptionAr: 'تغطي الخدمة: إزالة البقع وكي الملابس والمنسوجات',
          price: 0,
          unit: 'flat',
        },
      ],
      pricingOptions: [
        // ─── قسم الأطفال (Kids) ───
        { key: 'kids_blouse', label: "Kid's Blouse", labelAr: 'بلوزة أطفال', category: 'kids', categoryAr: 'الأطفال', price: 26, unit: 'per_piece' },
        { key: 'kids_coat', label: "Kid's Coat", labelAr: 'بالطو أطفال', category: 'kids', categoryAr: 'الأطفال', price: 89, unit: 'per_piece' },
        { key: 'kids_dress', label: "Kid's Dress", labelAr: 'فستان أطفال', category: 'kids', categoryAr: 'الأطفال', price: 48, unit: 'per_piece' },
        { key: 'kids_embroidered_dress', label: "Kid's Embroidered Dress", labelAr: 'فستان أطفال مطرز', category: 'kids', categoryAr: 'الأطفال', price: 103, unit: 'per_piece' },
        { key: 'kids_evening_dress', label: "Kid's Evening Dress", labelAr: 'فستان سهرة للأطفال', category: 'kids', categoryAr: 'الأطفال', price: 130, unit: 'per_piece' },
        { key: 'kids_pants', label: "Kid's Pants", labelAr: 'بنطلون أطفال', category: 'kids', categoryAr: 'الأطفال', price: 28, unit: 'per_piece' },
        { key: 'kids_shirt', label: "Kid's Shirt", labelAr: 'قميص أطفال', category: 'kids', categoryAr: 'الأطفال', price: 24, unit: 'per_piece' },

        // ─── قسم معالجة للملابس (Treatment) ───
        { key: 'treatment_stain_removal', label: 'Tough Stain Removal Treatment', labelAr: 'إزالة البقع', subtitleAr: 'معالجة لضمان إزالة البقع الصعبة', category: 'treatment', categoryAr: 'معالجة للملابس', price: 65, unit: 'per_piece' },
        { key: 'treatment_special_items', label: 'Special Items Treatment', labelAr: 'قطع خاصة', subtitleAr: 'معالجة لقطع خاصة ولها طريقة محددة يحددها المتخصص', category: 'treatment', categoryAr: 'معالجة للملابس', price: 120, unit: 'per_piece' },

        // ─── قسم الجزء السفلي (Bottom Wear) ───
        { key: 'bottom_trousers', label: 'Classic Pants', labelAr: 'بنطلون كلاسيك / قماش', category: 'bottom_wear', categoryAr: 'الجزء السفلي', price: 35, unit: 'per_piece' },
        { key: 'bottom_jeans', label: 'Jeans Pants', labelAr: 'بنطلون جينز', category: 'bottom_wear', categoryAr: 'الجزء السفلي', price: 38, unit: 'per_piece' },
        { key: 'bottom_skirt', label: 'Skirt', labelAr: 'جيبة / تنورة', category: 'bottom_wear', categoryAr: 'الجزء السفلي', price: 42, unit: 'per_piece' },
        { key: 'bottom_shorts', label: 'Shorts', labelAr: 'شورت', category: 'bottom_wear', categoryAr: 'الجزء السفلي', price: 25, unit: 'per_piece' },

        // ─── قسم ملابس رسمية (Formal Wear) ───
        { key: 'formal_full_suit', label: 'Full 2-Piece Suit', labelAr: 'بدلة كاملة رجالي (قطعتين)', category: 'formal_wear', categoryAr: 'ملابس رسمية', price: 95, unit: 'per_piece' },
        { key: 'formal_blazer', label: 'Blazer / Suit Jacket', labelAr: 'جاكيت بدلة / بليزر', category: 'formal_wear', categoryAr: 'ملابس رسمية', price: 55, unit: 'per_piece' },
        { key: 'formal_shirt', label: 'Formal Shirt', labelAr: 'قميص رجالي كلاسيك', category: 'formal_wear', categoryAr: 'ملابس رسمية', price: 30, unit: 'per_piece' },
        { key: 'formal_evening_gown', label: 'Evening Gown / Dress', labelAr: 'فستان سواريه / سهرة', category: 'formal_wear', categoryAr: 'ملابس رسمية', price: 180, unit: 'per_piece' },
        { key: 'formal_abaya', label: 'Abaya', labelAr: 'عباية حريمي', category: 'formal_wear', categoryAr: 'ملابس رسمية', price: 50, unit: 'per_piece' },

        // ─── قسم أحذية (Shoes) ───
        { key: 'shoes_sneakers', label: 'Sneakers / Sports Shoes', labelAr: 'حذاء رياضي (سنيكرز)', category: 'shoes', categoryAr: 'أحذية', price: 75, unit: 'per_piece' },
        { key: 'shoes_leather', label: 'Classic Leather Shoes', labelAr: 'حذاء جلد كلاسيك', category: 'shoes', categoryAr: 'أحذية', price: 85, unit: 'per_piece' },
        { key: 'shoes_boots', label: 'Boots', labelAr: 'بوت / هاف بوت', category: 'shoes', categoryAr: 'أحذية', price: 110, unit: 'per_piece' },

        // ─── قسم شنط (Bags) ───
        { key: 'bags_handbag_small', label: 'Small Handbag', labelAr: 'شنطة يد صغيرة', category: 'bags', categoryAr: 'شنط', price: 80, unit: 'per_piece' },
        { key: 'bags_handbag_large', label: 'Large Handbag', labelAr: 'شنطة يد كبيرة / ظهر', category: 'bags', categoryAr: 'شنط', price: 120, unit: 'per_piece' },
        { key: 'bags_travel', label: 'Travel Luggage Bag', labelAr: 'شنطة سفر قماش / جلد', category: 'bags', categoryAr: 'شنط', price: 160, unit: 'per_piece' },

        // ─── قسم اكسسوارات (Accessories) ───
        { key: 'acc_scarf', label: 'Scarf / Shawl', labelAr: 'إيشارب / وشاح حرير أو صوف', category: 'accessories', categoryAr: 'اكسسوارات', price: 25, unit: 'per_piece' },
        { key: 'acc_tie', label: 'Necktie', labelAr: 'كرافتة', category: 'accessories', categoryAr: 'اكسسوارات', price: 20, unit: 'per_piece' },
        { key: 'acc_cap', label: 'Hat / Cap', labelAr: 'كاب / قبعة', category: 'accessories', categoryAr: 'اكسسوارات', price: 28, unit: 'per_piece' },

        // ─── قسم المنزل (Home Textiles) ───
        { key: 'home_bedsheet_single', label: 'Single Bedsheet', labelAr: 'ملاءة سرير مفرد', category: 'home_textiles', categoryAr: 'المنزل', price: 35, unit: 'per_piece' },
        { key: 'home_bedsheet_double', label: 'Double/King Bedsheet Set', labelAr: 'طقم ملاءة سرير كبير', category: 'home_textiles', categoryAr: 'المنزل', price: 60, unit: 'per_piece' },
        { key: 'home_blanket_small', label: 'Small Blanket', labelAr: 'بطانية أطفال / مفرد', category: 'home_textiles', categoryAr: 'المنزل', price: 75, unit: 'per_piece' },
        { key: 'home_blanket_large', label: 'Large Blanket / Comforter', labelAr: 'بطانية كبيرة / لحاف فيبر', category: 'home_textiles', categoryAr: 'المنزل', price: 125, unit: 'per_piece' },
        { key: 'home_pillowcase', label: 'Pillowcase', labelAr: 'كيس مخدة / خدادية', category: 'home_textiles', categoryAr: 'المنزل', price: 15, unit: 'per_piece' },
      ],
    },
    {
      category: homeCat._id,
      name: 'Government Contracts',
      nameAr: 'التعاقدات الحكومية',
      slug: 'government-contracts-service',
      serviceType: 'contract_form',
      icon: 'business-outline',
      basePrice: 0,
      priceUnit: 'flat',
      sortOrder: 12,
      descriptionAr: DEFAULT_GOV_CONTRACT_SERVICE_FIELDS.descriptionAr,
      description: 'Official cleaning and facility maintenance contracts for governmental entities.',
      includedTasksAr: DEFAULT_GOV_CONTRACT_SERVICE_FIELDS.includedTasksAr,
      pricingOptions: DEFAULT_GOV_CONTRACT_SERVICE_FIELDS.pricingOptions,
      isActive: true,
    },
    {
      category: homeCat._id,
      name: 'Compound Contracts',
      nameAr: 'تعاقدات كمبوندات',
      slug: 'compound-contracts-service',
      serviceType: 'contract_form',
      icon: 'business-outline',
      basePrice: 0,
      priceUnit: 'flat',
      sortOrder: 13,
      descriptionAr: DEFAULT_COMPOUND_CONTRACT_SERVICE_FIELDS.descriptionAr,
      description: 'Comprehensive cleaning and facility management contracts for residential compounds and resorts.',
      includedTasksAr: DEFAULT_COMPOUND_CONTRACT_SERVICE_FIELDS.includedTasksAr,
      pricingOptions: DEFAULT_COMPOUND_CONTRACT_SERVICE_FIELDS.pricingOptions,
      isActive: true,
    },
  ];
  for (const s of servicesData) {
    await Service.create(s);
  }

  // ─── Banners ──────────────────────────────────────────────────────────────
  const apiBase = process.env.API_URL || 'http://localhost:5001';
  await Banner.insertMany([
    {
      title: 'Professional Home Cleaning',
      titleAr: 'خدمات تنظيف منازل احترافية',
      subtitle: 'First order 20% off — professional certified staff',
      subtitleAr: 'خصم 20% على طلبك الأول — طاقم محترف ومعتمد',
      image: `${apiBase}/public/banners/banner1.jpg`,
      linkType: 'screen',
      linkValue: 'Services',
      buttonText: 'Order Now',
      buttonTextAr: 'احجز الآن',
      isActive: true,
      sortOrder: 1,
    },
    {
      title: 'Deep Cleaning Experience',
      titleAr: 'تنظيف عميق للمنازل والمفروشات',
      subtitle: 'Premium quality cleaning for your comfort and safety',
      subtitleAr: 'تجربة نظافة فاخرة تليق بكم — راحة وأمان لمنزلك',
      image: `${apiBase}/public/banners/banner2.jpg`,
      linkType: 'screen',
      linkValue: 'Services',
      buttonText: 'Explore',
      buttonTextAr: 'اكتشف المزيد',
      isActive: true,
      sortOrder: 2,
    },
  ]);

  // ─── Packages ─────────────────────────────────────────────────────────────
  const homeService = await Service.findOne({ serviceType: 'home_cleaning' });
  const furnitureService = await Service.findOne({ serviceType: 'furniture_cleaning' });
  const carService = await Service.findOne({ serviceType: 'car_cleaning' });

  if (homeService) {
    await Package.insertMany([
      {
        name: 'Home Cleaning Monthly Package (6 Visits)',
        nameAr: 'باقة تنظيف المنازل الشهرية (6 زيارات)',
        description: '6 visits per month: Visit 1 & 4 Deep Cleaning, remaining 4 visits Standard Cleaning. Pricing varies by area.',
        descriptionAr: '٦ زيارات شهرياً: الزيارة 1 و 4 تنظيف عميق، و 4 زيارات تنظيف عادي (السعر حسب مساحة المنزل)',
        services: [homeService._id],
        category: homeCat._id,
        visits: 6,
        visitsDetails: '6 visits / month (Visit 1 & 4 Deep Clean + 4 Standard Clean)',
        visitsDetailsAr: '٦ زيارات: الزيارة 1 و 4 تنظيف عميق + 4 زيارات تنظيف عادي',
        price: 699,
        discountPercent: 20,
        priceByArea: [
          { areaKey: 'area_small', areaLabel: 'Small Apartment (up to 100 m²)', areaLabelAr: 'شقة صغيرة (حتى 100 م²)', price: 699 },
          { areaKey: 'area_medium', areaLabel: 'Medium Apartment (100 - 180 m²)', areaLabelAr: 'شقة متوسطة (100 - 180 م²)', price: 1099 },
          { areaKey: 'area_large', areaLabel: 'Large Apartment (180 - 250 m²)', areaLabelAr: 'شقة كبيرة (180 - 250 م²)', price: 1499 },
          { areaKey: 'area_villa', areaLabel: 'Villa / Duplex (250+ m²)', areaLabelAr: 'فيلا / دوبلكس (أكثر من 250 م²)', price: 2199 },
        ],
        isActive: true,
        sortOrder: 1
      },
      {
        name: 'Car Cleaning Monthly Package (6 Visits)',
        nameAr: 'باقة تنظيف السيارات الشهرية (6 زيارات)',
        description: '4 exterior polish visits, 2 full interior, exterior & perfuming visits.',
        descriptionAr: '٤ زيارات غسيل وتلميع خارجي + ٢ زيارة شاملة داخلي وخارجي وتعطير.',
        services: carService ? [carService._id] : [],
        category: carCat._id,
        visits: 6,
        visitsDetails: '4 Exterior Polish + 2 Full Interior & Exterior & Perfuming',
        visitsDetailsAr: '٤ غسيل وتلميع خارجي + ٢ داخلي وخارجي وتعطير',
        price: 350,
        discountPercent: 20,
        isActive: true,
        sortOrder: 2
      },
      {
        name: 'Car Cleaning Premium Package (8 Visits)',
        nameAr: 'باقة تنظيف السيارات الذهبية (8 زيارات)',
        description: '6 exterior polish visits, 2 full interior, exterior & perfuming visits.',
        descriptionAr: '٦ زيارات غسيل وتلميع خارجي + ٢ زيارة شاملة داخلي وخارجي وتعطير.',
        services: carService ? [carService._id] : [],
        category: carCat._id,
        visits: 8,
        visitsDetails: '6 Exterior Polish + 2 Full Interior & Exterior & Perfuming',
        visitsDetailsAr: '٦ غسيل وتلميع خارجي + ٢ داخلي وخارجي وتعطير',
        price: 480,
        discountPercent: 25,
        isActive: true,
        sortOrder: 3
      }
    ]);
  }

  // ─── Reviews ──────────────────────────────────────────────────────────────
  if (homeService && furnitureService) {
    await Review.insertMany([
      {
        customer: customer._id,
        service: homeService._id,
        rating: 5,
        comment: 'خدمة ممتازة وفريق عمل محترف، أنصح بالتعامل معهم بشدة.',
        isApproved: true,
        isHidden: false
      },
      {
        customer: customer._id,
        service: furnitureService._id,
        rating: 5,
        comment: 'التزام بالوقت ونظافة تفوق التوقعات، شكراً لكم.',
        isApproved: true,
        isHidden: false
      },
      {
        customer: customer._id,
        rating: 4,
        comment: 'تطبيق سهل الاستخدام والخدمة سريعة وممتازة، سأكرر التجربة.',
        isApproved: true,
        isHidden: false
      }
    ]);
  }

  // ─── Settings ─────────────────────────────────────────────────────────────
  const defaultSettings = [
    { key: 'referral_bonus', value: 25, type: 'number', group: 'rewards', label: 'Referral Bonus (SAR)', labelAr: 'مكافأة الإحالة', isPublic: true },
    { key: 'wallet_topup_min', value: 50, type: 'number', group: 'wallet', label: 'Min Wallet Top-Up', labelAr: 'أقل شحن للمحفظة', isPublic: true },
    { key: 'support_phone', value: '+966500000000', type: 'string', group: 'general', label: 'Support Phone', labelAr: 'رقم الدعم', isPublic: true },
    { key: 'play_store_url', value: 'https://play.google.com/store/apps/details?id=com.unitedcleaning.app', type: 'string', group: 'app', label: 'Play Store URL', labelAr: 'رابط متجر أندرويد', isPublic: true },
    { key: 'app_store_url', value: 'https://apps.apple.com/app/united-cleaning/id6470000000', type: 'string', group: 'app', label: 'App Store URL', labelAr: 'رابط متجر آبل', isPublic: true },
    { key: 'app_version_android', value: '1.0.0', type: 'string', group: 'app', label: 'Android App Version', isPublic: true },
    { key: 'app_version_ios', value: '1.0.0', type: 'string', group: 'app', label: 'iOS App Version', isPublic: true },
    { key: 'instapay_number', value: '01000000000', type: 'string', group: 'general', label: 'Instapay Number', labelAr: 'رقم انستا باي', isPublic: true },
    { key: 'terms_and_conditions', value: DEFAULT_TERMS_AND_CONDITIONS, type: 'json', group: 'legal', label: 'Terms and Conditions', labelAr: 'سياسة وشروط وأحكام الاستخدام', isPublic: true },
    { key: 'privacy_policy', value: DEFAULT_PRIVACY_POLICY, type: 'json', group: 'legal', label: 'Privacy Policy', labelAr: 'سياسة الخصوصية', isPublic: true },
  ];

  await Setting.insertMany(defaultSettings);

  logger.info('✅ Seed completed!');
  logger.info('─────────────────────────────');
  logger.info('👤 Super Admin: superadmin@unitedcleaning.com / Admin@123');
  logger.info('👤 Admin: admin@unitedcleaning.com / Admin@123');
  logger.info('👷 Employee: employee@unitedcleaning.com / Admin@123');
  logger.info('🛒 Customer: customer@unitedcleaning.com / Admin@123');
  logger.info('─────────────────────────────');

  await mongoose.disconnect();
  process.exit(0);
};

seed().catch((err) => {
  logger.error('Seed failed:', err);
  process.exit(1);
});
