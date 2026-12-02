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

      - name: Install Dependencies & Run Static Analysis
        run: |
          flutter clean
          flutter pub get
          flutter analyze lib --no-fatal-infos --no-fatal-warnings

      - name: Build Signed Universal APK, ARM64 APK, ARMv7 APK & Play Store AAB
        env:
          BACKEND_URL: \${{ inputs.backend_url || 'https://ais-pre-izl5juzittrueykhqnofao-662502369012.asia-east1.run.app' }}
        run: |
          set -e
          mkdir -p dist_release

          flutter build apk --release --no-shrink --dart-define=BACKEND_BASE_URL="$BACKEND_URL"
          cp build/app/outputs/flutter-apk/app-release.apk dist_release/RechargeExpres-v2.9.3-universal.apk
          cp build/app/outputs/flutter-apk/app-release.apk dist_release/RechargeExpres-v2.9.2-universal.apk
          cp build/app/outputs/flutter-apk/app-release.apk dist_release/RechargeExpres-v2.9.1-universal.apk

          flutter build apk --release --split-per-abi --target-platform=android-arm,android-arm64 --no-shrink --dart-define=BACKEND_BASE_URL="$BACKEND_URL"
          cp build/app/outputs/flutter-apk/app-arm64-v8a-release.apk dist_release/RechargeExpres-v2.9.3-arm64-v8a.apk
          cp build/app/outputs/flutter-apk/app-armeabi-v7a-release.apk dist_release/RechargeExpres-v2.9.3-armeabi-v7a.apk

          flutter build appbundle --release --no-shrink --dart-define=BACKEND_BASE_URL="$BACKEND_URL"
          cp build/app/outputs/bundle/release/app-release.aab dist_release/RechargeExpres-v2.9.3-playstore.aab

          (cd dist_release && sha256sum *.apk *.aab > SHA256SUMS.txt)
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
          if gh release view "$TAG" >/dev/null 2>&1; then
            gh release upload "$TAG" \\
              dist_release/RechargeExpres-v2.9.3-universal.apk \\
              dist_release/RechargeExpres-v2.9.3-arm64-v8a.apk \\
              dist_release/RechargeExpres-v2.9.3-armeabi-v7a.apk \\
              dist_release/RechargeExpres-v2.9.3-playstore.aab \\
              dist_release/SHA256SUMS.txt \\
              --clobber
          else
            gh release create "$TAG" \\
              dist_release/RechargeExpres-v2.9.3-universal.apk \\
              dist_release/RechargeExpres-v2.9.3-arm64-v8a.apk \\
              dist_release/RechargeExpres-v2.9.3-armeabi-v7a.apk \\
              dist_release/RechargeExpres-v2.9.3-playstore.aab \\
              dist_release/SHA256SUMS.txt \\
              --title "Recharge Expres v2.9.3 (100% Preview UI Match Build #\${{ github.run_number }})" \\
              --notes "Signed Release APKs (Universal, ARM64, ARMv7) and Play Store AAB for com.recharge.expresdev featuring the exact 6-Screen AI Studio Preview UI (1. Home, 2. Mobile, 3. Roffer Plans, 4. DTH, 5. Bill Payment, 6. My Wallet)."
          fi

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
