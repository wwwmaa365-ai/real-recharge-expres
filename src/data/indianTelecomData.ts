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
            3cTIlIrgVeAeylsFQLEOQO6DP9/hXwQqLAG7xv7sPfDtpYsnEerkE6k5VKmdXEpJTumZLE+mloVHVtfK5ED3h5ZuaNY5mjx7jvBN
            VA77m9Gtz7VFtWovMmU8KXCGQ2j+OmDXNIscCH7Do9j96oYO9veBvagb+veiGxJo6JWmX0PyK70Q9VD5u2FXVBVwipMQKeDhTTQs
            pyt59vxw0Oq2ulJ7PrzfrVGRYwtk3G93e7shcz+2nKGu/Yw5obFSoZc8Yn2eEjeCYOerYs2EZG8+hEfIXpoMgH6WYHhT0YoyNgJe
            y9+LOxBoRCKtSMFl1xW7cZVIU+UnV2YYI+BCOVbC6Ippl0JLmJ9SNXb4+OtBbqcyYbYHB92Dg5psB3ugKqu6ZN2VJueodJIWMwc7
            B72DQU2OmLKsZQvyFDIuOGusEaTKhnwXuWYuZ5VJmdmj+G65EQ8CHYHK8Bq0wB5oSl1dK2nLysZslcOuKhEfzsBstTdkrwjQLvKX
            aKH9J1mBsmyBF9tAoRq3IX+tJL6myAKJLRNJUt9Ac1jU3ZnteMhaV3mrPPZR8ag6x9pqKF9YhCxYdWJkW8q245hZHdnrlVaIvahb
            2lx+ZpB327CgKysk8T1uoTM1Ueke9Ggn9K86NE1j4RqudD+5eKeVTfdyzPhSzmeQlaigelLmOqfJE0T3sPr1XNj6U28xpY1SOXXg
            QjP0yuMu1131dRaBd7e32zv9WgkLflthwZc7WRePwtdewL3GNX4fanXPRiDTapZ7n/2NMQXVbP9U5cq1zEoN1Ov1nxSL7DYb/Bc6
            y66rLqd4SjlgQsV3ZhsTVAJ1IdwhtE5jZPtWcCzi3F68er+oiNeBP6R74BKNn48+GS+vvNUC4nE9Pzl9fyre5bY1DvqqXio7ZhBy
            nfkE/gMUd6oUCcMplNl8wmn3i2eNzz+UM/fj09HgsPduvbMvJx2z14j/oE+5Si5KKjClUJgk/NncBDRkAEi8h06v7bDbDx17odt3
            NO6OkBUYL/IDyY3+kTsptwh4uAcSwSU+rMP1NwGTPYdtttJgvTTAAW8HikSID4IY7BAiEKo09L+8MsO8jTyYSFR53WXFcTzyO3k0
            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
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
