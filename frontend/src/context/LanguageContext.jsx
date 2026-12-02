import React, { createContext, useContext, useState, useEffect } from 'react';

const LanguageContext = createContext();

export const translations = {
  en: {
    dashboard: 'Dashboard',
    bookPickup: 'Book a Pickup',
    myPickups: 'My Pickups & History',
    walletPoints: 'Wallet & Points',
    ecoStore: 'Eco-Store',
    esgPortal: 'ESG Portal',
    leaderboard: 'Leaderboard',
    support: 'Live Support',
    menu: 'All Menu',
    users: 'Users',
    pickups: 'Pickups',
    drivers: 'Drivers',
    settings: 'Settings',
    logout: 'Logout',
    scanAI: 'Scan with AI',
    voiceBooking: 'Voice Booking',
    trackDriver: 'Track Live GPS',
    greenCert: 'Green Eco Certificate',
    withdrawCash: 'Withdraw Cash (UPI)',
    smartKiosks: 'Smart Kiosks',
    aiAssistant: 'EcoAI Assistant',
    batteryAlert: 'E-Vehicle Battery Alert',
    welcomeBack: 'Welcome Back',
    totalRecycled: 'Total Waste Recycled',
    co2Saved: 'CO2 Offset',
    ecoPoints: 'EcoPoints Balance',
    shareStory: 'Share Eco Story',
    plantTree: 'Virtual Tree Growth',
    step1Title: 'Select Materials & Weight',
    step2Title: 'Pickup Slot & Address',
    step3Title: 'Review & Instant Payout',
    nextStep: 'Next Step',
    backStep: 'Back',
    confirmBooking: 'Confirm Doorstep Pickup',
    daylightMode: 'Sunlight Mode',
    slideToConfirm: 'Slide to Confirm Pickup',
    payoutEstimate: 'Estimated Cash Payout',
    pointsEarned: 'Estimated EcoPoints',
    language: 'Language',
    theme: 'Theme',
    lightTheme: 'Light Theme',
    darkTheme: 'Dark Theme',
    login: 'Login',
    signup: 'Sign Up',
    welcome: 'Welcome',
    back: 'Back',
    next: 'Next',
    cancel: 'Cancel',
    save: 'Save',
    delete: 'Delete',
    edit: 'Edit',
    close: 'Close',
    submit: 'Submit',
    searching: 'Searching...',
    noResults: 'No results found',
    loading: 'Loading...',
    success: 'Success!',
    error: 'Error',
    warning: 'Warning',
    info: 'Info',
    points: 'pts',
    kg: 'kg',
    rupees: '\u20B9',
    today: 'Today',
    now: 'Now',
    pending: 'Pending',
    completed: 'Completed',
    cancelled: 'Cancelled',
    accepted: 'Accepted',
    assigned: 'Assigned'
  },

  hi: {
    dashboard: 'डैशबोर्ड',
    bookPickup: 'पिकअप बुक करें',
    myPickups: 'मेरी पिकअप हिस्ट्री',
    walletPoints: 'वॉलेट और पॉइंट्स',
    ecoStore: 'इको स्टोर',
    esgPortal: 'ईएसजी पोर्टल',
    leaderboard: 'लीडरबोर्ड',
    support: 'लाइव सहायता',
    menu: 'सभी मेनू',
    users: 'उपयोगकर्ता',
    pickups: 'पिकअप',
    drivers: 'ड्राइवर',
    settings: 'सेटिंग्स',
    logout: 'लॉगआउट',
    scanAI: 'एआई स्कैन करें',
    voiceBooking: 'वॉयस बुकिंग',
    trackDriver: 'लाइव जीपीएस ट्रैकिंग',
    greenCert: 'ग्रीन सर्टिफिकेट',
    withdrawCash: 'नकद निकालें (UPI)',
    smartKiosks: 'स्मार्ट कियोस्क',
    aiAssistant: 'इको एआई सहायक',
    batteryAlert: 'बैटरी अलर्ट',
    welcomeBack: 'वापसी पर स्वागत है',
    totalRecycled: 'कुल रीसायकल कचरा',
    co2Saved: 'CO2 बचत',
    ecoPoints: 'इकोपॉइंट्स बैलेंस',
    shareStory: 'इको स्टोरी साझा करें',
    plantTree: 'वर्चुअल ट्री ग्रोथ',
    step1Title: 'सामग्री और वजन चुनें',
    step2Title: 'पिकअप समय और पता',
    step3Title: 'समीक्षा और तत्काल भुगतान',
    nextStep: 'अगला कदम',
    backStep: 'पिछला कदम',
    confirmBooking: 'पिकअप की पुष्टि करें',
    daylightMode: 'धूप मोड',
    slideToConfirm: 'पुष्टि करने के लिए स्लाइड करें',
    payoutEstimate: 'अनुमानित नकद भुगतान',
    pointsEarned: 'अनुमानित इकोपॉइंट्स',
    language: 'भाषा',
    theme: 'थीम',
    lightTheme: 'प्रकाश थीम',
    darkTheme: 'अंधेरा थीम',
    login: 'लॉग इन',
    signup: 'साइन अप',
    welcome: 'स्वागत है',
    back: 'वापस',
    next: 'अगला',
    cancel: 'रद्द करें',
    save: 'सहेजें',
    delete: 'हटाएं',
    edit: 'संपादित करें',
    close: 'बंद करें',
    submit: 'जमा करें',
    searching: 'खोज रहा है...',
    noResults: 'कोई परिणाम नहीं मिला',
    loading: 'लोड हो रहा है...',
    success: 'सफलता!',
    error: 'त्रुटि',
    warning: 'चेतावनी',
    info: 'सूचना',
    points: 'पॉइंट्स',
    kg: 'किग्रा',
    rupees: '\u20B9',
    today: 'आज',
    now: 'अभी',
    pending: 'लंबित',
    completed: 'पूर्ण',
    cancelled: 'रद्द',
    accepted: 'स्वीकार किया गया',
    assigned: 'सौंपा गया'
  },

  ta: {
    dashboard: 'கட்டுப்பாட்டு பலகை',
    bookPickup: 'பொருள் பெறுதலை பதிவு செய்யவும்',
    myPickups: 'என் பெறுதல்கள் மற்றும் வரலாறு',
    walletPoints: 'வாளட் மற்றும் புள்ளிகள்',
    ecoStore: 'இக்கோ கடை',
    esgPortal: 'ESG முகப்பு',
    leaderboard: 'முன்னணி பட்டியல்',
    support: 'நேரடி உதவி',
    menu: 'அனைத்து மெனு',
    users: 'பயனர்கள்',
    pickups: 'பெறுதல்கள்',
    drivers: 'ஓட்டுநர்கள்',
    settings: 'அமைப்புகள்',
    logout: 'வெளியேறு',
    scanAI: 'AI மூலம் ஸ்கேன் செய்யவும்',
    voiceBooking: 'குரல் மூலம் பதிவு',
    trackDriver: 'நேரடி GPS கண்காணிப்பு',
    greenCert: 'பசுமை சான்றிதழ்',
    withdrawCash: 'பணம் எடுக்க (UPI)',
    smartKiosks: 'ஸ்மார்ட் கியோஸ்க்கள்',
    aiAssistant: 'EcoAI உதவியாளர்',
    batteryAlert: 'மின்கல எச்சரிக்கை',
    welcomeBack: 'மீண்டும் வரவேற்பு',
    totalRecycled: 'மொத்த மறுசுழற்சி',
    co2Saved: 'CO2 சேமிப்பு',
    ecoPoints: 'EcoPoints இருப்பு',
    shareStory: 'சுற்றுச்சூழல் கதையைப் பகிர்',
    plantTree: 'மெய்நிகர் மர வளர்ப்பு',
    step1Title: 'பொருட்கள் மற்றும் எடையைத் தேர்ந்தெடுக்கவும்',
    step2Title: 'பெறும் நேரம் மற்றும் முகவரி',
    step3Title: 'பரிசோதனை மற்றும் உடனடி பணம்',
    nextStep: 'அடுத்த படி',
    backStep: 'பின் செல்',
    confirmBooking: 'வீட்டு பெறுதலை உறுதிப்படுத்தவும்',
    daylightMode: 'பகல் ஒளி முறை',
    slideToConfirm: 'உறுதிப்படுத்த ஸ்லைட் செய்யவும்',
    payoutEstimate: 'மதிப்பிடப்பட்ட பணம்',
    pointsEarned: 'மதிப்பிடப்பட்ட EcoPoints',
    language: 'மொழி',
    theme: 'தீம்',
    lightTheme: 'ஒளி தீம்',
    darkTheme: 'இருண்ட தீம்',
    login: 'உள்நுழைய',
    signup: 'பதிவு செய்ய',
    welcome: 'வரவேற்பு',
    back: 'பின்',
    next: 'அடுத்து',
    cancel: 'ரத்து செய்ய',
    save: 'சேமிக்க',
    delete: 'நீக்க',
    edit: 'திருத்த',
    close: 'மூட',
    submit: 'சமர்ப்பிக்க',
    searching: 'தேடுகிறது...',
    noResults: 'முடிவுகள் இல்லை',
    loading: 'ஏற்றுகிறது...',
    success: 'வெற்றி!',
    error: 'பிழை',
    warning: 'எச்சரிக்கை',
    info: 'தகவல்',
    points: 'புள்ளிகள்',
    kg: 'கிலோ',
    rupees: '\u20B9',
    today: 'இன்று',
    now: 'இப்போது',
    pending: 'நிலுவையில்',
    completed: 'முடிந்தது',
    cancelled: 'ரத்து செய்யப்பட்டது',
    accepted: 'ஏற்றுக்கொள்ளப்பட்டது',
    assigned: 'ஒதுக்கப்பட்டது'
  }
};

const AVAILABLE_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' }
];

const FALLBACK_LANGUAGE = {
  lang: 'en',
  setLang: () => {},
  t: (key) => translations.en?.[key] || key,
  availableLanguages: AVAILABLE_LANGUAGES
};

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState(() => {
    try {
      const saved = localStorage.getItem('ecoreward_lang');
      return ['en', 'hi', 'ta'].includes(saved) ? saved : 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('ecoreward_lang', lang);
    } catch {
      // Storage can be unavailable in private browsing; language still works in memory.
    }
    document.documentElement.lang = lang;
  }, [lang]);

  const t = (key) => translations[lang]?.[key] || translations.en?.[key] || key;

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, availableLanguages: AVAILABLE_LANGUAGES }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext) || FALLBACK_LANGUAGE;
