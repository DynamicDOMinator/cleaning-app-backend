require('dotenv').config();
const mongoose = require('mongoose');
const ServiceCategory = require('./src/models/ServiceCategory');
const Service = require('./src/models/Service');
const {
  DEFAULT_GOV_CONTRACT_SERVICE_FIELDS,
  DEFAULT_COMPOUND_CONTRACT_SERVICE_FIELDS,
} = require('./src/data/defaultSeeds');

const seedOrderedServices = async () => {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/cleaning');
  console.log('Connected to MongoDB.');

  // Find or create primary category
  let homeCat = await ServiceCategory.findOne({ nameAr: 'تنظيف المنازل' });
  if (!homeCat) {
    homeCat = await ServiceCategory.create({
      name: 'Home Cleaning',
      nameAr: 'تنظيف المنازل',
      descriptionAr: 'احتياجات التنظيف اليومية والعميقة مع كلينرز محترفين',
      icon: 'home-outline',
      color: '#15803D',
      sortOrder: 1,
    });
  }

  const services = [
    {
      name: 'Standard Cleaning',
      nameAr: 'تنظيف عادي',
      slug: 'standard-home-cleaning',
      category: homeCat._id,
      serviceType: 'home_cleaning',
      sortOrder: 1,
      icon: 'sparkles-outline',
      basePrice: 200,
      priceUnit: 'flat',
      descriptionAr: 'تنضيفة كل يوم! تنضيف غرف النوم، الليفينج، الحمامات، التراسات و البلكونات وأسطح المطبخ مع غسيل الاطباق لمدة 15 دقيقة. أدوات ومواد التنظيف عليك و باقي الشغل علينا!',
      description: 'Everyday cleaning! Bedrooms, living room, bathrooms, balconies and kitchen surfaces with dishwashing for 15 mins. Cleaning tools provided by customer, rest is on us!',
      areaOptions: [
        { key: 'home_80_120', label: 'Home 80-120 sqm', labelAr: 'مساحة منزل من 80 الى 120 متر', subtitleAr: 'شقة 2 غرفة نوم', price: 200, unit: 'flat' },
        { key: 'home_121_200', label: 'Home 121-200 sqm', labelAr: 'مساحة منزل من 121 الى 200 متر', subtitleAr: 'شقة 3 غرفة نوم', price: 320, unit: 'flat' },
        { key: 'home_201_250', label: 'Home 201-250 sqm', labelAr: 'مساحة منزل من 201 الى 250 متر', subtitleAr: 'شقة 4 غرفة نوم أو فيلا 2 غرفة نوم', price: 450, unit: 'flat' },
        { key: 'home_251_300', label: 'Home 251-300 sqm', labelAr: 'مساحة منزل من 251 الى 300 متر', subtitleAr: 'شقة 5 غرفة نوم أو فيلا 3 غرفة نوم', price: 580, unit: 'flat' },
        { key: 'home_301_350', label: 'Home 301-350 sqm', labelAr: 'مساحة منزل من 301 الى 350 متر', subtitleAr: 'شقة 6 غرفة نوم أو فيلا 4 غرفة نوم', price: 700, unit: 'flat' },
        { key: 'home_351_400', label: 'Home 351-400 sqm', labelAr: 'مساحة منزل من 351 الى 400 متر', subtitleAr: 'فيلا أو دوبلكس كبير', price: 820, unit: 'flat' },
      ],
      isActive: true,
      isFeatured: true,
    },
    {
      name: 'Post Renovation Cleaning',
      nameAr: 'تنظيف بعد التشطيب',
      slug: 'post-renovation-cleaning',
      category: homeCat._id,
      serviceType: 'home_cleaning',
      sortOrder: 2,
      icon: 'construct-outline',
      basePrice: 450,
      priceUnit: 'flat',
      descriptionAr: 'تنظيف شامل بعد أعمال التشطيب والدهانات، إزالة بقايا الجبس والأسمنت وبقع البويات من الأرضيات والشبابيك والأبواب وتلميع كامل للمنزل.',
      description: 'Comprehensive post-construction cleaning, paint and plaster removal, full polish.',
      areaOptions: [
        { key: 'renov_80_120', label: '80-120 sqm', labelAr: 'مساحة منزل من 80 الى 120 متر', subtitleAr: 'شقة بعد التشطيب (2 غرفة)', price: 450, unit: 'flat' },
        { key: 'renov_121_200', label: '121-200 sqm', labelAr: 'مساحة منزل من 121 الى 200 متر', subtitleAr: 'شقة بعد التشطيب (3 غرفة)', price: 650, unit: 'flat' },
        { key: 'renov_201_250', label: '201-250 sqm', labelAr: 'مساحة منزل من 201 الى 250 متر', subtitleAr: 'شقة كبيرة أو فيلا (4 غرفة)', price: 850, unit: 'flat' },
        { key: 'renov_251_350', label: '251-350 sqm', labelAr: 'مساحة منزل من 251 الى 350 متر', subtitleAr: 'فيلا دوبلكس بعد التشطيب', price: 1100, unit: 'flat' },
      ],
      isActive: true,
    },
    {
      name: 'Deep Cleaning',
      nameAr: 'تنظيف عميق',
      slug: 'deep-home-cleaning',
      category: homeCat._id,
      serviceType: 'home_cleaning',
      sortOrder: 3,
      icon: 'water-outline',
      basePrice: 350,
      priceUnit: 'flat',
      descriptionAr: 'تنظيف عميق ومكثف وشامل لجميع أركان المنزل، إزالة الدهون والترسبات المستعصية، تنظيف وتعقيم خلف وتحت الأثاث وتلميع الأرضيات والمطابخ والحمامات.',
      description: 'Deep intensive cleaning for all corners of the house, degreasing, under-furniture sanitation.',
      areaOptions: [
        { key: 'deep_80_120', label: '80-120 sqm', labelAr: 'مساحة منزل من 80 الى 120 متر', subtitleAr: 'تنظيف عميق شقة 2 غرفة نوم', price: 350, unit: 'flat' },
        { key: 'deep_121_200', label: '121-200 sqm', labelAr: 'مساحة منزل من 121 الى 200 متر', subtitleAr: 'تنظيف عميق شقة 3 غرفة نوم', price: 480, unit: 'flat' },
        { key: 'deep_201_250', label: '201-250 sqm', labelAr: 'مساحة منزل من 201 الى 250 متر', subtitleAr: 'تنظيف عميق شقة 4 غرفة أو فيلا 2 غرفة', price: 620, unit: 'flat' },
        { key: 'deep_251_350', label: '251-350 sqm', labelAr: 'مساحة منزل من 251 الى 350 متر', subtitleAr: 'تنظيف عميق فيلا 3-4 غرفة نوم', price: 780, unit: 'flat' },
      ],
      isActive: true,
    },
    {
      name: 'House Reopening Cleaning',
      nameAr: 'تنظيف اعادة فتح البيت',
      slug: 'house-reopening-cleaning',
      category: homeCat._id,
      serviceType: 'home_cleaning',
      sortOrder: 4,
      icon: 'home-outline',
      basePrice: 300,
      priceUnit: 'flat',
      descriptionAr: 'تنظيف وتجهيز البيت المقفول لفترة، تهوية وتعقيم الغرف، مسح الغبار العالق، وتجهيز المنزل للسكن الفوري بأعلى كفاءة.',
      description: 'Reopening cleaning for closed houses, dusting, aeration, ready for living.',
      areaOptions: [
        { key: 'reopen_80_120', label: '80-120 sqm', labelAr: 'مساحة منزل من 80 الى 120 متر', subtitleAr: 'شقة 2 غرفة نوم', price: 300, unit: 'flat' },
        { key: 'reopen_121_200', label: '121-200 sqm', labelAr: 'مساحة منزل من 121 الى 200 متر', subtitleAr: 'شقة 3 غرفة نوم', price: 420, unit: 'flat' },
        { key: 'reopen_201_250', label: '201-250 sqm', labelAr: 'مساحة منزل من 201 الى 250 متر', subtitleAr: 'شقة 4 غرفة أو فيلا 2 غرفة', price: 550, unit: 'flat' },
      ],
      isActive: true,
    },
    {
      name: 'Sahel House Reopening',
      nameAr: 'تنظيف و فتح بيت الساحل',
      slug: 'sahel-house-reopening',
      category: homeCat._id,
      serviceType: 'home_cleaning',
      sortOrder: 5,
      icon: 'sunny-outline',
      basePrice: 650,
      priceUnit: 'flat',
      descriptionAr: 'تنضيفة بيت الساحل اللي مقفول من فترة.. فريق التنضيف هييجي بأدواته وهنسيبلك البيت بيلمع، هنقدملك التنضيف اليومي + تنضيف تحت الأثاث، والسجاد، والدواليب، ووحدات المطبخ + تنضيف الحائط. برجاء توصيل الفريق من بوابة القرية للشالية',
      description: 'Sahel villa and chalet opening cleaning, full equipment, comprehensive deep clean.',
      areaOptions: [
        { key: 'sahel_801_1000', label: 'Chalet/Villa 801-1000 sqm', labelAr: 'شاليه/فيلا 9-10 غرفة نوم (801-1000 متر)', subtitleAr: 'تنظيف عميق لبيتك في الساحل بما فيها الأسطح، الارضيات، الشبابيك والتراسات', price: 1400, unit: 'flat' },
        { key: 'sahel_601_800', label: 'Chalet/Villa 601-800 sqm', labelAr: 'شاليه/فيلا 8-9 غرفة نوم (601-800 متر)', subtitleAr: 'تنظيف عميق شامل للشاليه والتراس والشبابيك', price: 1100, unit: 'flat' },
        { key: 'sahel_401_600', label: 'Chalet/Villa 401-600 sqm', labelAr: 'شاليه/فيلا 6-8 غرفة نوم (401-600 متر)', subtitleAr: 'تنظيف شامل للأسطح والأرضيات والفرش', price: 850, unit: 'flat' },
        { key: 'sahel_300_400', label: 'Chalet/Villa 300-400 sqm', labelAr: 'شاليه/فيلا 5-6 غرفة نوم (300-400 متر)', subtitleAr: 'تنظيف وتجهيز الشاليه للاستخدام', price: 650, unit: 'flat' },
      ],
      isActive: true,
    },
    {
      name: 'Sahel Standard Cleaning',
      nameAr: 'تنظيف عادي لبيت الساحل',
      slug: 'sahel-standard-cleaning',
      category: homeCat._id,
      serviceType: 'home_cleaning',
      sortOrder: 6,
      icon: 'sparkles-outline',
      basePrice: 350,
      priceUnit: 'flat',
      descriptionAr: 'نظافة دورية سريعة لشاليه أو فيلا الساحل، كنس ومسح وترتيب وتجهيز لقضاء أحلى أوقات الإجازة بدون عناء التنظيف.',
      description: 'Regular maintenance cleaning for chalets and villas in Sahel.',
      areaOptions: [
        { key: 'sahel_std_small', label: 'Small Chalet 1-2 BR', labelAr: 'شاليه 1-2 غرفة نوم', subtitleAr: 'نظافة دورية وترتيب كامل', price: 350, unit: 'flat' },
        { key: 'sahel_std_med', label: 'Chalet 3-4 BR', labelAr: 'شاليه 3-4 غرفة نوم', subtitleAr: 'نظافة وترتيب الشاليه والتراس', price: 500, unit: 'flat' },
        { key: 'sahel_std_large', label: 'Villa 5-6 BR', labelAr: 'فيلا 5-6 غرفة نوم', subtitleAr: 'نظافة كاملة للفيلا والمدخل', price: 750, unit: 'flat' },
      ],
      isActive: true,
    },
    {
      name: 'Sanitization & Disinfection',
      nameAr: 'تعقيم وتطهير',
      slug: 'sanitization-and-disinfection',
      category: homeCat._id,
      serviceType: 'home_cleaning',
      sortOrder: 7,
      icon: 'shield-checkmark-outline',
      basePrice: 250,
      priceUnit: 'flat',
      descriptionAr: 'تعقيم البيت بمواد معتمدة من وكالة حماية البيئة (EPA) و (MO) مش هتحتاج تسيب البيت خلال التعقيم لأن المواد آمنة للأطفال والحيوانات.',
      description: 'Home disinfection with EPA approved non-toxic materials, safe for pets and children.',
      areaOptions: [
        { key: 'sanit_0_75', label: 'Area 0-75 sqm', labelAr: 'تعقيم وتطهير مساحة 0 - 75 م', subtitleAr: 'يتم بإستخدام ماكينة رش ومواد تعقيم Klorsept 25 المعتمدة من EPA ووزارة الصحة. مدة الزيارة 1-3 ساعات ولا تتطلب ترك المنزل. صديقة للأطفال والحيوانات', price: 250, unit: 'flat' },
        { key: 'sanit_76_150', label: 'Area 76-150 sqm', labelAr: 'تعقيم وتطهير مساحة 76 - 150 م', subtitleAr: 'رش رذاذ دقيق لكافة الغرف والحمامات والأسطح', price: 350, unit: 'flat' },
        { key: 'sanit_151_200', label: 'Area 151-200 sqm', labelAr: 'تعقيم وتطهير مساحة 151 - 200 م', subtitleAr: 'تعقيم شامل للشقة أو الدوبلكس بمعدات طبية متطورة', price: 450, unit: 'flat' },
        { key: 'sanit_201_250', label: 'Area 201-250 sqm', labelAr: 'تعقيم وتطهير مساحة 201- 250 م', subtitleAr: 'تعقيم وقائي شامل للفيلات والمساحات الكبيرة', price: 550, unit: 'flat' },
      ],
      isActive: true,
    },
    {
      name: 'Carpet Washing',
      nameAr: 'غسيل السجاد',
      slug: 'carpet-washing-service',
      category: homeCat._id,
      serviceType: 'carpet_cleaning',
      sortOrder: 8,
      icon: 'layers-outline',
      basePrice: 35,
      priceUnit: 'per_piece',
      descriptionAr: 'غسيل وتنظيف السجاد والموكيت العادي بأحدث ماكينات الغسيل وإزالة البقع والروائح مع التعقيم والاستلام والتسليم.',
      description: 'Professional carpet washing with pickup and delivery.',
      isActive: true,
    },
    {
      name: 'Deep Carpet Cleaning',
      nameAr: 'تنظيف سجاد عميق',
      slug: 'deep-carpet-cleaning',
      category: homeCat._id,
      serviceType: 'carpet_cleaning',
      sortOrder: 9,
      icon: 'sparkles-outline',
      basePrice: 45,
      priceUnit: 'per_piece',
      descriptionAr: 'تنظيف سجاد عميق بالبخار للبقع المستعصية والدهون والأوساخ القديمة، مع معالجة وحماية الأنسجة.',
      description: 'Deep steam carpet cleaning for stubborn stains and fiber protection.',
      isActive: true,
    },
    {
      name: 'Furniture Cleaning',
      nameAr: 'تنظيف الأثاث',
      slug: 'furniture-cleaning-service',
      category: homeCat._id,
      serviceType: 'furniture_cleaning',
      sortOrder: 10,
      icon: 'bed-outline',
      basePrice: 30,
      priceUnit: 'per_item',
      descriptionAr: 'غسيل وتنظيف أطقم الصالون والأنتريهات والكنب والمراتب وكراسي السفرة بالرغوة الجافة والبخار لإعادة رونقها الأصلي.',
      description: 'Sofa, mattress and upholstery cleaning with dry foam and steam extraction.',
      isActive: true,
    },
    {
      name: 'Laundry & Ironing',
      nameAr: 'غسيل وكي الملابس',
      slug: 'laundry-and-ironing-service',
      category: homeCat._id,
      serviceType: 'laundry',
      sortOrder: 11,
      icon: 'shirt-outline',
      basePrice: 15,
      priceUnit: 'per_item',
      descriptionAr: 'غسيل وكي وطي الملابس والمفروشات بأعلى معايير العناية بالأقمشة مع خدمة التوصيل للباب.',
      description: 'Dry cleaning, washing and steam ironing for garments and home textiles.',
      isActive: true,
    },
    {
      name: 'Government Contracts',
      nameAr: 'التعاقدات الحكومية',
      slug: 'government-contracts-service',
      category: homeCat._id,
      serviceType: 'contract_form',
      sortOrder: 12,
      icon: 'business-outline',
      basePrice: 0,
      priceUnit: 'flat',
      descriptionAr: DEFAULT_GOV_CONTRACT_SERVICE_FIELDS.descriptionAr,
      description: 'Official cleaning and facility maintenance contracts for governmental entities.',
      includedTasksAr: DEFAULT_GOV_CONTRACT_SERVICE_FIELDS.includedTasksAr,
      pricingOptions: DEFAULT_GOV_CONTRACT_SERVICE_FIELDS.pricingOptions,
      isActive: true,
    },
    {
      name: 'Compound Contracts',
      nameAr: 'تعاقدات كمبوندات',
      slug: 'compound-contracts-service',
      category: homeCat._id,
      serviceType: 'contract_form',
      sortOrder: 13,
      icon: 'business-outline',
      basePrice: 0,
      priceUnit: 'flat',
      descriptionAr: DEFAULT_COMPOUND_CONTRACT_SERVICE_FIELDS.descriptionAr,
      description: 'Comprehensive cleaning and facility management contracts for residential compounds and resorts.',
      includedTasksAr: DEFAULT_COMPOUND_CONTRACT_SERVICE_FIELDS.includedTasksAr,
      pricingOptions: DEFAULT_COMPOUND_CONTRACT_SERVICE_FIELDS.pricingOptions,
      isActive: true,
    },
  ];

  for (const s of services) {
    await Service.findOneAndUpdate(
      { slug: s.slug },
      { $set: s },
      { upsert: true, new: true }
    );
  }

  console.log('✅ Successfully seeded all 13 services in exact order!');
  process.exit(0);
};

seedOrderedServices().catch((err) => {
  console.error('Error seeding services:', err);
  process.exit(1);
});
