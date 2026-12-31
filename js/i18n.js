/**
 * Internationalization (i18n) Module
 * Supports Hebrew, English, Arabic, Russian, Ukrainian
 */

const I18n = (function() {
  const STORAGE_KEY = 'manzel_language';
  const RTL_LANGUAGES = ['he', 'ar'];
  const LANG_CODES = {
    he: 'HE',
    en: 'EN',
    ar: 'AR',
    ru: 'RU',
    uk: 'UK'
  };

  // Expense type translations (Hebrew key -> translations)
  // These are the actual expense types from the Google Sheets data
  const expenseTypes = {
    // Utilities
    'חשמל': { en: 'Electricity', ar: 'كهرباء', ru: 'Электричество', uk: 'Електрика' },
    // Cleaning
    'מנקה': { en: 'Cleaner', ar: 'عامل نظافة', ru: 'Уборщик', uk: 'Прибиральник' },
    'ניקוי חצר': { en: 'Courtyard Cleaning', ar: 'تنظيف الفناء', ru: 'Уборка двора', uk: 'Прибирання подвір\'я' },
    'חומר ניקוי רצפה': { en: 'Floor Cleaning Materials', ar: 'مواد تنظيف الأرضية', ru: 'Средства для мытья пола', uk: 'Засоби для миття підлоги' },
    'ציוד לניקוי חצר בניין': { en: 'Building Courtyard Cleaning Equipment', ar: 'معدات تنظيف فناء المبنى', ru: 'Оборудование для уборки двора', uk: 'Обладнання для прибирання подвір\'я' },
    // Repairs
    'תיקון ביוב': { en: 'Sewage Repair', ar: 'إصلاح الصرف الصحي', ru: 'Ремонт канализации', uk: 'Ремонт каналізації' },
    'החלפת כפתורי חדר מדרגות 2x': { en: 'Stairwell Button Replacement (2x)', ar: 'استبدال أزرار بئر الدرج (2x)', ru: 'Замена кнопок лестничной клетки (2x)', uk: 'Заміна кнопок сходової клітки (2x)' },
    'מפסק תאורה מדרגות': { en: 'Stairwell Light Switch', ar: 'مفتاح إضاءة الدرج', ru: 'Выключатель света на лестнице', uk: 'Вимикач світла на сходах' },
    // Roof
    'זפת לגג': { en: 'Tar for Roof', ar: 'قطران للسقف', ru: 'Гудрон для крыши', uk: 'Гудрон для даху' },
    // Keys
    'שכפול מפתחות גג ומרתף': { en: 'Key Duplication - Roof & Basement', ar: 'نسخ مفاتيح السطح والقبو', ru: 'Копирование ключей - крыша и подвал', uk: 'Копіювання ключів - дах і підвал' },
    'מפתחות מקלט': { en: 'Shelter Keys', ar: 'مفاتيح الملجأ', ru: 'Ключи от убежища', uk: 'Ключі від сховища' },
    // Financial/Administrative
    'שארית קופה 2022': { en: 'Fund Remainder 2022', ar: 'رصيد الصندوق 2022', ru: 'Остаток кассы 2022', uk: 'Залишок каси 2022' },
    'חוב 2022 מירב': { en: 'Debt 2022 - Mirav', ar: 'دين 2022 - ميراف', ru: 'Долг 2022 - Мирав', uk: 'Борг 2022 - Мірав' },
    'חוב 2022 גבי': { en: 'Debt 2022 - Gabi', ar: 'دين 2022 - غابي', ru: 'Долг 2022 - Габи', uk: 'Борг 2022 - Габі' },
    'תשלום חוב 2022 מירב': { en: 'Debt Payment 2022 - Mirav', ar: 'دفعة دين 2022 - ميراف', ru: 'Оплата долга 2022 - Мирав', uk: 'Оплата боргу 2022 - Мірав' }
  };

  const translations = {
    he: {
      buildingAddress: 'דרך אלנבי 131א, חיפה',
      title: 'ניהול בניין',
      subtitle: 'מעקב תשלומים והוצאות',
      totalFund: 'קופת ועד בית',
      currency: '₪',
      building: 'הבניין',
      expenses: 'הוצאות',
      lockCode: 'קוד כניסה',
      expenseType: 'סוג',
      expensePrice: 'מחיר',
      expenseReceipt: 'קבלה',
      expenseNotes: 'הערות',
      viewReceipt: 'צפה בקבלה',
      floor: 'קומה',
      apartment: 'דירה',
      residentDetails: 'פרטי דייר',
      propertyOwner: 'בעל הנכס',
      back: 'חזרה',
      amountOwed: 'חוב עד החודש הנוכחי',
      paymentHistory: 'היסטוריית תשלומים',
      paid: 'שולם',
      notPaid: 'לא שולם',
      partial: 'חלקי',
      discount: 'הנחה',
      months: ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'],
      noDebt: 'אין חוב',
      previousResident: 'דייר קודם',
      previousResidentOwes: 'חוב של הדייר הקודם ({name})',
      previousResidentDebt: 'דייר קודם חייב {amount} ₪',
      debt: 'חוב',
      facadeLabel: 'הבניין מצד חדר המדרגות',
      pickApartment: 'בחרו דירה בבניין כדי לראות את התשלומים שלה',
      closeApartment: 'סגירת פרטי הדירה',
      legendLit: 'חלון מואר: שולם החודש',
      legendDebt: 'מספר אדום: יש חוב',
      towardsAllenby: 'אלנבי',
      allDetails: 'לכל הפרטים',
      paymentsYear: 'תשלומים {year}',
      loading: 'טוען...',
      error: 'שגיאה בטעינת הנתונים',
      payNow: 'תשלום',
      paymentTitle: 'תשלום עבור ועד בית',
      paymentMonthly: 'בעל דירה מחוייב בתשלום 50 שקלים עבור כל חודש.',
      paymentDiscount: 'הנחה למשלמים מראש עבור כל השנה 550 שקל בלבד (במקום 600)',
      paymentMethods: 'לנוחיותכם ניתן לשלם באמצעות אחת הדרכים הבאות:',
      paymentCash: 'מזומן',
      themeLight: 'בהיר',
      themeAuto: 'אוטו',
      themeDark: 'כהה',
      debtMessageGreeting: 'שלום,',
      debtMessageIntro: 'אני פונה אליך בנושא תשלום ועד הבית.',
      debtMessageCurrentYear: 'נכון להיום, קיים חוב של {amount} ₪ עבור שנת {year}',
      debtMessageMonths: 'עבור החודשים: {months}',
      debtMessagePastYear: 'בנוסף, קיים חוב של {amount} ₪ עבור שנת {year}',
      debtMessageClosing: 'אשמח אם תוכל/י להסדיר את התשלום בהקדם. תודה רבה!',
      debtMessageLink: 'לצפייה בפרטים:',
      copied: 'הועתק',
      paidThisMonth: 'שילמו החודש: {count} מתוך {total} דירות',
      projects: 'פרויקטים',
      projectDue: 'עד {date}',
      projectCollected: '{collected} מתוך {goal} ₪',
      projectApartments: '{paid}/{total} דירות',
      completedProjects: 'פרויקטים קודמים',
      overdue: 'באיחור',
      future: 'עתידי',
      noExpenses: 'אין הוצאות להצגה',
      projectNotFound: 'הפרויקט לא נמצא',
      backHome: 'חזרה לדף הראשי',
      totalCost: 'עלות כוללת: {amount} ₪',
      perApartment: '{amount} ₪ לדירה',
      remaining: 'נותר {amount} ₪',
      methodCash: 'מזומן',
      methodBit: 'ביט',
      methodPaybox: 'פייבוקס',
      paidOf: '{paid} מתוך {total} דירות שילמו',
      debtMessageProject: 'עבור פרויקט "{name}" נותר לתשלום {amount} ₪',
      adminTitle: 'ניהול',
      adminPin: 'קוד גישה',
      adminLogin: 'כניסה',
      adminWrongPin: 'קוד שגוי',
      adminLocked: 'יותר מדי ניסיונות. נסו שוב אחרי {time}',
      adminNetworkRetry: 'אין חיבור לשרת. אפשר לנסות שוב - השמירה לא תוכפל',
      adminMonthly: 'חודשי',
      adminProject: 'פרויקט',
      adminExpense: 'הוצאה',
      adminApartment: 'דירה',
      adminYear: 'שנה',
      adminMonths: 'חודשים',
      adminWholeYear: 'כל השנה (550 ₪)',
      adminSave: 'שמירה',
      adminSaving: 'שומר...',
      adminSaved: 'נשמר',
      adminSkipped: 'כבר רשום: {months}',
      adminMissingYear: 'אין שורות לשנת {year} בגיליון. יש להוסיף אותן ידנית.',
      adminAmount: 'סכום',
      adminDate: 'תאריך',
      adminMethod: 'אמצעי תשלום',
      adminType: 'סוג הוצאה',
      adminReceipt: 'קבלה (לא חובה)',
      adminAddReceipt: '📎 צילום או קובץ',
      adminReceiptTooLarge: 'הקובץ גדול מדי (עד 10MB)',
      adminReceiptUnsupported: 'אפשר לצרף רק תמונה או PDF',
      adminLogout: 'יציאה',
      adminSelectApartment: 'יש לבחור דירה',
      adminSelectMonths: 'יש לבחור לפחות חודש אחד',
      adminNoProjects: 'אין פרויקטים פתוחים',
      projectPaidOut: 'יצא מהקופה: {amount} ₪',
      projectBalance: 'יתרה בקופה: {amount} ₪',
      projectPaidToContractor: 'שולם לקבלן {paid} מתוך {total} ₪',
      projectExpensesTitle: 'תשלומים מקופת הפרויקט',
      adminFrom: 'שולם מ...',
      adminFromFund: 'קופת ועד הבית'
    },
    en: {
      buildingAddress: 'Derech Allenby 131A, Haifa',
      title: 'Building Management',
      subtitle: 'Payment and expense tracking',
      totalFund: 'Building Maintenance Fund',
      currency: '₪',
      building: 'Building',
      expenses: 'Expenses',
      lockCode: 'Door code',
      expenseType: 'Type',
      expensePrice: 'Price',
      expenseReceipt: 'Receipt',
      expenseNotes: 'Notes',
      viewReceipt: 'View Receipt',
      floor: 'Floor',
      apartment: 'Apt',
      residentDetails: 'Resident Details',
      propertyOwner: 'Property Owner',
      back: 'Back',
      amountOwed: 'Amount owed until this month',
      paymentHistory: 'Payment History',
      paid: 'Paid',
      notPaid: 'Not paid',
      partial: 'Partial',
      discount: 'Discount',
      months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
      noDebt: 'No debt',
      previousResident: 'Previous resident',
      previousResidentOwes: 'Owed by the previous resident ({name})',
      previousResidentDebt: 'Previous resident owes {amount} ₪',
      debt: 'Debt',
      facadeLabel: 'The building from the stairwell side',
      pickApartment: 'Pick an apartment in the building to see its payments',
      closeApartment: 'Close apartment details',
      legendLit: 'Lit window: paid this month',
      legendDebt: 'Red number: owes money',
      towardsAllenby: 'Allenby',
      allDetails: 'See all details',
      paymentsYear: 'Payments {year}',
      loading: 'Loading...',
      error: 'Error loading data',
      payNow: 'Pay',
      paymentTitle: 'Building Committee Payment',
      paymentMonthly: 'Apartment owners are required to pay 50 shekels per month.',
      paymentDiscount: 'Discount for paying in advance for the whole year: only 550 shekels (instead of 600)',
      paymentMethods: 'For your convenience, you can pay using one of the following methods:',
      paymentCash: 'Cash',
      themeLight: 'Light',
      themeAuto: 'Auto',
      themeDark: 'Dark',
      debtMessageGreeting: 'Hello,',
      debtMessageIntro: 'I am reaching out regarding building maintenance payments.',
      debtMessageCurrentYear: 'As of today, there is an outstanding balance of {amount} ₪ for {year}',
      debtMessageMonths: 'for the months: {months}',
      debtMessagePastYear: 'Additionally, there is an outstanding balance of {amount} ₪ for {year}',
      debtMessageClosing: 'I would appreciate if you could settle the payment at your earliest convenience. Thank you!',
      debtMessageLink: 'View details:',
      copied: 'Copied',
      paidThisMonth: 'Paid this month: {count} of {total} apartments',
      projects: 'Projects',
      projectDue: 'Due {date}',
      projectCollected: '{collected} of {goal} ₪',
      projectApartments: '{paid}/{total} apartments',
      completedProjects: 'Past projects',
      overdue: 'Overdue',
      future: 'Upcoming',
      noExpenses: 'No expenses to show',
      projectNotFound: 'Project not found',
      backHome: 'Back to home',
      totalCost: 'Total cost: {amount} ₪',
      perApartment: '{amount} ₪ per apartment',
      remaining: '{amount} ₪ left',
      methodCash: 'Cash',
      methodBit: 'Bit',
      methodPaybox: 'PayBox',
      paidOf: '{paid} of {total} apartments paid',
      debtMessageProject: 'For the "{name}" project, {amount} ₪ remains to be paid',
      adminTitle: 'Admin',
      adminPin: 'PIN',
      adminLogin: 'Log in',
      adminWrongPin: 'Wrong PIN',
      adminLocked: 'Too many attempts. Try again after {time}',
      adminNetworkRetry: 'Could not reach the server. You can try again - it will not be saved twice',
      adminMonthly: 'Monthly',
      adminProject: 'Project',
      adminExpense: 'Expense',
      adminApartment: 'Apartment',
      adminYear: 'Year',
      adminMonths: 'Months',
      adminWholeYear: 'Whole year (550 ₪)',
      adminSave: 'Save',
      adminSaving: 'Saving...',
      adminSaved: 'Saved',
      adminSkipped: 'Already recorded: {months}',
      adminMissingYear: 'There are no rows for {year} in the sheet. Add them manually.',
      adminAmount: 'Amount',
      adminDate: 'Date',
      adminMethod: 'Payment method',
      adminType: 'Expense type',
      adminReceipt: 'Receipt (optional)',
      adminAddReceipt: '📎 Photo or file',
      adminReceiptTooLarge: 'File is too large (max 10MB)',
      adminReceiptUnsupported: 'Only a photo or PDF can be attached',
      adminLogout: 'Log out',
      adminSelectApartment: 'Choose an apartment',
      adminSelectMonths: 'Choose at least one month',
      adminNoProjects: 'No open projects',
      projectPaidOut: 'Paid out: {amount} ₪',
      projectBalance: 'Balance: {amount} ₪',
      projectPaidToContractor: '{paid} of {total} ₪ paid to the contractor',
      projectExpensesTitle: 'Payments from the project',
      adminFrom: 'Paid from',
      adminFromFund: 'Building fund'
    },
    ar: {
      buildingAddress: 'شارع أللنبي 131أ، حيفا',
      title: 'إدارة المبنى',
      subtitle: 'تتبع المدفوعات والمصروفات',
      totalFund: 'صندوق صيانة المبنى',
      currency: '₪',
      building: 'المبنى',
      expenses: 'المصروفات',
      lockCode: 'رمز الباب',
      expenseType: 'النوع',
      expensePrice: 'السعر',
      expenseReceipt: 'الإيصال',
      expenseNotes: 'ملاحظات',
      viewReceipt: 'عرض الإيصال',
      floor: 'طابق',
      apartment: 'شقة',
      residentDetails: 'تفاصيل المقيم',
      propertyOwner: 'مالك العقار',
      back: 'رجوع',
      amountOwed: 'المبلغ المستحق حتى هذا الشهر',
      paymentHistory: 'سجل الدفعات',
      paid: 'مدفوع',
      notPaid: 'غير مدفوع',
      partial: 'جزئي',
      discount: 'خصم',
      months: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
      noDebt: 'لا يوجد دين',
      previousResident: 'الساكن السابق',
      previousResidentOwes: 'دين الساكن السابق ({name})',
      previousResidentDebt: 'الساكن السابق مدين بـ {amount} ₪',
      debt: 'دين',
      facadeLabel: 'المبنى من جهة بيت الدرج',
      pickApartment: 'اختاروا شقة في المبنى لرؤية مدفوعاتها',
      closeApartment: 'إغلاق تفاصيل الشقة',
      legendLit: 'نافذة مضاءة: دُفع هذا الشهر',
      legendDebt: 'رقم أحمر: يوجد دين',
      towardsAllenby: 'اللنبي',
      allDetails: 'كل التفاصيل',
      paymentsYear: 'المدفوعات {year}',
      loading: 'جار التحميل...',
      error: 'خطأ في تحميل البيانات',
      payNow: 'دفع',
      paymentTitle: 'دفع لجنة المبنى',
      paymentMonthly: 'يجب على صاحب الشقة دفع 50 شيكل عن كل شهر.',
      paymentDiscount: 'خصم للدفع المسبق للسنة كاملة: 550 شيكل فقط (بدلاً من 600)',
      paymentMethods: 'لراحتكم، يمكنكم الدفع بإحدى الطرق التالية:',
      paymentCash: 'نقداً',
      themeLight: 'فاتح',
      themeAuto: 'تلقائي',
      themeDark: 'داكن',
      debtMessageGreeting: 'مرحباً،',
      debtMessageIntro: 'أتواصل معك بخصوص دفعات صيانة المبنى.',
      debtMessageCurrentYear: 'حتى اليوم، هناك رصيد مستحق قدره {amount} ₪ لعام {year}',
      debtMessageMonths: 'عن الأشهر: {months}',
      debtMessagePastYear: 'بالإضافة إلى ذلك، هناك رصيد مستحق قدره {amount} ₪ لعام {year}',
      debtMessageClosing: 'سأكون ممتناً لو تمكنت من تسوية الدفعة في أقرب وقت ممكن. شكراً لك!',
      debtMessageLink: 'لعرض التفاصيل:',
      copied: 'تم النسخ',
      paidThisMonth: 'دفعوا هذا الشهر: {count} من {total} شقق',
      projects: 'المشاريع',
      projectDue: 'حتى {date}',
      projectCollected: '{collected} من {goal} ₪',
      projectApartments: '{paid}/{total} شقق',
      completedProjects: 'مشاريع سابقة',
      overdue: 'متأخر',
      future: 'قادم',
      noExpenses: 'لا توجد مصاريف للعرض',
      projectNotFound: 'المشروع غير موجود',
      backHome: 'العودة إلى الصفحة الرئيسية',
      totalCost: 'التكلفة الإجمالية: {amount} ₪',
      perApartment: '{amount} ₪ للشقة',
      remaining: 'متبقي {amount} ₪',
      methodCash: 'نقدًا',
      methodBit: 'بيت',
      methodPaybox: 'بايبوكس',
      paidOf: 'دفعت {paid} من {total} شقق',
      debtMessageProject: 'لمشروع "{name}" يتبقى للدفع {amount} ₪',
      adminTitle: 'الإدارة',
      adminPin: 'رمز الدخول',
      adminLogin: 'دخول',
      adminWrongPin: 'رمز خاطئ',
      adminLocked: 'محاولات كثيرة. حاول مرة أخرى بعد {time}',
      adminNetworkRetry: 'تعذّر الاتصال بالخادم. يمكنك المحاولة مرة أخرى - لن يُحفظ مرتين',
      adminMonthly: 'شهري',
      adminProject: 'مشروع',
      adminExpense: 'مصروف',
      adminApartment: 'شقة',
      adminYear: 'سنة',
      adminMonths: 'أشهر',
      adminWholeYear: 'السنة كاملة (550 ₪)',
      adminSave: 'حفظ',
      adminSaving: 'جارٍ الحفظ...',
      adminSaved: 'تم الحفظ',
      adminSkipped: 'مسجل مسبقًا: {months}',
      adminMissingYear: 'لا توجد صفوف لسنة {year} في الجدول. أضفها يدويًا.',
      adminAmount: 'المبلغ',
      adminDate: 'التاريخ',
      adminMethod: 'طريقة الدفع',
      adminType: 'نوع المصروف',
      adminReceipt: 'الإيصال (اختياري)',
      adminAddReceipt: '📎 صورة أو ملف',
      adminReceiptTooLarge: 'الملف كبير جدًا (حتى 10MB)',
      adminReceiptUnsupported: 'يمكن إرفاق صورة أو PDF فقط',
      adminLogout: 'خروج',
      adminSelectApartment: 'اختر شقة',
      adminSelectMonths: 'اختر شهرًا واحدًا على الأقل',
      adminNoProjects: 'لا توجد مشاريع مفتوحة',
      projectPaidOut: 'المدفوع: {amount} ₪',
      projectBalance: 'الرصيد: {amount} ₪',
      projectPaidToContractor: 'دُفع للمقاول {paid} من {total} ₪',
      projectExpensesTitle: 'مدفوعات من صندوق المشروع',
      adminFrom: 'دُفع من',
      adminFromFund: 'صندوق لجنة البيت'
    },
    ru: {
      buildingAddress: 'Дерех Алленби 131А, Хайфа',
      title: 'Управление зданием',
      subtitle: 'Отслеживание платежей и расходов',
      totalFund: 'Фонд обслуживания здания',
      currency: '₪',
      building: 'Здание',
      expenses: 'Расходы',
      lockCode: 'Код двери',
      expenseType: 'Тип',
      expensePrice: 'Цена',
      expenseReceipt: 'Квитанция',
      expenseNotes: 'Примечания',
      viewReceipt: 'Посмотреть квитанцию',
      floor: 'Этаж',
      apartment: 'Кв.',
      residentDetails: 'Данные жильца',
      propertyOwner: 'Владелец недвижимости',
      back: 'Назад',
      amountOwed: 'Сумма долга до текущего месяца',
      paymentHistory: 'История платежей',
      paid: 'Оплачено',
      notPaid: 'Не оплачено',
      partial: 'Частично',
      discount: 'Скидка',
      months: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'],
      noDebt: 'Нет долга',
      previousResident: 'Предыдущий жилец',
      previousResidentOwes: 'Долг предыдущего жильца ({name})',
      previousResidentDebt: 'Предыдущий жилец должен {amount} ₪',
      debt: 'Долг',
      facadeLabel: 'Здание со стороны лестницы',
      pickApartment: 'Выберите квартиру на здании, чтобы увидеть её платежи',
      closeApartment: 'Закрыть сведения о квартире',
      legendLit: 'Окно горит: оплачено в этом месяце',
      legendDebt: 'Красный номер: есть долг',
      towardsAllenby: 'Алленби',
      allDetails: 'Все подробности',
      paymentsYear: 'Платежи {year}',
      loading: 'Загрузка...',
      error: 'Ошибка загрузки данных',
      payNow: 'Оплата',
      paymentTitle: 'Оплата домового комитета',
      paymentMonthly: 'Владелец квартиры обязан платить 50 шекелей в месяц.',
      paymentDiscount: 'Скидка при оплате вперёд за весь год: всего 550 шекелей (вместо 600)',
      paymentMethods: 'Для вашего удобства можно оплатить одним из следующих способов:',
      paymentCash: 'Наличные',
      themeLight: 'Светлая',
      themeAuto: 'Авто',
      themeDark: 'Тёмная',
      debtMessageGreeting: 'Здравствуйте,',
      debtMessageIntro: 'Обращаюсь к вам по поводу оплаты содержания дома.',
      debtMessageCurrentYear: 'На сегодняшний день имеется задолженность в размере {amount} ₪ за {year} год',
      debtMessageMonths: 'за месяцы: {months}',
      debtMessagePastYear: 'Кроме того, имеется задолженность в размере {amount} ₪ за {year} год',
      debtMessageClosing: 'Буду признателен, если вы сможете произвести оплату в ближайшее время. Спасибо!',
      debtMessageLink: 'Посмотреть детали:',
      copied: 'Скопировано',
      paidThisMonth: 'Оплатили в этом месяце: {count} из {total} квартир',
      projects: 'Проекты',
      projectDue: 'До {date}',
      projectCollected: '{collected} из {goal} ₪',
      projectApartments: '{paid}/{total} квартир',
      completedProjects: 'Прошлые проекты',
      overdue: 'Просрочено',
      future: 'Предстоящий',
      noExpenses: 'Нет расходов для отображения',
      projectNotFound: 'Проект не найден',
      backHome: 'На главную',
      totalCost: 'Общая стоимость: {amount} ₪',
      perApartment: '{amount} ₪ с квартиры',
      remaining: 'Осталось {amount} ₪',
      methodCash: 'Наличные',
      methodBit: 'Bit',
      methodPaybox: 'PayBox',
      paidOf: 'Оплатили {paid} из {total} квартир',
      debtMessageProject: 'За проект «{name}» осталось оплатить {amount} ₪',
      adminTitle: 'Управление',
      adminPin: 'PIN-код',
      adminLogin: 'Войти',
      adminWrongPin: 'Неверный PIN',
      adminLocked: 'Слишком много попыток. Повторите после {time}',
      adminNetworkRetry: 'Нет связи с сервером. Можно повторить - запись не задвоится',
      adminMonthly: 'Ежемесячно',
      adminProject: 'Проект',
      adminExpense: 'Расход',
      adminApartment: 'Квартира',
      adminYear: 'Год',
      adminMonths: 'Месяцы',
      adminWholeYear: 'Весь год (550 ₪)',
      adminSave: 'Сохранить',
      adminSaving: 'Сохранение...',
      adminSaved: 'Сохранено',
      adminSkipped: 'Уже записано: {months}',
      adminMissingYear: 'В таблице нет строк за {year} год. Добавьте их вручную.',
      adminAmount: 'Сумма',
      adminDate: 'Дата',
      adminMethod: 'Способ оплаты',
      adminType: 'Тип расхода',
      adminReceipt: 'Чек (необязательно)',
      adminAddReceipt: '📎 Фото или файл',
      adminReceiptTooLarge: 'Файл слишком большой (до 10MB)',
      adminReceiptUnsupported: 'Можно прикрепить только фото или PDF',
      adminLogout: 'Выйти',
      adminSelectApartment: 'Выберите квартиру',
      adminSelectMonths: 'Выберите хотя бы один месяц',
      adminNoProjects: 'Нет открытых проектов',
      projectPaidOut: 'Выплачено: {amount} ₪',
      projectBalance: 'Остаток: {amount} ₪',
      projectPaidToContractor: 'Подрядчику выплачено {paid} из {total} ₪',
      projectExpensesTitle: 'Выплаты из фонда проекта',
      adminFrom: 'Оплачено из',
      adminFromFund: 'Фонд дома'
    },
    uk: {
      buildingAddress: 'Дерех Алленбі 131А, Хайфа',
      title: 'Управління будинком',
      subtitle: 'Відстеження платежів та витрат',
      totalFund: 'Фонд утримання будинку',
      currency: '₪',
      building: 'Будинок',
      expenses: 'Витрати',
      lockCode: 'Код дверей',
      expenseType: 'Тип',
      expensePrice: 'Ціна',
      expenseReceipt: 'Квитанція',
      expenseNotes: 'Примітки',
      viewReceipt: 'Переглянути квитанцію',
      floor: 'Поверх',
      apartment: 'Кв.',
      residentDetails: 'Дані мешканця',
      propertyOwner: 'Власник нерухомості',
      back: 'Назад',
      amountOwed: 'Сума боргу до поточного місяця',
      paymentHistory: 'Історія платежів',
      paid: 'Сплачено',
      notPaid: 'Не сплачено',
      partial: 'Частково',
      discount: 'Знижка',
      months: ['Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень', 'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'],
      noDebt: 'Немає боргу',
      previousResident: 'Попередній мешканець',
      previousResidentOwes: 'Борг попереднього мешканця ({name})',
      previousResidentDebt: 'Попередній мешканець винен {amount} ₪',
      debt: 'Борг',
      facadeLabel: 'Будинок з боку сходів',
      pickApartment: 'Виберіть квартиру на будинку, щоб побачити її платежі',
      closeApartment: 'Закрити відомості про квартиру',
      legendLit: 'Вікно світиться: сплачено цього місяця',
      legendDebt: 'Червоний номер: є борг',
      towardsAllenby: 'Алленбі',
      allDetails: 'Усі подробиці',
      paymentsYear: 'Платежі {year}',
      loading: 'Завантаження...',
      error: 'Помилка завантаження даних',
      payNow: 'Оплата',
      paymentTitle: 'Оплата будинкового комітету',
      paymentMonthly: 'Власник квартири зобов\'язаний сплачувати 50 шекелів щомісяця.',
      paymentDiscount: 'Знижка при оплаті наперед за весь рік: лише 550 шекелів (замість 600)',
      paymentMethods: 'Для вашої зручності можна оплатити одним із наступних способів:',
      paymentCash: 'Готівка',
      themeLight: 'Світла',
      themeAuto: 'Авто',
      themeDark: 'Темна',
      debtMessageGreeting: 'Вітаю,',
      debtMessageIntro: 'Звертаюсь до вас щодо оплати утримання будинку.',
      debtMessageCurrentYear: 'Станом на сьогодні є заборгованість у розмірі {amount} ₪ за {year} рік',
      debtMessageMonths: 'за місяці: {months}',
      debtMessagePastYear: 'Крім того, є заборгованість у розмірі {amount} ₪ за {year} рік',
      debtMessageClosing: 'Буду вдячний, якщо ви зможете здійснити оплату найближчим часом. Дякую!',
      debtMessageLink: 'Переглянути деталі:',
      copied: 'Скопійовано',
      paidThisMonth: 'Сплатили цього місяця: {count} з {total} квартир',
      projects: 'Проєкти',
      projectDue: 'До {date}',
      projectCollected: '{collected} з {goal} ₪',
      projectApartments: '{paid}/{total} квартир',
      completedProjects: 'Минулі проєкти',
      overdue: 'Прострочено',
      future: 'Майбутній',
      noExpenses: 'Немає витрат для відображення',
      projectNotFound: 'Проєкт не знайдено',
      backHome: 'На головну',
      totalCost: 'Загальна вартість: {amount} ₪',
      perApartment: '{amount} ₪ з квартири',
      remaining: 'Залишилось {amount} ₪',
      methodCash: 'Готівка',
      methodBit: 'Bit',
      methodPaybox: 'PayBox',
      paidOf: 'Сплатили {paid} з {total} квартир',
      debtMessageProject: 'За проєкт «{name}» залишилось сплатити {amount} ₪',
      adminTitle: 'Керування',
      adminPin: 'PIN-код',
      adminLogin: 'Увійти',
      adminWrongPin: 'Невірний PIN',
      adminLocked: 'Забагато спроб. Спробуйте після {time}',
      adminNetworkRetry: 'Немає звʼязку з сервером. Можна спробувати ще раз - запис не подвоїться',
      adminMonthly: 'Щомісяця',
      adminProject: 'Проєкт',
      adminExpense: 'Витрата',
      adminApartment: 'Квартира',
      adminYear: 'Рік',
      adminMonths: 'Місяці',
      adminWholeYear: 'Увесь рік (550 ₪)',
      adminSave: 'Зберегти',
      adminSaving: 'Збереження...',
      adminSaved: 'Збережено',
      adminSkipped: 'Вже записано: {months}',
      adminMissingYear: 'У таблиці немає рядків за {year} рік. Додайте їх вручну.',
      adminAmount: 'Сума',
      adminDate: 'Дата',
      adminMethod: 'Спосіб оплати',
      adminType: 'Тип витрати',
      adminReceipt: 'Чек (необовʼязково)',
      adminAddReceipt: '📎 Фото або файл',
      adminReceiptTooLarge: 'Файл завеликий (до 10MB)',
      adminReceiptUnsupported: 'Можна додати лише фото або PDF',
      adminLogout: 'Вийти',
      adminSelectApartment: 'Оберіть квартиру',
      adminSelectMonths: 'Оберіть хоча б один місяць',
      adminNoProjects: 'Немає відкритих проєктів',
      projectPaidOut: 'Виплачено: {amount} ₪',
      projectBalance: 'Залишок: {amount} ₪',
      projectPaidToContractor: 'Підряднику сплачено {paid} з {total} ₪',
      projectExpensesTitle: 'Виплати з фонду проєкту',
      adminFrom: 'Сплачено з',
      adminFromFund: 'Фонд будинку'
    }
  };

  let currentLanguage = 'he';

  /**
   * Detect system language
   * @returns {string} Language code
   */
  function detectLanguage() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && translations[stored]) {
      return stored;
    }

    const browserLang = navigator.language.split('-')[0];
    if (translations[browserLang]) {
      return browserLang;
    }

    return 'he'; // Default to Hebrew
  }

  /**
   * Set the current language
   * @param {string} lang - Language code
   */
  function setLanguage(lang) {
    if (!translations[lang]) {
      console.warn(`Language "${lang}" not supported`);
      return;
    }

    currentLanguage = lang;
    localStorage.setItem(STORAGE_KEY, lang);

    // Update document direction
    const isRTL = RTL_LANGUAGES.includes(lang);
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;

    // Update all translatable elements
    updateDOM();

    // Update language dropdown
    updateLanguageDropdown();
  }

  /**
   * Get translation for a key
   * @param {string} key - Translation key
   * @returns {string} Translated text
   */
  function t(key) {
    return translations[currentLanguage][key] || translations['he'][key] || key;
  }

  /**
   * Get month name
   * @param {number} index - Month index (0-11)
   * @returns {string} Month name
   */
  function getMonthName(index) {
    return translations[currentLanguage].months[index] || translations['he'].months[index];
  }

  /**
   * Update all DOM elements with data-i18n attribute
   */
  function updateDOM() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      el.textContent = t(key);
    });

    // Update month elements
    document.querySelectorAll('[data-i18n-month]').forEach(el => {
      const monthIndex = parseInt(el.getAttribute('data-i18n-month'), 10);
      el.textContent = getMonthName(monthIndex);
    });
  }

  /**
   * Update language switcher display
   */
  function updateLanguageDropdown() {
    const langCode = document.getElementById('langCode');
    if (langCode) {
      langCode.textContent = LANG_CODES[currentLanguage] || 'HE';
    }

    // Update selected state in menu
    const menuItems = document.querySelectorAll('#langMenu li');
    menuItems.forEach(item => {
      const isSelected = item.getAttribute('data-lang') === currentLanguage;
      item.setAttribute('aria-selected', isSelected);
    });
  }

  /**
   * Initialize i18n system
   */
  function init() {
    // Set initial language
    const lang = detectLanguage();
    setLanguage(lang);

    // Set up language switcher
    const switcher = document.getElementById('langSwitcher');
    const btn = document.getElementById('langBtn');
    const menu = document.getElementById('langMenu');

    if (switcher && btn && menu) {
      // Toggle dropdown on button click
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = switcher.classList.toggle('lang-switcher--open');
        btn.setAttribute('aria-expanded', isOpen);
      });

      // Handle menu item selection
      menu.addEventListener('click', (e) => {
        const item = e.target.closest('li[data-lang]');
        if (item) {
          const lang = item.getAttribute('data-lang');
          if (lang !== currentLanguage) {
            localStorage.setItem(STORAGE_KEY, lang);
            location.reload();
          } else {
            switcher.classList.remove('lang-switcher--open');
            btn.setAttribute('aria-expanded', 'false');
          }
        }
      });

      // Close dropdown when clicking outside
      document.addEventListener('click', () => {
        switcher.classList.remove('lang-switcher--open');
        btn.setAttribute('aria-expanded', 'false');
      });

      // Close dropdown on escape key
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          switcher.classList.remove('lang-switcher--open');
          btn.setAttribute('aria-expanded', 'false');
        }
      });
    }
  }

  /**
   * Get current language
   * @returns {string} Current language code
   */
  function getCurrentLanguage() {
    return currentLanguage;
  }

  /**
   * Check if current language is RTL
   * @returns {boolean} True if RTL
   */
  function isRTL() {
    return RTL_LANGUAGES.includes(currentLanguage);
  }

  /**
   * Translate expense type from Hebrew to current language
   * @param {string} hebrewType - Hebrew expense type
   * @returns {string} Translated expense type or original if no translation
   */
  function translateExpenseType(hebrewType) {
    if (currentLanguage === 'he') {
      return hebrewType;
    }
    const translation = expenseTypes[hebrewType];
    if (translation && translation[currentLanguage]) {
      return translation[currentLanguage];
    }
    return hebrewType; // Fallback to original Hebrew
  }

  // Public API
  return {
    init,
    setLanguage,
    t,
    getMonthName,
    getCurrentLanguage,
    isRTL,
    translateExpenseType
  };
})();

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  I18n.init();
});
