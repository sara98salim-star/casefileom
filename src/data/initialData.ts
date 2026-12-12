import { 
  CaseProduct, 
  Order, 
  Coupon, 
  Review, 
  StoreSettings, 
  Expense,
  AbandonedCart,
  CustomerRecord,
  SallaApp,
  SallaStory,
  ShippingCountryZone,
  StoreTemplateOption
} from '../types/store';

export const DEFAULT_SHIPPING_ZONES: ShippingCountryZone[] = [
  {
    id: 'zone-oman',
    countryName: 'سلطنة عُمان',
    fee: 2.0,
    governorates: [
      'مسقط',
      'ظفار (صلالة)',
      'شمال الباطنة (صحار)',
      'جنوب الباطنة (الرستاق / بركاء)',
      'الداخلية (نزوى)',
      'شمال الشرقية (إبراء)',
      'جنوب الشرقية (صور)',
      'الظاهرة (عبري)',
      'البريمي',
      'الوسطى (الدقم)',
      'مسندم (خصب)'
    ],
    estimatedDays: '1 - 3 أيام عمل',
    carrierName: 'أسياد إكسبريس / دليلي',
    freeShippingThreshold: 15,
    isActive: true
  },
  {
    id: 'zone-uae',
    countryName: 'الإمارات العربية المتحدة',
    fee: 2.0,
    governorates: [
      'أبو ظبي',
      'دبي',
      'الشارقة',
      'عجمان',
      'أم القيوين',
      'رأس الخيمة',
      'الفجيرة',
      'العين'
    ],
    estimatedDays: '2 - 4 أيام عمل',
    carrierName: 'الشحن السريع للإمارات',
    freeShippingThreshold: 0,
    isActive: true
  },
  {
    id: 'zone-saudi',
    countryName: 'المملكة العربية السعودية',
    fee: 5.0,
    governorates: [
      'الرياض',
      'مكة المكرمة (جدة)',
      'المدينة المنورة',
      'المنطقة الشرقية (الدمام / الخبر)',
      'عسير (أبها)',
      'القصيم',
      'تبوك',
      'حائل',
      'جازان',
      'نجران',
      'الباحة',
      'الجوف',
      'الحدود الشمالية'
    ],
    estimatedDays: '3 - 6 أيام عمل',
    carrierName: 'الشحن السريع للسعودية',
    freeShippingThreshold: 0,
    isActive: true
  },
  {
    id: 'zone-qatar',
    countryName: 'دولة قطر',
    fee: 4.0,
    governorates: [
      'الدوحة',
      'الريان',
      'الوكرة',
      'الخور',
      'أم صلال',
      'الشمال',
      'الضعاين',
      'الشيحانية'
    ],
    estimatedDays: '3 - 5 أيام عمل',
    carrierName: 'الشحن السريع لقطر',
    freeShippingThreshold: 0,
    isActive: true
  },
  {
    id: 'zone-kuwait',
    countryName: 'دولة الكويت',
    fee: 4.5,
    governorates: [
      'العاصمة',
      'حولي',
      'الفروانية',
      'الأحمدي',
      'مبارك الكبير',
      'الجهراء'
    ],
    estimatedDays: '3 - 5 أيام عمل',
    carrierName: 'الشحن السريع للكويت',
    freeShippingThreshold: 0,
    isActive: true
  },
  {
    id: 'zone-bahrain',
    countryName: 'مملكة البحرين',
    fee: 3.5,
    governorates: [
      'العاصمة (المنامة)',
      'المحرق',
      'الشمالية',
      'الجنوبية'
    ],
    estimatedDays: '3 - 5 أيام عمل',
    carrierName: 'الشحن السريع للبحرين',
    freeShippingThreshold: 0,
    isActive: true
  },
  {
    id: 'zone-intl',
    countryName: 'باقي دول العالم (شحن دولي)',
    fee: 12.0,
    governorates: [
      'الأردن',
      'مصر',
      'العراق',
      'المملكة المتحدة',
      'الولايات المتحدة',
      'دولة / مدينة أخرى'
    ],
    estimatedDays: '5 - 9 أيام عمل',
    carrierName: 'DHL الدولي',
    freeShippingThreshold: 0,
    isActive: true
  }
];

export const INITIAL_ABANDONED_CARTS: AbandonedCart[] = [];

export const INITIAL_CUSTOMERS: CustomerRecord[] = [];

export const INITIAL_SALLA_APPS: SallaApp[] = [
  {
    id: 'app-whatsapp-bot',
    name: 'بوت واتساب سلة التلقائي',
    category: 'المحادثات',
    icon: 'MessageSquare',
    description: 'إرسال تأكيد الطلب، رقم التتبع، والفاتورة للعميل تلقائياً عبر واتساب الأعمال.',
    isInstalled: true,
    badge: 'تطبيق موصى به',
    rating: 4.9,
    developer: 'Salla Certified'
  },
  {
    id: 'app-snap-pixel',
    name: 'سناب شات بكسل (Snapchat Pixel)',
    category: 'التسويق',
    icon: 'Camera',
    description: 'تتبع زوار متجرك والحملات الإعلانية على سناب شات وحساب العائد على الإعلانات.',
    isInstalled: true,
    rating: 4.7,
    developer: 'Snap Inc.'
  },
  {
    id: 'app-tiktok-pixel',
    name: 'تيك توك بكسل (TikTok Pixel)',
    category: 'التسويق',
    icon: 'Video',
    description: 'ربط إعلانات تيك توك وتتبع عمليات إضافة للسلة والشراء لملفات القضايا.',
    isInstalled: true,
    rating: 4.9,
    developer: 'TikTok For Business'
  },
  {
    id: 'app-google-analytics',
    name: 'جوجل أناليتكس 4 (Google Analytics)',
    category: 'التحليلات',
    icon: 'BarChart2',
    description: 'تحليلات تفصيلية لحركة الزوار، مصادر الزيارات، ومعدل التحويل (E-Commerce Events).',
    isInstalled: true,
    rating: 5.0,
    developer: 'Google LLC'
  },
  {
    id: 'app-easy-invoices',
    name: 'نظام فواتير سلة السحابية',
    category: 'المحاسبة',
    icon: 'FileText',
    description: 'توليد فواتير ضريبية فورية متوافقة مع متطلبات جهاز الضرائب العماني بصيغة PDF.',
    isInstalled: true,
    badge: 'نظامي ومعتمد',
    rating: 5.0,
    developer: 'Salla Cloud'
  }
];

export const INITIAL_STORIES: SallaStory[] = [
  {
    id: 'story-01',
    title: 'قضية صلالة 🩸',
    tag: 'جديد وحصري',
    imageUrl: '/src/assets/images/product_case_box_deluxe_1793955872923.jpg',
    description: 'اكتشف سر الغرفة 404 في منتجع شاطئ صلالة! مستندات حقيقية وسلسلة الباب المقفولة من الداخل.',
    badgeText: 'أكثر قضية طلباً',
    actionText: 'اكتشف القضية الآن',
    actionCaseId: 'case-03'
  },
  {
    id: 'story-02',
    title: 'فتح الصندوق 📦',
    tag: 'كواليس التغليف',
    imageUrl: '/src/assets/images/hero_case_file_desk_1793955870634.jpg',
    description: 'شاهد ماذا يوجد داخل صندوق الأدلة: أظرف مسرح الجريمة، تقارير الطب الشرعي، الشريط الأمني الأصفر!',
    badgeText: 'تغليف فاخر',
    actionText: 'طلب الصندوق الورقي',
    actionCaseId: 'case-01'
  },
  {
    id: 'story-03',
    title: 'عرض BOGO 🔥',
    tag: 'خصم سلة',
    imageUrl: '/src/assets/images/product_digital_dossier_1793955873276.jpg',
    description: 'اطلب أي قضية ورقية واحصل على قضية رقمية ثانية مجاناً فوراً! استخدم كود التحقيق BOGO2026.',
    badgeText: 'عرض لفترة محدودة',
    actionText: 'تفعيل العرض في السلة',
    actionCaseId: 'case-02'
  },
  {
    id: 'story-04',
    title: 'آراء المحققين ⭐',
    tag: 'تجارب واقعية',
    imageUrl: '/src/assets/images/investigation_room_desk_1793955871239.jpg',
    description: 'أكثر من 500 جلسة تحقيق ناجحة في مسقط وصلالة ونزوى وصحار! اقرأ ماذا يقول من كشفوا الجاني.',
    badgeText: 'تقييم 4.9/5',
    actionText: 'مشاهدة التقييمات'
  },
  {
    id: 'story-05',
    title: 'أسياد إكسبريس 🚚',
    tag: 'شحن سريع',
    imageUrl: '/src/assets/images/product_case_box_deluxe_1793955872923.jpg',
    description: 'توصيل لباب بيتك خلال 24 ساعة فقط في مسقط وجميع المحافظات مع تتبع مباشر عبر الرسائل.',
    badgeText: 'توصيل موثوق',
    actionText: 'اطلب الآن'
  }
];

export const INITIAL_EXPENSES: Expense[] = [
  {
    id: 'exp-01',
    title: 'طباعة وتجليد وثائق قضية طارق اليافعي (100 صندوق)',
    category: 'طباعة_وتغليف',
    amount: 145.0,
    date: '2026-03-01',
    notes: 'مطبوعات ملونة فاخرة، شريط مسرح جريمة، أظرف سرية'
  },
  {
    id: 'exp-02',
    title: 'شراء كراتين تغليف سميكة وأختام شمعية حمراء',
    category: 'أدوات_وخامات',
    amount: 38.5,
    date: '2026-03-03',
    notes: 'كراتين مضلعة قياس 30x22x8 سم لحماية الشحن'
  },
  {
    id: 'exp-03',
    title: 'حملة إعلانات إنستقرام ممولة (استهداف محبي الألعاب في عُمان)',
    category: 'إعلانات_وتسويق',
    amount: 60.0,
    date: '2026-03-05',
    notes: 'إعلان فيديو القضية وصل إلى 45,000 مشاهد في مسقط وظفار'
  },
  {
    id: 'exp-04',
    title: 'رسوم اشتراك منصة الشحن السريع وسائق التوصيل',
    category: 'شحن_وتوصيل',
    amount: 22.0,
    date: '2026-03-07',
    notes: 'دفعة مقدمة لخدمات التوزيع المحلي السريع'
  }
];

export const INITIAL_PRODUCTS: CaseProduct[] = [
  {
    id: 'case-01',
    sku: 'MQ-BOX-001',
    title: 'قضية مقتل رجل الأعمال طارق اليافعي',
    subtitle: 'صندوق الأدلة الجنائية الفاخر - طبعة مسقط المعتمدة',
    type: 'physical',
    price: 18.5,
    originalPrice: 22.9,
    difficulty: 'محترف',
    playtime: '120 - 180 دقيقة',
    playersCount: '1 - 6 محققين',
    ageRating: '+16',
    rating: 4.9,
    reviewsCount: 142,
    stock: 24,
    isFeatured: true,
    isBestSeller: true,
    imageUrl: '/src/assets/images/product_case_box_deluxe_1793955872923.jpg',
    galleryImages: [
      '/src/assets/images/product_case_box_deluxe_1793955872923.jpg',
      '/src/assets/images/product_digital_dossier_1793955873276.jpg',
      '/src/assets/images/hero_case_file_desk_1793955870634.jpg'
    ],
    summary: 'عُثر على رجل الأعمال طارق اليافعي جثة هامدة في مكتبه الخاص بمشروع الموج مسقط بعد عشاء عمل غامض. الأبواب موصدة من الداخل، والمستندات المالية مفقودة.',
    crimeDescription: 'في ليلة باردة عند الساعة 11:45 مساءً، انطلق إنذار في مكاتب الموج مسقط التجارية. عند وصول فريق التحقيق إلى المكتب رقم 42، وجدوا طارق اليافعي ملقى على طاولة الاجتماعات. كاميرات المراقبة توقفت لمدة 7 دقائق محددة. من بين ثلاثة مشتبه بهم كانوا في المبنى تلك الليلة، أحدهم دبر الجريمة بدقة متناهية.. مهمتك فحص الأدلة وتفنيد حجة الغياب وإثبات القاتل.',
    contents: [
      'علبة كرتون مقوى فاخرة ذات طابع جنائي مغلقة بشريط مسرح الجريمة الرسمي',
      '26 وثيقة واقعية مطبوعة بجودة عالية (تقرير الطب الشرعي، سجل كاميرات المراقبة، تحليل السموم)',
      '6 صور ملونة حقيقية لمسرح الجريمة مع مسطرة القياس الجنائي',
      'سجل الاتصالات والرسائل النصية المسربة من هاتف الضحية',
      'خريطة معمارية لممرات المبنى ومخارج الطوارئ بالموج مسقط',
      'بطاقات بصمات الأصابع للمشتبه بهم مع جدول المقارنة الجنائية',
      'ظرف الحل النهائي المغلق بختم شمعي أحمر لا يفتح إلا بعد انتهاء التحقيق',
      'رمز QR للاستماع إلى 3 تسجيلات استجواب مسربة لموظفي الأمن والشهود'
    ],
    evidenceList: [
      {
        id: 'ev-1',
        title: 'تقرير تشريح الطب الشرعي #204',
        category: 'تقرير_طبي',
        description: 'وفاة ناتجة عن مادة مجهولة مخلوطة في فنجان القهوة، وقت الوفاة التقديري بين 10:15 و 10:45 مساءً.'
      },
      {
        id: 'ev-2',
        title: 'سجل البصمات على مقبض الباب والخزنة',
        category: 'بصمة',
        description: 'تم العثور على بصمة جزئية على المقبض تتطابق مع نمط الدوامة المميز لإصبع السبابة للمشتبه به الثاني.'
      },
      {
        id: 'ev-3',
        title: 'رسائل الواتساب المحذوفة والمسترجعة',
        category: 'وثيقة',
        description: 'رسالة تهديد في الساعة 8:30 مساءً: "إذا لم توقع التنازل الليلة، ستدفع الثمن غالياً."'
      },
      {
        id: 'ev-4',
        title: 'تسجيل كاميرا المصعد',
        category: 'تسجيل',
        description: 'شخص يرتدي معطفاً داكنًا صعد إلى الطابق العلوي الساعة 10:10 وغادر عبر الدرج بعد 18 دقيقة.'
      }
    ],
    suspects: [
      {
        id: 'susp-1',
        name: 'د. فيصل المنصور',
        role: 'الشريك التجاري والمدير التنفيذي',
        age: 44,
        alibi: 'يدعي أنه كان يتناول العشاء بمطعم في شاطئ القرم حتى 11:15 مساءً، لكن فاتورة المطعم تظهر خروجه 9:50!',
        motive: 'خلاف على صفقات استثمارية واكتشاف تلاعبه بأموال الشركة.',
        isCulprit: true,
        statement: 'كنت أحترم طارق ولم أكن لأؤذيه أبداً. خرجت من المطعم مبكراً فقط لأنني شعرت بالإرهاق وذهبت للمنزل.'
      },
      {
        id: 'susp-2',
        name: 'سارة العتيبي',
        role: 'المديرة المالية والمساعدة الشخصية',
        age: 32,
        alibi: 'تواجدت في مكتبها لإنهاء التقرير المالي.',
        motive: 'كان طارق ينوي إحالتها للتحقيق بسبب تحويلات بنكية مشبوهة.',
        isCulprit: false,
        statement: 'سمعت صوت حركة غريبة في الطابق العلوي الساعة 10:20، لكنني اعتقدت أنه رجل النظافة.'
      },
      {
        id: 'susp-3',
        name: 'سالم البلوشي',
        role: 'مشرف الحراسات الأمنية للمبنى',
        age: 38,
        alibi: 'كان في غرفة التحكم المركزية وقت وقوع الحادثة.',
        motive: 'شبهة تلقي مبلغ مالي لتغطية انقطاع التسجيلات.',
        isCulprit: false,
        statement: 'انقطع النظام فجأة لمدة سبع دقائق بسبب عطل في القاطع الكهربائي، ولم ألاحظ أي شخص يمر بالبوابة.'
      }
    ],
    solutionExplanation: 'القاتل هو د. فيصل المنصور. كذبت حجة غيابه بفاتورة المطعم التي أثبتت خروجه الساعة 9:50. كاميرا الدرج رصدت وصوله الساعة 10:10. هو الوحيد الذي كان يعلم بمذاق قهوة طارق المفضلة ونوع المحلى المستخدم لإخفاء طعم السم، وبصمته الجزئية وجدت على ملعقة التحريك داخل المكتب.',
    tags: ['جريمة قتل', 'تحقيق شحن', 'صندوق فاخر', 'الأكثر مبيعاً']
  },
  {
    id: 'case-02',
    sku: 'MQ-DIG-002',
    title: 'شفرة سرقة متحف التراث العريق',
    subtitle: 'ملف رقمي فوري تفاعلي (PDF + تسجيلات صوتية)',
    type: 'digital',
    price: 6.9,
    originalPrice: 9.5,
    difficulty: 'متوسط',
    playtime: '90 - 120 دقيقة',
    playersCount: '1 - 4 محققين',
    ageRating: '+14',
    rating: 4.8,
    reviewsCount: 89,
    stock: 999,
    isFeatured: true,
    isBestSeller: false,
    imageUrl: '/src/assets/images/product_museum_heist_1793955872847.jpg',
    galleryImages: [
      '/src/assets/images/product_museum_heist_1793955872847.jpg',
      '/src/assets/images/product_digital_dossier_1793955873276.jpg'
    ],
    summary: 'اختفاء الخنجر الأثري المرصع بالزمرد من داخل القاعة المغناطيسية دون كسر زجاج الواجهة، مع ترك بطاقة مشفرة تحمل لغزاً غريباً.',
    crimeDescription: 'في تمام الساعة 3:00 فجراً، اكتشف أمين المتحف التراثي في مسقط أن الخزانة الزجاجية الحاملة للخنجر الأثري النادر فارغة، على الرغم من أن أنظمة الحساسات لم تطلق أي صافرة إنذار! تم العثور على دفتر ملاحظات ممزق وشفرة رقمية تعتمد على إحداثيات قاعات العرض.',
    contents: [
      'ملف PDF رقمي عالي الدقة (38 صفحة) جاهز للقراءة أو الطباعة المنزلية',
      'مخطط هندسي رقمي كامل للمتحف وقاعات العرض مع مسار خطوط الحساسات',
      'سجل تسجيلات حركات الدخول بالبطاقات الممغنطة للموظفين',
      '4 تسجيلات صوتية استجوابية تفاعلية تستمع لها عبر الجوال',
      'أداة فك الشفرة التفاعلية عبر صفحة القضية بالمتجر',
      'رابط فوري للتحميل مباشرة بعد إتمام الدفع مع إرسال نسخة عبر البريد الإلكتروني والواتساب'
    ],
    evidenceList: [
      {
        id: 'ev-201',
        title: 'مخطط القاعة المركزية',
        category: 'صورة',
        description: 'خطوط الحساسات تم تعطيلها مؤقتاً عبر جهاز إرسال ترددات متطابق مع مفتاح الصيانة الاحتياطي.'
      },
      {
        id: 'ev-202',
        title: 'شفرة البطاقة المتروكة في الخزانة',
        category: 'وثيقة',
        description: 'تسلسل أرقام: [14 - 09 - 22] يتطابق مع ترقيم المخطوطات القديمة في معمل الترميم.'
      }
    ],
    suspects: [
      {
        id: 'susp-21',
        name: 'كريم القاسم',
        role: 'كبير أخصائيي الترميم بالمتحف',
        age: 41,
        alibi: 'يدعي أنه كان يعمل في معمل المواد الكيميائية بالبدروم.',
        motive: 'ديون مالية متراكمة وعرض شراء سري من تاجر تحف.',
        isCulprit: true,
        statement: 'أنا أفنيت حياتي في حماية هذه القطع الأثرية النادرة، كيف أتهم بسرقتها؟'
      },
      {
        id: 'susp-22',
        name: 'رنا الدوسري',
        role: 'مسؤولة أنظمة المراقبة الذكية',
        age: 29,
        alibi: 'كانت في محطة التحكم تراقب الشاشات الموزعة.',
        motive: 'خلافات سابقة مع إدارة المتحف حول حقوق الملكية للبرمجيات.',
        isCulprit: false,
        statement: 'الأنظمة كانت تعمل بكفاءة، لكن هناك شخصاً استخدم صلاحيات الإدارة لتعليق البث.'
      }
    ],
    solutionExplanation: 'السارق هو المرمم كريم القاسم. استغل معرفته بالمركب الكيميائي الخاص بعزل الحساسات، والشفرة المتروكة في الواجهة تشير إلى رقم صفحته في سجل استعارة المخطوطات النادرة التي استعارها يوم الحادثة.',
    downloadFileSize: '34 MB (PDF + ملفات صوتية MP3)',
    tags: ['سرقة ذكية', 'ملف رقمي فوري', 'ألغاز وتشفير', 'تسليم فوري']
  },
  {
    id: 'case-03',
    sku: 'MQ-BOX-003',
    title: 'اختفاء د. ليلى في وادي بني خالد',
    subtitle: 'صندوق أدلة ميداني واقعي - مستوى التحدي الأقصى',
    type: 'physical',
    price: 19.5,
    originalPrice: 24.5,
    difficulty: 'عبقري',
    playtime: '150 - 240 دقيقة',
    playersCount: '2 - 8 محققين',
    ageRating: '+18',
    rating: 5.0,
    reviewsCount: 76,
    stock: 12,
    isFeatured: true,
    isBestSeller: false,
    imageUrl: '/src/assets/images/product_digital_dossier_1793955873276.jpg',
    galleryImages: [
      '/src/assets/images/product_digital_dossier_1793955873276.jpg',
      '/src/assets/images/hero_case_file_desk_1793955870634.jpg',
      '/src/assets/images/product_case_box_deluxe_1793955872923.jpg'
    ],
    summary: 'اختفت الباحثة د. ليلى أثناء رحلتها الاستكشافية في وادي بني خالد. عُثر على سيارتها الرباعية مهجورة، ومذكراتها الميدانية ممزقة بين الصخور.',
    crimeDescription: 'قضية معقدة جداً تمتد عبر 3 طبقات من التحقيق والأسرار. وثائق قديمة، تسجيلات جهاز لاسلكي مشوشة، عينات رمال وصخور مغلفة في أكياس الأدلة الجنائية الشفافة، وحسابات سرية تشير إلى اكتشاف نبتة ذات خواص طبية نادرة.',
    contents: [
      'صندوق ملف القضية الخشبي التذكاري مع أختام رسمية',
      '32 وثيقة تحقيق جنائية واستكشافية مسربة',
      'دفتر الملاحظات الميدانية الخاص بـ د. ليلى مع صفحات محترقة جزئياً',
      'عينات أدلة محاكاة واقعية في أكياس الأدلة الجنائية الرسمية مع ملصقات التوثيق',
      'خريطة طبوغرافية تفصيلية لمنطقة الوادي والرمال مع مسارات GPS',
      'ظرف استنتاجي مرحلي يفتح عند حل المرحلة الأولى'
    ],
    evidenceList: [
      {
        id: 'ev-301',
        title: 'مذكرات د. ليلى الميدانية الممزقة',
        category: 'وثيقة',
        description: 'آخر سطر مكتوب قبل الاختفاء: "أعلم أنهم يراقبونني من التل الغربي.. لم يكن عليّ الوثوق بالدليل الميداني."'
      },
      {
        id: 'ev-302',
        title: 'بيانات جهاز التعقب GPS المتبقي في السيارة',
        category: 'وثيقة',
        description: 'توقف مفاجئ عند الإحداثيات (22.612, 59.089) مع انحراف متعمد عن المسار المتفق عليه بـ 14 كيلومتراً.'
      }
    ],
    suspects: [
      {
        id: 'susp-31',
        name: 'سالم الحارثي',
        role: 'الدليل الجبلي والسائق الميداني',
        age: 48,
        alibi: 'يدعي أن سيارته تعطلت وذهب للبحث عن مساعدة راجلاً.',
        motive: 'اتفاق سري مع وسيط للحصول على إحداثيات النبتة النادرة.',
        isCulprit: true,
        statement: 'أنا أعرف هذه المسالك شبراً شبراً، وتركتها في السيارة آمنة للبحث عن وسيلة مساعدة.'
      }
    ],
    solutionExplanation: 'الدليل سالم الحارثي بالتعاون مع المشتري قام بنقلها لمركبة أخرى مجهزة في النقطة الغربية وإخفاء الدراجة النارية المستأجرة.',
    tags: ['غموض معقد', 'صندوق خشبي', 'للعباقرة', 'أدلة واقعية']
  },
  {
    id: 'case-04',
    sku: 'MQ-DIG-004',
    title: 'لغز رصاصة منتجع صلالة (الغرفة 404)',
    subtitle: 'ملف رقمي سريع - سهرة غموض للأصدقاء والعائلة',
    type: 'digital',
    price: 4.9,
    originalPrice: 7.5,
    difficulty: 'مبتدئ',
    playtime: '60 - 90 دقيقة',
    playersCount: '1 - 5 محققين',
    ageRating: '+12',
    rating: 4.7,
    reviewsCount: 114,
    stock: 999,
    isFeatured: false,
    isBestSeller: true,
    imageUrl: '/src/assets/images/hero_case_file_desk_1793955870634.jpg',
    galleryImages: [
      '/src/assets/images/hero_case_file_desk_1793955870634.jpg',
      '/src/assets/images/product_digital_dossier_1793955873276.jpg'
    ],
    summary: 'صوت إطلاق نار في منتجع شاطئ صلالة يقطع سكون الليل الخريفي. باب الغرفة 404 مقفل بالسلسلة الداخلية والنافذة مفتوحة باتجاه البحر.',
    crimeDescription: 'قضية شيقة وممتعة ومثالية لمن يبدأ تجربته الأولى في ألعاب التحقيق الجنائي! تحتوي على خريطة الفندق، سجل بطاقات النزلاء، وتناقضات ظاهرة في أقوال الشهود الخمسة الذين كانوا في الممر.',
    contents: [
      'ملف PDF من 22 صفحة سهل التصفح على التابلت أو الجوال',
      'سجل نزلاء المنتجع وأوقات تسجيل الدخول والخروج',
      'إفادات شهود العيان ونادل خدمة الغرف',
      'بطاقة حل سريعة تفاعلية على الموقع مع شرح مفصل للجريمة'
    ],
    evidenceList: [
      {
        id: 'ev-401',
        title: 'صورة نافذة الغرفة والسلسلة الحديدية',
        category: 'صورة',
        description: 'السلسلة كانت مربوطة بخيط صيد شفاف يمتد عبر شق الباب إلى أسفل عتبة الممر.'
      }
    ],
    suspects: [
      {
        id: 'susp-41',
        name: 'عزيز مهران',
        role: 'نزيل الغرفة المجاورة 402',
        age: 35,
        alibi: 'كان يمارس السباحة في المسبح الأرضي.',
        motive: 'ابتزاز ومستندات كان الضحية يهدد بنشرها في اليوم التالي.',
        isCulprit: true,
        statement: 'كنت في الماء طوال الوقت والكل رآني هناك.'
      }
    ],
    solutionExplanation: 'استخدم عزيز مهران خدعة خيط الصيد لربط السلسلة الداخلية بعد مغادرته الغرفة وصنع حجة غيابه بالسباحة في المسبح ليوهم الجميع أنه كان هناك وقت سماع الطلقة المسجلة بمؤقت زمني.',
    downloadFileSize: '22 MB (PDF)',
    tags: ['للمبتدئين', 'ملف رقمي', 'سهرة عائلية', 'تحقيق خفيف']
  },
  {
    id: 'case-05',
    sku: 'MQ-BOX-005',
    title: 'ملف الجريمة الباردة: قضية نزوى عام 1998',
    subtitle: 'صندوق الأرشيف الجنائي التذكاري - وثائق سرية معتقة',
    type: 'physical',
    price: 17.5,
    originalPrice: 21.0,
    difficulty: 'محترف',
    playtime: '120 - 160 دقيقة',
    playersCount: '2 - 6 محققين',
    ageRating: '+16',
    rating: 4.9,
    reviewsCount: 52,
    stock: 18,
    isFeatured: false,
    isBestSeller: false,
    imageUrl: '/src/assets/images/product_case_box_deluxe_1793955872923.jpg',
    galleryImages: [
      '/src/assets/images/product_case_box_deluxe_1793955872923.jpg',
      '/src/assets/images/product_digital_dossier_1793955873276.jpg'
    ],
    summary: 'قضية جنائية في حارة العقر القديمة بنزوى أُغلقت قبل ربع قرن وقُيدت ضد مجهول.. تفتحها اليوم بعد ظهور أدلة وبصمات حمض نووي حديثة تكشف التزوير.',
    crimeDescription: 'تجربة استثنائية لعشاق الوثائق التاريخية والأرشيفات القديمة. مستندات مطبوعة بآلة كاتبة قديمة، قصاصات جرائد معتقة، صور فوتوغرافية بالأبيض والأسود مع حواف باهتة، وشهادات وفاة ملغية.',
    contents: [
      'ملف أرشيفي بني كرافت سميك ذو خيوط إغلاق كلاسيكية',
      'قصاصات جرائد صحفية حقيقية مطبوعة من أرشيف عام 1998',
      'تقارير بالآلة الكاتبة مع أختام شرطة قديمة وتوقيعات محققين متقاعدين',
      'فحص الحمض النووي الجديد DNA ومطابقته بقاعدة البيانات الحديثة'
    ],
    evidenceList: [
      {
        id: 'ev-501',
        title: 'قصاصة صحفية قديمة عام 1998',
        category: 'وثيقة',
        description: 'عنوان رئيسي: "غموض يلف حريق مستودع التمور الأثري واختفاء الحارس."'
      }
    ],
    suspects: [
      {
        id: 'susp-51',
        name: 'حمد الدرويش',
        role: 'صاحب المستودع السابق',
        age: 67,
        alibi: 'كان مسافراً خارج البلاد وقتها.',
        motive: 'الاحتيال على بوليصة التأمين بمبالغ طائلة.',
        isCulprit: true,
        statement: 'التحقيق أُغلق وانتهى الأمر منذ عشرين عاماً، لماذا تعيدون نبش الماضي؟'
      }
    ],
    solutionExplanation: 'حمد الدرويش خطط للحريق للتخلص من ديونه وافتعل وفاته المزورة ثم عاد بهوية بديلة، وتحليل الحمض النووي للدم المتبقي على الباب الحديدي كشف تطابقه الجيني معه بنسبة 99.9%.',
    tags: ['جريمة قديمة', 'أرشيف معتق', 'صندوق ورقي', 'نخبة المحققين']
  }
];

export const INITIAL_ORDERS: Order[] = [];

export const STORE_TEMPLATES: StoreTemplateOption[] = [
  {
    id: 'kushk_classic',
    name: 'القالب الحالي — كُشك التحريري',
    badge: 'التصميم الافتراضي الحالي',
    description: 'تصميم أبيض نظيف بهوية قرمزية وخطوط تحريرية متوازنة لإبراز منتجات التحقيق بوضوح.',
    layoutSummary: 'ترويسة خطية + بنر عريض 16:9 + شبكة قضايا 3 أعمدة',
    primaryColor: '#b51a00',
    primaryDark: '#831100',
    bgColor: '#ffffff',
    fgColor: '#0B1220',
    mutedColor: '#556070',
    borderColor: '#E9EDF3',
    surfaceColor: '#F7F7F7',
    footerBgColor: '#b51a00',
    subBannerBgColor: '#0B1220',
    subBannerTextColor: '#ffffff',
    headingFont: 'Thmanyah Serif Text',
    bodyFont: 'Thmanyah Sans',
  },
  {
    id: 'noir_luxury',
    name: 'الغموض الداكن الفاخر (Noir)',
    badge: 'تخطيط سينمائي عمودان',
    description: 'تصميم سينمائي فاخر بواجهة عرض مزدوجة للبنر وبطاقات كبيرة عريضة من عمودين وحواف حادة.',
    layoutSummary: 'ترويسة وسطية + بنر سينمائي مقسوم + بطاقات عريضة (عمودان)',
    primaryColor: '#a87924',
    primaryDark: '#855d17',
    bgColor: '#0d0f14',
    fgColor: '#f3f1eb',
    mutedColor: '#a8b0bf',
    borderColor: '#252a36',
    surfaceColor: '#161a24',
    footerBgColor: '#12151d',
    subBannerBgColor: '#a87924',
    subBannerTextColor: '#ffffff',
    headingFont: 'Thmanyah Serif Display',
    bodyFont: 'IBM Plex Sans Arabic',
  },
  {
    id: 'editorial_calm',
    name: 'الأرشيفي الهادئ (Editorial)',
    badge: 'صحيفة أرشيفية أفقية',
    description: 'تخطيط صحيفة ومجلة أرشيفية بشعار متمركز في الأعلى وبنر تحريري مقسوم وبطاقات أفقية مزدوجة.',
    layoutSummary: 'شعار متمركز + بنر مقسوم بنص تحريري + بطاقات أفقية (قائمة)',
    primaryColor: '#1e3a5f',
    primaryDark: '#122640',
    bgColor: '#fbfaf7',
    fgColor: '#131d31',
    mutedColor: '#5a667a',
    borderColor: '#e5e2d9',
    surfaceColor: '#f2efe7',
    footerBgColor: '#122640',
    subBannerBgColor: '#1e3a5f',
    subBannerTextColor: '#ffffff',
    headingFont: 'Cairo',
    bodyFont: 'IBM Plex Sans Arabic',
  },
  {
    id: 'oman_heritage',
    name: 'التراث العُماني الدافئ (Boutique)',
    badge: 'بوتيك دافئ بإطار دائري',
    description: 'تصميم بوتيك دافئ بحواف منحنية ناعمة وبنر بإطار مزدوج وبطاقات مربعة متمركزة النص.',
    layoutSummary: 'حواف دائرية ناعمة + بنر بوتيك مؤطر + بطاقات مربعة متمركزة',
    primaryColor: '#7c2d12',
    primaryDark: '#5b1e0a',
    bgColor: '#fdf9f3',
    fgColor: '#291f18',
    mutedColor: '#6d5d50',
    borderColor: '#eadfce',
    surfaceColor: '#f6eee1',
    footerBgColor: '#5b1e0a',
    subBannerBgColor: '#291f18',
    subBannerTextColor: '#fdf9f3',
    headingFont: 'Tajawal',
    bodyFont: 'Thmanyah Sans',
  },
  {
    id: 'modern_bright',
    name: 'التجارة العصرية السريعة (Commerce)',
    badge: 'شبكة 4 أعمدة + بنر مزدوج',
    description: 'واجهة متجر سريعة ببنر جانبي ترويجي وشريط تصنيفات مضغوط وشبكة منتجات عالية الكثافة من 4 أعمدة.',
    layoutSummary: 'بحث مدمج + بنر مع بطاقة ترويج جانبية + شبكة 4 أعمدة',
    primaryColor: '#0f766e',
    primaryDark: '#115e59',
    bgColor: '#ffffff',
    fgColor: '#0f172a',
    mutedColor: '#475569',
    borderColor: '#e2e8f0',
    surfaceColor: '#f1f5f9',
    footerBgColor: '#0f172a',
    subBannerBgColor: '#0f766e',
    subBannerTextColor: '#ffffff',
    headingFont: 'Readex Pro',
    bodyFont: 'Cairo',
  },
];

export const FONT_OPTIONS: { id: string; label: string; sample: string; stack: string }[] = [
  {
    id: 'Thmanyah Serif Text',
    label: 'ثماية سيريف للنصوص (الخط التحريري الافتراضي)',
    sample: 'ملف قضية — تحقيق جنائي واقعي',
    stack: "'Thmanyah Serif Text', 'Thmanyah Serif Display', 'IBM Plex Sans Arabic', serif",
  },
  {
    id: 'Thmanyah Serif Display',
    label: 'ثماية سيريف ديسبلاي (عناوين بارزة)',
    sample: 'ملف قضية — تحقيق جنائي واقعي',
    stack: "'Thmanyah Serif Display', 'Thmanyah Serif Text', 'IBM Plex Sans Arabic', serif",
  },
  {
    id: 'Thmanyah Sans',
    label: 'ثماية سانس (واضح وعصري)',
    sample: 'ملف قضية — تحقيق جنائي واقعي',
    stack: "'Thmanyah Sans', 'IBM Plex Sans Arabic', sans-serif",
  },
  {
    id: 'IBM Plex Sans Arabic',
    label: 'IBM Plex Sans Arabic (هندسي متوازن)',
    sample: 'ملف قضية — تحقيق جنائي واقعي',
    stack: "'IBM Plex Sans Arabic', 'Thmanyah Sans', sans-serif",
  },
  {
    id: 'Cairo',
    label: 'القاهرة Cairo (متاجر عربية حديثة)',
    sample: 'ملف قضية — تحقيق جنائي واقعي',
    stack: "'Cairo', 'IBM Plex Sans Arabic', sans-serif",
  },
  {
    id: 'Tajawal',
    label: 'تجوال Tajawal (ناعم ومقروء)',
    sample: 'ملف قضية — تحقيق جنائي واقعي',
    stack: "'Tajawal', 'IBM Plex Sans Arabic', sans-serif",
  },
  {
    id: 'Readex Pro',
    label: 'ريدكس برو Readex Pro (تقني وعصري)',
    sample: 'ملف قضية — تحقيق جنائي واقعي',
    stack: "'Readex Pro', 'IBM Plex Sans Arabic', sans-serif",
  },
];

export const INITIAL_COUPONS: Coupon[] = [
  {
    code: 'OMAN15',
    discountPercent: 15,
    minPurchase: 10,
    isActive: true,
    usageCount: 48,
    expiryDate: '2026-12-31'
  },
  {
    code: 'SALLA20',
    discountPercent: 20,
    minPurchase: 15,
    isActive: true,
    usageCount: 112,
    expiryDate: '2026-11-30'
  },
  {
    code: 'WELCOME2',
    discountAmount: 2.0,
    minPurchase: 8,
    isActive: true,
    usageCount: 89,
    expiryDate: '2026-12-15'
  },
  {
    code: 'CASE2FREE',
    discountPercent: 50,
    minPurchase: 10,
    isActive: true,
    usageCount: 0,
    expiryDate: '2027-12-31'
  }
];

export const INITIAL_REVIEWS: Review[] = [
  {
    id: 'rev-1',
    author: 'محمد البلوشي',
    city: 'مسقط',
    caseTitle: 'قضية مقتل رجل الأعمال طارق اليافعي',
    rating: 5,
    date: 'منذ يومين',
    comment: 'أفضل تجربة غموض وتحقيق عشتها مع الأصدقاء في مسقط! جلسنا 3 ساعات كاملة نربط الأدلة ونفحص بصمات الأصابع وظرف الشمع الأحمر. جودة الورق والمستندات فاخرة جداً واستلمناها عبر أسياد إكسبريس في يومين.',
    verifiedBuyer: true
  },
  {
    id: 'rev-2',
    author: 'مريم المعمرية',
    city: 'صحار',
    caseTitle: 'شفرة سرقة متحف التراث العريق',
    rating: 5,
    date: 'منذ 4 أيام',
    comment: 'الملف الرقمي وصلني مباشرة على الإيميل والواتساب بعد الدفع عبر بوابة ثواني بثوانٍ. التسجيلات الصوتية ممتعة جداً وفكرة الألغاز مشوقة!',
    verifiedBuyer: true
  },
  {
    id: 'rev-3',
    author: 'أحمد بن حمد الهنائي',
    city: 'نزوى',
    caseTitle: 'اختفاء د. ليلى في وادي بني خالد',
    rating: 5,
    date: 'منذ أسبوع',
    comment: 'القضية صعبة ومحبوكة لأعلى مستوى! أكياس الأدلة الجنائية وتقرير الـ GPS عاشتنا جو كأننا في مركز شرطة حقيقي. شكراً لمتجر ملف قضية على هذا الإبداع.',
    verifiedBuyer: true,
    isVisible: true
  }
];

export const INITIAL_SETTINGS: StoreSettings = {
  storeName: 'ملف قضية | CASE FILE OMAN',
  tagline: 'المتجر الأول في سلطنة عُمان لألعاب التحقيق والغموض الجنائي الواقعية',
  ownerName: 'سارة سالم',
  email: 'milaf.qadiya@store.om',
  phone: '+968 91234567',
  whatsapp: '96891234567',
  city: 'مسقط',
  country: 'سلطنة عُمان',
  currency: 'ر.ع',
  currencySymbol: 'ر.ع',
  currencyDecimals: 3,
  useNewOmaniRialSymbol: true,
  storeLogoUrl: '/src/assets/images/logo_case_file_1793955871329.jpg',
  storeBannerUrl: '/src/assets/images/hero_case_file_desk_1793955870634.jpg',
  storeBannerSize: 'small',
  storeBio: 'المتجر العُماني الأول المتخصص في تصميم وإنتاج ألعاب التحقيق والغموض الجنائي الواقعية والرقمية.',
  commercialRegister: 'CR-1094821-OM',
  riyadaNumber: 'RIYADA-90412',
  vatNumber: 'OM-110098412',
  vatRate: 0.05, // 5% VAT in Oman
  vatEnabled: true,
  vatIncludedInPrices: true,
  businessType: 'متجر ألعاب وتجارب تفاعلية (تجارة إلكترونية)',
  tradeName: 'مؤسسة ملف قضية للتجارة الإلكترونية',
  businessRegion: 'محافظة مسقط',
  freeShippingThreshold: 15.0, // 15 OMR for free shipping across Oman
  standardShippingFee: 2.0, // 2 OMR standard shipping
  themeColor: '#800000',
  announcementText: 'خصومات اليوم الوطني — عروض حصرية لفترة محدودة',
  showAnnouncement: true,
  announcementScrolling: true,
  announcementMotion: 'marquee',
  subBannerEnabled: true,
  subBannerText: 'صناديق تحقيق جنائي واقعية تصلك لباب بيتك في عُمان والخليج',
  subBannerBgColor: '#0B1220',
  subBannerTextColor: '#ffffff',
  storeLanguage: 'ar',
  maintenancePin: '1234',
  emailOrderAlerts: true,
  monthlySalesGoal: 500,
  annualSalesGoal: 6000,
  monthlyOrdersGoal: 35,
  annualOrdersGoal: 420,
  enableGiftOptions: true,
  giftWrapEnabled: true,
  giftWrapFee: 1.5,
  giftMessageEnabled: true,
  giftSectionLabel: 'إرسال هذا الطلب كهدية مغلفة 🎁',

  // Bank Account & Cards
  enableBankTransfer: true,
  bankName: 'بنك مسقط (Bank Muscat)',
  bankAccountName: 'متجر ملف قضية - سارة سالم',
  bankAccountNumber: '0315 0987 6540 1001',
  bankTransferPhone: '91234567',
  bankIban: 'OM72BMAO0000000315098765401',
  bankBranch: 'فرع الموج مسقط الرئيسي',
  bankTransferInstructions: 'يرجى تحويل إجمالي الطلب إلى الحساب البنكي أعلاه، ثم إرسال صورة إشعار التحويل عبر الواتساب لتجهيز الطلب وشحنه فوراً.',

  // Second Bank Account
  enableBank2: true,
  bank2Name: 'بنك ظفار (Bank Dhofar)',
  bank2AccountName: 'متجر ملف قضية للألعاب والتحقيق',
  bank2AccountNumber: '0108 1122 3340 1001',
  bank2Iban: 'OM44BDHO0000000108112233401',

  // Payment Gateways
  enableThawani: true,
  enableOmanNet: true,
  enableApplePay: true,
  enableCards: true,
  enableCod: true,
  codFee: 1.0,

  // Storewide Discounts
  storewideDiscountActive: false,
  storewideDiscountPercent: 10,
  storewideDiscountLabel: 'عروض حصرية لفترة محدودة',

  // BOGO: اشتري قضية واحصل على الثانية مجاناً
  enableBogo: true,
  bogoType: 'free',
  bogoText: 'عرض خاص: اشتري قضية جنائية واحصل على الثانية مجاناً! 🔥',
  bogoMinQuantity: 2,

  // Loyalty Points
  enableLoyalty: true,
  pointsPerOmr: 10,
  omrPer100Points: 1.0,
  minPointsToRedeem: 50,
  customerLoyaltyPoints: 150,

  // Colors & Theme
  activeThemeId: 'kushk_classic',
  headingFont: 'Thmanyah Serif Text',
  bodyFont: 'Thmanyah Sans',
  primaryColor: '#b51a00',
  primaryDark: '#831100',
  accentColor: '#991b1b',
  headerBgColor: '#ffffff',
  footerBgColor: '#b51a00',

  // The 4 Trust Badges in the Middle + Custom Badges
  badge1Title: 'سجل تجاري مرخص',
  badge1Subtitle: 'معتمد في سلطنة عُمان وبطاقة ريادة',
  badge1Enabled: true,
  badge2Title: 'توصيل سريع أسياد ودليلي',
  badge2Subtitle: 'توصيل لكافة محافظات سلطنة عُمان ودول الخليج',
  badge2Enabled: true,
  badge3Title: 'تسليم فوري للملفات',
  badge3Subtitle: 'تحميل مباشر فور الدفع عبر الإيميل',
  badge3Enabled: true,
  badge4Title: 'دفع آمن وسريع',
  badge4Subtitle: 'Apple Pay، بطاقة البنك، أو التحويل البنكي',
  badge4Enabled: true,
  customBadges: [
    {
      id: 'cb-24h',
      title: 'خدمة متواصلة 24 ساعة',
      subtitle: 'استقبال الطلبات والرد السريع طوال اليوم',
      icon: 'Clock',
      enabled: true
    },
    {
      id: 'cb-gift',
      title: 'خيار الإهداء والتغليف',
      subtitle: 'إمكانية تغليف القضية كهدية مع رسالة خاصة',
      icon: 'Gift',
      enabled: true
    },
    {
      id: 'cb-love',
      title: 'صُنع بحب في عُمان ❤️',
      subtitle: 'حبكات جنائية عُمانية وعربية أصيلة 100%',
      icon: 'Heart',
      enabled: true
    }
  ],

  // Digital Investigation Room Teaser
  roomTitle: 'غرفة التحقيق الرقمية التفاعلية..',
  roomSubtitle: 'ادخل عالم الاستجوابات الجنائية من جوالك',
  roomDescription: 'سواء اخترت الصندوق الورقي الفاخر أو الملف الرقمي الفوري، ستحصل على وصول تفاعلي كامل للاستماع إلى التسجيلات المسربة، فحص صور مسرح الجريمة، وتقديم لائحة الاتهام النهائية لإغلاق القضية!',
  roomBadge: 'ميزة حصرية لعملاء متجر ملف قضية',
  roomStatNumber: '100%',
  roomStatLabel: 'إثارة واقعية',
  roomStatSub: 'مستندات حقيقية وأختام سرية',
  roomCtaText: 'تجربة بوابة المحقق الآن',
  roomEnabled: true,

  // Customer Service & Contact Us
  supportPhone: '+968 9123 4567',
  supportEmail: 'support@casefile.om',
  supportWhatsapp: '96891234567',
  supportHours: 'يومياً من 9:00 صباحاً حتى 11:00 مساءً',
  supportAddress: 'الموج مسقط، سلطنة عُمان',
  supportResponseTime: 'خلال أقل من 15 دقيقة عبر الواتساب',

  // Footer
  footerAboutText: 'المتجر العُماني الأول المتخصص في تصميم وإنتاج ألعاب التحقيق والغموض الجنائي الواقعية. مستندات حقيقية، تسجيلات استجواب مسربة، وبصمات أدلة تشعرك وكأنك في مسرح جريمة حقيقي.',
  footerCopyrightText: 'جميع الحقوق محفوظة © 2026 متجر ملف قضية - سلطنة عُمان',
  showFooterLegalBadge: true,
  showFooterSocial: true,
  footerPadding: 'normal',
  showFooterBrandCol: true,
  showFooterQuickLinks: true,
  showFooterPoliciesCol: true,
  showFooterContactCol: true,
  showFooterPaymentBar: true,
  footerCustomNote: '',
  footerHelpTitle: 'المساعدة',
  showFooterShippingLink: true,
  footerShippingTitle: 'الشحن والتوصيل',
  footerShippingText: 'نشحن في سلطنة عُمان عبر جيناكم وأسياد إكسبريس (1-3 أيام عمل)، وشحن سريع لدول الخليج.',
  showFooterReturnPrivacyLink: true,
  footerReturnPrivacyTitle: 'المرتجعات والخصوصية',
  footerReturnPrivacyText: 'سياسة الاسترجاع والخصوصية: نظراً لطبيعة ألعاب الغموض، لا يمكن استرجاع الملفات بعد فتح الختم أو تحميل النسخة الرقمية، وبياناتك محفوظة بسرية تامة.',
  orderSuccessTitle: 'شكراً لطلبك من "ملف قضية"!',
  orderSuccessMessage: 'تم تأكيد طلبك بنجاح\nيجري الآن تجهيز ملف القضية الخاص بك، وستصلك تفاصيل التسليم خلال دقائق.\nهل أنت مستعد لكشف الحقيقة؟ 🔍',

  // Categories
  categories: [
    { id: 'all', label: 'جميع القضايا', iconName: 'Compass', isActive: true },
    { id: 'physical', label: 'صناديق ورقية فاخرة', iconName: 'Box', isActive: true },
    { id: 'digital', label: 'ملفات رقمية فورية', iconName: 'Download', isActive: true },
    { id: 'bestseller', label: 'الأكثر طلباً', iconName: 'Flame', isActive: true },
    { id: 'expert', label: 'صعوبة عالية للمحترفين', iconName: 'ShieldAlert', isActive: true },
    { id: 'beginner', label: 'سهرات عائلية وسريعة', iconName: 'Users', isActive: true }
  ],

  // FAQs
  faqs: [
    {
      id: 'faq-1',
      question: 'كيف تعمل لعبة ملف قضية الجنائية؟',
      answer: 'تصلك القضية (سواء في صندوق ورقي فاخر بالشحن أو ملف رقمي فوري). تبدأ أنت وفريقك بقراءة تقرير الحادثة، فحص الأدلة الجنائية، مطابقة أوقات أقوال المشتبه بهم مع كاميرات المراقبة، واستبعاد الأبرياء حتى تكشف القاتل الحقيقي وتفتح ظرف الحل النهائي المختوم بالشمع!',
      isVisible: true
    },
    {
      id: 'faq-2',
      question: 'هل اللعبة تُلعب لمرة واحدة فقط؟',
      answer: 'نعم، نظراً لوجود قاتل محدد وحبكة روائية محكمة ومتقنة، بمجرد أن تكشف اللغز ينتهي سر القضية. ولكن الرائع أن الصندوق الورقي فاخر جداً ومحافظ عليه، فيمكنك بعد حله إهداؤه لأصدقائك أو إقامة تحدٍ لهم!',
      isVisible: true
    },
    {
      id: 'faq-3',
      question: 'كم يستغرق توصيل الصناديق في محافظات سلطنة عُمان؟',
      answer: 'نشحن عبر أسياد إكسبريس ودليلي. الطلبات داخل مسقط تصل خلال 24-48 ساعة، وباقي المحافظات (ظفار، الباطنة، الداخلية، الشرقية، الظاهرة، مسندم) خلال 2-3 أيام عمل.',
      isVisible: true
    },
    {
      id: 'faq-4',
      question: 'متى أستلم الملف الرقمي الفوري (Digital)؟',
      answer: 'مباشرة وفور تأكيد الدفع! يظهر لك رابط التحميل الفوري على الشاشة، وتصلك نسخة على بريدك الإلكتروني والواتساب.',
      isVisible: true
    },
    {
      id: 'faq-5',
      question: 'كم عدد الأشخاص المناسب للعب؟',
      answer: 'يمكنك لعبها بمفردك كمحقق منفرد، أو مع 2 إلى 8 لاعبين في جلسة عائلية أو مع الأصدقاء. كل شخص يتولى فحص دليل معين ويناقش نظرياته مع الفريق.',
      isVisible: true
    }
  ],

  // Logistics (Local Oman + GCC + International)
  enableAsyad: true,
  enableDalilee: true,
  enableOtolocker: true,
  asyadFee: 2.0,
  dalileeFee: 2.5,
  otolockerFee: 1.5,
  deliveryDaysMuscat: 'خلال 24 إلى 48 ساعة',
  deliveryDaysOther: 'خلال 2 إلى 3 أيام عمل',
  gccShippingEnabled: true,
  gccShippingFee: 6.5,
  gccFreeShippingThreshold: 45,
  gccCarrierName: 'DHL / أرامكس الخليج السريع',
  gccDeliveryDays: '3 - 5 أيام عمل لدول الخليج',
  internationalShippingEnabled: true,
  internationalShippingFee: 12.0,
  internationalCarrierName: 'DHL الدولي (الشحن العالمي)',
  internationalDeliveryDays: '5 - 8 أيام عمل دولياً',

  // Hero & Copy
  heroBadgeText: 'الألعاب الأكثر إثارة وواقعية في سلطنة عُمان 🇴🇲',
  heroTitle: 'أنت المحقق الجنائي.. فك الألغاز واكشف الجاني الحقيقي!',
  heroSubtitle: 'صناديق تحقيقات واقعية فاخرة تصلك إلى باب بيتك، وملفات تفاعلية رقمية فورية مع تسجيلات صوتية وأدلة جنائية سرية.',
  heroCtaText: 'استكشف ملفات القضايا الآن',

  // Social Links
  instagramUrl: 'https://instagram.com/casefile.om',
  tiktokUrl: 'https://tiktok.com/@casefile.om',
  twitterUrl: 'https://x.com/casefile_om',

  // Instagram Bio Link App Tool & Custom Domain
  instagramBioTitle: 'ملف قضية | متجر التحقيق الجنائي 🇴🇲',
  instagramBioDesc: 'أقوى ألعاب الغموض والتحقيق في عُمان 🔍 اطلب قضيتك واستلمها فوراً أو شحن لباب بيتك!',
  instagramHandle: '@casefile.om',
  instagramButtonText: '🔍 اطلب قضيتك الآن وتحدى أصحابك',
  customDomain: 'casefileom.com',
  shortStoreUrl: 'https://ais-pre-nnytjrurahey77eokcbqn4-208376106644.europe-west1.run.app/casefile',

  // Invoices Configuration (الفواتير - اختيار ما يظهر في الفاتورة)
  invoices: {
    showLogo: true,
    showCrNumber: true,
    showVatNumber: true,
    showRiyadaNumber: true,
    showBankDetails: true,
    showQrCode: true,
    showCustomerAddress: true,
    showStampSignature: true,
    thankYouMessage: 'شكراً لثقتكم بمتجر ملف قضية، نتمنى لكم جلسة تحقيق مشوقة وكشف الجاني الحقيقي!',
    invoiceTerms: 'البضاعة المباعة تخضع لسياسة الاستبدال خلال 3 أيام للصناديق الورقية المغلقة بالختم الشمعي الأصلي.',
    invoicePrefix: 'INV-OM-',
    signatureText: 'إدارة متجر ملف قضية - سلطنة عُمان'
  },

  // Storefront Section Visibility Manager (حذف وإضافة أقسام المتجر)
  sections: {
    showBanner: true,
    showBestSellers: true,
    showHero: true,
    showStories: false,
    showTrustBadges: true,
    showCatalog: true,
    showRoom: true,
    showReviews: true,
    showFaq: true,
    showContact: true,
    showBio: true
  },

  // Salla Advanced System (نظام سلة المتقدم)
  maintenanceMode: false,
  maintenanceMessage: 'متجر ملف قضية في وضع الصيانة والتحديث لإضافة قضايا جنائية حصرية جديدة. سنعود للعمل قريباً!',
  stories: INITIAL_STORIES,
  sallaApps: INITIAL_SALLA_APPS,

  customShippingMethods: [],
  shippingZones: DEFAULT_SHIPPING_ZONES,

  // Notification Templates & Alerts (إشعارات الطلبات والتواصل المباشر)
  notifications: {
    autoNotifyWhatsapp: true,
    soundAlertsEnabled: true,
    orderReceivedTemplate: 'مرحباً {customer_name}! 🔍\nتم استلام طلبك بنجاح من متجر ملف قضية (رقم الطلب: {order_id}).\nإجمالي المبلغ: {total} ر.ع\nطريقة الدفع: {payment_method}\n📄 رابط فاتورتك وتتبع الطلب:\n{invoice_link}\nسيتم تجهيز ملفات قضيتك وتغليفها بأعلى معايير السرية الجنائية وشحنها فوراً!',
    orderShippedTemplate: 'عزيزي المحقق {customer_name}! 📦\nيسرنا إبلاغك بأنه تم شحن صندوق قضيتك عبر شركة ({shipping_company}).\nرقم بوليصة التتبع: {tracking_number}\n📄 رابط الفاتورة والتتبع: {invoice_link}\nنتمنى لك ولفريقك وقتاً ممتعاً في تفنيد الأدلة!',
    orderDeliveredTemplate: 'مرحباً {customer_name}! 🎉\nتم تسليم طلبك بنجاح. نتمنى أن تستمتعوا بحل القضية وكشف القاتل الحقيقي، ويسعدنا تقييمكم للتجربة عبر موقعنا.\n📄 فاتورة الطلب: {invoice_link}'
  },

  // Welcome Offer Popup Card & Floating Corner Icon
  welcomeOffer: {
    enabled: true,
    imageUrl: '/src/assets/images/product_case_box_deluxe_1793955872923.jpg',
    badgeText: 'عرض المحقق الخاص 🔍',
    title: 'يا محقق عرضك ينتظرك',
    subtitle: 'اشتر قضية والثانية مجانا',
    ctaText: 'اضغط هنا وخذ كوبونك على الواتس',
    disclaimerText: '*بتعبئة هذا النموذج ستقوم بالتسجيل لتلقي رسائلنا على الواتس ويمكنك الالغاء في اي وقت',
    couponCode: 'CASE2FREE',
    floatingButtonText: 'عرض المحقق',
    deliveryMode: 'whatsapp',
    whatsappMessage: 'مرحباً، أريد كوبون المحقق 🔍\nرقمي: {phone}'
  }
};
