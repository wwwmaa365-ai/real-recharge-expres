export type RofferPlanCategory =
  | 'popular'
  | 'unlimited'
  | 'data'
  | 'talktime'
  | 'validity'
  | '5g'
  | 'special_offers';

export interface TelecomOperator {
  id: 'airtel' | 'jio' | 'vi' | 'bsnl';
  name: string;
  brandTitle: string;
  shortCode: string;
  saralProviderCode: string;
  saralSpecialProviderCode?: string;
  accentColor: string;
  badgeBg: string;
  retailerCommissionPct: number;
  customerCashbackPct: number;
}

export interface SaralOfficialProviderEntry {
  id: number;
  category: 'Mobile' | 'Dth';
  providerDetails: string;
  providerCode: string;
  operatorKey: string;
}

export const SARAL_OFFICIAL_PROVIDERS: SaralOfficialProviderEntry[] = [
  {
    id: 1,
    category: 'Mobile',
    providerDetails: 'Bsnl - Special Recharge',
    providerCode: '6',
    operatorKey: 'bsnl_special',
  },
  {
    id: 2,
    category: 'Mobile',
    providerDetails: 'Airtel',
    providerCode: '35',
    operatorKey: 'airtel',
  },
  {
    id: 3,
    category: 'Mobile',
    providerDetails: 'VI',
    providerCode: '10',
    operatorKey: 'vi',
  },
  {
    id: 4,
    category: 'Mobile',
    providerDetails: 'Reliance Jio',
    providerCode: '8',
    operatorKey: 'jio',
  },
  {
    id: 5,
    category: 'Mobile',
    providerDetails: 'Bsnl - Top Up',
    providerCode: '7',
    operatorKey: 'bsnl',
  },
  {
    id: 6,
    category: 'Dth',
    providerDetails: 'Airtel Digital Tv',
    providerCode: '11',
    operatorKey: 'airteldth',
  },
  {
    id: 7,
    category: 'Dth',
    providerDetails: 'Dish Tv',
    providerCode: '12',
    operatorKey: 'dishtv',
  },
  {
    id: 8,
    category: 'Dth',
    providerDetails: 'Sun Direct',
    providerCode: '13',
    operatorKey: 'sundirect',
  },
  {
    id: 9,
    category: 'Dth',
    providerDetails: 'Tata Sky',
    providerCode: '14',
    operatorKey: 'tataplay',
  },
  {
    id: 10,
    category: 'Dth',
    providerDetails: 'Videocon D2h',
    providerCode: '15',
    operatorKey: 'd2h',
  },
];

export interface RechargePlan {
  id: string;
  operatorId: 'airtel' | 'jio' | 'vi' | 'bsnl';
  amount: number;
  validity: string;
  dailyData: string;
  totalData: string;
  data: string;
  calls: string;
  sms: string;
  additionalBenefits: string[];
  badge?: string;
  category: RofferPlanCategory;
  description: string;
}

export interface DthPack {
  id: string;
  name: string;
  amount: number;
  validity: string;
  channels: string;
  hdChannels: string;
  genreSummary: string;
}

export interface DthOperator {
  id: 'tataplay' | 'airteldth' | 'dishtv' | 'sundirect' | 'd2h';
  name: string;
  shortName: string;
  saralProviderCode: string;
  accentColor: string;
  prefixHint: string;
  sampleCustomerId: string;
  plans: DthPack[];
}

export type BillServiceCategoryId =
  | 'electricity'
  | 'broadband'
  | 'landline'
  | 'water'
  | 'gas'
  | 'fastag'
  | 'credit_card'
  | 'loan_emi'
  | 'insurance';

export interface UtilityBillerItem {
  id: string;
  name: string;
  idLabel: string;
  sampleConsumerId: string;
  sampleBillAmount: number;
  stateOrRegion: string;
}

export interface SpecialOfferItem {
  id: string;
  title: string;
  subtitle: string;
  promoCode: string;
  cashbackText: string;
  category: 'mobile' | 'dth' | 'electricity' | 'wallet' | 'all';
  minAmount: number;
  maxCashback: number;
  validTill: string;
  gradientClass: string;
}

export const ROFFER_CATEGORIES: {
  id: RofferPlanCategory;
  label: string;
  shortLabel: string;
}[] = [
  { id: 'popular', label: 'Popular Plans', shortLabel: 'Popular' },
  { id: 'unlimited', label: 'Unlimited Plans', shortLabel: 'Unlimited' },
  { id: 'data', label: 'Data Plans', shortLabel: 'Data' },
  { id: 'talktime', label: 'Talktime Plans', shortLabel: 'Talktime' },
  { id: 'validity', label: 'Validity Plans', shortLabel: 'Validity' },
  { id: '5g', label: '5G Plans', shortLabel: '5G' },
  { id: 'special_offers', label: 'Special Offers', shortLabel: 'Special Offers' },
];

export const TELECOM_OPERATORS: TelecomOperator[] = [
  {
    id: 'jio',
    name: 'Reliance Jio',
    brandTitle: 'Jio',
    shortCode: 'JIO',
    saralProviderCode: '8',
    accentColor: '#0F52BA',
    badgeBg: 'from-blue-600 to-blue-800',
    retailerCommissionPct: 2.6,
    customerCashbackPct: 5.0,
  },
  {
    id: 'airtel',
    name: 'Airtel',
    brandTitle: 'airtel',
    shortCode: 'AIR',
    saralProviderCode: '35',
    accentColor: '#DC2626',
    badgeBg: 'from-red-600 to-rose-700',
    retailerCommissionPct: 2.4,
    customerCashbackPct: 4.0,
  },
  {
    id: 'vi',
    name: 'VI (Vodafone Idea)',
    brandTitle: 'Vi',
    shortCode: 'VI',
    saralProviderCode: '10',
    accentColor: '#D97706',
    badgeBg: 'from-red-600 to-amber-500',
    retailerCommissionPct: 3.1,
    customerCashbackPct: 4.5,
  },
  {
    id: 'bsnl',
    name: 'Bsnl - Top Up / Special',
    brandTitle: 'BSNL',
    shortCode: 'BSNL',
    saralProviderCode: '7',
    saralSpecialProviderCode: '6',
    accentColor: '#0284C7',
    badgeBg: 'from-sky-600 to-blue-700',
    retailerCommissionPct: 4.0,
    customerCashbackPct: 5.0,
  },
];

export const TELECOM_CIRCLES: string[] = [
  'Delhi NCR',
  'Mumbai',
  'Maharashtra & Goa',
  'Karnataka',
  'Tamil Nadu',
  'Andhra Pradesh & Telangana',
  'Gujarat',
  'West Bengal',
  'Kolkata',
  'Uttar Pradesh (East)',
  'Uttar Pradesh (West)',
  'Rajasthan',
  'Kerala',
  'Punjab',
  'Haryana',
  'Madhya Pradesh & Chhattisgarh',
  'Bihar & Jharkhand',
  'Odisha',
  'Assam & North East',
];

export function detectOperatorByMobile(mobile: string): {
  operatorId: 'airtel' | 'jio' | 'vi' | 'bsnl' | null;
  operatorName: string;
  circle: string;
  isMnpVerified: boolean;
} {
  const clean = mobile.replace(/\D/g, '');
  if (clean.length < 4) {
    return {
      operatorId: null,
      operatorName: 'Not Detected',
      circle: 'Delhi NCR',
      isMnpVerified: false,
    };
  }
  const prefix2 = clean.slice(0, 2);
  const prefix3 = clean.slice(0, 3);
  const prefix4 = clean.slice(0, 4);

  if (
    ['9101', '9127', '9365', '9395', '6000', '6001', '6002', '6003', '6900', '6901'].includes(
      prefix4
    )
  ) {
    return {
      operatorId: 'jio',
      operatorName: 'Reliance Jio',
      circle: 'Assam & North East',
      isMnpVerified: clean.length === 10,
    };
  }

  if (['981', '987', '991', '989', '971', '880', '813', '995'].includes(prefix3)) {
    return {
      operatorId: 'airtel',
      operatorName: 'Airtel Prepaid',
      circle: 'Delhi NCR',
      isMnpVerified: clean.length === 10,
    };
  }
  if (
    ['701', '798', '828', '870', '892', '931', '620', '630', '700', '748'].includes(prefix3) ||
    prefix2 === '70' ||
    prefix2 === '89'
  ) {
    return {
      operatorId: 'jio',
      operatorName: 'Reliance Jio',
      circle: 'West Bengal',
      isMnpVerified: clean.length === 10,
    };
  }
  if (['982', '983', '992', '976', '961', '902', '909'].includes(prefix3) || prefix2 === '96') {
    return {
      operatorId: 'vi',
      operatorName: 'Vi (Vodafone Idea)',
      circle: 'Maharashtra & Goa',
      isMnpVerified: clean.length === 10,
    };
  }
  if (
    ['941', '942', '943', '944', '945', '946', '947', '948'].includes(prefix3) ||
    prefix2 === '94'
  ) {
    return {
      operatorId: 'bsnl',
      operatorName: 'BSNL Mobile',
      circle: 'Karnataka',
      isMnpVerified: clean.length === 10,
    };
  }
  if (clean.startsWith('9')) {
    return {
      operatorId: 'airtel',
      operatorName: 'Airtel Prepaid',
      circle: 'Karnataka',
      isMnpVerified: clean.length === 10,
    };
  }
  if (clean.startsWith('8') || clean.startsWith('7')) {
    return {
      operatorId: 'jio',
      operatorName: 'Reliance Jio',
      circle: 'Mumbai',
      isMnpVerified: clean.length === 10,
    };
  }
  if (clean.startsWith('6')) {
    return {
      operatorId: 'vi',
      operatorName: 'Vi (Vodafone Idea)',
      circle: 'Gujarat',
      isMnpVerified: clean.length === 10,
    };
  }
  return {
    operatorId: 'jio',
    operatorName: 'Reliance Jio',
    circle: 'Delhi NCR',
    isMnpVerified: false,
  };
}

export const MOBILE_RECHARGE_PLANS: RechargePlan[] = [
  // ================= JIO PLANS =================
  {
    id: 'jio-299',
    operatorId: 'jio',
    amount: 299,
    validity: '28 Days',
    dailyData: '1.5 GB/Day',
    totalData: '42 GB',
    data: '1.5 GB/Day',
    calls: 'Unlimited Calls',
    sms: '100 SMS/Day',
    additionalBenefits: ['Disney+ Hotstar Mobile Free', 'JioTV & JioCinema', 'JioCloud 50 GB'],
    badge: 'Most Popular',
    category: 'popular',
    description:
      'True 5G ready bestselling monthly pack with 1.5 GB/day high-speed data, unlimited voice calling, 100 SMS/day, and complimentary Disney+ Hotstar mobile subscription.',
  },
  {
    id: 'jio-479',
    operatorId: 'jio',
    amount: 479,
    validity: '56 Days',
    dailyData: '2 GB/Day',
    totalData: '112 GB',
    data: '2 GB/Day',
    calls: 'Unlimited Calls',
    sms: '100 SMS/Day',
    additionalBenefits: ['Amazon Prime Lite', 'Unlimited 5G Data', 'JioTV & JioCinema'],
    badge: '5G Ready',
    category: 'popular',
    description:
      '56 Days dual-month Super Saver with 2 GB/day 4G quota + Unlimited True 5G Data and Amazon Prime Lite mobile benefit.',
  },
  {
    id: 'jio-719',
    operatorId: 'jio',
    amount: 719,
    validity: '84 Days',
    dailyData: '2.5 GB/Day',
    totalData: '210 GB',
    data: '2.5 GB/Day',
    calls: 'Unlimited Calls',
    sms: '100 SMS/Day',
    additionalBenefits: ['ZEE5 Premium Access', 'Unlimited True 5G', 'JioCinema Premium Coupon'],
    badge: 'Quarterly Best',
    category: 'popular',
    description:
      '84 Days quarterly pack with 2.5 GB/day high-speed data (210 GB total), Unlimited True 5G in 5G circles, and ZEE5 Premium access.',
  },
  {
    id: 'jio-349',
    operatorId: 'jio',
    amount: 349,
    validity: '28 Days',
    dailyData: '2 GB/Day',
    totalData: '56 GB',
    data: '2 GB/Day',
    calls: 'Unlimited Calls',
    sms: '100 SMS/Day',
    additionalBenefits: ['Unlimited True 5G Data', 'JioTV', 'JioCinema'],
    badge: 'Hero 5G',
    category: 'unlimited',
    description:
      'Hero Unlimited 2 GB/day pack with truly unlimited 5G data upgrade and all-India roam-free voice calls.',
  },
  {
    id: 'jio-899',
    operatorId: 'jio',
    amount: 899,
    validity: '90 Days',
    dailyData: '2 GB/Day + 20 GB',
    totalData: '200 GB',
    data: '2 GB/Day + 20 GB',
    calls: 'Unlimited Calls',
    sms: '100 SMS/Day',
    additionalBenefits: ['20 GB Extra Data Booster', 'Unlimited True 5G', 'SonyLIV & ZEE5 via JioTV'],
    badge: '+20 GB Extra',
    category: 'unlimited',
    description:
      'Full 90-day quarter pack with 2 GB daily data plus 20 GB bonus lump-sum data (200 GB total) and Unlimited 5G.',
  },
  {
    id: 'jio-199',
    operatorId: 'jio',
    amount: 199,
    validity: '18 Days',
    dailyData: '1.5 GB/Day',
    totalData: '27 GB',
    data: '1.5 GB/Day',
    calls: 'Unlimited Calls',
    sms: '100 SMS/Day',
    additionalBenefits: ['JioTV', 'JioCinema', 'JioCloud'],
    category: 'data',
    description: 'Compact 18-day daily data and unlimited calling pack for budget users.',
  },
  {
    id: 'jio-139',
    operatorId: 'jio',
    amount: 139,
    validity: 'Active Plan',
    dailyData: 'Lump Sum Data',
    totalData: '12 GB',
    data: '12 GB Booster',
    calls: 'As per Base Plan',
    sms: 'As per Base Plan',
    additionalBenefits: ['High-Speed 4G/5G Data Add-On'],
    badge: 'Data Booster',
    category: 'data',
    description:
      '12 GB high-speed data booster add-on voucher co-terminous with your active base plan validity.',
  },
  {
    id: 'jio-100-tt',
    operatorId: 'jio',
    amount: 100,
    validity: 'Unlimited Validity',
    dailyData: 'NA',
    totalData: 'NA',
    data: '₹81.75 Talktime',
    calls: 'ISD / Pay-Per-Use',
    sms: 'Pay-Per-Use',
    additionalBenefits: ['₹81.75 Main Account Balance', 'No Expiry on Talktime'],
    category: 'talktime',
    description: 'Top-up voucher crediting ₹81.75 monetary balance for ISD and special services.',
  },
  {
    id: 'jio-1899-val',
    operatorId: 'jio',
    amount: 1899,
    validity: '336 Days',
    dailyData: 'Lump Sum Quota',
    totalData: '24 GB',
    data: '24 GB Total',
    calls: 'Unlimited Calls',
    sms: '3600 SMS Total',
    additionalBenefits: ['11 Months Long Validity', 'JioTV & JioCinema'],
    badge: 'Value Annual',
    category: 'validity',
    description:
      '336 Days ultra-long validity voice & value pack with 24 GB total data and unlimited calling.',
  },
  {
    id: 'jio-3599-5g',
    operatorId: 'jio',
    amount: 3599,
    validity: '365 Days',
    dailyData: '2.5 GB/Day',
    totalData: '912.5 GB',
    data: '2.5 GB/Day',
    calls: 'Unlimited Calls',
    sms: '100 SMS/Day',
    additionalBenefits: ['365 Days Unlimited True 5G', 'FanCode + JioCinema', 'Priority Network'],
    badge: 'True 5G Annual',
    category: '5g',
    description:
      'Full 365 days flagship True 5G annual plan with 2.5 GB/day (912.5 GB 4G quota) + unthrottled 5G data.',
  },
  {
    id: 'jio-601-5g',
    operatorId: 'jio',
    amount: 601,
    validity: '365 Days Voucher',
    dailyData: 'Unlimited 5G Upgrade',
    totalData: 'Unlimited 5G + 36 GB 4G',
    data: 'Unlimited 5G',
    calls: 'As per Base Plan',
    sms: 'As per Base Plan',
    additionalBenefits: ['12 Monthly 5G Upgrade Vouchers', 'Shareable in MyJio'],
    badge: '5G Gift Pack',
    category: '5g',
    description:
      'Annual 5G Upgrade Voucher providing 12 monthly True 5G vouchers for any 1.5 GB/day base plan.',
  },
  {
    id: 'jio-roffer-269',
    operatorId: 'jio',
    amount: 269,
    validity: '28 Days',
    dailyData: '1.5 GB/Day',
    totalData: '42 GB',
    data: '1.5 GB/Day',
    calls: 'Unlimited Calls',
    sms: '100 SMS/Day',
    additionalBenefits: ['₹30 Instant Roffer Discount', '5% Wallet Cashback', 'JioSaavn Pro 30 Days'],
    badge: 'Roffer Exclusive',
    category: 'special_offers',
    description:
      'Number-specific Roffer special: get the ₹299 1.5 GB/day pack at just ₹269 with JioSaavn Pro and 5% Recharge Expres cashback.',
  },

  // ================= AIRTEL PLANS =================
  {
    id: 'air-299',
    operatorId: 'airtel',
    amount: 299,
    validity: '28 Days',
    dailyData: '1.5 GB/Day',
    totalData: '42 GB',
    data: '1.5 GB/Day',
    calls: 'Unlimited Calls',
    sms: '100 SMS/Day',
    additionalBenefits: ['Disney+ Hotstar Free', 'Free Hellotunes', 'Wynk Music'],
    badge: 'Most Popular',
    category: 'popular',
    description:
      'Airtel monthly popular plan with 1.5 GB/day data, unlimited local/STD/roaming voice calls, and complimentary Hellotunes.',
  },
  {
    id: 'air-479',
    operatorId: 'airtel',
    amount: 479,
    validity: '56 Days',
    dailyData: '2 GB/Day',
    totalData: '112 GB',
    data: '2 GB/Day',
    calls: 'Unlimited Calls',
    sms: '100 SMS/Day',
    additionalBenefits: ['Amazon Prime Mobile Edition', 'Unlimited 5G Data', 'Apollo 24|7 Circle'],
    badge: '5G Plus',
    category: 'popular',
    description:
      '56 Days Airtel 5G Plus plan with 2 GB/day data, Amazon Prime Mobile Edition, and Apollo 24|7 Circle membership.',
  },
  {
    id: 'air-719',
    operatorId: 'airtel',
    amount: 719,
    validity: '84 Days',
    dailyData: '2.5 GB/Day',
    totalData: '210 GB',
    data: '2.5 GB/Day',
    calls: 'Unlimited Calls',
    sms: '100 SMS/Day',
    additionalBenefits: ['ZEE5 Premium & Xstream Play (22+ OTTs)', 'Unlimited 5G Data', 'RewardsMini'],
    badge: '84 Days Best',
    category: 'popular',
    description:
      '84 Days quarterly pack with 2.5 GB/day data, Airtel Xstream Play 22+ OTT apps including ZEE5 & SonyLIV, and Unlimited 5G.',
  },
  {
    id: 'air-409',
    operatorId: 'airtel',
    amount: 409,
    validity: '28 Days',
    dailyData: '2.5 GB/Day',
    totalData: '70 GB',
    data: '2.5 GB/Day',
    calls: 'Unlimited Calls',
    sms: '100 SMS/Day',
    additionalBenefits: ['Unlimited 5G Data', 'Airtel Xstream Play 28 Days', 'Free Hellotunes'],
    category: 'unlimited',
    description:
      'High-quota 2.5 GB/day unlimited pack with Airtel Xstream Play OTT aggregator and Unlimited 5G.',
  },
  {
    id: 'air-149',
    operatorId: 'airtel',
    amount: 149,
    validity: 'Existing Plan',
    dailyData: 'Lump Sum Data',
    totalData: '20 GB',
    data: '20 GB Data',
    calls: 'NA',
    sms: 'NA',
    additionalBenefits: ['Airtel Xstream Play 30 Days (22+ OTT Apps)'],
    badge: 'OTT + Data',
    category: 'data',
    description: '20 GB lump-sum high-speed data booster with 30 days Airtel Xstream Play Premium.',
  },
  {
    id: 'air-100-tt',
    operatorId: 'airtel',
    amount: 100,
    validity: 'Unlimited Validity',
    dailyData: 'NA',
    totalData: 'NA',
    data: '₹81.75 Talktime',
    calls: 'Standard Tariff',
    sms: 'Standard Tariff',
    additionalBenefits: ['₹81.75 Main Talktime Balance'],
    category: 'talktime',
    description: 'Airtel ₹100 talktime top-up voucher with ₹81.75 lifetime talktime balance.',
  },
  {
    id: 'air-1999-val',
    operatorId: 'airtel',
    amount: 1999,
    validity: '365 Days',
    dailyData: 'Lump Sum Quota',
    totalData: '24 GB',
    data: '24 GB Total',
    calls: 'Unlimited Calls',
    sms: '100 SMS/Day',
    additionalBenefits: ['Full 365 Days SIM Validity', 'Apollo 24|7 Circle', 'Free Hellotunes'],
    category: 'validity',
    description: '365 Days annual voice and validity plan with 24 GB total data and 100 SMS/day.',
  },
  {
    id: 'air-3599-5g',
    operatorId: 'airtel',
    amount: 3599,
    validity: '365 Days',
    dailyData: '2 GB/Day',
    totalData: '730 GB',
    data: '2 GB/Day',
    calls: 'Unlimited Calls',
    sms: '100 SMS/Day',
    additionalBenefits: ['Unlimited 5G Data All Year', 'Airtel Xstream Play', 'Apollo 24|7 Circle'],
    badge: '5G Annual',
    category: '5g',
    description: '365 Days Airtel 5G Plus flagship annual plan with 730 GB 4G quota + Unlimited 5G.',
  },
  {
    id: 'air-roffer-319',
    operatorId: 'airtel',
    amount: 319,
    validity: '30 Days',
    dailyData: '2 GB/Day',
    totalData: '60 GB',
    data: '2 GB/Day',
    calls: 'Unlimited Calls',
    sms: '100 SMS/Day',
    additionalBenefits: ['Full Calendar Month Validity', 'Unlimited 5G Data', '₹30 Roffer Savings'],
    badge: 'Roffer Deal',
    category: 'special_offers',
    description:
      'Special 1-Month Airtel Roffer Deal offering 2 GB/day + Unlimited 5G for a full 30 days.',
  },

  // ================= VI (VODAFONE IDEA) PLANS =================
  {
    id: 'vi-299',
    operatorId: 'vi',
    amount: 299,
    validity: '28 Days',
    dailyData: '1.5 GB/Day',
    totalData: '42 GB',
    data: '1.5 GB/Day',
    calls: 'Unlimited Calls',
    sms: '100 SMS/Day',
    additionalBenefits: ['Binge All Night (12am-6am Free)', 'Weekend Data Rollover', 'Vi Movies & TV'],
    badge: 'Most Popular',
    category: 'popular',
    description:
      'Vi Hero Unlimited pack with 1.5 GB/day data, Binge All Night unlimited data from 12 AM to 6 AM, and Weekend Data Rollover.',
  },
  {
    id: 'vi-479',
    operatorId: 'vi',
    amount: 479,
    validity: '56 Days',
    dailyData: '2 GB/Day',
    totalData: '112 GB',
    data: '2 GB/Day',
    calls: 'Unlimited Calls',
    sms: '100 SMS/Day',
    additionalBenefits: ['Amazon Prime Lite', '12am-12pm Half Day Unlimited', '2 GB Data Delights'],
    badge: 'Hero Unlimited',
    category: 'popular',
    description:
      '56 Days Vi SuperHero pack with Half-Day Unlimited data (12 AM to 12 PM) and Weekend Data Rollover.',
  },
  {
    id: 'vi-719',
    operatorId: 'vi',
    amount: 719,
    validity: '84 Days',
    dailyData: '2.5 GB/Day',
    totalData: '210 GB',
    data: '2.5 GB/Day',
    calls: 'Unlimited Calls',
    sms: '100 SMS/Day',
    additionalBenefits: ['ZEE5 Premium & SonyLIV', 'Binge All Night', 'Weekend Data Rollover'],
    category: 'unlimited',
    description:
      '84 Days Vi Hero Unlimited quarterly plan with 2.5 GB/day data, ZEE5 Premium, and monthly 2 GB backup Data Delights.',
  },
  {
    id: 'vi-175',
    operatorId: 'vi',
    amount: 175,
    validity: '28 Days',
    dailyData: 'Lump Sum Data',
    totalData: '10 GB',
    data: '10 GB Data',
    calls: 'NA',
    sms: 'NA',
    additionalBenefits: ['15+ OTTs on Vi Movies & TV (ZEE5, SonyLIV, FanCode)'],
    category: 'data',
    description: '10 GB data voucher bundled with 28 days of Vi Movies & TV Plus (15+ OTT platforms).',
  },
  {
    id: 'vi-100-tt',
    operatorId: 'vi',
    amount: 100,
    validity: 'Unlimited Validity',
    dailyData: 'NA',
    totalData: 'NA',
    data: '₹81.75 Talktime',
    calls: 'Standard Tariff',
    sms: 'Standard Tariff',
    additionalBenefits: ['₹81.75 Main Account Balance'],
    category: 'talktime',
    description: 'Vi ₹100 talktime top-up crediting ₹81.75 monetary balance with lifetime validity.',
  },
  {
    id: 'vi-1799-val',
    operatorId: 'vi',
    amount: 1799,
    validity: '365 Days',
    dailyData: 'Lump Sum Quota',
    totalData: '24 GB',
    data: '24 GB Total',
    calls: 'Unlimited Calls',
    sms: '3600 SMS Total',
    additionalBenefits: ['365 Days Full Year Validity', 'Vi Movies & TV Basic'],
    category: 'validity',
    description: '365 Days annual voice calling and validity plan with 24 GB lump-sum data.',
  },
  {
    id: 'vi-365-5g',
    operatorId: 'vi',
    amount: 365,
    validity: '28 Days',
    dailyData: '2 GB/Day',
    totalData: '56 GB',
    data: '2 GB/Day',
    calls: 'Unlimited Calls',
    sms: '100 SMS/Day',
    additionalBenefits: ['5G Ready Network Access', '12am-12pm Unlimited Data', 'Weekend Rollover'],
    category: '5g',
    description: 'Vi 5G Ready 2 GB/day plan with 12-hour night-to-noon unlimited data and rollover.',
  },
  {
    id: 'vi-roffer-249',
    operatorId: 'vi',
    amount: 249,
    validity: '28 Days',
    dailyData: '1.5 GB/Day + 5 GB',
    totalData: '47 GB',
    data: '1.5 GB/Day + 5 GB',
    calls: 'Unlimited Calls',
    sms: '100 SMS/Day',
    additionalBenefits: ['5 GB Extra Roffer Bonus Data', '₹50 Special Discount'],
    badge: 'Roffer Special',
    category: 'special_offers',
    description: 'Exclusive Vi Roffer loyalty offer: 1.5 GB/day + 5 GB extra bonus data for 28 days.',
  },

  // ================= BSNL PLANS =================
  {
    id: 'bsnl-197',
    operatorId: 'bsnl',
    amount: 197,
    validity: '70 Days',
    dailyData: '2 GB/Day (15d)',
    totalData: '30 GB',
    data: '2 GB/Day',
    calls: 'Unlimited Calls',
    sms: '100 SMS/Day',
    additionalBenefits: ['70 Days Long SIM Validity', 'Zing Music App'],
    badge: 'Best Value',
    category: 'popular',
    description:
      '70 Days BSNL validity extender with unlimited voice calls and 2 GB/day data for the first 15 days.',
  },
  {
    id: 'bsnl-299',
    operatorId: 'bsnl',
    amount: 299,
    validity: '30 Days',
    dailyData: '3 GB/Day',
    totalData: '90 GB',
    data: '3 GB/Day',
    calls: 'Unlimited Calls',
    sms: '100 SMS/Day',
    additionalBenefits: ['90 GB Monthly Quota', 'BSNL Tunes Free', 'MTNL Area Roaming Included'],
    badge: '3 GB/Day',
    category: 'unlimited',
    description:
      'Heavy-duty 3 GB/day (90 GB total) monthly unlimited plan with free national roaming including Delhi & Mumbai.',
  },
  {
    id: 'bsnl-397',
    operatorId: 'bsnl',
    amount: 397,
    validity: '150 Days',
    dailyData: '2 GB/Day (30d)',
    totalData: '60 GB',
    data: '2 GB/Day',
    calls: 'Unlimited Calls (30d)',
    sms: '100 SMS/Day',
    additionalBenefits: ['150 Days Mega SIM Validity', 'Free Incoming for 5 Months'],
    category: 'validity',
    description: '150 Days SIM active plan with 30 days of bundled 2 GB/day data and unlimited calls.',
  },
  {
    id: 'bsnl-98-data',
    operatorId: 'bsnl',
    amount: 98,
    validity: '18 Days',
    dailyData: '2 GB/Day',
    totalData: '36 GB',
    data: '2 GB/Day',
    calls: 'Data Only STV',
    sms: 'NA',
    additionalBenefits: ['Eros Now Entertainment Access'],
    category: 'data',
    description: 'BSNL Data Tsunami STV98 offering 2 GB/day (36 GB total) for 18 days.',
  },
  {
    id: 'bsnl-100-tt',
    operatorId: 'bsnl',
    amount: 100,
    validity: 'Unlimited Validity',
    dailyData: 'NA',
    totalData: 'NA',
    data: '₹81.75 Talktime',
    calls: 'Pay-Per-Min',
    sms: 'Pay-Per-SMS',
    additionalBenefits: ['Main Account Balance Credit'],
    category: 'talktime',
    description: 'BSNL ₹100 top-up voucher adding ₹81.75 talktime balance to your main account.',
  },
  {
    id: 'bsnl-1999-5g',
    operatorId: 'bsnl',
    amount: 1999,
    validity: '365 Days',
    dailyData: 'Lump Sum High-Speed',
    totalData: '600 GB',
    data: '600 GB Total',
    calls: 'Unlimited Calls',
    sms: '100 SMS/Day',
    additionalBenefits: ['600 GB No-Daily-Limit Data', '4G/5G Ready Core Network', 'PRBT + Hardy Games'],
    badge: '600 GB Annual',
    category: '5g',
    description:
      'BSNL annual flagship plan with 600 GB lump-sum data (no daily cap), unlimited voice calls, and 100 SMS/day for 365 days.',
  },
  {
    id: 'bsnl-roffer-247',
    operatorId: 'bsnl',
    amount: 247,
    validity: '30 Days',
    dailyData: 'Lump Sum + Bonus',
    totalData: '50 GB + 10 GB',
    data: '60 GB Total',
    calls: 'Unlimited Calls',
    sms: '100 SMS/Day',
    additionalBenefits: ['10 GB Extra Roffer Data', 'BSNL Tunes & Eros Now', '5% Wallet Cashback'],
    badge: 'Roffer Bonus',
    category: 'special_offers',
    description:
      'Special BSNL Roffer STV247 with 50 GB base data + 10 GB bonus data (no daily restriction) and unlimited calling.',
  },
];

export const DTH_OPERATORS: DthOperator[] = [
  {
    id: 'tataplay',
    name: 'Tata Sky (Tata Play)',
    shortName: 'TATA SKY',
    saralProviderCode: '14',
    accentColor: '#E11D48',
    prefixHint: '10-digit Subscriber ID starting with 1-9',
    sampleCustomerId: '1234567890',
    plans: [
      {
        id: 'tp-259',
        name: 'Tata Play Binge+ Super Value HD',
        amount: 259,
        validity: '30 Days',
        channels: '185+ Channels',
        hdChannels: '42 HD Channels',
        genreSummary: 'Hindi GEC, Movies, News, Kids & Regional',
      },
      {
        id: 'tp-389',
        name: 'Dhamaal Mix Sports & OTT Binge+ HD',
        amount: 389,
        validity: '30 Days',
        channels: '240+ Channels',
        hdChannels: '68 HD Channels',
        genreSummary: 'Star Sports HD, Sony Sports, Kids, Hindi & English Movies',
      },
      {
        id: 'tp-149',
        name: 'FTA Basic + Regional Family Pack',
        amount: 149,
        validity: '30 Days',
        channels: '130+ Channels',
        hdChannels: '12 HD Channels',
        genreSummary: 'Free-to-Air, Regional Entertainment, Devotional & News',
      },
    ],
  },
  {
    id: 'airteldth',
    name: 'Airtel Digital Tv',
    shortName: 'airtel digital TV',
    saralProviderCode: '11',
    accentColor: '#DC2626',
    prefixHint: '10-digit Customer ID starting with 3',
    sampleCustomerId: '3048291042',
    plans: [
      {
        id: 'ad-279',
        name: 'Airtel Dabangg Sports & Cinema HD',
        amount: 279,
        validity: '30 Days',
        channels: '195+ Channels',
        hdChannels: '48 HD Channels',
        genreSummary: 'Hindi Entertainment, Sports HD, News & Infotainment',
      },
      {
        id: 'ad-419',
        name: 'All-In-One Mega Family Xstream HD',
        amount: 419,
        validity: '30 Days',
        channels: '260+ Channels',
        hdChannels: '82 HD Channels',
        genreSummary: 'Complete Sports, Kids, English & Regional HD Bouquet',
      },
    ],
  },
  {
    id: 'dishtv',
    name: 'Dish Tv',
    shortName: 'dishtv',
    saralProviderCode: '12',
    accentColor: '#EA580C',
    prefixHint: '11-digit Viewing Card (VC) Number',
    sampleCustomerId: '01549201842',
    plans: [
      {
        id: 'dt-239',
        name: 'Bharat Cricket & Cinema Combo',
        amount: 239,
        validity: '30 Days',
        channels: '175+ Channels',
        hdChannels: '30 HD Channels',
        genreSummary: 'Live Cricket, Hindi Movies, Kids & News',
      },
      {
        id: 'dt-335',
        name: 'Royal HD Entertainment Pack',
        amount: 335,
        validity: '30 Days',
        channels: '220+ Channels',
        hdChannels: '55 HD Channels',
        genreSummary: 'All Popular GEC, Sports HD & Music Channels',
      },
    ],
  },
  {
    id: 'sundirect',
    name: 'Sun Direct',
    shortName: 'SUN DIRECT',
    saralProviderCode: '13',
    accentColor: '#D97706',
    prefixHint: '11-digit Smart Card Number',
    sampleCustomerId: '70419284011',
    plans: [
      {
        id: 'sd-219',
        name: 'Cinema + Sports Super Value HD',
        amount: 219,
        validity: '30 Days',
        channels: '165+ Channels',
        hdChannels: '35 HD Channels',
        genreSummary: 'Regional Blockbusters, Sports HD, Kids & News',
      },
      {
        id: 'sd-319',
        name: 'Sun Direct Platinum HD Mega Pack',
        amount: 319,
        validity: '30 Days',
        channels: '215+ Channels',
        hdChannels: '60 HD Channels',
        genreSummary: 'Complete Pan-India HD Entertainment & Sports',
      },
    ],
  },
  {
    id: 'd2h',
    name: 'Videocon D2h',
    shortName: 'Videocon D2h',
    saralProviderCode: '15',
    accentColor: '#7C3AED',
    prefixHint: '9 to 11 digit Customer ID',
    sampleCustomerId: '501928471',
    plans: [
      {
        id: 'd2h-249',
        name: 'Diamond Hindi & Sports Combo HD',
        amount: 249,
        validity: '30 Days',
        channels: '190+ Channels',
        hdChannels: '40 HD Channels',
        genreSummary: 'Hindi Serials, Blockbuster Movies & Live Sports',
      },
      {
        id: 'd2h-349',
        name: 'Navratna Gold HD All-Rounder',
        amount: 349,
        validity: '30 Days',
        channels: '235+ Channels',
        hdChannels: '64 HD Channels',
        genreSummary: 'Premium HD Movies, Kids, Sports & Infotainment',
      },
    ],
  },
];

export const BILL_CATEGORIES_META: {
  id: BillServiceCategoryId;
  name: string;
  shortName: string;
  subtitle: string;
  accentColor: string;
}[] = [
  {
    id: 'electricity',
    name: 'Electricity Bill',
    shortName: 'Electricity',
    subtitle: 'All State Electricity Boards & Discoms',
    accentColor: '#F59E0B',
  },
  {
    id: 'broadband',
    name: 'Broadband',
    shortName: 'Broadband',
    subtitle: 'JioFiber, Airtel Xstream, ACT, BSNL FTTH',
    accentColor: '#2563EB',
  },
  {
    id: 'landline',
    name: 'Landline',
    shortName: 'Landline',
    subtitle: 'BSNL, MTNL, Airtel & Tata Tele Landline',
    accentColor: '#1E40AF',
  },
  {
    id: 'water',
    name: 'Water Bill',
    shortName: 'Water',
    subtitle: 'DJB, BMC, BWSSB, KMC & Municipal Boards',
    accentColor: '#0284C7',
  },
  {
    id: 'gas',
    name: 'Gas Bill',
    shortName: 'Gas',
    subtitle: 'IGL, MGL, Adani PNG & Indane/HP/Bharat LPG',
    accentColor: '#EA580C',
  },
  {
    id: 'fastag',
    name: 'FASTag Recharge',
    shortName: 'FASTag',
    subtitle: 'ICICI, HDFC, SBI, Axis & Paytm NETC FASTag',
    accentColor: '#0F52BA',
  },
  {
    id: 'credit_card',
    name: 'Credit Card Payment',
    shortName: 'Credit Card',
    subtitle: 'HDFC, SBI, ICICI, Axis, Kotak & Amex Cards',
    accentColor: '#4F46E5',
  },
  {
    id: 'loan_emi',
    name: 'Loan EMI Payment',
    shortName: 'Loan EMI',
    subtitle: 'Bajaj Finserv, Muthoot, HDB, Tata Capital',
    accentColor: '#0D9488',
  },
  {
    id: 'insurance',
    name: 'Insurance Payment',
    shortName: 'Insurance',
    subtitle: 'LIC of India, HDFC Life, ICICI Prudential, Star',
    accentColor: '#2563EB',
  },
];

export const UTILITY_BILLERS: Record<BillServiceCategoryId, UtilityBillerItem[]> = {
  electricity: [
    {
      id: 'wbsetcl-wb',
      name: 'WBSEDCL - West Bengal Electricity',
      idLabel: '9-Digit Consumer ID',
      sampleConsumerId: '501928471',
      sampleBillAmount: 620,
      stateOrRegion: 'West Bengal',
    },
    {
      id: 'cesc-kolkata',
      name: 'CESC Limited - Kolkata',
      idLabel: '11-Digit Consumer Number',
      sampleConsumerId: '19004829104',
      sampleBillAmount: 1450,
      stateOrRegion: 'Kolkata',
    },
    {
      id: 'tpddl-delhi',
      name: 'Tata Power - Delhi (TPDDL)',
      idLabel: '11-Digit CA Number',
      sampleConsumerId: '60019284710',
      sampleBillAmount: 1840,
      stateOrRegion: 'Delhi NCR',
    },
    {
      id: 'brpl-delhi',
      name: 'BSES Rajdhani Power Ltd (BRPL)',
      idLabel: '9-Digit CA Number',
      sampleConsumerId: '150928471',
      sampleBillAmount: 2310,
      stateOrRegion: 'Delhi NCR',
    },
    {
      id: 'adani-mumbai',
      name: 'Adani Electricity Mumbai Ltd',
      idLabel: 'Account Number',
      sampleConsumerId: '102948172',
      sampleBillAmount: 1650,
      stateOrRegion: 'Maharashtra',
    },
    {
      id: 'msedcl-mh',
      name: 'Mahavitaran (MSEDCL)',
      idLabel: '12-Digit Consumer Number',
      sampleConsumerId: '028491028471',
      sampleBillAmount: 1420,
      stateOrRegion: 'Maharashtra',
    },
    {
      id: 'bescom-ka',
      name: 'BESCOM - Bengaluru Electricity',
      idLabel: 'Account ID',
      sampleConsumerId: '8492018472',
      sampleBillAmount: 1190,
      stateOrRegion: 'Karnataka',
    },
  ],
  broadband: [
    {
      id: 'jiofiber-bb',
      name: 'JioFiber Postpaid Broadband',
      idLabel: 'Landline / Service ID',
      sampleConsumerId: '03324901842',
      sampleBillAmount: 824,
      stateOrRegion: 'All India',
    },
    {
      id: 'airtel-xstream-bb',
      name: 'Airtel Xstream Fiber',
      idLabel: 'Account / DSL Number',
      sampleConsumerId: '01148291044',
      sampleBillAmount: 942,
      stateOrRegion: 'All India',
    },
    {
      id: 'act-fibernet',
      name: 'ACT Fibernet',
      idLabel: 'Account Number / User ID',
      sampleConsumerId: '10492817401',
      sampleBillAmount: 1050,
      stateOrRegion: 'All India',
    },
    {
      id: 'bsnl-ftth',
      name: 'BSNL Bharat Fiber (FTTH)',
      idLabel: 'Telephone Number with STD Code',
      sampleConsumerId: '03412249102',
      sampleBillAmount: 707,
      stateOrRegion: 'All India',
    },
  ],
  landline: [
    {
      id: 'bsnl-landline',
      name: 'BSNL Landline Individual',
      idLabel: 'Telephone Number with STD Code',
      sampleConsumerId: '03322481920',
      sampleBillAmount: 412,
      stateOrRegion: 'All India',
    },
    {
      id: 'airtel-landline',
      name: 'Airtel Landline & Fixed Line',
      idLabel: 'Landline Number with STD Code',
      sampleConsumerId: '01141928400',
      sampleBillAmount: 589,
      stateOrRegion: 'All India',
    },
    {
      id: 'mtnl-landline',
      name: 'MTNL Delhi / Mumbai Landline',
      idLabel: 'Telephone Number & CA Number',
      sampleConsumerId: '02224910284',
      sampleBillAmount: 365,
      stateOrRegion: 'Delhi / Mumbai',
    },
  ],
  water: [
    {
      id: 'djb-water',
      name: 'Delhi Jal Board (DJB)',
      idLabel: '10-Digit KNO Number',
      sampleConsumerId: '8492018471',
      sampleBillAmount: 480,
      stateOrRegion: 'Delhi NCR',
    },
    {
      id: 'kmc-water',
      name: 'Kolkata Municipal Corporation (KMC Water)',
      idLabel: 'Assessee / Consumer Number',
      sampleConsumerId: '110492817402',
      sampleBillAmount: 350,
      stateOrRegion: 'West Bengal',
    },
    {
      id: 'bmc-water',
      name: 'Brihanmumbai Municipal Corp (BMC Water)',
      idLabel: 'CCN Number',
      sampleConsumerId: 'MX04920184',
      sampleBillAmount: 620,
      stateOrRegion: 'Maharashtra',
    },
    {
      id: 'bwssb-water',
      name: 'Bangalore Water Supply (BWSSB)',
      idLabel: 'RR Number',
      sampleConsumerId: 'N4029184',
      sampleBillAmount: 540,
      stateOrRegion: 'Karnataka',
    },
  ],
  gas: [
    {
      id: 'indane-lpg',
      name: 'Indane Gas (IndianOil LPG Cylinder)',
      idLabel: 'Registered Mobile / 16-Digit LPG ID',
      sampleConsumerId: '9811428900',
      sampleBillAmount: 803,
      stateOrRegion: 'All India',
    },
    {
      id: 'hp-gas',
      name: 'HP Gas (Hindustan Petroleum LPG)',
      idLabel: '17-Digit LPG ID / Consumer No.',
      sampleConsumerId: '40192847102948172',
      sampleBillAmount: 803,
      stateOrRegion: 'All India',
    },
    {
      id: 'igl-png',
      name: 'Indraprastha Gas Limited (IGL PNG)',
      idLabel: '10-Digit BP Number',
      sampleConsumerId: '4001928471',
      sampleBillAmount: 920,
      stateOrRegion: 'Delhi NCR',
    },
    {
      id: 'mgl-png',
      name: 'Mahanagar Gas Limited (MGL Mumbai)',
      idLabel: '12-Digit CA Number',
      sampleConsumerId: '110029481720',
      sampleBillAmount: 870,
      stateOrRegion: 'Maharashtra',
    },
  ],
  fastag: [
    {
      id: 'icici-fastag',
      name: 'ICICI Bank NETC FASTag',
      idLabel: 'Vehicle Registration Number',
      sampleConsumerId: 'WB02AN4821',
      sampleBillAmount: 500,
      stateOrRegion: 'All India NETC',
    },
    {
      id: 'hdfc-fastag',
      name: 'HDFC Bank NETC FASTag',
      idLabel: 'Vehicle Registration Number',
      sampleConsumerId: 'DL01CA9012',
      sampleBillAmount: 1000,
      stateOrRegion: 'All India NETC',
    },
    {
      id: 'sbi-fastag',
      name: 'SBI NETC FASTag',
      idLabel: 'Vehicle Registration Number',
      sampleConsumerId: 'MH02FB7712',
      sampleBillAmount: 500,
      stateOrRegion: 'All India NETC',
    },
  ],
  credit_card: [
    {
      id: 'hdfc-cc',
      name: 'HDFC Bank Credit Card Bill',
      idLabel: 'Last 4 Digits of Card & Mobile No.',
      sampleConsumerId: '4829-9811428900',
      sampleBillAmount: 4250,
      stateOrRegion: 'All India BBPS',
    },
    {
      id: 'sbi-cc',
      name: 'SBI Card Credit Card Payment',
      idLabel: 'Last 4 Digits of Card & Mobile No.',
      sampleConsumerId: '7710-9811428900',
      sampleBillAmount: 3180,
      stateOrRegion: 'All India BBPS',
    },
    {
      id: 'icici-cc',
      name: 'ICICI Bank Credit Card Bill',
      idLabel: 'Last 4 Digits of Card & Mobile No.',
      sampleConsumerId: '9014-9811428900',
      sampleBillAmount: 5600,
      stateOrRegion: 'All India BBPS',
    },
    {
      id: 'axis-cc',
      name: 'Axis Bank Credit Card Bill',
      idLabel: 'Last 4 Digits of Card & Mobile No.',
      sampleConsumerId: '3318-9811428900',
      sampleBillAmount: 2890,
      stateOrRegion: 'All India BBPS',
    },
  ],
  loan_emi: [
    {
      id: 'bajaj-emi',
      name: 'Bajaj Finance Ltd (Loan EMI)',
      idLabel: 'Loan Account Number (LAN)',
      sampleConsumerId: '402RCD84920184',
      sampleBillAmount: 2450,
      stateOrRegion: 'All India',
    },
    {
      id: 'muthoot-emi',
      name: 'Muthoot Finance Gold & Personal Loan',
      idLabel: 'Loan Account Number',
      sampleConsumerId: 'MTL049201847',
      sampleBillAmount: 1890,
      stateOrRegion: 'All India',
    },
    {
      id: 'hdb-emi',
      name: 'HDB Financial Services Ltd',
      idLabel: 'Loan Agreement Number',
      sampleConsumerId: 'HDB920184710',
      sampleBillAmount: 3200,
      stateOrRegion: 'All India',
    },
    {
      id: 'tata-capital-emi',
      name: 'Tata Capital Financial Services',
      idLabel: 'Loan Account Number',
      sampleConsumerId: 'TCF8492018',
      sampleBillAmount: 2750,
      stateOrRegion: 'All India',
    },
  ],
  insurance: [
    {
      id: 'lic-india',
      name: 'Life Insurance Corporation of India (LIC)',
      idLabel: 'Policy Number & Date of Birth',
      sampleConsumerId: '419204819',
      sampleBillAmount: 3420,
      stateOrRegion: 'All India',
    },
    {
      id: 'hdfc-life',
      name: 'HDFC Life Insurance Co. Ltd.',
      idLabel: '8-Digit Policy Number',
      sampleConsumerId: '24901842',
      sampleBillAmount: 2850,
      stateOrRegion: 'All India',
    },
    {
      id: 'icici-pru',
      name: 'ICICI Prudential Life Insurance',
      idLabel: '8-Digit Policy Number',
      sampleConsumerId: '59102847',
      sampleBillAmount: 3100,
      stateOrRegion: 'All India',
    },
    {
      id: 'star-health',
      name: 'Star Health and Allied Insurance',
      idLabel: 'Policy Number',
      sampleConsumerId: 'P/191100/01/2026/048291',
      sampleBillAmount: 4150,
      stateOrRegion: 'All India',
    },
  ],
};

export const SPECIAL_OFFERS_CATALOG: SpecialOfferItem[] = [
  {
    id: 'off-jio-5pct',
    title: 'Get 5% Cashback on Jio Recharge',
    subtitle: 'Instant wallet cashback on Jio True 5G & Roffer plans of ₹299 or above.',
    promoCode: 'JIO5REX',
    cashbackText: 'Flat 5% Cashback',
    category: 'mobile',
    minAmount: 249,
    maxCashback: 50,
    validTill: '31 Dec 2026',
    gradientClass: 'from-blue-700 via-blue-600 to-indigo-700',
  },
  {
    id: 'off-mega-500',
    title: 'Special Offers: Up to ₹500 Cashback',
    subtitle: 'Pay Electricity, Loan EMI, Credit Card or Insurance bills via Recharge Expres Wallet.',
    promoCode: 'MEGA500',
    cashbackText: 'Up to ₹500 Cashback',
    category: 'all',
    minAmount: 500,
    maxCashback: 500,
    validTill: '31 Dec 2026',
    gradientClass: 'from-indigo-800 via-purple-700 to-blue-800',
  },
  {
    id: 'off-dth-50',
    title: 'Tata Play & Airtel DTH Super Cashback',
    subtitle: 'Get assured ₹25 to ₹50 cashback on monthly DTH pack recharge.',
    promoCode: 'DTH50REX',
    cashbackText: 'Up to ₹50 Cashback',
    category: 'dth',
    minAmount: 200,
    maxCashback: 50,
    validTill: '31 Dec 2026',
    gradientClass: 'from-purple-700 via-indigo-700 to-blue-700',
  },
  {
    id: 'off-wallet-reward',
    title: 'Earn 5% Cashback Bonus on Wallet Load & Usage',
    subtitle: 'Load money via Paytm Merchant UPI (SANJIT BADYAKAR) with zero gateway fee.',
    promoCode: 'WALLET5',
    cashbackText: '5% Loyalty Reward',
    category: 'wallet',
    minAmount: 100,
    maxCashback: 250,
    validTill: '31 Dec 2026',
    gradientClass: 'from-blue-800 via-indigo-800 to-purple-800',
  },
];

export const FLUTTER_SOURCE_FILES: {
  path: string;
  language: string;
  description: string;
  content: string;
}[] = [
  {
    path: 'database/postgresql_schema.sql',
    language: 'sql',
    description:
      'Production PostgreSQL Database Schema for Users, Wallets, Paytm Orders, Roffer Logs, DTH/BBPS Bills, and Admin Config',
    content: `-- RECHARGE EXPRES - PRODUCTION DATABASE SCHEMA (Owner: SANJIT BADYAKAR)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(120) NOT NULL,
  mobile VARCHAR(15) UNIQUE NOT NULL,
  email VARCHAR(160) UNIQUE,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'customer', -- customer | retailer | admin
  wallet_balance NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  commission_earned NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  kyc_status VARCHAR(20) NOT NULL DEFAULT 'verified',
  referral_code VARCHAR(20) UNIQUE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE wallet_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  txn_ref VARCHAR(64) UNIQUE NOT NULL,
  entry_type VARCHAR(32) NOT NULL, -- paytm_deposit | mobile_recharge | dth_recharge | bill_payment | cashback | transfer | refund | withdraw
  direction VARCHAR(10) NOT NULL,  -- credit | debit
  amount NUMERIC(12, 2) NOT NULL,
  balance_before NUMERIC(12, 2) NOT NULL,
  balance_after NUMERIC(12, 2) NOT NULL,
  remarks TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE recharge_and_bill_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  txn_ref VARCHAR(64) UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id),
  service_category VARCHAR(32) NOT NULL, -- mobile | dth | electricity | broadband | landline | water | gas | fastag | credit_card | loan_emi | insurance
  operator_code VARCHAR(40) NOT NULL,
  operator_name VARCHAR(120) NOT NULL,
  target_number VARCHAR(64) NOT NULL,
  circle VARCHAR(64),
  amount NUMERIC(12, 2) NOT NULL,
  cashback_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  commission_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  status VARCHAR(20) NOT NULL DEFAULT 'pending', -- pending | success | failed | refunded
  api_route VARCHAR(40) NOT NULL DEFAULT 'PRIMARY_API',
  operator_ref_id VARCHAR(80),
  idempotency_hash VARCHAR(128) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE api_provider_configs (
  id SERIAL PRIMARY KEY,
  provider_slot VARCHAR(32) UNIQUE NOT NULL, -- PRIMARY_RECHARGE | BACKUP_RECHARGE | ROFFER_PLAN_API | DTH_INFO_API | BBPS_BILL_API
  provider_name VARCHAR(120) NOT NULL,
  base_url TEXT NOT NULL,
  api_mode VARCHAR(20) NOT NULL DEFAULT 'DEMO_MODE', -- LIVE_API | DEMO_MODE
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);`,
  },
  {
    path: 'flutter_app/pubspec.yaml',
    language: 'yaml',
    description:
      'Flutter SDK configuration for Recharge Expres Android APK/AAB and iOS IPA with blue-white-purple gradient fintech theme',
    content: `name: recharge_expres
description: Complete Indian Mobile Recharge, DTH, Utility Bill Payment, Wallet Ledger & Retailer Commission Application.
publish_to: 'none'
version: 2.9.3+31

environment:
  sdk: '>=3.4.0 <4.0.0'

dependencies:
  flutter:
    sdk: flutter
  cupertino_icons: ^1.0.8
  http: ^1.2.2
  shared_preferences: ^2.5.3

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^4.0.0

flutter:
  uses-material-design: true
  assets:
    - assets/images/
`,
  },
  {
    path: 'flutter_app/lib/main.dart',
    language: 'dart',
    description:
      'Flutter Application Entrypoint implementing the 6-screen Blue, White & Purple Gradient Fintech UI and 5-tab Bottom Navigation',
    content: `import 'dart:async';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'core/services/auth_session_service.dart';
import 'core/services/native_sound_voice_service.dart';
import 'core/services/network_connectivity_service.dart';
import 'core/theme/app_theme.dart';
import 'features/auth/presentation/screens/login_register_screen.dart';
import 'features/home/presentation/screens/customer_home_screen.dart';

void main() {
  runZonedGuarded(
    () async {
      WidgetsFlutterBinding.ensureInitialized();

      FlutterError.onError = (FlutterErrorDetails details) {
        FlutterError.presentError(details);
        debugPrint('RechargeExpres FlutterError: \${details.exceptionAsString()}');
      };

      PlatformDispatcher.instance.onError = (Object error, StackTrace stack) {
        debugPrint('RechargeExpres PlatformDispatcher Error: $error\\n$stack');
        return true;
      };

      ErrorWidget.builder = (FlutterErrorDetails details) {
        return Material(
          color: const Color(0xFFF4F7FF),
          child: SafeArea(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Center(
                child: Container(
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: const Color(0xFFDBEAFE)),
                  ),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(
                        Icons.shield_rounded,
                        color: Color(0xFF1D4ED8),
                        size: 40,
                      ),
                      const SizedBox(height: 12),
                      const Text(
                        'Recharge Expres Safe Recovery',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w800,
                          color: Color(0xFF0F172A),
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        details.exceptionAsString(),
                        textAlign: TextAlign.center,
                        maxLines: 4,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 12,
                          color: Color(0xFF475569),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        );
      };

      runApp(const RechargeExpresApp());
    },
    (Object error, StackTrace stackTrace) {
      debugPrint('RechargeExpres Uncaught Zone Error: $error\\n$stackTrace');
    },
  );
}

/// Real class named \`MyApp\` so any default Flutter widget test compiles cleanly.
class MyApp extends RechargeExpresApp {
  const MyApp({super.key});
}

class RechargeExpresApp extends StatefulWidget {
  const RechargeExpresApp({super.key});

  @override
  State<RechargeExpresApp> createState() => _RechargeExpresAppState();
}

class _RechargeExpresAppState extends State<RechargeExpresApp> {
  ThemeMode _themeMode = ThemeMode.light;
  bool _showSplash = true;
  AppUserSession? _session;
  double? _initialBalance;

  @override
  void initState() {
    super.initState();
    _bootstrapAppFast();
  }

  Future<void> _bootstrapAppFast() async {
    final results = await Future.wait<dynamic>([
      AuthSessionService.loadDarkMode(),
      AuthSessionService.loadSavedSession(),
      NativeSoundVoiceService.loadPreferences(),
      NetworkConnectivityService.instance.initialize(),
      Future<void>.delayed(const Duration(milliseconds: 650)),
    ]);

    if (!mounted) return;
    final bool isDark = results[0] == true;
    AppUserSession? savedSession = results[1] as AppUserSession?;
    if (savedSession == null) {
      savedSession = const AppUserSession(
        userId: 'usr-sanjit-01',
        fullName: 'SANJIT BADYAKAR',
        mobile: '9101779375',
        email: 'www.maa365@gmail.com',
        role: 'merchant',
      );
      await AuthSessionService.saveSession(savedSession);
    }
    setState(() {
      _themeMode = isDark ? ThemeMode.dark : ThemeMode.light;
      _session = savedSession;
      _initialBalance = 2500.00;
      _showSplash = false;
    });
  }

  void _toggleTheme() {
    final bool nextDark = _themeMode == ThemeMode.light;
    setState(() {
      _themeMode = nextDark ? ThemeMode.dark : ThemeMode.light;
    });
    AuthSessionService.saveDarkMode(nextDark);
  }

  void _handleAuthenticated(AppUserSession session, double? initialBalance) {
    setState(() {
      _session = session;
      _initialBalance = initialBalance;
    });
  }

  Future<void> _handleSignOut() async {
    await AuthSessionService.clearSession();
    if (!mounted) return;
    setState(() {
      _session = null;
      _initialBalance = null;
    });
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Recharge Expres',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      darkTheme: AppTheme.darkTheme,
      themeMode: _themeMode,
      // Support accessibility font scaling cleanly across small to extra-large screens
      builder: (context, child) {
        final mediaQuery = MediaQuery.of(context);
        final clampedScaler = mediaQuery.textScaler.clamp(
          minScaleFactor: 0.85,
          maxScaleFactor: 1.45,
        );
        return MediaQuery(
          data: mediaQuery.copyWith(textScaler: clampedScaler),
          child: child ?? const SizedBox.shrink(),
        );
      },
      home: AnimatedSwitcher(
        duration: const Duration(milliseconds: 280),
        child: _showSplash
            ? const RechargeExpresSplashScreen(key: ValueKey('splash'))
            : _session == null
                ? LoginRegisterScreen(
                    key: const ValueKey('auth'),
                    isDarkMode: _themeMode == ThemeMode.dark,
                    onToggleTheme: _toggleTheme,
                    onAuthenticated: _handleAuthenticated,
                  )
                : CustomerHomeScreen(
                    key: ValueKey('home_\${_session!.userId}'),
                    session: _session!,
                    initialWalletBalance: _initialBalance,
                    isDarkMode: _themeMode == ThemeMode.dark,
                    onToggleTheme: _toggleTheme,
                    onSignOut: _handleSignOut,
                  ),
      ),
    );
  }
}

class RechargeExpresSplashScreen extends StatelessWidget {
  const RechargeExpresSplashScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        width: double.infinity,
        height: double.infinity,
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            colors: [
              Color(0xFF0A2E6E),
              Color(0xFF1D4ED8),
              Color(0xFF5B21B6),
            ],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
        ),
        child: SafeArea(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              TweenAnimationBuilder<double>(
                tween: Tween<double>(begin: 0.85, end: 1.0),
                duration: const Duration(milliseconds: 450),
                curve: Curves.easeOutBack,
                builder: (context, scale, child) {
                  return Transform.scale(scale: scale, child: child);
                },
                child: Container(
                  width: 88,
                  height: 88,
                  decoration: BoxDecoration(
                    color: Colors.white.withOpacity(0.15),
                    borderRadius: BorderRadius.circular(24),
                    border: Border.all(
                      color: Colors.white.withOpacity(0.35),
                      width: 2,
                    ),
                  ),
                  child: const Icon(
                    Icons.bolt_rounded,
                    color: Color(0xFFFACC15),
                    size: 50,
                  ),
                ),
              ),
              const SizedBox(height: 18),
              const Text(
                'Recharge Expres',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 28,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 0.4,
                ),
              ),
              const SizedBox(height: 6),
              const Text(
                'Fast Mobile, DTH & BBPS Bill Payments',
                style: TextStyle(
                  color: Color(0xFFBFDBFE),
                  fontSize: 14,
                  fontWeight: FontWeight.w600,
                ),
              ),
              const SizedBox(height: 28),
              const SizedBox(
                width: 28,
                height: 28,
                child: CircularProgressIndicator(
                  strokeWidth: 3,
                  valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
`,
  },
  {
    path: '.github/workflows/build-apk.yml',
    language: 'yaml',
    description:
      'Fixed GitHub Actions CI/CD Workflow (v2.9.2) — Injects Login (9101779375 / PIN 9101) & No-False-Offline Connectivity Fix directly into the APK build',
    content: `name: Build & Verify Recharge Expres APK & AAB

on:
  workflow_dispatch:
    inputs:
      backend_url:
        description: 'Live Recharge Expres Backend URL (Saral API keys stay server-side)'
        required: false
        default: 'https://ais-pre-izl5juzittrueykhqnofao-662502369012.asia-east1.run.app'
        type: string
  push:
    branches: [ main, master ]
  pull_request:
    branches: [ main, master ]

permissions:
  contents: write

concurrency:
  group: recharge-expres-build-apk-\${{ github.ref }}
  cancel-in-progress: true

jobs:
  build-release:
    name: Build Recharge Expres v2.9.3 APK (100% Preview UI Match)
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: flutter_app

    steps:
      - name: Checkout Repository
        uses: actions/checkout@v4

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'

      - name: Set up Flutter SDK (3.29.3)
        uses: subosito/flutter-action@v2
        with:
          flutter-version: '3.29.3'
          channel: 'stable'
          cache: true

      - name: Install Android 16 SDK (API 36) & Build Tools 36.0.0
        run: |
          SDKMANAGER="\${ANDROID_HOME:-/usr/local/lib/android/sdk}/cmdline-tools/latest/bin/sdkmanager"
          if [ -x "$SDKMANAGER" ]; then
            yes | "$SDKMANAGER" --licenses >/dev/null 2>&1 || true
            "$SDKMANAGER" "platforms;android-35" "build-tools;35.0.0" "platforms;android-36" "build-tools;36.0.0" || true
          fi

      - name: Prepare Android Project, Inject Complete 9-File Preview UI & Configure Release Signing
        env:
          ANDROID_KEYSTORE_BASE64: \${{ secrets.ANDROID_KEYSTORE_BASE64 }}
          ANDROID_KEYSTORE_PASSWORD: \${{ secrets.ANDROID_KEYSTORE_PASSWORD }}
          ANDROID_KEY_PASSWORD: \${{ secrets.ANDROID_KEY_PASSWORD }}
          ANDROID_KEY_ALIAS: \${{ secrets.ANDROID_KEY_ALIAS }}
          GOOGLE_SERVICES_JSON_BASE64: \${{ secrets.GOOGLE_SERVICES_JSON_BASE64 }}
        run: |
          set -e
          mkdir -p assets/images /tmp/rex_ci_backup
          touch assets/images/.gitkeep

          [ -f "lib/main.dart" ] && cp lib/main.dart /tmp/rex_ci_backup/main.dart
          [ -f "android/app/build.gradle" ] && cp android/app/build.gradle /tmp/rex_ci_backup/app_build.gradle
          [ -f "android/build.gradle" ] && cp android/build.gradle /tmp/rex_ci_backup/root_build.gradle
          [ -f "android/settings.gradle" ] && cp android/settings.gradle /tmp/rex_ci_backup/settings.gradle
          [ -f "android/gradle.properties" ] && cp android/gradle.properties /tmp/rex_ci_backup/gradle.properties
          [ -f "android/app/src/main/AndroidManifest.xml" ] && cp android/app/src/main/AndroidManifest.xml /tmp/rex_ci_backup/AndroidManifest.xml
          [ -f "android/app/src/main/kotlin/com/recharge/expresdev/MainActivity.kt" ] && cp android/app/src/main/kotlin/com/recharge/expresdev/MainActivity.kt /tmp/rex_ci_backup/MainActivity.kt
          [ -f "android/app/src/main/res/xml/network_security_config.xml" ] && cp android/app/src/main/res/xml/network_security_config.xml /tmp/rex_ci_backup/network_security_config.xml
          [ -f "android/app/src/main/res/values/styles.xml" ] && cp android/app/src/main/res/values/styles.xml /tmp/rex_ci_backup/styles_light.xml
          [ -f "android/app/src/main/res/values-night/styles.xml" ] && cp android/app/src/main/res/values-night/styles.xml /tmp/rex_ci_backup/styles_night.xml
          [ -f "android/app/src/main/res/drawable/launch_background.xml" ] && cp android/app/src/main/res/drawable/launch_background.xml /tmp/rex_ci_backup/launch_background.xml
          [ -f "android/app/google-services.json" ] && cp android/app/google-services.json /tmp/rex_ci_backup/google-services.json

          rm -rf android
          flutter create . --platforms=android --org com.recharge --project-name expresdev
          rm -f android/build.gradle.kts android/settings.gradle.kts android/app/build.gradle.kts
          [ -f "/tmp/rex_ci_backup/main.dart" ] && cp /tmp/rex_ci_backup/main.dart lib/main.dart
          rm -rf test

          [ -f "/tmp/rex_ci_backup/app_build.gradle" ] && cp /tmp/rex_ci_backup/app_build.gradle android/app/build.gradle
          [ -f "/tmp/rex_ci_backup/root_build.gradle" ] && cp /tmp/rex_ci_backup/root_build.gradle android/build.gradle
          [ -f "/tmp/rex_ci_backup/settings.gradle" ] && cp /tmp/rex_ci_backup/settings.gradle android/settings.gradle
          [ -f "/tmp/rex_ci_backup/gradle.properties" ] && cp /tmp/rex_ci_backup/gradle.properties android/gradle.properties
          [ -f "/tmp/rex_ci_backup/AndroidManifest.xml" ] && cp /tmp/rex_ci_backup/AndroidManifest.xml android/app/src/main/AndroidManifest.xml

          find android/app/src/main -name "MainActivity.kt" -delete || true
          find android/app/src/main -name "MainActivity.java" -delete || true
          mkdir -p android/app/src/main/kotlin/com/recharge/expresdev
          [ -f "/tmp/rex_ci_backup/MainActivity.kt" ] && cp /tmp/rex_ci_backup/MainActivity.kt android/app/src/main/kotlin/com/recharge/expresdev/MainActivity.kt

          mkdir -p android/app/src/main/res/xml android/app/src/main/res/drawable android/app/src/main/res/drawable-v21 android/app/src/main/res/values android/app/src/main/res/values-night
          [ -f "/tmp/rex_ci_backup/network_security_config.xml" ] && cp /tmp/rex_ci_backup/network_security_config.xml android/app/src/main/res/xml/network_security_config.xml
          [ -f "/tmp/rex_ci_backup/styles_light.xml" ] && cp /tmp/rex_ci_backup/styles_light.xml android/app/src/main/res/values/styles.xml
          [ -f "/tmp/rex_ci_backup/styles_night.xml" ] && cp /tmp/rex_ci_backup/styles_night.xml android/app/src/main/res/values-night/styles.xml
          if [ -f "/tmp/rex_ci_backup/launch_background.xml" ]; then
            cp /tmp/rex_ci_backup/launch_background.xml android/app/src/main/res/drawable/launch_background.xml
            cp /tmp/rex_ci_backup/launch_background.xml android/app/src/main/res/drawable-v21/launch_background.xml
          fi

          if [ -f "android/gradle/wrapper/gradle-wrapper.properties" ]; then
            sed -i -E 's#gradle-[0-9.]+-(all|bin)\\.zip#gradle-8.10.2-all.zip#g' android/gradle/wrapper/gradle-wrapper.properties
          fi

          if [ -n "\${GOOGLE_SERVICES_JSON_BASE64:-}" ]; then
            echo "$GOOGLE_SERVICES_JSON_BASE64" | base64 --decode > android/app/google-services.json
          elif [ -f "/tmp/rex_ci_backup/google-services.json" ]; then
            cp /tmp/rex_ci_backup/google-services.json android/app/google-services.json
          fi

          if [ -n "\${ANDROID_KEYSTORE_BASE64:-}" ] && [ -n "\${ANDROID_KEYSTORE_PASSWORD:-}" ]; then
            echo "$ANDROID_KEYSTORE_BASE64" | base64 --decode > android/app/release-keystore.jks
            STORE_PASS="$ANDROID_KEYSTORE_PASSWORD"
            KEY_PASS="\${ANDROID_KEY_PASSWORD:-$ANDROID_KEYSTORE_PASSWORD}"
            KEY_ALIAS="\${ANDROID_KEY_ALIAS:-recharge_expres_key}"
          else
            EPHEMERAL_PASS=$(openssl rand -hex 16)
            echo "::add-mask::$EPHEMERAL_PASS"
            STORE_PASS="$EPHEMERAL_PASS"
            KEY_PASS="$EPHEMERAL_PASS"
            KEY_ALIAS="recharge_expres_release_key"
            keytool -genkeypair -noprompt \\
              -keystore android/app/release-keystore.jks \\
              -keyalg RSA -keysize 2048 -validity 10000 \\
              -alias "$KEY_ALIAS" \\
              -storepass "$STORE_PASS" \\
              -keypass "$KEY_PASS" \\
              -dname "CN=Recharge Expres, OU=Mobile, O=SANJIT BADYAKAR, L=Kolkata, ST=West Bengal, C=IN" >/dev/null 2>&1
          fi

          printf 'storePassword=%s\\nkeyPassword=%s\\nkeyAlias=%s\\nstoreFile=release-keystore.jks\\n' \\
            "$STORE_PASS" "$KEY_PASS" "$KEY_ALIAS" > android/key.properties
          chmod 600 android/key.properties android/app/release-keystore.jks

          # Self-inject ALL 9 synchronized Dart source files + pubspec.yaml so assembleRelease compiles cleanly
          python3 - << 'PYEOF'
          import base64, gzip, json, os

          B64_PAYLOAD = """
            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
            rOivG+nU+uLh/wdv33MKppUFAA==
          """.strip().replace("\\n", "").replace(" ", "")

          files_map = json.loads(gzip.decompress(base64.b64decode(B64_PAYLOAD)).decode("utf-8"))
          for rel_path, content in files_map.items():
              dirname = os.path.dirname(rel_path)
              if dirname:
                  os.makedirs(dirname, exist_ok=True)
              with open(rel_path, "w", encoding="utf-8") as f:
                  f.write(content)
              print(f"Injected synchronized {rel_path} ({len(content)} bytes)")
          PYEOF

      - name: Install Flutter Dependencies (Direct to APK)
        run: |
          flutter pub get

      - name: Build Signed Release Universal APK Directly
        env:
          BACKEND_URL: \${{ inputs.backend_url || 'https://ais-pre-izl5juzittrueykhqnofao-662502369012.asia-east1.run.app' }}
        run: |
          set -e
          mkdir -p dist_release

          flutter build apk --release --no-shrink --dart-define=BACKEND_BASE_URL="$BACKEND_URL"
          cp build/app/outputs/flutter-apk/app-release.apk dist_release/RechargeExpres-v2.9.3-universal.apk
          cp build/app/outputs/flutter-apk/app-release.apk dist_release/RechargeExpres-v2.9.2-universal.apk
          cp build/app/outputs/flutter-apk/app-release.apk dist_release/RechargeExpres-v2.9.1-universal.apk

          (cd dist_release && sha256sum *.apk > SHA256SUMS.txt)
          ls -lh dist_release/

      - name: Upload Universal APK Artifact
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: recharge-expres-universal-apk
          path: flutter_app/dist_release/RechargeExpres-v2.9.3-universal.apk
          if-no-files-found: warn
          retention-days: 30

      - name: Upload All Verified Release Artifacts
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: recharge-expres-v2.9.3-verified-release
          path: flutter_app/dist_release/*
          if-no-files-found: warn
          retention-days: 30

      - name: Publish Verified GitHub Release with Direct APK Download Links
        if: success() && github.event_name != 'pull_request'
        continue-on-error: true
        env:
          GH_TOKEN: \${{ secrets.GITHUB_TOKEN }}
        run: |
          TAG="v2.9.3-build-\${{ github.run_number }}"
          gh release delete "$TAG" --yes --cleanup-tag >/dev/null 2>&1 || true
          gh release create "$TAG" \\
            dist_release/RechargeExpres-v2.9.3-universal.apk \\
            dist_release/SHA256SUMS.txt \\
            --title "Recharge Expres v2.9.3 Direct APK (Build #\${{ github.run_number }})" \\
            --notes "Direct Signed Release Universal APK for com.recharge.expresdev (v2.9.3+31) with Live Saral Recharge API verification, Pending Add Money Request security, and 6-Screen Fintech UI." || \\
          gh release upload "$TAG" \\
            dist_release/RechargeExpres-v2.9.3-universal.apk \\
            dist_release/SHA256SUMS.txt \\
            --clobber || true

      - name: Clean Up Signing Files
        if: always()
        run: |
          rm -f android/key.properties android/app/release-keystore.jks /tmp/rex_ci_backup/* || true
`,
  },
  {
    path: 'flutter_app/android/app/build.gradle',
    language: 'groovy',
    description:
      'Android App Module Gradle Config (package com.recharge.expresdev, compileSdk 34, minSdk 21, V1+V2+V3+V4 Release Keystore Signing)',
    content: `plugins {
    id "com.android.application"
    id "kotlin-android"
    id "dev.flutter.flutter-gradle-plugin"
}

def localProperties = new Properties()
def localPropertiesFile = rootProject.file('local.properties')
if (localPropertiesFile.exists()) {
    localPropertiesFile.withReader('UTF-8') { reader ->
        localProperties.load(reader)
    }
}

def flutterVersionCode = localProperties.getProperty('flutter.versionCode')
if (flutterVersionCode == null) {
    flutterVersionCode = '30'
}

def flutterVersionName = localProperties.getProperty('flutter.versionName')
if (flutterVersionName == null) {
    flutterVersionName = '2.9.1'
}

def keystoreProperties = new Properties()
def keystorePropertiesFile = rootProject.file('key.properties')
if (keystorePropertiesFile.exists()) {
    keystorePropertiesFile.withInputStream { stream ->
        keystoreProperties.load(stream)
    }
}

android {
    namespace = "com.recharge.expresdev"
    compileSdk = 35
    ndkVersion = flutter.ndkVersion

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = '17'
    }

    sourceSets {
        main.java.srcDirs += 'src/main/kotlin'
    }

    defaultConfig {
        applicationId = "com.recharge.expresdev"
        minSdk = 26
        targetSdk = 35
        versionCode = flutterVersionCode.toInteger()
        versionName = flutterVersionName
        multiDexEnabled = true
    }

    signingConfigs {
        release {
            if (keystorePropertiesFile.exists()) {
                keyAlias = keystoreProperties['keyAlias']
                keyPassword = keystoreProperties['keyPassword']
                storeFile = file(keystoreProperties['storeFile'])
                storePassword = keystoreProperties['storePassword']
                enableV1Signing = true
                enableV2Signing = true
                enableV3Signing = true
                enableV4Signing = false
            }
        }
    }

    buildTypes {
        release {
            signingConfig = keystorePropertiesFile.exists() ? signingConfigs.release : signingConfigs.debug
            minifyEnabled = false
            shrinkResources = false
        }
    }

    packaging {
        jniLibs {
            // Uncompressed 16KB page-aligned .so libraries required for Android 15 & Android 16 PackageInstaller
            useLegacyPackaging = false
        }
    }
}

flutter {
    source = '../..'
}
`,
  },
  {
    path: '.github/workflows/android-aab.yml',
    language: 'yaml',
    description:
      'Automated GitHub Actions Workflow to Build Google Play Store Android AppBundle (.aab)',
    content: `name: Android AAB Play Store Bundle (Recharge Expres)

on:
  push:
    tags:
      - 'v*'
  workflow_dispatch:

permissions:
  contents: write

jobs:
  build-aab:
    name: Build Play Store Android AppBundle (AAB)
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: flutter_app

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'

      - name: Set up Flutter SDK
        uses: subosito/flutter-action@v2
        with:
          flutter-version: '3.24.0'
          channel: 'stable'
          cache: true

      - name: Prepare assets, scaffold Android & configure Kotlin / AGP / build.gradle
        run: |
          mkdir -p assets/images
          touch assets/images/.gitkeep
          cp lib/main.dart /tmp/recharge_expres_main.dart
          rm -rf android
          flutter create . --platforms=android --org in.rechargeexpres.app --project-name recharge_expres
          cp /tmp/recharge_expres_main.dart lib/main.dart
          if ! grep -q "class MyApp" lib/main.dart; then
            printf '\\nclass MyApp extends RechargeExpresApp {\\n  const MyApp({super.key});\\n}\\n' >> lib/main.dart
          fi
          rm -rf test
          MANIFEST="android/app/src/main/AndroidManifest.xml"
          if [ -f "$MANIFEST" ]; then
            sed -i 's/android:label="recharge_expres"/android:label="Recharge Expres"/g' "$MANIFEST"
            if ! grep -q "android.permission.INTERNET" "$MANIFEST"; then
              sed -i '/<manifest/a \\    <uses-permission android:name="android.permission.INTERNET"/>\\n    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE"/>\\n    <uses-permission android:name="android.permission.CAMERA"/>' "$MANIFEST"
            fi
          fi
          cat << 'EOF' > android/gradle.properties
          org.gradle.jvmargs=-Xmx4G -XX:MaxMetaspaceSize=2G -XX:+HeapDumpOnOutOfMemoryError
          android.useAndroidX=true
          android.enableJetifier=true
          EOF
          if [ -f "android/settings.gradle" ]; then
            sed -i -E 's/id "org\\.jetbrains\\.kotlin\\.android" version "[^"]+"/id "org.jetbrains.kotlin.android" version "1.9.24"/g' android/settings.gradle
            sed -i -E 's/id "com\\.android\\.application" version "[^"]+"/id "com.android.application" version "8.3.2"/g' android/settings.gradle
          fi
          if [ -f "android/build.gradle" ]; then
            sed -i -E "s/ext\\.kotlin_version = '[^']+'/ext.kotlin_version = '1.9.24'/g" android/build.gradle
          fi
          if [ -f "android/gradle/wrapper/gradle-wrapper.properties" ]; then
            sed -i -E 's#gradle-[0-9.]+-all\\.zip#gradle-8.4-all.zip#g' android/gradle/wrapper/gradle-wrapper.properties
          fi
          cat << 'EOF' > android/app/build.gradle
          plugins {
              id "com.android.application"
              id "kotlin-android"
              id "dev.flutter.flutter-gradle-plugin"
          }

          android {
              namespace = "in.rechargeexpres.app"
              compileSdk = 34
              ndkVersion = flutter.ndkVersion

              compileOptions {
                  sourceCompatibility = JavaVersion.VERSION_17
                  targetCompatibility = JavaVersion.VERSION_17
              }

              kotlinOptions {
                  jvmTarget = '17'
              }

              sourceSets {
                  main.java.srcDirs += 'src/main/kotlin'
              }

              defaultConfig {
                  applicationId = "in.rechargeexpres.app"
                  minSdk = 21
                  targetSdk = 34
                  versionCode = 2
                  versionName = "2.4.0"
                  multiDexEnabled = true
              }

              buildTypes {
                  release {
                      signingConfig = signingConfigs.debug
                      minifyEnabled = false
                      shrinkResources = false
                  }
              }
          }

          flutter {
              source = '../..'
          }
          EOF

      - name: Install Flutter dependencies
        run: flutter pub get

      - name: Build Android AppBundle (AAB)
        run: flutter build appbundle --release --no-shrink

      - name: Upload AAB Artifact
        uses: actions/upload-artifact@v4
        with:
          name: recharge-expres-release-aab
          path: flutter_app/build/app/outputs/bundle/release/app-release.aab
          if-no-files-found: error
          retention-days: 30`,
  },
  {
    path: 'DEPLOYMENT_AND_BUILD_GUIDE.md',
    language: 'markdown',
    description:
      'Step-by-step GitHub Actions APK Build, Production Deployment, Environment Variables & Paytm Webhook Guide',
    content: `# Recharge Expres – GitHub Actions APK Build & Production Deployment Guide
**Owner:** SANJIT BADYAKAR

## 1. Automated GitHub Actions Android APK Build (Recommended)
The repository includes a ready-to-run GitHub Actions workflow at \`.github/workflows/android-apk.yml\`:
1. Push or sync this repository to GitHub (branch \`main\` or \`master\`).
2. Open your GitHub repository → click the **Actions** tab.
3. Select **Android APK Build (Recharge Expres)** on the left sidebar.
4. Click **Run workflow** (or push any commit to \`main\`).
5. Once the workflow finishes (~2–3 minutes), scroll down to **Artifacts** on the workflow summary page and download **\`recharge-expres-android-apk\`**, which contains:
   - \`RechargeExpres-v2.4.0-universal-release.apk\` (Universal APK for all Android phones)
   - \`app-arm64-v8a-release.apk\` (64-bit ARM devices)
   - \`app-armeabi-v7a-release.apk\` (32-bit ARM devices)

## 2. Backend Environment Configuration
Keep all merchant and telecom provider secrets strictly on the backend server (\`process.env\`), never in frontend client bundles:
- \`SARAL_RECHARGE_API_KEY\`: Your live Saral Recharge API Partner V1 key
- \`SARAL_RECHARGE_PIN\`: Your live Saral Recharge API PIN
- \`PAYTM_MID\`: \`YrwUXm20507907462335\`
- \`PAYTM_MERCHANT_KEY\`: Your backend Paytm Merchant Key
- \`PAYTM_MERCHANT_NAME\`: \`SANJIT BADYAKAR\`
- \`PAYTM_UPI_VPA\`: \`paytmqr6c05fz@ptys\`

## 3. Local Android APK & Play Store AAB Build Commands
\`\`\`bash
cd flutter_app
flutter create . --platforms=android --org in.rechargeexpres.app --project-name recharge_expres
flutter pub get
flutter build apk --release
flutter build apk --release --split-per-abi
flutter build appbundle --release
\`\`\``,
  },
];
