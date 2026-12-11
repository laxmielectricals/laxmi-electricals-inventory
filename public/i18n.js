// Strict Tri-Mode Dictionary (English | Marathi | Bilingual EN+मराठी)
window.I18N = {
  lang: localStorage.getItem('le_lang') || 'bi', // 'bi' | 'en' | 'mr'

  dict: {
    appTitle: { en: 'Laxmi Electricals', mr: 'लक्ष्मी इलेक्ट्रिकल्स' },
    portalSubtitle: { en: 'Inventory & Billing Portal', mr: 'इन्व्हेंटरी आणि बिलिंग पोर्टल' },
    portalTag: { en: 'LAXMI ELECTRICALS', mr: 'लक्ष्मी इलेक्ट्रिकल्स' },
    workspaceLabel: { en: 'WORKSPACE', mr: 'कार्यक्षेत्र' },
    signIn: { en: 'Sign In', mr: 'लॉगिन करा' },
    username: { en: 'Username', mr: 'युझरनेम' },
    password: { en: 'Password', mr: 'पासवर्ड' },
    usernamePlaceholder: { en: 'owner or staff', mr: 'owner किंवा staff' },
    quickDemo: { en: 'Quick Login (Demo)', mr: 'त्वरित लॉगिन (डेमो)' },
    ownerRole: { en: 'Owner', mr: 'मालक' },
    staffRole: { en: 'Counter Staff', mr: 'कर्मचारी' },
    ownerDisplayName: { en: 'Shop Owner', mr: 'दुकानाचे मालक' },
    staffDisplayName: { en: 'Counter Staff', mr: 'काउंटर कर्मचारी' },
    logout: { en: 'Logout', mr: 'बाहेर पडा' },
    loading: { en: 'Loading...', mr: 'लोड होत आहे...' },

    // Navigation & Mobile Tabs
    navDashboard: { en: 'Dashboard', mr: 'डॅशबोर्ड' },
    navInventory: { en: 'Inventory & Stock', mr: 'माल व स्टॉक' },
    navPos: { en: 'New Bill (POS)', mr: 'नवीन बिल' },
    navSales: { en: 'Sales & Bills', mr: 'विक्री बिले' },
    navPurchases: { en: 'Purchases (Stock-In)', mr: 'खरेदी (स्टॉक इन)' },
    navSuppliers: { en: 'Suppliers / Dealers', mr: 'पुरवठादार / डीलर' },
    navReports: { en: 'Reports & Profit', mr: 'अहवाल व नफा' },
    navSettings: { en: 'Settings & Staff', mr: 'सेटिंग्ज व कर्मचारी' },
    tabHome: { en: 'Home', mr: 'होम' },
    tabBill: { en: 'Bill', mr: 'बिल' },
    tabStock: { en: 'Stock', mr: 'स्टॉक' },
    tabSales: { en: 'Sales', mr: 'विक्री' },

    // Dashboard KPIs & Sections
    todaySales: { en: "Today's Sales", mr: 'आजची विक्री' },
    monthSales: { en: 'Monthly Sales', mr: 'मासिक विक्री' },
    monthProfit: { en: 'Est. Gross Profit', mr: 'अंदाजे नफा' },
    totalProducts: { en: 'Total Products', mr: 'एकूण वस्तू' },
    lowStock: { en: 'Low Stock Alerts', mr: 'कमी स्टॉक अलर्ट' },
    stockValue: { en: 'Stock Retail Value', mr: 'स्टॉक विक्री मूल्य' },
    supplierDue: { en: 'Supplier Dues', mr: 'डीलर देणे बाकी' },
    customerDue: { en: 'Customer Credit Due', mr: 'ग्राहक उधारी बाकी' },
    salesVsPurchase: { en: 'Last 7 Days: Sales vs Purchases', mr: 'मागील ७ दिवस: विक्री विरुद्ध खरेदी' },
    categoryBreakdown: { en: 'Stock Value by Category', mr: 'विभागानुसार स्टॉक मूल्य' },
    lowStockList: { en: 'Items Needing Restock', mr: 'स्टॉक भरायच्या वस्तू' },
    recentBills: { en: 'Recent Bills', mr: 'अलीकडील बिले' },
    recentMoves: { en: 'Recent Stock Movements', mr: 'स्टॉक हालचाली' },
    billsTodaySuffix: { en: 'bills today', mr: 'आजची बिले' },
    activeItemsSuffix: { en: 'active items', mr: 'सक्रिय वस्तू' },
    stockCostPrefix: { en: 'Stock Cost', mr: 'स्टॉक खरेदी मूल्य' },
    retailValuePrefix: { en: 'Retail Value', mr: 'विक्री मूल्य' },
    monthPurchasesPrefix: { en: 'Month Purchases', mr: 'मासिक खरेदी' },
    lowLabel: { en: 'low', mr: 'कमी' },
    outLabel: { en: 'out of stock', mr: 'संपलेले' },
    salesLegend: { en: 'Sales', mr: 'विक्री' },
    purchasesLegend: { en: 'Purchases', mr: 'खरेदी' },
    viewAll: { en: 'View All', mr: 'सर्व पहा' },
    allItemsStocked: { en: 'All items sufficiently stocked!', mr: 'सर्व वस्तूंचा पुरेसा स्टॉक उपलब्ध आहे!' },

    // Common Actions & Fields
    addProduct: { en: 'Add Product', mr: 'नवीन वस्तू जोडा' },
    editProduct: { en: 'Edit Product', mr: 'वस्तू बदला' },
    adjustStock: { en: 'Adjust Stock', mr: 'स्टॉक समायोजन' },
    exportCsv: { en: 'Export CSV', mr: 'CSV डाउनलोड' },
    importCsv: { en: 'Import CSV', mr: 'CSV इम्पोर्ट' },
    importCsvTitle: { en: 'Bulk Import Products (CSV)', mr: 'एकत्रित वस्तू जोडा (CSV इम्पोर्ट)' },
    downloadSampleCsv: { en: 'Download Sample CSV', mr: 'नमुना CSV डाउनलोड करा' },
    chooseCsvFile: { en: 'Select CSV File (.csv)', mr: 'CSV फाइल निवडा (.csv)' },
    orPasteCsv: { en: 'Or paste CSV text below', mr: 'किंवा खाली CSV माहिती पेस्ट करा' },
    duplicateSkuAction: { en: 'If SKU already exists', mr: 'जर कोड (SKU) आधीच असेल तर' },
    skipDuplicates: { en: 'Skip existing SKU', mr: 'जुन्या वस्तू सोडून द्या (Skip)' },
    updateDuplicates: { en: 'Update existing SKU', mr: 'जुन्या वस्तू अपडेट करा (Update)' },
    csvPreviewLabel: { en: 'Parsed Rows Preview', mr: 'तपासलेली यादी' },
    importNowBtn: { en: 'Import Products', mr: 'सर्व वस्तू जोडा' },
    csvHelpHint: {
      en: 'Download the sample CSV (or edit your Export CSV file) in Excel / Google Sheets, add multiple products, and upload it here.',
      mr: 'नमुना CSV डाउनलोड करून Excel / Google Sheets मध्ये एकाच वेळी अनेक वस्तू भरा आणि येथे अपलोड करा.',
    },
    searchPlaceholder: { en: 'Search item, SKU, brand, rack...', mr: 'वस्तू, कोड, ब्रँड, रॅक शोधा...' },
    allCategories: { en: 'All Categories', mr: 'सर्व विभाग' },
    allStock: { en: 'All Stock', mr: 'सर्व स्टॉक' },
    lowStockOnly: { en: 'Low Stock', mr: 'कमी स्टॉक' },
    outOfStock: { en: 'Out of Stock', mr: 'स्टॉक संपला' },
    inStock: { en: 'In Stock', mr: 'उपलब्ध' },
    save: { en: 'Save', mr: 'जतन करा' },
    cancel: { en: 'Cancel', mr: 'रद्द करा' },
    delete: { en: 'Delete', mr: 'काढून टाका' },
    print: { en: 'Print Invoice', mr: 'बिल प्रिंट करा' },
    actions: { en: 'Actions', mr: 'कृती' },
    editBtn: { en: 'Edit', mr: 'बदला' },
    stockAdjustBtn: { en: '± Stock', mr: '± स्टॉक' },
    minPrefix: { en: 'Min', mr: 'किमान' },
    noProductsFound: { en: 'No matching products found.', mr: 'कोणत्याही वस्तू सापडल्या नाहीत.' },

    // Product fields
    sku: { en: 'SKU / Code', mr: 'कोड (SKU)' },
    productName: { en: 'Product Name', mr: 'वस्तूचे नाव' },
    productNameMr: { en: 'Marathi Name', mr: 'मराठी नाव' },
    category: { en: 'Category', mr: 'विभाग' },
    brand: { en: 'Brand', mr: 'ब्रँड' },
    unit: { en: 'Unit', mr: 'एकक' },
    hsnCode: { en: 'HSN Code', mr: 'HSN कोड' },
    gstRate: { en: 'GST %', mr: 'GST %' },
    costPrice: { en: 'Purchase Price', mr: 'खरेदी दर' },
    sellingPrice: { en: 'Selling Price', mr: 'विक्री दर' },
    mrp: { en: 'MRP', mr: 'MRP' },
    stockQty: { en: 'Stock Qty', mr: 'उपलब्ध स्टॉक' },
    quantity: { en: 'Quantity', mr: 'संख्या' },
    minAlert: { en: 'Low Alert Qty', mr: 'किमान अलर्ट' },
    rackLocation: { en: 'Rack / Shelf', mr: 'रॅक / जागा' },
    autoIfEmpty: { en: 'Auto if empty', mr: 'रिकामे असल्यास आपोआप' },
    currentStock: { en: 'Current Stock', mr: 'सध्याचा स्टॉक' },
    qtyChangeLabel: { en: 'Quantity Change (+ to add, - to deduct)', mr: 'संख्या बदल (+ वाढ, - वजा)' },
    reasonNoteLabel: { en: 'Reason / Note', mr: 'कारण / टीप' },

    // Billing / POS
    customerName: { en: 'Customer Name', mr: 'ग्राहकाचे नाव' },
    customerPhone: { en: 'Mobile Number', mr: 'मोबाईल नंबर' },
    customerGstin: { en: 'Customer GSTIN (Optional)', mr: 'ग्राहक GSTIN (ऐच्छिक)' },
    walkInCustomer: { en: 'Walk-in Customer', mr: 'रोख ग्राहक' },
    billType: { en: 'Bill Type', mr: 'बिल प्रकार' },
    gstBill: { en: 'GST Tax Invoice', mr: 'GST कर बिल' },
    nonGstBill: { en: 'Estimate / Non-GST', mr: 'साधे बिल (Non-GST)' },
    paymentMode: { en: 'Payment Mode', mr: 'पेमेंट प्रकार' },
    cashMode: { en: 'Cash', mr: 'रोख (Cash)' },
    upiMode: { en: 'UPI / GPay / PhonePe', mr: 'UPI / गुगल पे / फोनपे' },
    cardMode: { en: 'Card', mr: 'कार्ड' },
    creditMode: { en: 'Credit', mr: 'उधारी' },
    bankTransferMode: { en: 'Bank Transfer / NEFT', mr: 'बँक ट्रान्सफर / NEFT' },
    paidAmount: { en: 'Paid Amount', mr: 'जमा रक्कम' },
    paidHint: { en: '(leave full or enter partial/0 for credit)', mr: '(पूर्ण किंवा अर्धवट/० रक्कम टाका)' },
    autoFullAmount: { en: 'Auto full amount', mr: 'आपोआप पूर्ण रक्कम' },
    discount: { en: 'Discount (₹)', mr: 'सूट (₹)' },
    subtotal: { en: 'Subtotal', mr: 'उप-एकूण' },
    gstTotal: { en: 'GST Amount', mr: 'GST रक्कम' },
    grandTotal: { en: 'Grand Total', mr: 'एकूण रक्कम' },
    generateBill: { en: 'Generate & Save Bill', mr: 'बिल तयार करा' },
    clearCart: { en: 'Clear Cart', mr: 'यादी रिकामी करा' },
    selectCatalogHint: { en: 'Select products from the catalog to add', mr: 'बिलात जोडण्यासाठी डावीकडील वस्तूंवर क्लिक करा' },
    itemCol: { en: 'Item', mr: 'वस्तू' },
    qtyCol: { en: 'Qty', mr: 'नग' },
    rateCol: { en: 'Rate', mr: 'दर' },
    totalCol: { en: 'Total', mr: 'एकूण' },
    maxCol: { en: 'Max', mr: 'कमाल' },

    // Sales & Invoices
    searchSalesPlaceholder: { en: 'Search invoice #, customer, mobile...', mr: 'बिल क्र., ग्राहक, मोबाईल शोधा...' },
    allStatus: { en: 'All Status', mr: 'सर्व स्थिती' },
    invoiceCol: { en: 'Invoice #', mr: 'बिल क्र.' },
    dateCol: { en: 'Date', mr: 'दिनांक' },
    modeCol: { en: 'Mode', mr: 'प्रकार' },
    statusCol: { en: 'Status', mr: 'स्थिती' },
    duePrefix: { en: 'Due', mr: 'बाकी' },
    invoiceBtn: { en: 'Invoice', mr: 'बिल पहा' },
    collectBtn: { en: 'Collect', mr: 'वसूल' },
    noSalesFound: { en: 'No sales bills found.', mr: 'कोणतीही विक्री बिले सापडली नाहीत.' },
    collectPaymentTitle: { en: 'Collect Payment', mr: 'बाकी रक्कम वसुली' },
    pendingLabel: { en: 'Pending', mr: 'बाकी' },
    amountReceivedLabel: { en: 'Amount Received (₹)', mr: 'मिळालेली रक्कम (₹)' },

    // Purchases & Suppliers
    addSupplier: { en: 'Add Supplier', mr: 'नवीन डीलर जोडा' },
    editSupplier: { en: 'Edit Supplier', mr: 'डीलर माहिती बदला' },
    recordPurchase: { en: 'Record Purchase (Stock-In)', mr: 'खरेदी नोंदवा (स्टॉक-इन)' },
    supplier: { en: 'Supplier / Dealer', mr: 'पुरवठादार / डीलर' },
    billNumber: { en: 'Supplier Bill No.', mr: 'डीलर बिल क्र.' },
    purchaseDate: { en: 'Purchase Date', mr: 'खरेदी दिनांक' },
    itemsReceived: { en: 'Items Received', mr: 'आलेल्या वस्तू' },
    addRow: { en: 'Add Row', mr: 'ओळ जोडा' },
    notesLabel: { en: 'Notes', mr: 'टीप' },
    totalBill: { en: 'Total Bill', mr: 'एकूण बिल' },
    itemsCol: { en: 'Items', mr: 'वस्तू' },
    noPurchasesFound: { en: 'No purchases recorded yet.', mr: 'अद्याप कोणतीही खरेदी नोंदवलेली नाही.' },
    balanceDue: { en: 'Balance Due', mr: 'बाकी रक्कम' },
    recordPayment: { en: 'Record Payment', mr: 'पेमेंट नोंदवा' },
    contactCol: { en: 'Contact', mr: 'संपर्क' },
    gstinCol: { en: 'GSTIN', mr: 'GSTIN' },
    addressCol: { en: 'Address', mr: 'पत्ता' },
    payBtn: { en: 'Pay', mr: 'द्या' },
    dealerNameLabel: { en: 'Dealer / Company Name *', mr: 'डीलर / कंपनीचे नाव *' },
    contactPersonLabel: { en: 'Contact Person', mr: 'संपर्क व्यक्ती' },
    phoneLabel: { en: 'Phone', mr: 'फोन नंबर' },
    openingBalanceLabel: { en: 'Opening Balance Due (₹)', mr: 'सुरुवातीची बाकी (₹)' },
    notesBrandsLabel: { en: 'Notes / Brands Supplied', mr: 'टीप / पुरवलेले ब्रँड' },
    currentBalanceDue: { en: 'Current Balance Due', mr: 'सध्याची देणे बाकी' },
    paymentAmountLabel: { en: 'Payment Amount (₹)', mr: 'दिलेली रक्कम (₹)' },

    // Reports
    totalSalesRevenue: { en: 'Total Sales Revenue', mr: 'एकूण विक्री उत्पन्न' },
    gstCollected: { en: 'GST Collected', mr: 'गोळा केलेला GST' },
    grossProfitEst: { en: 'Gross Profit (Est.)', mr: 'अंदाजे नफा' },
    cogsLabel: { en: 'COGS', mr: 'खरेदी खर्च' },
    totalPurchasesLabel: { en: 'Total Purchases', mr: 'एकूण खरेदी' },
    inputGst: { en: 'Input GST', mr: 'इनपुट GST' },
    collectedLabel: { en: 'Collected', mr: 'जमा रक्कम' },
    topSellingProducts: { en: 'Top Selling Products', mr: 'सर्वाधिक विक्री झालेल्या वस्तू' },
    qtySoldCol: { en: 'Qty Sold', mr: 'विक्री संख्या' },
    revenueCol: { en: 'Revenue', mr: 'उत्पन्न' },
    profitCol: { en: 'Profit', mr: 'नफा' },
    stockValuationCat: { en: 'Stock Valuation by Category', mr: 'विभागानुसार स्टॉक मूल्यांकन' },
    skusCol: { en: 'SKUs', mr: 'वस्तू प्रकार' },
    costValueCol: { en: 'Cost Value', mr: 'खरेदी मूल्य' },
    retailValueCol: { en: 'Retail Value', mr: 'विक्री मूल्य' },
    dateTimeCol: { en: 'Date/Time', mr: 'दिनांक/वेळ' },
    typeCol: { en: 'Type', mr: 'प्रकार' },
    changeCol: { en: 'Change', mr: 'बदल' },
    balanceCol: { en: 'Balance', mr: 'शिल्लक' },
    noteCol: { en: 'Note', mr: 'टीप' },

    // Settings & Staff
    shopProfileTitle: { en: 'Shop Profile & GST Settings', mr: 'दुकानाची माहिती व GST सेटिंग्ज' },
    shopNameEnLabel: { en: 'Shop Name (English)', mr: 'दुकानाचे नाव (इंग्रजी)' },
    shopNameMrLabel: { en: 'Shop Name (Marathi)', mr: 'दुकानाचे नाव (मराठी)' },
    phoneWhatsappLabel: { en: 'Phone / WhatsApp', mr: 'फोन / व्हॉट्सअ‍ॅप' },
    invoicePrefixLabel: { en: 'Invoice Prefix', mr: 'बिल क्रमांक सुरुवात' },
    staffAccountsTitle: { en: 'Staff & Owner Accounts', mr: 'स्टाफ व मालक खाती' },
    addStaffBtn: { en: 'Add Staff', mr: 'नवीन स्टाफ' },
    nameCol: { en: 'Name', mr: 'नाव' },
    usernameCol: { en: 'Username', mr: 'युझरनेम' },
    roleCol: { en: 'Role', mr: 'पद' },
    actionCol: { en: 'Action', mr: 'कृती' },
    passwordBtn: { en: 'Password', mr: 'पासवर्ड' },
    disableBtn: { en: 'Disable', mr: 'बंद करा' },
    enableBtn: { en: 'Enable', mr: 'सुरू करा' },
    youLabel: { en: 'You', mr: 'तुम्ही' },
    activeStatus: { en: 'Active', mr: 'सक्रिय' },
    disabledStatus: { en: 'Disabled', mr: 'बंद' },
    backupTitle: { en: 'Database Backup (Google Drive / Pendrive)', mr: 'डेटाबेस बॅकअप (Google Drive / पेनड्राइव्ह)' },
    downloadBackupBtn: { en: 'Download Backup', mr: 'बॅकअप डाउनलोड करा' },
    backupDesc: {
      en: 'Download a safe backup of your complete shop database (.db locally or .json on Turso cloud) and save it to your Google Drive folder or pendrive.',
      mr: 'तुमच्या संपूर्ण दुकानाच्या डेटाबेसचा सुरक्षित बॅकअप (.db किंवा .json) डाउनलोड करून तुमच्या Google Drive फोल्डर किंवा पेनड्राइव्हमध्ये सेव्ह करा.',
    },
    addAccountTitle: { en: 'Add Staff / Owner Account', mr: 'नवीन स्टाफ / मालक खाते जोडा' },
    fullNameLabel: { en: 'Full Name *', mr: 'पूर्ण नाव *' },
    changePasswordTitle: { en: 'Change Password', mr: 'पासवर्ड बदला' },
    newPasswordLabel: { en: 'New Password *', mr: 'नवीन पासवर्ड *' },

    // Status
    paid: { en: 'Paid', mr: 'पूर्ण जमा' },
    partial: { en: 'Partial', mr: 'अर्धवट जमा' },
    credit: { en: 'Credit', mr: 'उधारी' },
    unpaid: { en: 'Unpaid', mr: 'बाकी' },
    noBillsFound: { en: 'No bills created yet.', mr: 'अजून कोणतेही बिल बनवलेले नाही.' },
  },

  categories: {
    'Wires & Cables': { en: 'Wires & Cables', mr: 'वायर्स व केबल्स' },
    'Switches & MCBs': { en: 'Switches & MCBs', mr: 'स्विचेस व एमसीबी' },
    'LED Lighting': { en: 'LED Lighting', mr: 'एलईडी लाईट्स' },
    'Fans & Motors': { en: 'Fans & Motors', mr: 'पंखे व मोटर्स' },
    'Power Backup': { en: 'Power Backup', mr: 'इन्व्हर्टर व बॅटरी' },
    'Conduits & Accessories': { en: 'Conduits & Accessories', mr: 'पाईप्स व साहित्य' },
  },
};

function t(key, modeOverride) {
  const entry = window.I18N.dict[key];
  if (!entry) return key;
  const mode = modeOverride || window.I18N.lang;
  if (mode === 'en') return entry.en;
  if (mode === 'mr') return entry.mr;
  if (entry.en === entry.mr) return entry.en;
  return `${entry.en} • ${entry.mr}`;
}

function tCat(cat, modeOverride) {
  const entry = window.I18N.categories[cat];
  if (!entry) return cat;
  const mode = modeOverride || window.I18N.lang;
  if (mode === 'en') return entry.en;
  if (mode === 'mr') return entry.mr;
  return `${entry.en} (${entry.mr})`;
}

function tPayMode(modeVal) {
  const map = { Cash: 'cashMode', UPI: 'upiMode', Card: 'cardMode', Credit: 'creditMode', 'Bank Transfer': 'bankTransferMode' };
  const key = map[modeVal];
  return key ? t(key) : modeVal;
}

function setLanguage(lang) {
  window.I18N.lang = lang;
  localStorage.setItem('le_lang', lang);
}
