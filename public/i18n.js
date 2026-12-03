// Bilingual English + Marathi dictionary for Laxmi Electricals Inventory Portal
window.I18N = {
  lang: localStorage.getItem('le_lang') || 'bi', // 'bi' | 'en' | 'mr'

  dict: {
    appTitle: { en: 'Laxmi Electricals', mr: 'लक्ष्मी इलेक्ट्रिकल्स' },
    portalSubtitle: { en: 'Inventory & Billing Portal', mr: 'इन्व्हेंटरी आणि बिलिंग पोर्टल' },
    signIn: { en: 'Sign In', mr: 'लॉगिन करा' },
    username: { en: 'Username', mr: 'युझरनेम' },
    password: { en: 'Password', mr: 'पासवर्ड' },
    quickDemo: { en: 'Quick Login (Demo)', mr: 'त्वरित लॉगिन (डेमो)' },
    ownerRole: { en: 'Owner', mr: 'मालक' },
    staffRole: { en: 'Counter Staff', mr: 'कर्मचारी' },
    logout: { en: 'Logout', mr: 'बाहेर पडा' },

    // Navigation
    navDashboard: { en: 'Dashboard', mr: 'डॅशबोर्ड' },
    navInventory: { en: 'Inventory & Stock', mr: 'माल व स्टॉक' },
    navPos: { en: 'New Bill (POS)', mr: 'नवीन बिल' },
    navSales: { en: 'Sales & Bills', mr: 'विक्री बिले' },
    navPurchases: { en: 'Purchases (Stock-In)', mr: 'खरेदी (स्टॉक इन)' },
    navSuppliers: { en: 'Suppliers / Dealers', mr: 'पुरवठादार / डीलर' },
    navReports: { en: 'Reports & Profit', mr: 'अहवाल व नफा' },
    navSettings: { en: 'Settings & Staff', mr: 'सेटिंग्ज व कर्मचारी' },

    // Dashboard KPIs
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

    // Common Actions & Fields
    addProduct: { en: 'Add Product', mr: 'नवीन वस्तू जोडा' },
    editProduct: { en: 'Edit Product', mr: 'वस्तू बदला' },
    adjustStock: { en: 'Adjust Stock', mr: 'स्टॉक समायोजन' },
    exportCsv: { en: 'Export CSV', mr: 'CSV डाउनलोड' },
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

    // Billing / POS
    customerName: { en: 'Customer Name', mr: 'ग्राहकाचे नाव' },
    customerPhone: { en: 'Mobile Number', mr: 'मोबाईल नंबर' },
    customerGstin: { en: 'Customer GSTIN (Optional)', mr: 'ग्राहक GSTIN (ऐच्छिक)' },
    gstBill: { en: 'GST Tax Invoice', mr: 'GST कर बिल' },
    nonGstBill: { en: 'Estimate / Non-GST', mr: 'साधे बिल (Non-GST)' },
    paymentMode: { en: 'Payment Mode', mr: 'पेमेंट प्रकार' },
    paidAmount: { en: 'Paid Amount', mr: 'जमा रक्कम' },
    discount: { en: 'Discount (₹)', mr: 'सूट (₹)' },
    subtotal: { en: 'Subtotal', mr: 'उप-एकूण' },
    gstTotal: { en: 'GST Amount', mr: 'GST रक्कम' },
    grandTotal: { en: 'Grand Total', mr: 'एकूण रक्कम' },
    generateBill: { en: 'Generate & Save Bill', mr: 'बिल तयार करा' },
    clearCart: { en: 'Clear Cart', mr: 'यादी रिकामी करा' },

    // Purchases & Suppliers
    addSupplier: { en: 'Add Supplier', mr: 'नवीन डीलर जोडा' },
    recordPurchase: { en: 'Record Purchase (Stock-In)', mr: 'खरेदी नोंदवा (स्टॉक-इन)' },
    supplier: { en: 'Supplier / Dealer', mr: 'पुरवठादार / डीलर' },
    billNumber: { en: 'Supplier Bill No.', mr: 'बिल क्रमांक' },
    balanceDue: { en: 'Balance Due', mr: 'बाकी रक्कम' },
    recordPayment: { en: 'Record Payment', mr: 'पेमेंट नोंदवा' },

    // Status
    paid: { en: 'Paid', mr: 'पूर्ण जमा' },
    partial: { en: 'Partial', mr: 'अर्धवट जमा' },
    credit: { en: 'Credit', mr: 'उधारी' },
    unpaid: { en: 'Unpaid', mr: 'बाकी' },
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

function setLanguage(lang) {
  window.I18N.lang = lang;
  localStorage.setItem('le_lang', lang);
}
