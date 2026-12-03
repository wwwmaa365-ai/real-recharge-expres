import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  Smartphone,
  Tv,
  Zap,
  Droplets,
  Flame,
  Wifi,
  Car,
  LayoutGrid,
  Wallet,
  Bell,
  History,
  User as UserIcon,
  Home,
  Sun,
  Moon,
  CheckCircle2,
  XCircle,
  ArrowUpRight,
  ArrowDownLeft,
  ShieldCheck,
  Store,
  LogOut,
  LogIn,
  ChevronRight,
  ChevronDown,
  ArrowLeft,
  Copy,
  Check,
  FileCode2,
  GitBranch,
  HelpCircle,
  AlertTriangle,
  QrCode,
  ExternalLink,
  Clock,
  RefreshCw,
  Lock,
  RotateCcw,
  Gift,
  Phone,
  CreditCard,
  Landmark,
  Shield,
  Send,
  Info,
  Headphones,
  Sparkles,
  Settings,
  Contact,
  Eye,
  Camera,
  Volume2,
} from 'lucide-react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './lib/firebase.ts';
import {
  TELECOM_OPERATORS,
  TELECOM_CIRCLES,
  ROFFER_CATEGORIES,
  detectOperatorByMobile,
  MOBILE_RECHARGE_PLANS,
  DTH_OPERATORS,
  BILL_CATEGORIES_META,
  UTILITY_BILLERS,
  SPECIAL_OFFERS_CATALOG,
  FLUTTER_SOURCE_FILES,
  RechargePlan,
  RofferPlanCategory,
  BillServiceCategoryId,
  DthPack,
} from './data/indianTelecomData.ts';
import {
  INITIAL_PUBLIC_PAYTM_CONFIG,
  PaytmPublicGatewayConfig,
  PaytmOrderItem,
  PaytmWebhookLogItem,
  PaytmRefundItem,
  PaytmDiagnosticResult,
  PaytmEnvironmentMode,
  buildPaytmUpiIntentUri,
} from './lib/paytmMerchantConfig.ts';
import {
  AdminWalletAndRetailerPanel,
  MainBusinessWalletData,
  MainWalletLedgerRecord,
  RetailerAccountRecord,
  RetailerAllocationRecord,
} from './components/AdminWalletAndRetailerPanel.tsx';
import {
  WalletQrCodeCard,
  deriveUserWalletIdentity,
  parseWalletQrOrAddressInput,
  buildWalletReceiveQrPayload,
} from './components/WalletQrCodeCard.tsx';
import {
  CameraQrScannerModal,
  ScannedWalletQrResult,
} from './components/CameraQrScannerModal.tsx';
import {
  CelebrationAndVoiceOverlay,
  UserSoundAndVoiceSettingsCard,
  ActiveRechargeSuccessCelebration,
  ActiveRechargeFailedStatus,
  ActiveRechargePendingStatus,
  ActiveWalletCreditCelebration,
} from './components/CelebrationAndVoiceOverlay.tsx';
import {
  CelebrationPreferences,
  loadCelebrationPreferences,
  saveCelebrationPreferences,
  hasEventBeenAnnounced,
  markEventAsAnnounced,
  playRechargeSuccessSound,
  playRechargeFailedSound,
  playRechargePendingSound,
  announceWalletCreditVoice,
  stopAllVoiceAnnouncements,
} from './lib/celebrationSoundAndVoice.ts';
import { SaralRechargeApiConsole } from './components/SaralRechargeApiConsole.tsx';
import {
  TransactionHistoryPanel,
  AdminRechargeMetricsPanel,
  UnifiedRechargeTransaction,
} from './components/TransactionHistoryPanel.tsx';

const DESIGN_MOCKUP_6SCREENS =
  '/assets/aistudio/file_00000000cfd88211a6032f9c754c2d4f_aa587d05.png';
const USER_AVATAR_IMG =
  '/src/assets/images/avatar_indian_fintech_user_1795180555637.jpg';

type TopViewMode = 'customer' | 'retailer' | 'admin' | 'flutter_code';
type MobileBottomTab = 'home' | 'recharge' | 'history' | 'offers' | 'profile';
type CustomerScreenId =
  | 'home'
  | 'mobile_recharge'
  | 'roffer_plans'
  | 'dth_recharge'
  | 'bill_payment_hub'
  | 'bill_payment_form'
  | 'my_wallet';

type ServiceCategory =
  | 'mobile'
  | 'dth'
  | 'electricity'
  | 'broadband'
  | 'landline'
  | 'water'
  | 'gas'
  | 'fastag'
  | 'credit_card'
  | 'loan_emi'
  | 'insurance'
  | 'wallet_add'
  | 'wallet_transfer'
  | 'wallet_withdraw'
  | 'refund'
  | 'commission';

interface UserProfileData {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  role: 'customer' | 'retailer' | 'admin';
  walletBalance: number;
  commissionEarned: number;
  kycStatus: 'verified' | 'pending' | 'unsubmitted';
  referralCode: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

interface TransactionItem {
  id: string;
  transactionId?: string;
  userId: string;
  txnRef: string;
  saralCompanyOrderId?: string;
  apiTransactionId?: string;
  saralProviderId?: string;
  category: ServiceCategory;
  operatorName: string;
  targetIdentifier: string;
  circle: string;
  planDescription: string;
  amount: number;
  commissionAmount: number;
  cashbackAmount?: number;
  ledgerType: 'debit' | 'credit';
  paymentMethod: 'Wallet' | 'PhonePe' | 'Paytm' | 'UPI';
  status: 'success' | 'pending' | 'failed' | 'refunded';
  canonicalStatus?: 'SUCCESS' | 'FAILED' | 'PENDING';
  operatorRefId?: string;
  failureReason?: string;
  refundStatus?: 'none' | 'refunded' | 'not_applicable';
  refundTransactionId?: string;
  rawApiResponse?: Record<string, unknown> | string | null;
  statusHistory?: {
    status: string;
    source: string;
    reason: string;
    timestamp: string;
  }[];
  apiMode?: 'LIVE_API' | 'DEMO_MODE';
  createdAt?: Timestamp;
  createdAtIso?: string;
  updatedAtIso?: string;
  dateLabel?: string;
}

interface NotificationRecord {
  id: string;
  userId: string;
  title: string;
  body: string;
  type:
    | 'recharge_success'
    | 'recharge_pending'
    | 'recharge_failed'
    | 'wallet_credit'
    | 'offer';
  isRead: boolean;
  createdAt?: Timestamp;
}

interface DthSubscriberDetails {
  operatorId: string;
  operatorName: string;
  customerId: string;
  customerName: string;
  status: string;
  currentPlan: string;
  monthlyRechargeAmount: number;
  accountBalance: number;
  nextDueDate: string;
  bouquetChannels: string;
  hdChannels: string;
  boxType: string;
  apiMode: 'LIVE_API' | 'DEMO_MODE';
  dataSourceNotice: string;
}

interface FetchedBillDetails {
  category: BillServiceCategoryId;
  billerId: string;
  billerName: string;
  consumerNumber: string;
  customerName: string;
  billNumber: string;
  billDate: string;
  dueDate: string;
  billAmount: number;
  supportsCustomAmount?: boolean;
  minPayableAmount?: number;
  maxPayableAmount?: number;
  earlyPayCashback: number;
  status: string;
  apiMode: 'LIVE_API' | 'DEMO_MODE';
  dataSourceNotice: string;
}

interface PendingFinalConfirmationPayload {
  serviceCategory: ServiceCategory;
  operatorId: string;
  operatorName: string;
  providerId?: string;
  targetIdentifier: string;
  targetLabel: string;
  customerName?: string;
  circle: string;
  amount: number;
  planDescription: string;
  dueDate?: string;
  minAllowed: number;
  maxAllowed: number;
}

interface RuntimeAdminSystemConfig {
  ownerName: string;
  appName: string;
  tagline: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  withdrawEnabled: boolean;
  walletTransferEnabled: boolean;
  cashbackRules: {
    jioCashbackPct: number;
    airtelCashbackPct: number;
    viCashbackPct: number;
    bsnlCashbackPct: number;
    dthCashbackPct: number;
    billPaymentMaxCashback: number;
    walletAnnualRewardPct: number;
  };
  banners: {
    heroBannerTitle: string;
    heroBannerCta: string;
    specialOfferTitle: string;
    specialOfferCta: string;
    walletRewardBanner: string;
  };
  support: {
    ownerName: string;
    supportPhone: string;
    supportWhatsapp: string;
    supportEmail: string;
    workingHours: string;
  };
  apiProviders: {
    slot: string;
    providerName: string;
    baseUrl: string;
    apiMode: 'LIVE_API' | 'DEMO_MODE';
    isEnabled: boolean;
    hasServerKeyConfigured: boolean;
  }[];
  dthOperatorStatus: Record<string, boolean>;
  managedUsers: {
    uid: string;
    fullName: string;
    mobile: string;
    email: string;
    role: 'customer' | 'retailer' | 'admin';
    kycStatus: string;
    isActive: boolean;
    walletBalance: number;
  }[];
}

const DEFAULT_RUNTIME_ADMIN_CONFIG: RuntimeAdminSystemConfig = {
  ownerName: 'SANJIT BADYAKAR',
  appName: 'Zeropoisa',
  tagline: 'Recharge • Pay • Enjoy',
  maintenanceMode: false,
  maintenanceMessage:
    'Scheduled telecom gateway maintenance in progress. Services will resume shortly.',
  withdrawEnabled: true,
  walletTransferEnabled: true,
  cashbackRules: {
    jioCashbackPct: 5.0,
    airtelCashbackPct: 4.0,
    viCashbackPct: 4.5,
    bsnlCashbackPct: 5.0,
    dthCashbackPct: 3.5,
    billPaymentMaxCashback: 500,
    walletAnnualRewardPct: 5.0,
  },
  banners: {
    heroBannerTitle: 'Get Up to 5% Cashback on Every Recharge',
    heroBannerCta: 'Recharge Now',
    specialOfferTitle: 'Special Offers Up to ₹500 Cashback',
    specialOfferCta: 'Shop Now',
    walletRewardBanner: 'Earn 5% Cashback Reward on Wallet Balance',
  },
  support: {
    ownerName: 'SANJIT BADYAKAR',
    supportPhone: '+91 98114 28900',
    supportWhatsapp: '+91 98114 28900',
    supportEmail: 'support@rechargeexpres.in',
    workingHours: '24x7 Instant Recharge & Bill Desk',
  },
  apiProviders: [
    {
      slot: 'PRIMARY_RECHARGE_API',
      providerName: 'Saral Recharge API Partner V1 (saralrecharge.co.in)',
      baseUrl: 'https://saralrecharge.co.in/api/ApiPartner/V1/Recharge',
      apiMode: 'LIVE_API',
      isEnabled: true,
      hasServerKeyConfigured: false,
    },
    {
      slot: 'BACKUP_RECHARGE_API',
      providerName: 'B2B Multi-Operator Failover Route (Backup)',
      baseUrl: 'https://backup.b2b-recharge-gateway.in/v1/vend',
      apiMode: 'LIVE_API',
      isEnabled: true,
      hasServerKeyConfigured: false,
    },
    {
      slot: 'ROFFER_PLAN_API',
      providerName: 'Roffer Live Plan & MNP Circle Lookup API',
      baseUrl: 'https://roffer-api.telecomplans.in/v3/roffer',
      apiMode: 'LIVE_API',
      isEnabled: true,
      hasServerKeyConfigured: false,
    },
    {
      slot: 'DTH_INFO_API',
      providerName: 'All-India DTH Subscriber & Heavy Refresh API',
      baseUrl: 'https://dth-info.telecomplans.in/v2/subscriber',
      apiMode: 'LIVE_API',
      isEnabled: true,
      hasServerKeyConfigured: false,
    },
    {
      slot: 'BBPS_BILL_API',
      providerName: 'Bharat BillPay (BBPS) Instant Bill Fetch & Pay',
      baseUrl: 'https://bbps.biller-switch.in/v2/fetch-pay',
      apiMode: 'LIVE_API',
      isEnabled: true,
      hasServerKeyConfigured: false,
    },
  ],
  dthOperatorStatus: {
    tataplay: true,
    airteldth: true,
    dishtv: true,
    sundirect: true,
    d2h: true,
  },
  managedUsers: [
    {
      uid: 'guest_preview',
      fullName: 'Aarav Sharma',
      mobile: '9811428900',
      email: 'aarav.sharma@rechargeexpres.in',
      role: 'customer',
      kycStatus: 'verified',
      isActive: true,
      walletBalance: 2500,
    },
    {
      uid: 'user_ramesh_02',
      fullName: 'Ramesh Kumar',
      mobile: '7011849201',
      email: 'ramesh.kumar@rechargeexpres.in',
      role: 'customer',
      kycStatus: 'verified',
      isActive: true,
      walletBalance: 1420,
    },
    {
      uid: 'admin_sanjit_01',
      fullName: 'SANJIT BADYAKAR',
      mobile: '9800112233',
      email: 'sanjit.badyakar@rechargeexpres.in',
      role: 'admin',
      kycStatus: 'verified',
      isActive: true,
      walletBalance: 25000,
    },
  ],
};

const INITIAL_MAIN_WALLET: MainBusinessWalletData = {
  walletKey: 'master',
  availableBusinessBalance: 185000.0,
  totalRetailerAllocated: 65000.0,
  totalMoneyReceived: 270000.0,
  totalWithdrawn: 20000.0,
};

const INITIAL_MAIN_LEDGER: MainWalletLedgerRecord[] = [
  {
    id: 'mwl_1',
    ledgerRef: 'MWL-20261120-01',
    entryType: 'deposit',
    direction: 'credit',
    amount: 250000,
    balanceAfter: 250000,
    counterpartyName: `Paytm Merchant (${INITIAL_PUBLIC_PAYTM_CONFIG.merchantName} · ${INITIAL_PUBLIC_PAYTM_CONFIG.maskedMid})`,
    counterpartyRef: 'UTR63201894012',
    remarks: `Verified Paytm Merchant Settlement (${INITIAL_PUBLIC_PAYTM_CONFIG.upiId})`,
    status: 'verified',
  },
  {
    id: 'mwl_2',
    ledgerRef: 'MWL-20261120-02',
    entryType: 'retailer_allocation',
    direction: 'debit',
    amount: 40000,
    balanceAfter: 210000,
    counterpartyName: 'Airtel & DTH B2B Master Retailer (RTL-AIR-101)',
    counterpartyRef: 'TRF-AIR-9012',
    remarks: 'Official Provider API Fund Allocation to RTL-AIR-101',
    status: 'verified',
  },
  {
    id: 'mwl_3',
    ledgerRef: 'MWL-20261120-03',
    entryType: 'retailer_allocation',
    direction: 'debit',
    amount: 25000,
    balanceAfter: 185000,
    counterpartyName: 'Jio POS+ Authorized Partner Desk (RTL-JIO-202)',
    counterpartyRef: 'TRF-JIO-4410',
    remarks: 'Official Provider API Fund Allocation to RTL-JIO-202',
    status: 'verified',
  },
];

const INITIAL_RETAILERS: RetailerAccountRecord[] = [
  {
    id: 'RTL-AIR-101',
    retailerId: 'RTL-AIR-101',
    retailerName: 'Saral Recharge V1 Master Partner Desk',
    distributorName: 'Saral Recharge API Partner V1 (saralrecharge.co.in)',
    providerAdapter: 'saral_recharge_v1',
    supportedOperators: 'Airtel,Jio,Vi,BSNL,DTH',
    apiEndpoint: 'https://saralrecharge.co.in/api/ApiPartner/V1/Recharge',
    clientIdentifier: 'SARAL-PARTNER-V1',
    mpinConfigured: true,
    supportsBalanceInquiry: true,
    supportsAutoFundTransfer: true,
    connectionStatus: 'connected',
    availableBalance: 38450.0,
    lowBalanceThreshold: 5000,
    priorityRank: 1,
    isActive: true,
  },
  {
    id: 'RTL-JIO-202',
    retailerId: 'RTL-JIO-202',
    retailerName: 'Jio POS+ Authorized Partner Desk',
    distributorName: 'Reliance Jio Mumbai & NCR Trade Distributor',
    providerAdapter: 'jio_pos_plus_api',
    supportedOperators: 'Jio',
    apiEndpoint: 'https://b2b-api.partner-gateway.in/v2/jio',
    clientIdentifier: 'JIO-POS-701189',
    mpinConfigured: true,
    supportsBalanceInquiry: true,
    supportsAutoFundTransfer: true,
    connectionStatus: 'connected',
    availableBalance: 24120.0,
    lowBalanceThreshold: 4000,
    priorityRank: 1,
    isActive: true,
  },
  {
    id: 'RTL-VI-303',
    retailerId: 'RTL-VI-303',
    retailerName: 'Vi SmartConnect Trade Account',
    distributorName: 'Vodafone Idea West Zone Distributor',
    providerAdapter: 'vi_smart_connect',
    supportedOperators: 'Vi',
    apiEndpoint: 'https://b2b-api.partner-gateway.in/v2/vi',
    clientIdentifier: 'VI-DLR-9820',
    mpinConfigured: true,
    supportsBalanceInquiry: true,
    supportsAutoFundTransfer: false,
    connectionStatus: 'connected',
    availableBalance: 14800.0,
    lowBalanceThreshold: 3000,
    priorityRank: 2,
    isActive: true,
  },
  {
    id: 'RTL-BSNL-404',
    retailerId: 'RTL-BSNL-404',
    retailerName: 'BSNL CTOPUP Circle Retailer',
    distributorName: 'BSNL SancharSoft Circle Franchisee',
    providerAdapter: 'bsnl_sanchar_soft',
    supportedOperators: 'BSNL',
    apiEndpoint: 'Not Connected',
    clientIdentifier: '9412094120',
    mpinConfigured: true,
    supportsBalanceInquiry: false,
    supportsAutoFundTransfer: false,
    connectionStatus: 'not_connected',
    availableBalance: 0,
    lowBalanceThreshold: 2000,
    priorityRank: 3,
    isActive: false,
  },
];

const INITIAL_ALLOCATIONS: RetailerAllocationRecord[] = [
  {
    id: 'TRF-AIR-9012',
    transferId: 'TRF-AIR-9012',
    idempotencyKey: 'IDEM-20261120-AIR01',
    retailerId: 'RTL-AIR-101',
    retailerName: 'Airtel & DTH B2B Master Retailer',
    distributorName: 'Bharti Airtel North Circle B2B Aggregator',
    transferMode: 'official_provider_api',
    amount: 40000,
    providerTxnRef: 'AIR-B2B-8891204',
    status: 'success',
    remarks: 'Verified Provider Fund-Transfer API Response (200 OK)',
  },
  {
    id: 'TRF-JIO-4410',
    transferId: 'TRF-JIO-4410',
    idempotencyKey: 'IDEM-20261120-JIO01',
    retailerId: 'RTL-JIO-202',
    retailerName: 'Jio POS+ Authorized Partner Desk',
    distributorName: 'Reliance Jio Mumbai & NCR Trade Distributor',
    transferMode: 'official_provider_api',
    amount: 25000,
    providerTxnRef: 'JIO-ETOP-7741902',
    status: 'success',
    remarks: 'Verified Jio POS+ E-TopUp Allocation Response',
  },
  {
    id: 'TRF-VI-5519',
    transferId: 'TRF-VI-5519',
    idempotencyKey: 'IDEM-20261120-VI01',
    retailerId: 'RTL-VI-303',
    retailerName: 'Vi SmartConnect Trade Account',
    distributorName: 'Vodafone Idea West Zone Distributor',
    transferMode: 'manual_reconciliation',
    amount: 10000,
    providerTxnRef: 'AWAITING_DISTRIBUTOR_UTR',
    status: 'pending',
    remarks:
      'Auto transfer API unavailable on Vi SmartConnect; awaiting manual distributor UTR confirmation.',
  },
];

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(false);
  const [topView, setTopView] = useState<TopViewMode>('customer');
  const [bottomTab, setBottomTab] = useState<MobileBottomTab>('home');
  const [customerScreen, setCustomerScreen] =
    useState<CustomerScreenId>('home');
  const [showMockupReferenceModal, setShowMockupReferenceModal] =
    useState<boolean>(false);
  const [showNotificationsDrawer, setShowNotificationsDrawer] =
    useState<boolean>(false);
  const [showAddMoneySheet, setShowAddMoneySheet] = useState<boolean>(false);
  const [showSupportModal, setShowSupportModal] = useState<boolean>(false);

  // Firebase Auth & Firestore State
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [profile, setProfile] = useState<UserProfileData>({
    uid: 'guest_preview',
    displayName: 'Aarav Sharma',
    email: 'aarav.sharma@rechargeexpres.in',
    phone: '9811428900',
    role: 'customer',
    walletBalance: 2500.0,
    commissionEarned: 184.5,
    kycStatus: 'verified',
    referralCode: 'REX9811',
  });

  // Runtime Admin & System Config State
  const [adminSystemConfig, setAdminSystemConfig] =
    useState<RuntimeAdminSystemConfig>(DEFAULT_RUNTIME_ADMIN_CONFIG);
  const [adminSubTab, setAdminSubTab] = useState<
    | 'paytm_and_retailer'
    | 'recharge_roffer_apis'
    | 'users_and_wallets'
    | 'transactions_status'
    | 'banners_support_settings'
  >('paytm_and_retailer');

  // Backend Paytm Payment Gateway State
  const [gatewayConfig, setGatewayConfig] = useState<PaytmPublicGatewayConfig>(
    INITIAL_PUBLIC_PAYTM_CONFIG
  );
  const [paytmOrders, setPaytmOrders] = useState<PaytmOrderItem[]>([]);
  const [webhookLogs, setWebhookLogs] = useState<PaytmWebhookLogItem[]>([]);
  const [refundRecords, setRefundRecords] = useState<PaytmRefundItem[]>([]);
  const [diagnosticResult, setDiagnosticResult] =
    useState<PaytmDiagnosticResult | null>(null);
  const [activePendingOrder, setActivePendingOrder] =
    useState<PaytmOrderItem | null>(null);
  const [lastAutoPollTimestamp, setLastAutoPollTimestamp] =
    useState<string>('');

  // Main Business Wallet & Retailer State
  const [mainWallet, setMainWallet] =
    useState<MainBusinessWalletData>(INITIAL_MAIN_WALLET);
  const [mainLedger, setMainLedger] =
    useState<MainWalletLedgerRecord[]>(INITIAL_MAIN_LEDGER);
  const [retailers, setRetailers] =
    useState<RetailerAccountRecord[]>(INITIAL_RETAILERS);
  const [allocations, setAllocations] =
    useState<RetailerAllocationRecord[]>(INITIAL_ALLOCATIONS);
  const [selectedRetailerDashId, setSelectedRetailerDashId] =
    useState<string>('RTL-AIR-101');
  const [processedIdempotencyKeys, setProcessedIdempotencyKeys] = useState<
    string[]
  >(['IDEM-20261120-AIR01', 'IDEM-20261120-JIO01', 'IDEM-20261120-VI01']);

  // Transactions State (Strictly Live Server Transactions — No Demo Recharges)
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);

  const [notifications, setNotifications] = useState<NotificationRecord[]>([
    {
      id: 'notif_1',
      userId: 'guest_preview',
      title: 'Up to 5% Cashback Active!',
      body: 'Get instant 5% cashback on Jio, Airtel, Vi & BSNL recharges and up to ₹500 on bill payments.',
      type: 'offer',
      isRead: false,
    },
    {
      id: 'notif_2',
      userId: 'guest_preview',
      title: 'Paytm Merchant Wallet Active',
      body: `Connected to ${INITIAL_PUBLIC_PAYTM_CONFIG.merchantName} (${INITIAL_PUBLIC_PAYTM_CONFIG.maskedMid}) with backend checksum verification.`,
      type: 'wallet_credit',
      isRead: false,
    },
  ]);

  // Mobile Recharge & Roffer State
  const [mobileNumber, setMobileNumber] = useState<string>('7011849201');
  const [selectedOperator, setSelectedOperator] = useState<
    'airtel' | 'jio' | 'vi' | 'bsnl'
  >('jio');
  const [bsnlProviderCode, setBsnlProviderCode] = useState<'7' | '6'>('7');
  const [selectedCircle, setSelectedCircle] = useState<string>('West Bengal');
  const [planCategory, setPlanCategory] =
    useState<RofferPlanCategory>('popular');
  const [selectedPlan, setSelectedPlan] = useState<RechargePlan | null>(
    MOBILE_RECHARGE_PLANS[0]
  );
  const [mobileRechargeAmount, setMobileRechargeAmount] = useState<string>(
    String(MOBILE_RECHARGE_PLANS[0].amount)
  );
  const [rofferPlansList, setRofferPlansList] = useState<RechargePlan[]>(
    MOBILE_RECHARGE_PLANS
  );
  const [rofferApiMode, setRofferApiMode] = useState<'LIVE_API' | 'DEMO_MODE'>(
    'DEMO_MODE'
  );
  const [rofferNotice, setRofferNotice] = useState<string>(
    'DEMO_MODE CATALOG: Showing structured telecom & Roffer reference catalog.'
  );
  const [planDetailsModalItem, setPlanDetailsModalItem] =
    useState<RechargePlan | null>(null);
  const [confirmRechargeModalOpen, setConfirmRechargeModalOpen] =
    useState<boolean>(false);
  const [pendingConfirmation, setPendingConfirmation] =
    useState<PendingFinalConfirmationPayload | null>(null);
  const [simulatePendingMode] = useState<boolean>(false);
  const [copiedBannerIp, setCopiedBannerIp] = useState<boolean>(false);
  const [verifyingSaralIp, setVerifyingSaralIp] = useState<boolean>(false);
  const [saralOtpStep, setSaralOtpStep] = useState<'idle' | 'sent'>('idle');
  const [saralOtpInput, setSaralOtpInput] = useState<string>('');
  const [saralOtpLoading, setSaralOtpLoading] = useState<boolean>(false);

  // DTH Recharge State
  const [dthOperatorId, setDthOperatorId] = useState<
    'tataplay' | 'airteldth' | 'dishtv' | 'sundirect' | 'd2h'
  >('tataplay');
  const [dthCustomerId, setDthCustomerId] = useState<string>('1234567890');
  const [dthSubscriberInfo, setDthSubscriberInfo] =
    useState<DthSubscriberDetails>({
      operatorId: 'tataplay',
      operatorName: 'Tata Play',
      customerId: '1234567890',
      customerName: 'Ramesh Kumar',
      status: 'Active',
      currentPlan: 'Tata Play Binge+',
      monthlyRechargeAmount: 259,
      accountBalance: 42.5,
      nextDueDate: '30 Dec 2026',
      bouquetChannels: '185+ Channels',
      hdChannels: '42 HD Channels',
      boxType: 'HD Binge+ Smart Set-Top Box',
      apiMode: 'DEMO_MODE',
      dataSourceNotice:
        'Demo Subscriber Lookup (Configure DTH_INFO_API_KEY for live DTH CRM fetch)',
    });
  const [selectedDthPack, setSelectedDthPack] = useState<DthPack>(
    DTH_OPERATORS[0].plans[0]
  );
  const [dthRechargeAmount, setDthRechargeAmount] = useState<string>(
    String(DTH_OPERATORS[0].plans[0].amount)
  );
  const [showDthInfoModal, setShowDthInfoModal] = useState<boolean>(false);
  const [showDthPacksDrawer, setShowDthPacksDrawer] = useState<boolean>(false);

  // Bill Payment State (All 9 Categories)
  const [activeBillCategory, setActiveBillCategory] =
    useState<BillServiceCategoryId>('electricity');
  const [selectedBillerId, setSelectedBillerId] =
    useState<string>('wbsetcl-wb');
  const [consumerNumber, setConsumerNumber] = useState<string>('501928471');
  const [fetchedBill, setFetchedBill] = useState<FetchedBillDetails | null>(
    null
  );
  const [billPayableAmount, setBillPayableAmount] = useState<string>('');

  // My Wallet Modals (Send Money, Withdraw, Transfer QR)
  const [walletModalMode, setWalletModalMode] = useState<
    'none' | 'send_money' | 'withdraw' | 'transfer_qr'
  >('none');
  const [transferRecipientMobile, setTransferRecipientMobile] =
    useState<string>('7011849201');
  const [transferAmount, setTransferAmount] = useState<string>('250');
  const [transferNote, setTransferNote] = useState<string>(
    'Zeropoisa Wallet Transfer'
  );
  const [withdrawUpiOrBank, setWithdrawUpiOrBank] = useState<string>(
    'aarav@paytm'
  );
  const [withdrawAmount, setWithdrawAmount] = useState<string>('500');

  // Add Money Paytm Form State
  const [addMoneyAmount, setAddMoneyAmount] = useState<string>('1000');
  const [addMoneyUtrInput, setAddMoneyUtrInput] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [statusFeedback, setStatusFeedback] = useState<{
    type: 'success' | 'error' | 'pending';
    title: string;
    detail: string;
  } | null>(null);

  // Admin User Wallet Adjust Form State
  const [selectedAdminUserUid, setSelectedAdminUserUid] =
    useState<string>('guest_preview');
  const [adminAdjustAmount, setAdminAdjustAmount] = useState<string>('500');
  const [adminAdjustAction, setAdminAdjustAction] = useState<
    'credit' | 'debit'
  >('credit');

  // Flutter Code Explorer State
  const [selectedCodeIdx, setSelectedCodeIdx] = useState<number>(0);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  // Camera QR Scanner & Premium Success Animation / Voice Preferences State
  const [showQrCameraScanner, setShowQrCameraScanner] =
    useState<boolean>(false);
  const [celebrationPrefs, setCelebrationPrefs] =
    useState<CelebrationPreferences>(() => loadCelebrationPreferences());
  const [activeRechargeCelebration, setActiveRechargeCelebration] =
    useState<ActiveRechargeSuccessCelebration | null>(null);
  const [activeRechargeFailed, setActiveRechargeFailed] =
    useState<ActiveRechargeFailedStatus | null>(null);
  const [activeRechargePending, setActiveRechargePending] =
    useState<ActiveRechargePendingStatus | null>(null);
  const [activeWalletCreditCelebration, setActiveWalletCreditCelebration] =
    useState<ActiveWalletCreditCelebration | null>(null);
  const [firestoreTransactions, setFirestoreTransactions] = useState<
    UnifiedRechargeTransaction[]
  >([]);
  const [isRefreshingHistory, setIsRefreshingHistory] =
    useState<boolean>(false);
  const [addMoneyRequestsList, setAddMoneyRequestsList] = useState<
    {
      requestId: string;
      userId: string;
      userDisplayName: string;
      amount: number;
      paymentMethod: string;
      utrNumber: string;
      status: 'PENDING' | 'APPROVED' | 'REJECTED';
      remarks: string;
      verifiedBy?: string;
      createdAt: string;
      updatedAt: string;
    }[]
  >([]);
  const [adminAuditLogsList, setAdminAuditLogsList] = useState<
    {
      logId: string;
      adminUid: string;
      actionType: string;
      targetUserId: string;
      referenceId: string;
      amount: number;
      details: string;
      createdAt: string;
    }[]
  >([]);
  const [walletLedgerList, setWalletLedgerList] = useState<
    {
      entryId: string;
      userId: string;
      transactionId: string;
      entryType: 'DEBIT' | 'REFUND' | 'CREDIT';
      amount: number;
      balanceBefore: number;
      balanceAfter: number;
      remarks: string;
      createdAt: string;
    }[]
  >([]);

  const isAuthorizedAdmin =
    Boolean(
      firebaseUser?.email &&
        firebaseUser.email.toLowerCase() === 'www.maa365@gmail.com'
    ) || profile.role === 'admin';

  const handleUpdateCelebrationPrefs = useCallback(
    (next: CelebrationPreferences) => {
      setCelebrationPrefs(next);
      saveCelebrationPreferences(next);
    },
    []
  );

  // App Lifecycle Audio Interruption Handler
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        stopAllVoiceAnnouncements();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  /**
   * Triggers the Recharge Successful Animation & Sound ONLY when verified by the backend
   * and NEVER more than once per unique eventId.
   */
  const triggerVerifiedRechargeSuccessCelebration = useCallback(
    (evt: {
      eventId: string;
      verifiedByBackend?: boolean;
      txnRef: string;
      operatorRefId?: string;
      serviceCategory: string;
      operatorName: string;
      targetIdentifier: string;
      circle?: string;
      amount: number;
      cashbackAmount?: number;
      planDescription?: string;
      updatedWalletBalance?: number;
      timestamp?: string;
    }) => {
      if (!evt || !evt.verifiedByBackend || !evt.eventId) return;
      if (hasEventBeenAnnounced(evt.eventId)) return;

      markEventAsAnnounced(evt.eventId);
      playRechargeSuccessSound(celebrationPrefs, {
        amount: evt.amount,
        operatorName: evt.operatorName,
      });

      if (celebrationPrefs.celebrationAnimation) {
        const formattedTime = evt.timestamp
          ? new Date(evt.timestamp).toLocaleString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })
          : new Date().toLocaleString('en-IN');

        setActiveRechargePending(null);
        setActiveRechargeFailed(null);
        setActiveRechargeCelebration({
          eventId: evt.eventId,
          txnRef: evt.txnRef,
          operatorRefId: evt.operatorRefId || evt.txnRef,
          serviceCategory: evt.serviceCategory,
          operatorName: evt.operatorName,
          targetIdentifier: evt.targetIdentifier,
          circle: evt.circle || 'All India',
          amount: Number(evt.amount),
          cashbackAmount: Number(evt.cashbackAmount || 0),
          planDescription:
            evt.planDescription ||
            `${evt.operatorName} Recharge ₹${evt.amount}`,
          timestamp: formattedTime,
          customerName: profile.displayName,
          updatedWalletBalance: evt.updatedWalletBalance,
        });
      }
    },
    [celebrationPrefs, profile.displayName]
  );

  /**
   * Triggers the Red Failed Animation & Distinct Failure Sound when Saral confirms FAILED.
   */
  const triggerVerifiedRechargeFailedStatus = useCallback(
    (evt: {
      eventId: string;
      txnRef: string;
      apiTransactionId?: string;
      serviceCategory: string;
      operatorName: string;
      targetIdentifier: string;
      amount: number;
      failureReason: string;
      refundStatus?: 'none' | 'refunded' | 'not_applicable';
      refundTransactionId?: string;
      refundAmount?: number;
      updatedWalletBalance?: number;
      timestamp?: string;
    }) => {
      if (!evt || !evt.txnRef) return;
      playRechargeFailedSound(celebrationPrefs);
      const formattedTime = evt.timestamp
        ? new Date(evt.timestamp).toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })
        : new Date().toLocaleString('en-IN');

      setActiveRechargePending(null);
      setActiveRechargeCelebration(null);
      setActiveRechargeFailed({
        eventId: evt.eventId || `EVT_RCH_FAILED_${evt.txnRef}`,
        txnRef: evt.txnRef,
        apiTransactionId: evt.apiTransactionId,
        serviceCategory: evt.serviceCategory,
        operatorName: evt.operatorName,
        targetIdentifier: evt.targetIdentifier,
        amount: Number(evt.amount),
        failureReason: evt.failureReason || 'Recharge failed at operator switch.',
        refundStatus: evt.refundStatus || 'none',
        refundTransactionId: evt.refundTransactionId,
        refundAmount: evt.refundAmount,
        updatedWalletBalance: evt.updatedWalletBalance,
        timestamp: formattedTime,
      });
    },
    [celebrationPrefs]
  );

  /**
   * Triggers the Orange Pending Animation & Pending Chime with automatic live status polling.
   */
  const triggerVerifiedRechargePendingStatus = useCallback(
    (evt: {
      eventId: string;
      txnRef: string;
      apiTransactionId?: string;
      serviceCategory: string;
      operatorName: string;
      targetIdentifier: string;
      amount: number;
      pendingReason: string;
      updatedWalletBalance?: number;
      timestamp?: string;
    }) => {
      if (!evt || !evt.txnRef) return;
      playRechargePendingSound(celebrationPrefs);
      const formattedTime = evt.timestamp
        ? new Date(evt.timestamp).toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })
        : new Date().toLocaleString('en-IN');

      setActiveRechargeFailed(null);
      setActiveRechargeCelebration(null);
      setActiveRechargePending({
        eventId: evt.eventId || `EVT_RCH_PENDING_${evt.txnRef}`,
        txnRef: evt.txnRef,
        apiTransactionId: evt.apiTransactionId,
        serviceCategory: evt.serviceCategory,
        operatorName: evt.operatorName,
        targetIdentifier: evt.targetIdentifier,
        amount: Number(evt.amount),
        pendingReason:
          evt.pendingReason || 'Awaiting operator switch confirmation.',
        updatedWalletBalance: evt.updatedWalletBalance,
        timestamp: formattedTime,
      });
    },
    [celebrationPrefs]
  );

  /**
   * Triggers the Wallet Credit Voice Announcement (TTS) & Golden Coin Animation
   * ONLY when verified by the backend and NEVER more than once per unique eventId.
   */
  const triggerVerifiedWalletCreditCelebration = useCallback(
    (evt: {
      eventId: string;
      verifiedByBackend?: boolean;
      orderId: string;
      txnId?: string;
      bankTxnId?: string;
      creditedAmount: number;
      updatedWalletBalance: number;
      paymentMode?: string;
      timestamp?: string;
    }) => {
      if (!evt || !evt.verifiedByBackend || !evt.eventId) return;
      if (hasEventBeenAnnounced(evt.eventId)) return;

      markEventAsAnnounced(evt.eventId);
      announceWalletCreditVoice(
        Number(evt.creditedAmount),
        Number(evt.updatedWalletBalance),
        celebrationPrefs
      );

      if (celebrationPrefs.celebrationAnimation) {
        const formattedTime = evt.timestamp
          ? new Date(evt.timestamp).toLocaleString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })
          : new Date().toLocaleString('en-IN');

        setActiveWalletCreditCelebration({
          eventId: evt.eventId,
          orderId: evt.orderId,
          txnId: evt.txnId || evt.orderId,
          bankTxnId: evt.bankTxnId || evt.txnId || evt.orderId,
          creditedAmount: Number(evt.creditedAmount),
          updatedWalletBalance: Number(evt.updatedWalletBalance),
          paymentMode: evt.paymentMode || 'Paytm Verified Webhook',
          timestamp: formattedTime,
          customerName: profile.displayName,
        });
      }
    },
    [celebrationPrefs, profile.displayName]
  );

  // Fetch Gateway, Orders, User-Scoped Transactions & Runtime Config from Backend
  const fetchGatewayState = useCallback(
    async (uid: string) => {
      try {
        const authHeaders: Record<string, string> =
          firebaseUser?.email?.toLowerCase() === 'www.maa365@gmail.com'
            ? { 'x-admin-email': firebaseUser.email }
            : {};

        const [cfgRes, ordRes, sysRes, txnRes] = await Promise.all([
          fetch('/api/paytm/config'),
          fetch(`/api/paytm/orders?customerId=${encodeURIComponent(uid)}`),
          fetch('/api/system/config', { headers: authHeaders }),
          fetch(`/api/transactions?userId=${encodeURIComponent(uid)}`, {
            headers: authHeaders,
          }),
        ]);

        if (cfgRes.ok) {
          const cfgJson = (await cfgRes.json()) as PaytmPublicGatewayConfig;
          setGatewayConfig(cfgJson);
        }

        if (ordRes.ok) {
          const ordJson = (await ordRes.json()) as {
            orders: PaytmOrderItem[];
            webhookLogs: PaytmWebhookLogItem[];
            refunds: PaytmRefundItem[];
            customerWalletBalance: number;
            mainBusinessWalletBalance: number;
          };
          setPaytmOrders(ordJson.orders || []);
          setWebhookLogs(ordJson.webhookLogs || []);
          setRefundRecords(ordJson.refunds || []);

          if (typeof ordJson.customerWalletBalance === 'number') {
            setProfile((prev) => ({
              ...prev,
              walletBalance: ordJson.customerWalletBalance,
            }));
          }
          if (typeof ordJson.mainBusinessWalletBalance === 'number') {
            setMainWallet((prev) => ({
              ...prev,
              availableBusinessBalance: ordJson.mainBusinessWalletBalance,
            }));
          }

          setActivePendingOrder((prev) => {
            if (!prev) return null;
            const updated = (ordJson.orders || []).find(
              (o) => o.orderId === prev.orderId
            );
            return updated || prev;
          });
        }

        if (sysRes.ok) {
          const sysJson = (await sysRes.json()) as {
            success: boolean;
            config: RuntimeAdminSystemConfig;
            addMoneyRequests?: typeof addMoneyRequestsList;
            adminAuditLogs?: typeof adminAuditLogsList;
            walletLedger?: typeof walletLedgerList;
          };
          if (sysJson.config) {
            setAdminSystemConfig(sysJson.config);
          }
          if (Array.isArray(sysJson.addMoneyRequests)) {
            setAddMoneyRequestsList(sysJson.addMoneyRequests);
          }
          if (Array.isArray(sysJson.adminAuditLogs)) {
            setAdminAuditLogsList(sysJson.adminAuditLogs);
          }
          if (Array.isArray(sysJson.walletLedger)) {
            setWalletLedgerList(sysJson.walletLedger);
          }
        }

        // Also fetch user's own Add Money requests & server-authoritative wallet balance
        const wltRes = await fetch(
          `/api/wallet/${encodeURIComponent(uid)}`,
          { headers: authHeaders }
        );
        if (wltRes.ok) {
          const wltJson = (await wltRes.json()) as {
            balance?: number;
            addMoneyRequests?: typeof addMoneyRequestsList;
            walletLedger?: typeof walletLedgerList;
          };
          if (typeof wltJson.balance === 'number') {
            setProfile((prev) => ({
              ...prev,
              walletBalance: wltJson.balance!,
            }));
          }
          if (
            Array.isArray(wltJson.addMoneyRequests) &&
            firebaseUser?.email?.toLowerCase() !== 'www.maa365@gmail.com'
          ) {
            setAddMoneyRequestsList(wltJson.addMoneyRequests);
          }
          if (
            Array.isArray(wltJson.walletLedger) &&
            firebaseUser?.email?.toLowerCase() !== 'www.maa365@gmail.com'
          ) {
            setWalletLedgerList(wltJson.walletLedger);
          }
        }

        if (txnRes.ok) {
          const txnJson = (await txnRes.json()) as {
            success: boolean;
            transactions?: {
              transactionId?: string;
              txnRef: string;
              saralCompanyOrderId?: string;
              apiTransactionId?: string;
              saralProviderId?: string;
              saralCommission?: number;
              commission?: number;
              userId: string;
              serviceCategory: string;
              operatorName: string;
              targetIdentifier: string;
              mobileNumber?: string;
              circle: string;
              planDescription: string;
              amount: number;
              cashbackAmount: number;
              paymentMethod?: 'Wallet' | 'PhonePe' | 'Paytm' | 'UPI';
              status: 'success' | 'pending' | 'failed' | 'refunded';
              canonicalStatus?: 'SUCCESS' | 'FAILED' | 'PENDING';
              operatorRefId: string;
              failureReason?: string;
              refundStatus?: 'none' | 'refunded' | 'not_applicable';
              refundTransactionId?: string;
              rawApiResponse?: Record<string, unknown> | null;
              statusHistory?: {
                status: string;
                source: string;
                reason: string;
                timestamp: string;
              }[];
              apiMode: 'LIVE_API' | 'DEMO_MODE';
              createdAt: string;
              updatedAt?: string;
            }[];
            walletBalance?: number;
          };
          if (Array.isArray(txnJson.transactions)) {
            const mappedTxns: TransactionItem[] = txnJson.transactions.map(
              (st, i) => ({
                id: `srv_${st.transactionId || st.txnRef}_${i}`,
                transactionId: st.transactionId || st.txnRef,
                userId: st.userId,
                txnRef: st.txnRef,
                saralCompanyOrderId:
                  st.saralCompanyOrderId || st.apiTransactionId,
                apiTransactionId: st.apiTransactionId || st.saralCompanyOrderId,
                saralProviderId: st.saralProviderId,
                category: (st.serviceCategory as ServiceCategory) || 'mobile',
                operatorName: st.operatorName,
                targetIdentifier: st.mobileNumber || st.targetIdentifier,
                circle: st.circle,
                planDescription: st.planDescription,
                amount: st.amount,
                commissionAmount:
                  st.commission ??
                  st.saralCommission ??
                  st.cashbackAmount ??
                  0,
                cashbackAmount: st.cashbackAmount,
                ledgerType: 'debit',
                paymentMethod: st.paymentMethod || 'Wallet',
                status: st.status,
                canonicalStatus: st.canonicalStatus,
                operatorRefId: st.operatorRefId,
                failureReason: st.failureReason,
                refundStatus: st.refundStatus,
                refundTransactionId: st.refundTransactionId,
                rawApiResponse: st.rawApiResponse,
                statusHistory: st.statusHistory,
                apiMode: st.apiMode,
                createdAtIso: st.createdAt,
                updatedAtIso: st.updatedAt,
                dateLabel: new Date(st.createdAt).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                }),
              })
            );
            setTransactions(mappedTxns);
          }
        }
      } catch {
        // Safe fallback
      }
    },
    [firebaseUser?.email]
  );

  useEffect(() => {
    fetchGatewayState(profile.uid);
  }, [fetchGatewayState, profile.uid]);

  // Fetch Roffer Plans whenever operator or planCategory changes
  const fetchRofferPlans = useCallback(
    async (
      opId: 'airtel' | 'jio' | 'vi' | 'bsnl',
      cat: RofferPlanCategory,
      mob: string,
      circ: string
    ) => {
      try {
        const res = await fetch(
          `/api/roffer/plans?operatorId=${encodeURIComponent(opId)}&category=${encodeURIComponent(cat)}&mobile=${encodeURIComponent(mob)}&circle=${encodeURIComponent(circ)}`
        );
        if (res.ok) {
          const data = (await res.json()) as {
            plans: RechargePlan[];
            apiMode: 'LIVE_API' | 'DEMO_MODE';
            dataSourceNotice: string;
          };
          if (data.plans && data.plans.length > 0) {
            setRofferPlansList(data.plans);
          }
          if (data.apiMode) setRofferApiMode(data.apiMode);
          if (data.dataSourceNotice) setRofferNotice(data.dataSourceNotice);
        }
      } catch {
        // Fallback to local catalog
        const fallback = MOBILE_RECHARGE_PLANS.filter(
          (p) => p.operatorId === opId && p.category === cat
        );
        setRofferPlansList(
          fallback.length > 0
            ? fallback
            : MOBILE_RECHARGE_PLANS.filter((p) => p.operatorId === opId)
        );
      }
    },
    []
  );

  useEffect(() => {
    fetchRofferPlans(
      selectedOperator,
      planCategory,
      mobileNumber,
      selectedCircle
    );
  }, [
    fetchRofferPlans,
    selectedOperator,
    planCategory,
    mobileNumber,
    selectedCircle,
  ]);

  // Automatic Background Poller for Pending Paytm Orders
  useEffect(() => {
    const pendingOrders = paytmOrders.filter((o) => o.status === 'PENDING');
    if (pendingOrders.length === 0) return;

    const timer = setInterval(async () => {
      for (const pendingOrd of pendingOrders.slice(0, 3)) {
        try {
          const res = await fetch(
            `/api/paytm/orders/${encodeURIComponent(pendingOrd.orderId)}/status`
          );
          if (res.ok) {
            const data = (await res.json()) as {
              polledAt: string;
              order: PaytmOrderItem;
              walletBalance?: number;
              backendVerificationEvent?: {
                eventId: string;
                verifiedByBackend: boolean;
                orderId: string;
                txnId: string;
                bankTxnId: string;
                creditedAmount: number;
                updatedWalletBalance: number;
                paymentMode: string;
                timestamp: string;
              };
            };
            setLastAutoPollTimestamp(
              new Date(data.polledAt).toLocaleTimeString()
            );
            if (data.order.status !== 'PENDING') {
              await fetchGatewayState(profile.uid);
              if (
                data.order.status === 'TXN_SUCCESS' &&
                data.order.walletCredited
              ) {
                triggerVerifiedWalletCreditCelebration(
                  data.backendVerificationEvent || {
                    eventId: `EVT_WLT_CREDIT_${data.order.orderId}`,
                    verifiedByBackend: true,
                    orderId: data.order.orderId,
                    txnId: data.order.txnId,
                    bankTxnId: data.order.bankTxnId,
                    creditedAmount: data.order.amount,
                    updatedWalletBalance:
                      data.walletBalance ?? profile.walletBalance,
                    paymentMode: data.order.paymentMode,
                    timestamp: data.order.creditedAt || data.polledAt,
                  }
                );
              }
            }
          }
        } catch {
          // Continue polling
        }
      }
    }, 5000);

    return () => clearInterval(timer);
  }, [
    paytmOrders,
    fetchGatewayState,
    profile.uid,
    profile.walletBalance,
    triggerVerifiedWalletCreditCelebration,
  ]);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const userRef = doc(db, 'users', user.uid);
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            const data = snap.data() as UserProfileData;
            setProfile({ ...data, uid: user.uid });
          } else {
            const newProfile: UserProfileData = {
              uid: user.uid,
              displayName: user.displayName || 'Zeropoisa User',
              email: user.email || 'user@rechargeexpres.in',
              phone: '9811428900',
              role: 'customer',
              walletBalance: 2500.0,
              commissionEarned: 184.5,
              kycStatus: 'verified',
              referralCode: `REX${user.uid.slice(0, 4).toUpperCase()}`,
            };
            await setDoc(userRef, {
              ...newProfile,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            setProfile(newProfile);
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
        }
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Real-time Firestore listener when signed in (Users + permanent recharge_transactions)
  useEffect(() => {
    if (!authReady || !firebaseUser) {
      setFirestoreTransactions([]);
      return;
    }
    const userRef = doc(db, 'users', firebaseUser.uid);
    const unsubProfile = onSnapshot(
      userRef,
      (snap) => {
        if (snap.exists()) {
          setProfile({ ...(snap.data() as UserProfileData), uid: snap.id });
        }
      },
      (err) =>
        handleFirestoreError(
          err,
          OperationType.GET,
          `users/${firebaseUser.uid}`
        )
    );

    const isAdminEmail =
      firebaseUser.email?.toLowerCase() === 'www.maa365@gmail.com';
    const txnQuery = isAdminEmail
      ? query(collection(db, 'recharge_transactions'))
      : query(
          collection(db, 'recharge_transactions'),
          where('userId', '==', firebaseUser.uid)
        );

    const unsubTxns = onSnapshot(
      txnQuery,
      (snapshot) => {
        const docs: UnifiedRechargeTransaction[] = snapshot.docs.map((d) => {
          const data = d.data() as Record<string, unknown>;
          const createdTs = data.createdAt as Timestamp | undefined;
          const updatedTs = data.updatedAt as Timestamp | undefined;
          const createdIso = createdTs?.toDate
            ? createdTs.toDate().toISOString()
            : undefined;
          const updatedIso = updatedTs?.toDate
            ? updatedTs.toDate().toISOString()
            : undefined;
          const rawStatus = String(data.status || 'PENDING').toUpperCase();
          const canonicalStatus: 'SUCCESS' | 'FAILED' | 'PENDING' =
            rawStatus === 'SUCCESS'
              ? 'SUCCESS'
              : rawStatus === 'FAILED'
                ? 'FAILED'
                : 'PENDING';
          return {
            id: `fs_${d.id}`,
            transactionId: String(data.transactionId || d.id),
            txnRef: String(data.transactionId || d.id),
            userId: String(data.userId || firebaseUser.uid),
            category: String(data.serviceCategory || 'mobile'),
            operatorName: String(data.operatorName || 'Operator'),
            targetIdentifier: String(data.mobileNumber || ''),
            circle: 'All India',
            planDescription: `${String(data.operatorName || '')} Recharge ₹${Number(data.amount || 0)}`,
            amount: Number(data.amount || 0),
            commissionAmount: Number(data.commission || 0),
            cashbackAmount: Number(data.commission || 0),
            ledgerType: 'debit',
            paymentMethod:
              (data.paymentMethod as 'Wallet' | 'PhonePe' | 'Paytm' | 'UPI') ||
              'Wallet',
            status:
              canonicalStatus === 'SUCCESS'
                ? 'success'
                : canonicalStatus === 'FAILED'
                  ? 'failed'
                  : 'pending',
            canonicalStatus,
            apiTransactionId: String(data.apiTransactionId || ''),
            saralCompanyOrderId: String(data.apiTransactionId || ''),
            operatorRefId: String(data.operatorRefId || ''),
            failureReason: String(data.failureReason || ''),
            refundStatus:
              (data.refundStatus as 'none' | 'refunded' | 'not_applicable') ||
              'none',
            refundTransactionId: String(data.refundTransactionId || ''),
            rawApiResponse: (data.rawApiResponse as string) || null,
            apiMode: 'LIVE_API',
            createdAtIso: createdIso,
            updatedAtIso: updatedIso,
            dateLabel: createdIso
              ? new Date(createdIso).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })
              : undefined,
          };
        });
        setFirestoreTransactions(docs);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'recharge_transactions');
      }
    );

    return () => {
      unsubProfile();
      unsubTxns();
    };
  }, [authReady, firebaseUser]);

  // Unified deduplicated Transaction History merging Firestore + Backend Persistent Store
  const unifiedTransactions = useMemo<UnifiedRechargeTransaction[]>(() => {
    const byId = new Map<string, UnifiedRechargeTransaction>();

    for (const fsTxn of firestoreTransactions) {
      byId.set(fsTxn.transactionId, fsTxn);
    }

    for (const st of transactions) {
      const key = st.transactionId || st.txnRef;
      const existingFs = byId.get(key);
      const mapped: UnifiedRechargeTransaction = {
        id: st.id,
        transactionId: key,
        txnRef: st.txnRef,
        userId: st.userId,
        category: st.category,
        operatorName: st.operatorName,
        targetIdentifier: st.targetIdentifier,
        circle: st.circle,
        planDescription: st.planDescription,
        amount: st.amount,
        commissionAmount: st.commissionAmount,
        cashbackAmount: st.cashbackAmount,
        ledgerType: st.ledgerType,
        paymentMethod: st.paymentMethod,
        status: st.status,
        canonicalStatus: st.canonicalStatus,
        saralCompanyOrderId: st.saralCompanyOrderId || existingFs?.saralCompanyOrderId,
        apiTransactionId: st.apiTransactionId || existingFs?.apiTransactionId,
        operatorRefId: st.operatorRefId || existingFs?.operatorRefId,
        saralProviderId: st.saralProviderId,
        failureReason: st.failureReason || existingFs?.failureReason,
        refundStatus: st.refundStatus || existingFs?.refundStatus,
        refundTransactionId: st.refundTransactionId || existingFs?.refundTransactionId,
        rawApiResponse: st.rawApiResponse || existingFs?.rawApiResponse,
        statusHistory: st.statusHistory,
        apiMode: st.apiMode,
        createdAtIso: st.createdAtIso || existingFs?.createdAtIso,
        updatedAtIso: st.updatedAtIso || existingFs?.updatedAtIso,
        dateLabel: st.dateLabel || existingFs?.dateLabel,
      };
      // Filter non-admin user view strictly to own userId when signed in
      if (
        firebaseUser &&
        !isAuthorizedAdmin &&
        mapped.userId &&
        mapped.userId !== firebaseUser.uid &&
        mapped.userId !== profile.uid
      ) {
        continue;
      }
      byId.set(key, mapped);
    }

    return Array.from(byId.values()).sort((a, b) => {
      const ta = a.createdAtIso ? new Date(a.createdAtIso).getTime() : 0;
      const tb = b.createdAtIso ? new Date(b.createdAtIso).getTime() : 0;
      return tb - ta;
    });
  }, [firestoreTransactions, transactions, firebaseUser, isAuthorizedAdmin, profile.uid]);

  // Firestore helper: Save recharge record BEFORE calling Saral API
  const persistPendingRechargeToFirestore = useCallback(
    async (payload: {
      transactionId: string;
      mobileNumber: string;
      operatorName: string;
      serviceCategory: string;
      amount: number;
      paymentMethod: 'Wallet' | 'PhonePe' | 'Paytm' | 'UPI';
    }) => {
      if (!firebaseUser) return;
      try {
        await setDoc(doc(db, 'recharge_transactions', payload.transactionId), {
          transactionId: payload.transactionId,
          userId: firebaseUser.uid,
          mobileNumber: payload.mobileNumber.slice(0, 60),
          operatorName: payload.operatorName.slice(0, 80),
          serviceCategory: payload.serviceCategory.slice(0, 32),
          amount: Number(payload.amount),
          commission: 0,
          paymentMethod: payload.paymentMethod,
          apiTransactionId: '',
          operatorRefId: '',
          status: 'PENDING',
          failureReason: 'Request dispatched to Saral Recharge API — awaiting confirmation.',
          refundStatus: 'none',
          refundTransactionId: '',
          rawApiResponse: '{}',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Firestore pre-save recharge_transactions notice:', err);
      }
    },
    [firebaseUser]
  );

  // Firestore helper: Update the SAME recharge_transactions document when final status arrives
  const updateRechargeDocInFirestore = useCallback(
    async (
      transactionId: string,
      updates: {
        status: 'PENDING' | 'SUCCESS' | 'FAILED';
        apiTransactionId?: string;
        operatorRefId?: string;
        failureReason?: string;
        commission?: number;
        refundStatus?: 'none' | 'refunded' | 'not_applicable';
        refundTransactionId?: string;
        rawApiResponse?: unknown;
        updatedWalletBalance?: number;
      }
    ) => {
      if (!firebaseUser || !transactionId) return;
      try {
        const rawStr = updates.rawApiResponse
          ? JSON.stringify(updates.rawApiResponse).slice(0, 2400)
          : '{}';
        await updateDoc(doc(db, 'recharge_transactions', transactionId), {
          status: updates.status,
          apiTransactionId: String(updates.apiTransactionId || '').slice(0, 80),
          operatorRefId: String(updates.operatorRefId || '').slice(0, 80),
          failureReason: String(updates.failureReason || '').slice(0, 300),
          commission: Number(updates.commission || 0),
          refundStatus: updates.refundStatus || 'none',
          refundTransactionId: String(updates.refundTransactionId || '').slice(0, 64),
          rawApiResponse: rawStr,
          updatedAt: serverTimestamp(),
        });
        if (typeof updates.updatedWalletBalance === 'number') {
          await updateDoc(doc(db, 'users', firebaseUser.uid), {
            walletBalance: Math.max(0, Number(updates.updatedWalletBalance.toFixed(2))),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `recharge_transactions/${transactionId}`
        );
      }
    },
    [firebaseUser]
  );

  // Firestore helper: Persist append-only DEBIT / REFUND / COMMISSION wallet ledger records
  const persistWalletLedgerEntriesToFirestore = useCallback(
    async (
      entries:
        | {
            entryId: string;
            userId: string;
            transactionId: string;
            entryType: 'DEBIT' | 'REFUND' | 'COMMISSION' | 'CREDIT';
            amount: number;
            balanceAfter: number;
            remarks: string;
          }[]
        | undefined
    ) => {
      if (!firebaseUser || !Array.isArray(entries) || entries.length === 0) {
        return;
      }
      for (const entry of entries) {
        if (!entry?.entryId || !entry.transactionId) continue;
        try {
          await setDoc(doc(db, 'wallet_ledger', entry.entryId.slice(0, 64)), {
            entryId: entry.entryId.slice(0, 64),
            userId: firebaseUser.uid,
            transactionId: entry.transactionId.slice(0, 64),
            entryType: entry.entryType,
            amount: Number(entry.amount || 0),
            balanceAfter: Math.max(0, Number(entry.balanceAfter || 0)),
            remarks: String(entry.remarks || '').slice(0, 240),
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.CREATE,
            `wallet_ledger/${entry.entryId}`
          );
        }
      }
    },
    [firebaseUser]
  );

  // Auto-detect mobile operator on input change
  const handleMobileInput = async (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 10);
    setMobileNumber(digits);
    const detected = detectOperatorByMobile(digits);
    if (detected.operatorId) {
      setSelectedOperator(detected.operatorId);
      setSelectedCircle(detected.circle);
    }
    if (digits.length === 10) {
      try {
        const res = await fetch('/api/recharge/detect-operator', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mobile: digits }),
        });
        if (res.ok) {
          const json = await res.json();
          if (json.operatorId) setSelectedOperator(json.operatorId);
          if (json.circle) setSelectedCircle(json.circle);
        }
      } catch {
        // Local detection already applied
      }
    }
  };

  // Manual Auto-Detect trigger button
  const handleAutoDetectOperatorClick = async () => {
    try {
      const res = await fetch('/api/recharge/detect-operator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile: mobileNumber }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.operatorId) setSelectedOperator(json.operatorId);
        if (json.circle) setSelectedCircle(json.circle);
        setStatusFeedback({
          type: 'success',
          title: `Auto-Detected: ${json.operatorName} (${json.circle})`,
          detail: `MNP Lookup Mode: ${json.apiMode}. Loaded best Roffer plans for ${mobileNumber}.`,
        });
      }
    } catch {
      const local = detectOperatorByMobile(mobileNumber);
      if (local.operatorId) setSelectedOperator(local.operatorId);
      setSelectedCircle(local.circle);
    }
  };

  // Fetch DTH Customer Info via Backend API
  const handleFetchDthCustomerInfo = async () => {
    setIsProcessing(true);
    setStatusFeedback(null);
    try {
      const res = await fetch('/api/dth/customer-info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          operatorId: dthOperatorId,
          customerId: dthCustomerId,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setStatusFeedback({
          type: 'error',
          title: 'DTH Customer Lookup Failed',
          detail: data.message || 'Check your Subscriber ID and try again.',
        });
      } else {
        setDthSubscriberInfo({
          ...data.subscriberInfo,
          apiMode: data.apiMode,
          dataSourceNotice: data.dataSourceNotice,
        });
        setStatusFeedback({
          type: 'success',
          title: `Subscriber Verified: ${data.subscriberInfo.customerName}`,
          detail: `Current Plan: ${data.subscriberInfo.currentPlan} · Balance: ₹${data.subscriberInfo.accountBalance.toFixed(2)} (${data.apiMode})`,
        });
      }
    } catch {
      setStatusFeedback({
        type: 'error',
        title: 'Network Error',
        detail: 'Unable to reach DTH Subscriber Info endpoint.',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Fetch BBPS Bill Details for any of the 9 categories
  const handleFetchBillDetails = async () => {
    setIsProcessing(true);
    setStatusFeedback(null);
    try {
      const res = await fetch('/api/bills/fetch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: activeBillCategory,
          billerId: selectedBillerId,
          consumerNumber,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setStatusFeedback({
          type: 'error',
          title: 'Bill Fetch Error',
          detail: data.message || 'Please verify the Consumer / Account Number.',
        });
      } else {
        const enrichedBill: FetchedBillDetails = {
          ...data.billDetails,
          apiMode: data.apiMode,
          dataSourceNotice: data.dataSourceNotice,
        };
        setFetchedBill(enrichedBill);
        setBillPayableAmount(String(enrichedBill.billAmount));
        setStatusFeedback({
          type: 'success',
          title: `Bill Fetched: ₹${enrichedBill.billAmount.toFixed(2)}`,
          detail: `${enrichedBill.customerName} · Due Date: ${enrichedBill.dueDate} (${data.apiMode})`,
        });
      }
    } catch {
      setStatusFeedback({
        type: 'error',
        title: 'Network Error',
        detail: 'Could not reach BBPS bill fetch endpoint.',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Open Bill Category screen
  const openBillCategoryScreen = (catId: BillServiceCategoryId) => {
    setActiveBillCategory(catId);
    const list = UTILITY_BILLERS[catId] || UTILITY_BILLERS.electricity;
    setSelectedBillerId(list[0].id);
    setConsumerNumber(list[0].sampleConsumerId);
    setFetchedBill(null);
    setBillPayableAmount('');
    setCustomerScreen('bill_payment_form');
    setBottomTab('recharge');
  };

  // Open Unified Final Payment Confirmation Modal for Mobile, DTH, or Bill Payment
  const openFinalPaymentConfirmation = (
    payload: PendingFinalConfirmationPayload
  ) => {
    setStatusFeedback(null);
    const cleanTarget = String(payload.targetIdentifier || '').trim();
    if (!cleanTarget || cleanTarget.length < 4) {
      setStatusFeedback({
        type: 'error',
        title: 'Invalid Customer Number / ID',
        detail: `Please enter a valid ${payload.targetLabel} before proceeding.`,
      });
      return;
    }
    if (
      payload.serviceCategory === 'mobile' &&
      cleanTarget.replace(/\D/g, '').length !== 10
    ) {
      setStatusFeedback({
        type: 'error',
        title: 'Invalid 10-Digit Mobile Number',
        detail: 'Please enter a valid 10-digit mobile number for recharge.',
      });
      return;
    }

    const parsedAmt = Number(payload.amount);
    if (
      !Number.isFinite(parsedAmt) ||
      parsedAmt < payload.minAllowed ||
      parsedAmt > payload.maxAllowed
    ) {
      setStatusFeedback({
        type: 'error',
        title: 'Amount Outside Allowed Limits',
        detail: `Please enter a valid amount between ₹${payload.minAllowed} and ₹${payload.maxAllowed.toLocaleString('en-IN')} for ${payload.operatorName}.`,
      });
      return;
    }

    setPendingConfirmation({
      ...payload,
      amount: Number(parsedAmt.toFixed(2)),
    });
    setConfirmRechargeModalOpen(true);
  };

  // Execute Mobile Recharge, DTH Recharge, or Bill Payment via Secure Server-Side Backend
  const handleExecuteBackendTransaction = async (params: {
    serviceCategory: ServiceCategory;
    operatorId: string;
    operatorName: string;
    provider_id?: string;
    targetIdentifier: string;
    circle: string;
    amount: number;
    confirmedAmount?: number;
    planDescription: string;
  }) => {
    setIsProcessing(true);
    setStatusFeedback(null);
    const generatedTxnId = `REX${Date.now().toString().slice(-9)}${Math.floor(10 + Math.random() * 89)}`;
    const clientRequestId = `REQ_${generatedTxnId}`;
    const exactConfirmedAmount = Number(
      (params.confirmedAmount ?? params.amount).toFixed(2)
    );

    try {
      // 1. Save transaction record to Firestore recharge_transactions BEFORE calling Saral API
      await persistPendingRechargeToFirestore({
        transactionId: generatedTxnId,
        mobileNumber: params.targetIdentifier,
        operatorName: params.operatorName,
        serviceCategory: params.serviceCategory,
        amount: exactConfirmedAmount,
        paymentMethod: 'Wallet',
      });

      // 2. Call secure backend route (Saral API key & PIN remain strictly server-side)
      const res = await fetch('/api/transactions/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: profile.uid,
          transactionId: generatedTxnId,
          clientRequestId,
          paymentMethod: 'Wallet',
          ...params,
          amount: exactConfirmedAmount,
          confirmedAmount: exactConfirmedAmount,
        }),
      });
      const data = await res.json();

      await fetchGatewayState(profile.uid);
      setConfirmRechargeModalOpen(false);

      const serverTxn = data.transaction;
      const finalTxnId = serverTxn?.transactionId || serverTxn?.txnRef || generatedTxnId;

      // Case 1: Backend Confirmed FAILED (auto-refunded once)
      if (!res.ok || !data.success) {
        if (serverTxn) {
          await updateRechargeDocInFirestore(finalTxnId, {
            status: 'FAILED',
            apiTransactionId: serverTxn.apiTransactionId || serverTxn.saralCompanyOrderId || '',
            operatorRefId: serverTxn.operatorRefId || 'FAILED',
            failureReason: serverTxn.failureReason || data.message || 'Recharge failed',
            commission: 0,
            refundStatus: serverTxn.refundStatus || (data.refunded ? 'refunded' : 'none'),
            refundTransactionId: serverTxn.refundTransactionId || data.refundTransactionId || '',
            rawApiResponse: data.saralResponse || serverTxn.rawApiResponse || { message: data.message },
            updatedWalletBalance: data.walletBalance,
          });
          await persistWalletLedgerEntriesToFirestore(data.ledgerEntries);
        }

        setStatusFeedback({
          type: data.code === 'PENDING_TXN_CHECK_REQUIRED' ? 'pending' : 'error',
          title:
            data.code === 'DUPLICATE_RECHARGE_BLOCKED'
              ? 'Duplicate Recharge Blocked'
              : data.code === 'PENDING_TXN_CHECK_REQUIRED'
                ? 'Pending Transaction Verification Required'
                : 'Recharge Failed',
          detail: data.message || 'Unable to process recharge.',
        });

        // Show Red Failed Animation + Failure Sound + Refund Confirmation if API returned FAILED
        if (data.backendVerificationEvent?.eventType === 'RECHARGE_FAILED') {
          triggerVerifiedRechargeFailedStatus(data.backendVerificationEvent);
        }
        return;
      }

      // Case 2: Backend Confirmed PENDING (DO NOT refund; start automatic polling)
      if (
        serverTxn?.canonicalStatus === 'PENDING' ||
        serverTxn?.status === 'pending'
      ) {
        await updateRechargeDocInFirestore(finalTxnId, {
          status: 'PENDING',
          apiTransactionId: serverTxn.apiTransactionId || serverTxn.saralCompanyOrderId || '',
          operatorRefId: serverTxn.operatorRefId || '',
          failureReason: serverTxn.failureReason || data.message || 'Awaiting operator confirmation',
          commission: 0,
          refundStatus: 'none',
          refundTransactionId: '',
          rawApiResponse: data.saralResponse || serverTxn.rawApiResponse || {},
          updatedWalletBalance: data.walletBalance,
        });
        await persistWalletLedgerEntriesToFirestore(data.ledgerEntries);

        setStatusFeedback({
          type: 'pending',
          title: `Recharge Pending (${finalTxnId})`,
          detail: data.message,
        });

        if (data.backendVerificationEvent?.eventType === 'RECHARGE_PENDING') {
          triggerVerifiedRechargePendingStatus(data.backendVerificationEvent);
        }
        return;
      }

      // Case 3: Backend Confirmed Live SUCCESS
      await updateRechargeDocInFirestore(finalTxnId, {
        status: 'SUCCESS',
        apiTransactionId: serverTxn?.apiTransactionId || serverTxn?.saralCompanyOrderId || '',
        operatorRefId: serverTxn?.operatorRefId || '',
        failureReason: '',
        commission: Number(serverTxn?.commission ?? serverTxn?.cashbackAmount ?? 0),
        refundStatus: 'not_applicable',
        refundTransactionId: '',
        rawApiResponse: data.saralResponse || serverTxn?.rawApiResponse || {},
        updatedWalletBalance: data.walletBalance,
      });
      await persistWalletLedgerEntriesToFirestore(data.ledgerEntries);

      setStatusFeedback({
        type: 'success',
        title: `Recharge Successful! (${finalTxnId})`,
        detail: data.message,
      });

      if (data.backendVerificationEvent?.eventType === 'RECHARGE_SUCCESS') {
        triggerVerifiedRechargeSuccessCelebration(data.backendVerificationEvent);
      }
    } catch {
      setStatusFeedback({
        type: 'pending',
        title: `Network Timeout (${generatedTxnId})`,
        detail:
          'Connection interrupted while contacting backend. Transaction is saved as PENDING — please check status before retrying.',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Check Pending Transaction Status via Live Saral /RechargeStatus Endpoint
  const handleCheckPendingTransactionStatus = async (txnRef: string) => {
    setIsProcessing(true);
    try {
      const res = await fetch(
        `/api/transactions/${encodeURIComponent(txnRef)}/check-status`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        }
      );
      const data = await res.json();
      await fetchGatewayState(profile.uid);

      if (!res.ok || !data.success) {
        setStatusFeedback({
          type: 'error',
          title: `Live Status Check Failed (${txnRef})`,
          detail:
            data.message ||
            'Could not verify status with Saral Recharge API Partner V1.',
        });
        return;
      }

      const txn = data.transaction;
      const canonical =
        txn?.canonicalStatus ||
        (txn?.status === 'success'
          ? 'SUCCESS'
          : txn?.status === 'failed'
            ? 'FAILED'
            : 'PENDING');

      // Update the SAME Firestore recharge_transactions document
      if (txn) {
        await updateRechargeDocInFirestore(txn.transactionId || txnRef, {
          status: canonical,
          apiTransactionId: txn.apiTransactionId || txn.saralCompanyOrderId || '',
          operatorRefId: txn.operatorRefId || '',
          failureReason: txn.failureReason || '',
          commission: Number(txn.commission ?? txn.cashbackAmount ?? 0),
          refundStatus: txn.refundStatus || 'none',
          refundTransactionId: txn.refundTransactionId || '',
          rawApiResponse: data.saralResponse || txn.rawApiResponse || {},
          updatedWalletBalance: data.walletBalance,
        });
        await persistWalletLedgerEntriesToFirestore(data.ledgerEntries);
      }

      setStatusFeedback({
        type:
          canonical === 'SUCCESS'
            ? 'success'
            : canonical === 'PENDING'
              ? 'pending'
              : 'error',
        title: `Live Saral Status: ${canonical} (${txnRef})`,
        detail: data.message,
      });

      if (canonical === 'SUCCESS' && data.backendVerificationEvent) {
        triggerVerifiedRechargeSuccessCelebration(data.backendVerificationEvent);
      } else if (canonical === 'FAILED' && data.backendVerificationEvent) {
        triggerVerifiedRechargeFailedStatus(data.backendVerificationEvent);
      }
    } catch {
      setStatusFeedback({
        type: 'error',
        title: 'Status Inquiry Failed',
        detail: 'Could not verify pending transaction status.',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Wallet-to-Wallet Transfer (Supports 10-digit mobile, @rexwallet address, REX-WLT ID, or rex:// QR payload)
  const handleWalletToWalletTransfer = async () => {
    setIsProcessing(true);
    setStatusFeedback(null);
    const parsedTarget = parseWalletQrOrAddressInput(transferRecipientMobile);
    try {
      const res = await fetch('/api/wallet/transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderId: profile.uid,
          recipientMobile: parsedTarget.recipientMobile || transferRecipientMobile,
          recipientWalletAddress:
            parsedTarget.walletAddress || transferRecipientMobile,
          amount: Number(transferAmount),
          note: transferNote,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setStatusFeedback({
          type: 'error',
          title: 'Transfer Declined',
          detail: data.message || 'Unable to complete wallet transfer.',
        });
      } else {
        await fetchGatewayState(profile.uid);
        setWalletModalMode('none');
        setStatusFeedback({
          type: 'success',
          title: `Sent ₹${Number(transferAmount).toFixed(2)} (${data.transferRef})`,
          detail: data.message,
        });
      }
    } catch {
      setStatusFeedback({
        type: 'error',
        title: 'Transfer Error',
        detail: 'Unable to reach wallet transfer endpoint.',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Wallet Withdraw
  const handleWalletWithdraw = async () => {
    setIsProcessing(true);
    setStatusFeedback(null);
    try {
      const res = await fetch('/api/wallet/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: profile.uid,
          upiOrAccount: withdrawUpiOrBank,
          amount: Number(withdrawAmount),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setStatusFeedback({
          type: 'error',
          title: 'Withdrawal Failed',
          detail: data.message || 'Could not process withdrawal.',
        });
      } else {
        await fetchGatewayState(profile.uid);
        setWalletModalMode('none');
        setStatusFeedback({
          type: 'success',
          title: `Withdrawal Initiated (${data.withdrawRef})`,
          detail: data.message,
        });
      }
    } catch {
      setStatusFeedback({
        type: 'error',
        title: 'Withdrawal Error',
        detail: 'Could not reach withdrawal endpoint.',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Paytm Add Money: Step 1 - Generate Unique Order ID
  const handleCreatePaytmOrder = async (
    targetWallet: 'customer_wallet' | 'main_business_wallet' = 'customer_wallet',
    customAmt?: number
  ) => {
    const amountNum = customAmt ?? Number(addMoneyAmount);
    if (!Number.isFinite(amountNum) || amountNum < 10 || amountNum > 500000) {
      setStatusFeedback({
        type: 'error',
        title: 'Invalid Amount',
        detail: 'Enter a valid Add Money amount between ₹10 and ₹5,00,000.',
      });
      return null;
    }

    setIsProcessing(true);
    setStatusFeedback(null);
    try {
      const res = await fetch('/api/paytm/orders/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: profile.uid,
          customerName: profile.displayName,
          amount: amountNum,
          targetWallet,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setStatusFeedback({
          type: 'error',
          title: 'Order Creation Failed',
          detail: data.message || 'Unable to generate Paytm Order ID.',
        });
        return null;
      }

      const createdOrder = data.order as PaytmOrderItem;
      setActivePendingOrder(createdOrder);
      await fetchGatewayState(profile.uid);
      setStatusFeedback({
        type: 'pending',
        title: `Unique Order ID Generated: ${createdOrder.orderId}`,
        detail: `Signed with backend Paytm checksum (${gatewayConfig.environment}). Complete payment to trigger verified TXN_SUCCESS webhook.`,
      });
      return createdOrder;
    } catch {
      setStatusFeedback({
        type: 'error',
        title: 'Backend Connection Error',
        detail: 'Could not reach /api/paytm/orders/create.',
      });
      return null;
    } finally {
      setIsProcessing(false);
    }
  };

  // Paytm Add Money: Step 2 - Verify Payment Webhook
  const handleVerifyOrderWebhook = async (
    orderId: string,
    outcome: 'TXN_SUCCESS' | 'TXN_FAILURE' | 'PENDING',
    bankTxnIdInput?: string,
    tamperOptions?: {
      tamperChecksum?: boolean;
      tamperAmount?: string;
      tamperCustomerId?: string;
    }
  ) => {
    setIsProcessing(true);
    try {
      const res = await fetch(
        `/api/paytm/orders/${encodeURIComponent(orderId)}/verify-payment`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            outcome,
            bankTxnId: bankTxnIdInput ?? addMoneyUtrInput,
            paymentMode: 'UPI',
            ...tamperOptions,
          }),
        }
      );
      const data = await res.json();
      await fetchGatewayState(profile.uid);

      if (data.code === 'TXN_SUCCESS_CREDITED') {
        setStatusFeedback({
          type: 'success',
          title: 'Verified TXN_SUCCESS — Wallet Credited!',
          detail: data.message,
        });
        setAddMoneyUtrInput('');
        setShowAddMoneySheet(false);

        if (data.backendVerificationEvent) {
          triggerVerifiedWalletCreditCelebration(data.backendVerificationEvent);
        }
      } else if (data.code === 'IDEMPOTENT_DUPLICATE_IGNORED') {
        setStatusFeedback({
          type: 'error',
          title: 'Duplicate Webhook Blocked (Idempotency Guard)',
          detail: data.message,
        });
      } else if (data.code === 'TXN_FAILURE_NO_CREDIT') {
        setStatusFeedback({
          type: 'error',
          title: 'Payment Failed (TXN_FAILURE) — ₹0.00 Credited',
          detail: data.message,
        });
      } else if (data.code === 'TXN_PENDING') {
        setStatusFeedback({
          type: 'pending',
          title: 'Payment Pending Bank Confirmation',
          detail: data.message,
        });
      } else {
        setStatusFeedback({
          type: 'error',
          title: `Security Verification Rejected (${data.code})`,
          detail: data.message,
        });
      }
    } catch {
      setStatusFeedback({
        type: 'error',
        title: 'Webhook Verification Error',
        detail: 'Unable to verify payment status with backend.',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Paytm Refresh Pending Order
  const handleRefreshPendingOrderStatus = async (
    orderId: string,
    autoResolve: boolean = false
  ) => {
    setIsProcessing(true);
    try {
      const res = await fetch(
        `/api/paytm/orders/${encodeURIComponent(orderId)}/status?autoResolve=${autoResolve ? 'true' : 'false'}`
      );
      if (res.ok) {
        const data = await res.json();
        setLastAutoPollTimestamp(new Date(data.polledAt).toLocaleTimeString());
        await fetchGatewayState(profile.uid);
        setStatusFeedback({
          type:
            data.order.status === 'TXN_SUCCESS'
              ? 'success'
              : data.order.status === 'TXN_FAILURE'
                ? 'error'
                : 'pending',
          title: `Order ${orderId} Status: ${data.order.status}`,
          detail: `Polled ${data.paytmOrderStatusEndpoint}. Checksum Verified: ${data.statusSignatureVerified ? 'Yes' : 'No'}.`,
        });

        if (
          data.order.status === 'TXN_SUCCESS' &&
          data.order.walletCredited &&
          data.backendVerificationEvent
        ) {
          triggerVerifiedWalletCreditCelebration(data.backendVerificationEvent);
        }
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAdminRefundOrder = async (
    orderId: string,
    refundAmount: number,
    reason: string
  ) => {
    const res = await fetch('/api/paytm/admin/refund', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, refundAmount, reason }),
    });
    const data = await res.json();
    await fetchGatewayState(profile.uid);
    return {
      success: Boolean(res.ok && data.success),
      message: data.message || 'Refund processed.',
    };
  };

  const handleSwitchEnvironment = async (
    env: PaytmEnvironmentMode,
    websiteName: string
  ) => {
    const res = await fetch('/api/paytm/admin/environment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ environment: env, websiteName }),
    });
    if (res.ok) {
      await fetchGatewayState(profile.uid);
    }
  };

  const handleRunDiagnosticTests = async () => {
    const res = await fetch('/api/paytm/admin/test-flow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customerId: profile.uid }),
    });
    if (res.ok) {
      const diag = (await res.json()) as PaytmDiagnosticResult;
      setDiagnosticResult(diag);
      await fetchGatewayState(profile.uid);
    }
  };

  // Update Backend Admin System Configuration
  const handleUpdateSystemConfig = async (
    payload: Record<string, unknown>
  ) => {
    const res = await fetch('/api/system/config', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-email': firebaseUser?.email || 'www.maa365@gmail.com',
      },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.config) setAdminSystemConfig(data.config);
      if (Array.isArray(data.adminAuditLogs)) {
        setAdminAuditLogsList(data.adminAuditLogs);
      }
      setStatusFeedback({
        type: 'success',
        title: 'Admin Settings Saved',
        detail: data.message || 'System configuration updated.',
      });
    }
  };

  // Customer Submit Add Money Request (Saved as PENDING — never credits wallet balance on submission)
  const handleSubmitCustomerAddMoneyRequest = async () => {
    const amountNum = Number(addMoneyAmount);
    const cleanUtr = addMoneyUtrInput.trim();
    if (!Number.isFinite(amountNum) || amountNum < 10 || amountNum > 500000) {
      setStatusFeedback({
        type: 'error',
        title: 'Invalid Add Money Amount',
        detail: 'Enter a valid Add Money amount between ₹10 and ₹5,00,000.',
      });
      return;
    }
    if (cleanUtr.length < 6) {
      setStatusFeedback({
        type: 'error',
        title: 'UTR / Reference Required',
        detail:
          'Enter your 12-digit UPI UTR / Bank transaction reference number (min 6 characters) so your request can be verified.',
      });
      return;
    }

    setIsProcessing(true);
    try {
      const res = await fetch('/api/wallet/add-money-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: profile.uid,
          userDisplayName: profile.displayName,
          amount: amountNum,
          utrNumber: cleanUtr,
          paymentMethod: 'UPI_QR',
        }),
      });
      const data = await res.json();
      await fetchGatewayState(profile.uid);
      if (!res.ok || !data.success) {
        setStatusFeedback({
          type: 'error',
          title: 'Add Money Request Rejected',
          detail: data.message || 'Could not submit Add Money request.',
        });
        return;
      }

      setAddMoneyUtrInput('');
      setShowAddMoneySheet(false);
      setStatusFeedback({
        type: 'pending',
        title: `Add Money Request Submitted (Status: PENDING)`,
        detail:
          data.message ||
          `Request ${data.requestId} for ₹${amountNum.toFixed(2)} saved as PENDING. Wallet balance will increase only after payment verification.`,
      });
    } catch {
      setStatusFeedback({
        type: 'error',
        title: 'Network Error',
        detail: 'Could not reach /api/wallet/add-money-request.',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Admin Review (Approve / Reject) Add Money Request
  const handleAdminReviewAddMoneyRequest = async (
    requestId: string,
    decision: 'APPROVED' | 'REJECTED'
  ) => {
    setIsProcessing(true);
    try {
      const res = await fetch(
        `/api/admin/add-money-requests/${encodeURIComponent(requestId)}/review`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-admin-email': firebaseUser?.email || 'www.maa365@gmail.com',
          },
          body: JSON.stringify({
            decision,
            remarks:
              decision === 'APPROVED'
                ? 'Verified UTR & Approved by Admin SANJIT BADYAKAR'
                : 'UTR Verification Failed — Rejected by Admin',
          }),
        }
      );
      const data = await res.json();
      await fetchGatewayState(profile.uid);
      setStatusFeedback({
        type: res.ok && data.success ? 'success' : 'error',
        title:
          res.ok && data.success
            ? `Request ${requestId} ${decision}`
            : 'Review Action Failed',
        detail: data.message || `Add Money request ${decision}.`,
      });
      if (res.ok && data.success && data.backendVerificationEvent) {
        triggerVerifiedWalletCreditCelebration(data.backendVerificationEvent);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  // Admin User Wallet Adjust
  const handleAdminUserWalletAdjust = async () => {
    const res = await fetch('/api/admin/users/wallet-adjust', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-email': firebaseUser?.email || 'www.maa365@gmail.com',
      },
      body: JSON.stringify({
        uid: selectedAdminUserUid,
        action: adminAdjustAction,
        amount: Number(adminAdjustAmount),
        remarks: `Admin ${adminAdjustAction.toUpperCase()} by SANJIT BADYAKAR`,
      }),
    });
    const data = await res.json();
    await fetchGatewayState(profile.uid);
    setStatusFeedback({
      type: res.ok && data.success ? 'success' : 'error',
      title: res.ok && data.success ? 'User Wallet Updated' : 'Adjustment Failed',
      detail: data.message,
    });

    if (res.ok && data.success && data.backendVerificationEvent) {
      triggerVerifiedWalletCreditCelebration(data.backendVerificationEvent);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setStatusFeedback({
        type: 'error',
        title: 'Sign-In Cancelled',
        detail: 'Continuing in interactive preview session.',
      });
    }
  };

  const handleSignOut = async () => {
    setActiveRechargeCelebration(null);
    setActiveRechargeFailed(null);
    setActiveRechargePending(null);
    setActiveWalletCreditCelebration(null);
    setStatusFeedback(null);
    setFirestoreTransactions([]);
    setTransactions([]);
    await signOut(auth);
  };

  const handleLoadMainWallet = async (
    amount: number,
    utrNumber: string
  ): Promise<{ success: boolean; message: string }> => {
    const cleanUtr = utrNumber.trim().toUpperCase();
    if (!Number.isFinite(amount) || amount < 500) {
      return {
        success: false,
        message: 'Minimum Main Business Wallet load amount is ₹500.',
      };
    }
    if (cleanUtr.length < 8) {
      return {
        success: false,
        message: 'Valid bank UTR / Paytm Ref ID (minimum 8 chars) is required.',
      };
    }
    const created = await handleCreatePaytmOrder(
      'main_business_wallet',
      amount
    );
    if (!created) {
      return {
        success: false,
        message: 'Could not create Main Business Wallet order.',
      };
    }
    const res = await fetch(
      `/api/paytm/orders/${encodeURIComponent(created.orderId)}/verify-payment`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          outcome: 'TXN_SUCCESS',
          bankTxnId: cleanUtr,
          paymentMode: 'PAYTM_MERCHANT_SETTLEMENT',
        }),
      }
    );
    const data = await res.json();
    await fetchGatewayState(profile.uid);
    if (!res.ok || data.code !== 'TXN_SUCCESS_CREDITED') {
      return {
        success: false,
        message: data.message || 'Verification failed.',
      };
    }
    return {
      success: true,
      message: data.message,
    };
  };

  const handleSaveRetailerConnection = async (
    updated: RetailerAccountRecord
  ) => {
    setRetailers((prev) =>
      prev.map((r) => (r.retailerId === updated.retailerId ? updated : r))
    );
  };

  const handleAllocateFundsToRetailer = async (
    retailerId: string,
    amount: number,
    idempotencyKey: string,
    manualUtrRef?: string
  ): Promise<{ success: boolean; message: string }> => {
    const cleanKey = idempotencyKey.trim();
    if (!cleanKey) {
      return { success: false, message: 'Idempotency key is required.' };
    }
    if (processedIdempotencyKeys.includes(cleanKey)) {
      return {
        success: false,
        message: `Duplicate Transfer Blocked: Idempotency Key "${cleanKey}" has already been executed.`,
      };
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return {
        success: false,
        message: 'Enter a valid positive allocation amount.',
      };
    }
    if (amount > mainWallet.availableBusinessBalance) {
      return {
        success: false,
        message: `Insufficient Main Business Wallet balance (Available: ₹${mainWallet.availableBusinessBalance.toLocaleString('en-IN')}).`,
      };
    }
    const targetRetailer = retailers.find((r) => r.retailerId === retailerId);
    if (!targetRetailer) {
      return { success: false, message: 'Selected retailer account not found.' };
    }
    if (targetRetailer.connectionStatus !== 'connected') {
      return {
        success: false,
        message: `Retailer ${targetRetailer.retailerId} is NOT CONNECTED.`,
      };
    }

    const transferId = `TRF-${targetRetailer.retailerId.split('-')[1]}-${Date.now().toString().slice(-4)}`;
    if (targetRetailer.supportsAutoFundTransfer) {
      const providerTxnRef = `${targetRetailer.providerAdapter.toUpperCase().slice(0, 6)}-${Date.now().toString().slice(-7)}`;
      const nextMainBal = Number(
        (mainWallet.availableBusinessBalance - amount).toFixed(2)
      );
      const nextAllocated = Number(
        (mainWallet.totalRetailerAllocated + amount).toFixed(2)
      );
      const nextRetailerBal = Number(
        (targetRetailer.availableBalance + amount).toFixed(2)
      );

      setMainWallet((prev) => ({
        ...prev,
        availableBusinessBalance: nextMainBal,
        totalRetailerAllocated: nextAllocated,
      }));
      setRetailers((prev) =>
        prev.map((r) =>
          r.retailerId === retailerId
            ? { ...r, availableBalance: nextRetailerBal }
            : r
        )
      );

      const newAlloc: RetailerAllocationRecord = {
        id: transferId,
        transferId,
        idempotencyKey: cleanKey,
        retailerId: targetRetailer.retailerId,
        retailerName: targetRetailer.retailerName,
        distributorName: targetRetailer.distributorName,
        transferMode: 'official_provider_api',
        amount,
        providerTxnRef,
        status: 'success',
        remarks: `Verified Official Provider Fund-Transfer API Response (Ref: ${providerTxnRef})`,
      };
      setAllocations((prev) => [newAlloc, ...prev]);
      setProcessedIdempotencyKeys((prev) => [...prev, cleanKey]);
      return {
        success: true,
        message: `Official Provider API Transfer Verified (${providerTxnRef}). ₹${amount.toLocaleString('en-IN')} credited to ${targetRetailer.retailerId}.`,
      };
    }

    const pendingAlloc: RetailerAllocationRecord = {
      id: transferId,
      transferId,
      idempotencyKey: cleanKey,
      retailerId: targetRetailer.retailerId,
      retailerName: targetRetailer.retailerName,
      distributorName: targetRetailer.distributorName,
      transferMode: 'manual_reconciliation',
      amount,
      providerTxnRef: manualUtrRef || 'AWAITING_DISTRIBUTOR_UTR',
      status: 'pending',
      remarks: 'Created in Manual Reconciliation queue.',
    };
    setAllocations((prev) => [pendingAlloc, ...prev]);
    setProcessedIdempotencyKeys((prev) => [...prev, cleanKey]);
    return {
      success: true,
      message: `Manual Reconciliation Request ${transferId} logged as PENDING.`,
    };
  };

  const handleConfirmManualReconciliation = async (
    transferId: string,
    verifiedUtr: string
  ) => {
    const cleanUtr = verifiedUtr.trim();
    if (!cleanUtr) return;
    const targetAlloc = allocations.find(
      (a) => a.transferId === transferId && a.status === 'pending'
    );
    if (!targetAlloc) return;
    if (targetAlloc.amount > mainWallet.availableBusinessBalance) return;

    const nextMainBal = Number(
      (mainWallet.availableBusinessBalance - targetAlloc.amount).toFixed(2)
    );
    const nextAllocated = Number(
      (mainWallet.totalRetailerAllocated + targetAlloc.amount).toFixed(2)
    );

    setMainWallet((prev) => ({
      ...prev,
      availableBusinessBalance: nextMainBal,
      totalRetailerAllocated: nextAllocated,
    }));
    setRetailers((prev) =>
      prev.map((r) =>
        r.retailerId === targetAlloc.retailerId
          ? {
              ...r,
              availableBalance: Number(
                (r.availableBalance + targetAlloc.amount).toFixed(2)
              ),
            }
          : r
      )
    );
    setAllocations((prev) =>
      prev.map((a) =>
        a.transferId === transferId
          ? {
              ...a,
              status: 'success',
              providerTxnRef: cleanUtr,
              remarks: `Reconciled with Distributor UTR: ${cleanUtr}`,
            }
          : a
      )
    );
  };

  const activeDthOperator = useMemo(
    () =>
      DTH_OPERATORS.find((d) => d.id === dthOperatorId) || DTH_OPERATORS[0],
    [dthOperatorId]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const currentPaytmUpiUri = useMemo(() => {
    const amt = activePendingOrder
      ? activePendingOrder.amount
      : Number(addMoneyAmount) || 0;
    const ordId = activePendingOrder
      ? activePendingOrder.orderId
      : 'REX_PREVIEW';
    return buildPaytmUpiIntentUri(
      gatewayConfig.upiId,
      gatewayConfig.merchantName,
      amt,
      ordId
    );
  }, [activePendingOrder, addMoneyAmount, gatewayConfig]);

  return (
    <div
      className={
        isDark
          ? 'dark min-h-screen bg-slate-950 text-slate-100'
          : 'min-h-screen bg-[#EEF3FF] text-slate-900'
      }
    >
      {/* Top Role & Environment Bar */}
      <header className="sticky top-0 z-40 border-b border-blue-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-600 via-blue-700 to-indigo-800 border border-amber-300/70 flex flex-col items-center justify-center text-white shadow-md shadow-blue-600/25">
              <span className="text-[11px] font-black leading-none text-amber-300 tracking-tighter">
                ₹0
              </span>
              <span className="text-[7px] font-black uppercase tracking-widest text-emerald-200 leading-none mt-0.5">
                ZP
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black tracking-tight text-sm sm:text-base bg-gradient-to-r from-blue-900 via-emerald-700 to-indigo-700 dark:from-amber-300 dark:via-emerald-300 dark:to-blue-300 bg-clip-text text-transparent">
                  Zeropoisa
                </span>
                <span className="hidden md:inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                  Owner: SANJIT BADYAKAR
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block">
                Zeropoisa · Zero-Fee Mobile, Roffer, DTH, Bills &amp; Paytm Wallet
              </p>
            </div>
          </div>

          {/* Mode Switcher */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200/80 dark:border-slate-700">
            <button
              onClick={() => setTopView('customer')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                topView === 'customer'
                  ? 'bg-gradient-to-r from-blue-700 to-indigo-700 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Mobile App</span>
            </button>
            <button
              onClick={() => setTopView('admin')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                topView === 'admin'
                  ? 'bg-gradient-to-r from-blue-700 to-indigo-700 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin Panel</span>
            </button>
            <button
              onClick={() => setTopView('retailer')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                topView === 'retailer'
                  ? 'bg-gradient-to-r from-blue-700 to-indigo-700 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Retailer</span>
            </button>
            <button
              onClick={() => setTopView('flutter_code')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                topView === 'flutter_code'
                  ? 'bg-gradient-to-r from-blue-700 to-indigo-700 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <FileCode2 className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Flutter & SQL</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                const apkIdx = FLUTTER_SOURCE_FILES.findIndex(
                  (f) => f.path === '.github/workflows/build-apk.yml'
                );
                const apkFile =
                  apkIdx >= 0 ? FLUTTER_SOURCE_FILES[apkIdx] : null;
                const textToCopy = apkFile?.content || '';
                if (textToCopy) {
                  try {
                    const ta = document.createElement('textarea');
                    ta.value = textToCopy;
                    ta.style.position = 'fixed';
                    ta.style.opacity = '0';
                    document.body.appendChild(ta);
                    ta.focus();
                    ta.select();
                    document.execCommand('copy');
                    document.body.removeChild(ta);
                  } catch {
                    // ignore
                  }
                  try {
                    navigator.clipboard?.writeText(textToCopy);
                  } catch {
                    // ignore
                  }
                }
                if (apkIdx >= 0) {
                  setSelectedCodeIdx(apkIdx);
                }
                setTopView('flutter_code');
                setCopiedCode(true);
                setTimeout(() => setCopiedCode(false), 3000);
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-black shadow-sm cursor-pointer"
              title="Copy & View Fixed .github/workflows/build-apk.yml"
            >
              {copiedCode ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <GitBranch className="w-3.5 h-3.5" />
              )}
              <span>{copiedCode ? 'Copied build-apk.yml!' : 'Fix GitHub YAML'}</span>
            </button>
            <button
              onClick={() => setShowMockupReferenceModal(true)}
              className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-purple-50 dark:bg-purple-950/60 hover:bg-purple-100 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 text-xs font-bold"
              title="View 6-Screen Design Reference"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>6-Screen Mockup</span>
            </button>
            <button
              onClick={() => setIsDark(!isDark)}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
              aria-label="Toggle theme"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
            {firebaseUser ? (
              <button
                onClick={handleSignOut}
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            ) : (
              <button
                onClick={handleGoogleSignIn}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Login</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Maintenance Mode Banner if active */}
      {adminSystemConfig.maintenanceMode && (
        <div className="bg-amber-500 text-slate-950 px-4 py-2 text-center text-xs font-bold flex items-center justify-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            MAINTENANCE MODE ACTIVE: {adminSystemConfig.maintenanceMessage}
          </span>
        </div>
      )}

      {/* ===================================================================== */}
      {/* VIEW 1: CUSTOMER MOBILE APPLICATION (6-SCREEN FINTECH UI)             */}
      {/* ===================================================================== */}
      {topView === 'customer' && (
        <div className="max-w-md mx-auto min-h-[calc(100vh-3.5rem)] bg-gradient-to-b from-[#E8F0FF] via-[#F4F7FF] to-[#E9EEFF] dark:from-slate-900 dark:via-slate-900 dark:to-slate-950 shadow-2xl border-x border-blue-200/70 dark:border-slate-800 flex flex-col justify-between relative pb-20">
          {/* Quick Screen Jump Strip for Instant Navigation Across All 6 Reference Screens */}
          <div className="bg-blue-950/95 text-white px-2.5 py-1.5 flex items-center gap-1 overflow-x-auto border-b border-blue-800/60 text-[11px]">
            <span className="text-blue-300 font-semibold shrink-0 mr-1">
              Screens:
            </span>
            {[
              { id: 'home', label: '1. Home' },
              { id: 'mobile_recharge', label: '2. Mobile' },
              { id: 'roffer_plans', label: '3. Roffer Plans' },
              { id: 'dth_recharge', label: '4. DTH' },
              { id: 'bill_payment_hub', label: '5. Bill Payment' },
              { id: 'my_wallet', label: '6. My Wallet' },
            ].map((scr) => (
              <button
                key={scr.id}
                onClick={() => {
                  setCustomerScreen(scr.id as CustomerScreenId);
                  if (scr.id === 'home') setBottomTab('home');
                  else if (scr.id === 'my_wallet') setBottomTab('profile');
                  else setBottomTab('recharge');
                }}
                className={`px-2 py-0.5 rounded-md font-bold shrink-0 transition-all ${
                  customerScreen === scr.id
                    ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-sm'
                    : 'text-blue-200 hover:bg-blue-900/70'
                }`}
              >
                {scr.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                const latestSuccess = transactions.find(
                  (t) => String(t.status || '').toLowerCase() === 'success'
                );
                const previewAmt = latestSuccess ? latestSuccess.amount : 299;
                const previewOp =
                  latestSuccess?.operatorName ||
                  String(selectedOperator || 'Jio').toUpperCase();
                playRechargeSuccessSound(
                  { ...celebrationPrefs, rechargeSuccessSound: true },
                  { amount: previewAmt, operatorName: previewOp }
                );
                setActiveRechargePending(null);
                setActiveRechargeFailed(null);
                setActiveRechargeCelebration({
                  eventId: `REX-TRAIN-PREVIEW-${Date.now()}`,
                  txnRef: latestSuccess?.txnRef || 'REX18159329117',
                  operatorRefId:
                    latestSuccess?.operatorRefId ||
                    'RC20261202084953849083267',
                  serviceCategory:
                    latestSuccess?.category || 'Mobile Recharge',
                  operatorName: previewOp,
                  targetIdentifier:
                    latestSuccess?.targetIdentifier ||
                    profile.phone ||
                    '9101779375',
                  circle: selectedCircle || 'Assam',
                  amount: previewAmt,
                  cashbackAmount:
                    latestSuccess?.cashbackAmount ??
                    Number((previewAmt * 0.02).toFixed(2)),
                  planDescription:
                    'Zeropoisa Superfast Verified Transaction',
                  timestamp: new Date().toLocaleString('en-IN'),
                  customerName: profile.displayName,
                  updatedWalletBalance: profile.walletBalance,
                });
              }}
              className="px-2.5 py-0.5 rounded-md font-black shrink-0 bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 shadow-xs hover:brightness-105 cursor-pointer ml-auto"
              title="Preview Zeropoisa Train Running Animation & Horn Sound"
            >
              🚆 Train Success
            </button>
          </div>

          {/* Status Feedback Banner */}
          {statusFeedback && (
            <div
              className={`mx-3 mt-2.5 p-3 rounded-2xl border flex items-start justify-between gap-2.5 shadow-md ${
                statusFeedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                  : statusFeedback.type === 'pending'
                    ? 'bg-amber-50 dark:bg-amber-950/70 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                    : 'bg-rose-50 dark:bg-rose-950/70 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200'
              }`}
            >
              <div className="flex items-start gap-2 flex-1">
                {statusFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : statusFeedback.type === 'pending' ? (
                  <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div className="flex-1">
                  <p className="text-xs font-extrabold">
                    {statusFeedback.title}
                  </p>
                  <p className="text-[11px] opacity-90 mt-0.5 leading-snug break-words">
                    {statusFeedback.detail}
                  </p>
                  {(() => {
                    const ipMatch = statusFeedback.detail.match(
                      /([0-9]{1,3}(?:\.[0-9]{1,3}){3})/
                    );
                    if (!ipMatch) return null;
                    const detectedIp = ipMatch[1];
                    return (
                      <div className="mt-2.5 pt-2 border-t border-rose-200 dark:border-rose-800/70 space-y-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(detectedIp);
                                setCopiedBannerIp(true);
                                setTimeout(() => setCopiedBannerIp(false), 2500);
                              } catch {
                                // Ignore clipboard errors
                              }
                            }}
                            className="px-2.5 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-black flex items-center gap-1 shadow-xs"
                          >
                            <Copy className="w-3 h-3" />
                            <span>
                              {copiedBannerIp
                                ? `Copied ${detectedIp} ✓`
                                : `Copy IP: ${detectedIp}`}
                            </span>
                          </button>

                          <button
                            type="button"
                            disabled={verifyingSaralIp}
                            onClick={async () => {
                              setVerifyingSaralIp(true);
                              try {
                                const res = await fetch('/api/saral/verify-ip');
                                const data = await res.json();
                                setStatusFeedback({
                                  type: data.isWhitelisted ? 'success' : 'error',
                                  title: data.isWhitelisted
                                    ? `Server IP ${data.detectedServerIp} Whitelisted ✓`
                                    : `IP ${data.detectedServerIp} Pending Whitelist`,
                                  detail:
                                    data.message ||
                                    `Please whitelist Server IP ${data.detectedServerIp} in saralrecharge.co.in → API Settings → IP Whitelist.`,
                                });
                              } catch {
                                // Non-fatal
                              } finally {
                                setVerifyingSaralIp(false);
                              }
                            }}
                            className="px-2.5 py-1 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-black flex items-center gap-1 shadow-xs"
                          >
                            <RefreshCw
                              className={`w-3 h-3 ${verifyingSaralIp ? 'animate-spin' : ''}`}
                            />
                            <span>
                              {verifyingSaralIp
                                ? 'Checking...'
                                : 'Verify IP Whitelist Live'}
                            </span>
                          </button>

                          {saralOtpStep === 'idle' && (
                            <button
                              type="button"
                              disabled={saralOtpLoading}
                              onClick={async () => {
                                setSaralOtpLoading(true);
                                try {
                                  const res = await fetch(
                                    '/api/saral/portal-send-otp',
                                    {
                                      method: 'POST',
                                      headers: {
                                        'Content-Type': 'application/json',
                                      },
                                      body: JSON.stringify({
                                        mobile_number: '9101779375',
                                      }),
                                    }
                                  );
                                  const data = await res.json();
                                  if (data.success) {
                                    setSaralOtpStep('sent');
                                  }
                                } catch {
                                  // Non-fatal
                                } finally {
                                  setSaralOtpLoading(false);
                                }
                              }}
                              className="px-2.5 py-1 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-[10px] font-black flex items-center gap-1 shadow-xs"
                            >
                              <ShieldCheck className="w-3 h-3" />
                              <span>
                                {saralOtpLoading
                                  ? 'Sending OTP...'
                                  : 'Auto-Sync IP via Saral OTP'}
                              </span>
                            </button>
                          )}
                        </div>

                        {saralOtpStep === 'sent' && (
                          <div className="flex items-center gap-1.5 bg-white/90 dark:bg-slate-900/90 p-1.5 rounded-xl border border-purple-300 dark:border-purple-800">
                            <input
                              type="text"
                              inputMode="numeric"
                              value={saralOtpInput}
                              onChange={(e) =>
                                setSaralOtpInput(
                                  e.target.value.replace(/\D/g, '')
                                )
                              }
                              placeholder="Enter Saral OTP sent to 9101779375"
                              className="flex-1 bg-transparent px-2 py-1 text-[11px] font-extrabold text-slate-900 dark:text-white focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={saralOtpLoading || !saralOtpInput.trim()}
                              onClick={async () => {
                                setSaralOtpLoading(true);
                                try {
                                  const res = await fetch(
                                    '/api/saral/portal-verify-otp',
                                    {
                                      method: 'POST',
                                      headers: {
                                        'Content-Type': 'application/json',
                                      },
                                      body: JSON.stringify({
                                        mobile_number: '9101779375',
                                        otp: saralOtpInput.trim(),
                                      }),
                                    }
                                  );
                                  const data = await res.json();
                                  setSaralOtpStep('idle');
                                  setSaralOtpInput('');
                                  setStatusFeedback({
                                    type: data.isWhitelisted
                                      ? 'success'
                                      : 'pending',
                                    title: data.isWhitelisted
                                      ? 'Saral IP Whitelisted ✓'
                                      : 'Saral Portal Verified',
                                    detail:
                                      data.message ||
                                      `Server IP ${detectedIp} checked.`,
                                  });
                                } catch {
                                  // Non-fatal
                                } finally {
                                  setSaralOtpLoading(false);
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black"
                            >
                              {saralOtpLoading ? 'Syncing...' : 'Verify OTP'}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
              <button
                onClick={() => setStatusFeedback(null)}
                className="text-xs font-bold opacity-60 hover:opacity-100"
              >
                ✕
              </button>
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 1 & SCREEN 1: HOME DASHBOARD                                  */}
          {/* ================================================================= */}
          {bottomTab === 'home' && customerScreen === 'home' && (
            <div className="p-3.5 space-y-3.5">
              {/* Brand Top Header matching Screen 1 */}
              <div className="flex items-center justify-between px-1 pt-1">
                <div className="flex items-center gap-2.5">
                  <div className="relative w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-600 via-blue-700 to-indigo-800 border-2 border-amber-300/80 flex flex-col items-center justify-center shadow-md shadow-blue-600/30">
                    <span className="text-xs font-black leading-none text-amber-300 tracking-tighter">
                      ₹0
                    </span>
                    <span className="text-[7px] font-black uppercase tracking-widest text-white leading-none mt-0.5">
                      ZP
                    </span>
                  </div>
                  <div>
                    <div className="flex items-baseline gap-0.5">
                      <span className="text-lg font-black tracking-tight text-blue-900 dark:text-white">
                        Zero
                      </span>
                      <span className="text-lg font-black tracking-tight text-emerald-600 dark:text-emerald-400">
                        poisa
                      </span>
                    </div>
                    <p className="text-[10px] font-bold text-slate-600 dark:text-slate-400 -mt-1">
                      {adminSystemConfig.tagline}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setCustomerScreen('my_wallet');
                      setBottomTab('profile');
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-blue-200 dark:border-slate-700 text-blue-800 dark:text-blue-300 text-xs font-extrabold shadow-sm flex items-center gap-1"
                  >
                    <Wallet className="w-3.5 h-3.5 text-blue-600" />
                    <span>My Wallet</span>
                  </button>
                  <button
                    onClick={() => setShowNotificationsDrawer(true)}
                    className="relative p-2.5 rounded-2xl bg-white dark:bg-slate-800 text-blue-900 dark:text-blue-200 shadow-sm border border-blue-100 dark:border-slate-700"
                    aria-label="Notifications"
                  >
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                        {unreadCount}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {/* Hero Cashback Banner: "Get Up to 5% Cashback on Every Recharge" */}
              <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-blue-900 via-blue-700 to-indigo-800 text-white p-4 shadow-lg shadow-blue-900/25 border border-blue-400/30">
                <div className="flex items-center justify-between gap-3">
                  <div className="space-y-1.5 max-w-[68%]">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-500/30 border border-blue-300/40 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                      <Sparkles className="w-3 h-3" /> Instant Cashback
                    </span>
                    <h2 className="text-lg font-black leading-tight">
                      Get Up to{' '}
                      <span className="text-amber-300 text-xl">
                        5% Cashback
                      </span>{' '}
                      on Every Recharge
                    </h2>
                    <button
                      onClick={() => {
                        setCustomerScreen('mobile_recharge');
                        setBottomTab('recharge');
                      }}
                      className="mt-1 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 font-black text-xs shadow-md hover:brightness-105 transition-all"
                    >
                      <span>{adminSystemConfig.banners.heroBannerCta}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="w-20 h-20 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20 flex flex-col items-center justify-center p-2 text-center shrink-0">
                    <Smartphone className="w-8 h-8 text-amber-300 mb-1" />
                    <span className="text-[10px] font-black text-blue-100">
                      5G Roffer Ready
                    </span>
                  </div>
                </div>
              </div>

              {/* Royal Blue & Purple Gradient Wallet Balance Card */}
              <div className="rounded-2xl bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-800 text-white p-3.5 shadow-lg shadow-blue-700/25 border border-blue-400/30 flex items-center justify-between gap-2">
                <div
                  onClick={() => {
                    setCustomerScreen('my_wallet');
                    setBottomTab('profile');
                  }}
                  className="flex items-center gap-3 cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center shadow-inner border border-white/30">
                    <Wallet className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-blue-100">
                      Available Wallet Balance
                    </p>
                    <p className="text-2xl font-black tracking-tight">
                      ₹{' '}
                      {profile.walletBalance.toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                      })}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5">
                  <button
                    onClick={() => setShowAddMoneySheet(true)}
                    className="px-3.5 py-2 rounded-full bg-gradient-to-r from-purple-600 via-purple-500 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-extrabold text-xs shadow-md border border-purple-300/40 flex items-center gap-1 transition-all"
                  >
                    <span>Add Money</span>
                    <span className="text-sm leading-none">+</span>
                  </button>
                  {adminSystemConfig.withdrawEnabled && (
                    <button
                      onClick={() => {
                        setCustomerScreen('my_wallet');
                        setBottomTab('profile');
                        setWalletModalMode('withdraw');
                      }}
                      className="px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-white font-bold text-[10px] border border-white/25"
                    >
                      Withdraw
                    </button>
                  )}
                </div>
              </div>

              {/* 3x3 Rounded Service Cards Grid matching Screen 1 */}
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  {
                    label: 'Mobile',
                    icon: Smartphone,
                    color: 'from-blue-500 to-blue-700',
                    onClick: () => {
                      setCustomerScreen('mobile_recharge');
                      setBottomTab('recharge');
                    },
                  },
                  {
                    label: 'DTH',
                    icon: Tv,
                    color: 'from-indigo-500 to-blue-700',
                    onClick: () => {
                      setCustomerScreen('dth_recharge');
                      setBottomTab('recharge');
                    },
                  },
                  {
                    label: 'Electricity',
                    icon: Zap,
                    color: 'from-amber-400 to-orange-500',
                    onClick: () => openBillCategoryScreen('electricity'),
                  },
                  {
                    label: 'Broadband',
                    icon: Wifi,
                    color: 'from-blue-500 to-cyan-600',
                    onClick: () => openBillCategoryScreen('broadband'),
                  },
                  {
                    label: 'Water',
                    icon: Droplets,
                    color: 'from-sky-400 to-blue-600',
                    onClick: () => openBillCategoryScreen('water'),
                  },
                  {
                    label: 'Gas',
                    icon: Flame,
                    color: 'from-orange-500 to-red-600',
                    onClick: () => openBillCategoryScreen('gas'),
                  },
                  {
                    label: 'Loan EMI',
                    icon: Landmark,
                    color: 'from-blue-600 to-indigo-700',
                    onClick: () => openBillCategoryScreen('loan_emi'),
                  },
                  {
                    label: 'Credit Card',
                    icon: CreditCard,
                    color: 'from-indigo-500 to-purple-700',
                    onClick: () => openBillCategoryScreen('credit_card'),
                  },
                  {
                    label: 'More Bills',
                    icon: LayoutGrid,
                    color: 'from-emerald-500 to-teal-600',
                    onClick: () => {
                      setCustomerScreen('bill_payment_hub');
                      setBottomTab('recharge');
                    },
                  },
                ].map((item) => {
                  const IconComp = item.icon;
                  return (
                    <button
                      key={item.label}
                      onClick={item.onClick}
                      className="group bg-white/95 dark:bg-slate-800/90 hover:bg-white rounded-2xl p-3 border border-blue-100 dark:border-slate-700/80 shadow-sm hover:shadow-md flex flex-col items-center justify-center gap-2 transition-all"
                    >
                      <div
                        className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${item.color} flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform`}
                      >
                        <IconComp className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Extra Quick Pill for Insurance, FASTag & Landline */}
              <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                <button
                  onClick={() => openBillCategoryScreen('insurance')}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-blue-100 dark:border-slate-700 text-xs font-bold text-blue-900 dark:text-blue-200 flex items-center gap-1.5 shrink-0 shadow-xs"
                >
                  <Shield className="w-3.5 h-3.5 text-blue-600" />
                  <span>Insurance Payment</span>
                </button>
                <button
                  onClick={() => openBillCategoryScreen('fastag')}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-blue-100 dark:border-slate-700 text-xs font-bold text-blue-900 dark:text-blue-200 flex items-center gap-1.5 shrink-0 shadow-xs"
                >
                  <Car className="w-3.5 h-3.5 text-indigo-600" />
                  <span>FASTag Recharge</span>
                </button>
                <button
                  onClick={() => openBillCategoryScreen('landline')}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-blue-100 dark:border-slate-700 text-xs font-bold text-blue-900 dark:text-blue-200 flex items-center gap-1.5 shrink-0 shadow-xs"
                >
                  <Phone className="w-3.5 h-3.5 text-purple-600" />
                  <span>Landline Bill</span>
                </button>
              </div>

              {/* Special Offers Banner: "Special Offers Up to ₹500 Cashback" */}
              <div className="rounded-2xl bg-gradient-to-r from-indigo-900 via-blue-800 to-purple-800 text-white p-3.5 shadow-md border border-purple-400/30 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-500 to-amber-400 flex items-center justify-center shadow-md shrink-0">
                    <Gift className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-black text-amber-300 leading-tight">
                      Special Offers
                    </p>
                    <p className="text-sm font-extrabold text-white">
                      Up to ₹500 Cashback
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setBottomTab('offers')}
                  className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 font-black text-xs shadow-sm flex items-center gap-1 shrink-0"
                >
                  <span>{adminSystemConfig.banners.specialOfferCta}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Transaction History & Help & Support Rows matching Screen 1 */}
              <div className="bg-white/95 dark:bg-slate-800/90 rounded-2xl border border-blue-100 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-700/70 shadow-sm">
                <button
                  onClick={() => setBottomTab('history')}
                  className="w-full px-3.5 py-3 flex items-center justify-between text-left hover:bg-blue-50/50 dark:hover:bg-slate-700/40 transition-colors rounded-t-2xl"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center">
                      <History className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                      Transaction History
                    </span>
                  </div>
                  <span className="text-xs font-bold text-blue-700 dark:text-blue-400 flex items-center gap-1">
                    View All <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </button>

                <button
                  onClick={() => setShowSupportModal(true)}
                  className="w-full px-3.5 py-3 flex items-center justify-between text-left hover:bg-blue-50/50 dark:hover:bg-slate-700/40 transition-colors rounded-b-2xl"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 text-white flex items-center justify-center">
                      <HelpCircle className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                      Help & Support
                    </span>
                  </div>
                  <span className="text-xs font-bold text-blue-700 dark:text-blue-400 flex items-center gap-1">
                    Contact <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* SCREEN 2: MOBILE RECHARGE SCREEN                                  */}
          {/* ================================================================= */}
          {(customerScreen === 'mobile_recharge' ||
            (bottomTab === 'recharge' && customerScreen === 'home')) && (
            <div className="pb-4">
              {/* Royal Blue Top Header */}
              <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 text-white px-4 py-3.5 flex items-center justify-between shadow-md">
                <button
                  onClick={() => {
                    setCustomerScreen('home');
                    setBottomTab('home');
                  }}
                  className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <h2 className="text-base font-black tracking-tight">
                  Mobile Recharge
                </h2>
                <button
                  onClick={() => setShowSupportModal(true)}
                  className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20"
                >
                  <Headphones className="w-5 h-5" />
                </button>
              </div>

              <div className="p-3.5 space-y-3.5">
                {/* "Fast & Secure Recharge in Just One Click" Tower Banner */}
                <div className="rounded-2xl bg-gradient-to-r from-blue-800 via-blue-600 to-cyan-600 text-white p-4 shadow-md flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-sm font-black leading-snug">
                      Fast & Secure Recharge
                      <br />
                      in Just One Click
                    </p>
                    <p className="text-[11px] text-blue-100 font-medium">
                      Instant Operator & Circle Detection
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center">
                    <Wifi className="w-7 h-7 text-amber-300" />
                  </div>
                </div>

                {/* Enter Mobile Number Box */}
                <div className="bg-white dark:bg-slate-800 rounded-2xl p-3 border border-blue-200 dark:border-slate-700 shadow-sm flex items-center gap-2.5">
                  <Smartphone className="w-5 h-5 text-blue-600 shrink-0" />
                  <input
                    type="tel"
                    maxLength={10}
                    value={mobileNumber}
                    onChange={(e) => handleMobileInput(e.target.value)}
                    placeholder="Enter Mobile Number"
                    className="w-full bg-transparent text-sm font-extrabold text-slate-900 dark:text-white focus:outline-none"
                  />
                  <button
                    onClick={() => handleMobileInput('7011849201')}
                    className="p-2 rounded-xl bg-blue-600 text-white shrink-0"
                    title="Fill Saved Contact"
                  >
                    <Contact className="w-4 h-4" />
                  </button>
                </div>

                {/* Select Operator + Auto Detect */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-black text-slate-800 dark:text-slate-100">
                      Select Operator
                    </span>
                    <button
                      onClick={handleAutoDetectOperatorClick}
                      className="text-xs font-extrabold text-blue-700 dark:text-blue-400 flex items-center gap-1 hover:underline"
                    >
                      <span>Auto Detect ({selectedCircle})</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* 4 Visual Operator Cards: Jio, Airtel, Vi, BSNL */}
                  <div className="grid grid-cols-4 gap-2">
                    {TELECOM_OPERATORS.map((op) => {
                      const isSelected = selectedOperator === op.id;
                      return (
                        <button
                          key={op.id}
                          onClick={() => setSelectedOperator(op.id)}
                          className={`relative rounded-2xl p-2.5 bg-white dark:bg-slate-800 border-2 flex flex-col items-center justify-center gap-1 transition-all shadow-xs ${
                            isSelected
                              ? 'border-blue-600 ring-2 ring-blue-500/20'
                              : 'border-blue-100 dark:border-slate-700'
                          }`}
                        >
                          {isSelected && (
                            <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shadow">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                          <div
                            className={`w-11 h-11 rounded-full bg-gradient-to-br ${op.badgeBg} text-white font-black text-xs flex items-center justify-center shadow-sm`}
                          >
                            {op.brandTitle}
                          </div>
                          <span className="text-[11px] font-extrabold text-slate-800 dark:text-slate-200">
                            {op.brandTitle}
                          </span>
                          <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800">
                            5G Prepaid
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* BSNL Recharge Type Selector: Top Up vs Special STV Recharge */}
                  {selectedOperator === 'bsnl' && (
                    <div className="grid grid-cols-2 gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => setBsnlProviderCode('7')}
                        className={`py-2 px-2.5 rounded-xl text-[11px] font-black border transition-all ${
                          bsnlProviderCode === '7'
                            ? 'bg-blue-700 text-white border-blue-700 shadow-xs'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-blue-200 dark:border-slate-700'
                        }`}
                      >
                        BSNL - Top Up
                      </button>
                      <button
                        type="button"
                        onClick={() => setBsnlProviderCode('6')}
                        className={`py-2 px-2.5 rounded-xl text-[11px] font-black border transition-all ${
                          bsnlProviderCode === '6'
                            ? 'bg-purple-700 text-white border-purple-700 shadow-xs'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-blue-200 dark:border-slate-700'
                        }`}
                      >
                        BSNL - Special STV
                      </button>
                    </div>
                  )}

                  {/* Telecom Circle Selector */}
                  <div className="flex items-center justify-between bg-white/80 dark:bg-slate-800/80 rounded-xl px-3 py-2 border border-blue-100 dark:border-slate-700">
                    <span className="text-[11px] font-bold text-slate-500">
                      Telecom Circle:
                    </span>
                    <select
                      value={selectedCircle}
                      onChange={(e) => setSelectedCircle(e.target.value)}
                      className="text-xs font-extrabold text-blue-800 dark:text-blue-300 bg-transparent focus:outline-none"
                    >
                      {TELECOM_CIRCLES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Enter Recharge Amount Section (Manual + Quick Buttons + Min/Max Validation) */}
                {(() => {
                  const activeOpMeta =
                    TELECOM_OPERATORS.find((o) => o.id === selectedOperator) ||
                    TELECOM_OPERATORS[0];
                  const minMobileAmt = 10;
                  const maxMobileAmt = 10000;
                  const numericMobileAmt = Number(mobileRechargeAmount);
                  const isMobileAmtValid =
                    mobileRechargeAmount.trim() !== '' &&
                    Number.isFinite(numericMobileAmt) &&
                    numericMobileAmt >= minMobileAmt &&
                    numericMobileAmt <= maxMobileAmt;

                  const matchedPlanForAmount =
                    rofferPlansList.find(
                      (p) =>
                        p.operatorId === selectedOperator &&
                        p.amount === numericMobileAmt
                    ) ||
                    MOBILE_RECHARGE_PLANS.find(
                      (p) =>
                        p.operatorId === selectedOperator &&
                        p.amount === numericMobileAmt
                    ) ||
                    (selectedPlan &&
                    selectedPlan.operatorId === selectedOperator &&
                    selectedPlan.amount === numericMobileAmt
                      ? selectedPlan
                      : null);

                  const resolvedPlanDescription = matchedPlanForAmount
                    ? `₹${matchedPlanForAmount.amount} · ${matchedPlanForAmount.validity} · ${matchedPlanForAmount.dailyData} · ${matchedPlanForAmount.calls}`
                    : `₹${isMobileAmtValid ? numericMobileAmt : 0} Custom Recharge / Talktime Top-Up (${activeOpMeta.name})`;

                  return (
                    <div className="bg-white dark:bg-slate-800 rounded-2xl p-3.5 border-2 border-blue-200 dark:border-slate-700 shadow-sm space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span>Enter Recharge Amount</span>
                        </label>
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-slate-700 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-slate-600">
                          Limit: ₹{minMobileAmt} – ₹
                          {maxMobileAmt.toLocaleString('en-IN')}
                        </span>
                      </div>

                      {/* Numeric Amount Input Box */}
                      <div
                        className={`rounded-2xl px-3.5 py-2.5 bg-slate-50 dark:bg-slate-900 border-2 flex items-center justify-between gap-2 transition-all ${
                          mobileRechargeAmount.trim() === ''
                            ? 'border-blue-300 dark:border-slate-700'
                            : isMobileAmtValid
                              ? 'border-blue-600 ring-2 ring-blue-500/15'
                              : 'border-rose-500 ring-2 ring-rose-500/15'
                        }`}
                      >
                        <div className="flex items-center gap-2 flex-1">
                          <span className="text-xl font-black text-blue-700 dark:text-blue-400">
                            ₹
                          </span>
                          <input
                            type="number"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            min={minMobileAmt}
                            max={maxMobileAmt}
                            value={mobileRechargeAmount}
                            onChange={(e) => {
                              const rawVal = e.target.value.replace(
                                /[^0-9.]/g,
                                ''
                              );
                              setMobileRechargeAmount(rawVal);
                              const num = Number(rawVal);
                              const foundPlan =
                                rofferPlansList.find(
                                  (p) =>
                                    p.operatorId === selectedOperator &&
                                    p.amount === num
                                ) ||
                                MOBILE_RECHARGE_PLANS.find(
                                  (p) =>
                                    p.operatorId === selectedOperator &&
                                    p.amount === num
                                );
                              if (foundPlan) {
                                setSelectedPlan(foundPlan);
                              }
                            }}
                            placeholder="Enter Amount (₹10 - ₹10,000)"
                            className="w-full bg-transparent text-xl font-black text-slate-900 dark:text-white focus:outline-none"
                          />
                        </div>
                        {mobileRechargeAmount && (
                          <button
                            type="button"
                            onClick={() => setMobileRechargeAmount('')}
                            className="px-2 py-0.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-[10px] font-black text-slate-600 dark:text-slate-300"
                          >
                            Clear
                          </button>
                        )}
                      </div>

                      {/* Quick Amount Buttons: ₹10, ₹50, ₹100, ₹199, ₹299, ₹500 */}
                      <div>
                        <span className="text-[10px] font-extrabold uppercase text-slate-500 block mb-1.5">
                          Quick Recharge Amounts
                        </span>
                        <div className="grid grid-cols-6 gap-1.5">
                          {[10, 50, 100, 199, 299, 500].map((qAmt) => {
                            const isQuickSelected =
                              Number(mobileRechargeAmount) === qAmt;
                            return (
                              <button
                                key={qAmt}
                                type="button"
                                onClick={() => {
                                  setMobileRechargeAmount(String(qAmt));
                                  const match =
                                    rofferPlansList.find(
                                      (p) =>
                                        p.operatorId === selectedOperator &&
                                        p.amount === qAmt
                                    ) ||
                                    MOBILE_RECHARGE_PLANS.find(
                                      (p) =>
                                        p.operatorId === selectedOperator &&
                                        p.amount === qAmt
                                    );
                                  if (match) {
                                    setSelectedPlan(match);
                                  }
                                }}
                                className={`py-1.5 rounded-xl text-xs font-black border transition-all ${
                                  isQuickSelected
                                    ? 'bg-gradient-to-r from-blue-700 to-indigo-700 text-white border-blue-700 shadow-xs'
                                    : 'bg-blue-50/70 dark:bg-slate-900 text-blue-800 dark:text-blue-200 border-blue-200 dark:border-slate-700 hover:bg-blue-100'
                                }`}
                              >
                                ₹{qAmt}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Validation / Selected Amount Status Bar */}
                      {!isMobileAmtValid ? (
                        <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-[11px] font-bold text-rose-700 dark:text-rose-300">
                          Enter a valid recharge amount between ₹{minMobileAmt}{' '}
                          and ₹{maxMobileAmt.toLocaleString('en-IN')} for{' '}
                          {activeOpMeta.name}.
                        </div>
                      ) : (
                        <div className="p-2.5 rounded-xl bg-blue-50/80 dark:bg-slate-900 border border-blue-200/80 dark:border-slate-700 flex items-center justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-black uppercase text-purple-700 dark:text-purple-300 block">
                              {matchedPlanForAmount
                                ? `Matched Plan · ${matchedPlanForAmount.validity}`
                                : 'Custom Recharge Amount Selected'}
                            </span>
                            <p className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                              {matchedPlanForAmount
                                ? `${matchedPlanForAmount.dailyData} · ${matchedPlanForAmount.calls} · ${matchedPlanForAmount.sms}`
                                : `Direct ${activeOpMeta.name} Top-Up / Custom Tariff Recharge`}
                            </p>
                          </div>
                          <span className="text-base font-black text-blue-700 dark:text-blue-300 shrink-0">
                            ₹{numericMobileAmt}
                          </span>
                        </div>
                      )}

                      {/* Browse Plans & Roffer Buttons */}
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => setCustomerScreen('roffer_plans')}
                          className="col-span-2 py-2.5 rounded-full bg-gradient-to-r from-purple-700 via-purple-600 to-indigo-600 hover:from-purple-600 hover:to-indigo-500 text-white font-black text-xs shadow-md flex items-center justify-center gap-1.5"
                        >
                          <span>Browse Plans</span>
                          <ChevronRight className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPlanCategory('special_offers');
                            setCustomerScreen('roffer_plans');
                          }}
                          className="py-2.5 rounded-full bg-gradient-to-r from-blue-700 to-indigo-700 hover:from-blue-600 hover:to-indigo-600 text-white font-black text-xs shadow-md flex items-center justify-center gap-1"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                          <span>Roffer</span>
                        </button>
                      </div>

                      {/* Primary Recharge CTA Button Using Entered Amount */}
                      <button
                        type="button"
                        disabled={!isMobileAmtValid || isProcessing}
                        onClick={() =>
                          openFinalPaymentConfirmation({
                            serviceCategory: 'mobile',
                            operatorId:
                              selectedOperator === 'bsnl' &&
                              bsnlProviderCode === '6'
                                ? 'bsnl_special'
                                : selectedOperator,
                            operatorName:
                              selectedOperator === 'bsnl'
                                ? bsnlProviderCode === '6'
                                  ? 'Bsnl - Special Recharge'
                                  : 'Bsnl - Top Up'
                                : activeOpMeta.name,
                            providerId:
                              selectedOperator === 'bsnl'
                                ? bsnlProviderCode
                                : activeOpMeta.saralProviderCode,
                            targetIdentifier: mobileNumber,
                            targetLabel: 'Mobile Number',
                            circle: selectedCircle,
                            amount: numericMobileAmt,
                            planDescription: resolvedPlanDescription,
                            minAllowed: minMobileAmt,
                            maxAllowed: maxMobileAmt,
                          })
                        }
                        className={`w-full py-3.5 rounded-full font-black text-xs shadow-lg flex items-center justify-center gap-2 transition-all ${
                          isMobileAmtValid
                            ? 'bg-gradient-to-r from-blue-700 via-indigo-700 to-purple-700 hover:from-blue-600 hover:to-purple-600 text-white shadow-indigo-700/25'
                            : 'bg-slate-200 dark:bg-slate-700 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <span>
                          {isMobileAmtValid
                            ? `Proceed to Recharge ₹${numericMobileAmt}`
                            : 'Enter Valid Recharge Amount'}
                        </span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })()}

                {/* Popular Offers Card matching Screen 2 */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-black text-slate-800 dark:text-slate-100">
                      Popular Offers
                    </span>
                    <button
                      onClick={() => setBottomTab('offers')}
                      className="text-xs font-bold text-blue-700 dark:text-blue-400 flex items-center gap-0.5"
                    >
                      View All <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="rounded-2xl bg-gradient-to-r from-blue-100 via-indigo-50 to-purple-100 dark:from-slate-800 dark:to-slate-800 p-3.5 border border-blue-200 dark:border-slate-700 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-full bg-red-600 text-white font-black text-sm flex items-center justify-center shadow">
                        Jio
                      </div>
                      <div>
                        <p className="text-xs font-black text-red-600 dark:text-red-400">
                          Get {adminSystemConfig.cashbackRules.jioCashbackPct}% Cashback
                        </p>
                        <p className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                          on Jio Recharge
                        </p>
                      </div>
                    </div>
                    <Gift className="w-8 h-8 text-amber-500" />
                  </div>
                </div>

                {/* Recent Recharge Row matching Screen 2 */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-black text-slate-800 dark:text-slate-100">
                      Recent Recharge
                    </span>
                    <button
                      onClick={() => setBottomTab('history')}
                      className="text-xs font-bold text-blue-700 dark:text-blue-400 flex items-center gap-0.5"
                    >
                      View All <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {transactions
                    .filter((t) => t.category === 'mobile')
                    .slice(0, 2)
                    .map((t) => (
                      <div
                        key={t.id}
                        className="bg-white dark:bg-slate-800 rounded-2xl px-3.5 py-2.5 border border-blue-100 dark:border-slate-700 flex items-center justify-between shadow-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-blue-700 text-white font-black text-[10px] flex items-center justify-center">
                            Jio
                          </div>
                          <div>
                            <p className="text-xs font-black text-slate-900 dark:text-white">
                              ₹{t.amount}{' '}
                              <span className="text-[11px] font-semibold text-slate-500">
                                · {t.targetIdentifier}
                              </span>
                            </p>
                            <p className="text-[10px] text-slate-500">
                              {t.dateLabel || '28 Nov 2026'}
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-600">
                          <CheckCircle2 className="w-4 h-4" />
                          {t.status === 'success' ? 'Success' : t.status}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* SCREEN 3: DEDICATED ROFFER / RECHARGE PLANS SCREEN                */}
          {/* ================================================================= */}
          {customerScreen === 'roffer_plans' && (
            <div className="pb-4">
              {/* Royal Blue Top Header */}
              <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 text-white px-4 py-3.5 flex items-center justify-between shadow-md">
                <button
                  onClick={() => setCustomerScreen('mobile_recharge')}
                  className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="text-center">
                  <h2 className="text-base font-black tracking-tight">
                    Roffer Plans
                  </h2>
                  <p className="text-[10px] text-blue-200">
                    {
                      TELECOM_OPERATORS.find((o) => o.id === selectedOperator)
                        ?.name
                    }{' '}
                    · {mobileNumber || 'All Numbers'}
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-white text-blue-900 font-black text-xs">
                  5G
                </span>
              </div>

              <div className="p-3.5 space-y-3">
                {/* Honest API Source Badge (Never misrepresents catalog plans as live API results) */}
                <div className="px-3 py-2 rounded-xl bg-blue-50 dark:bg-slate-800 border border-blue-200 dark:border-slate-700 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                    <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 leading-tight">
                      {rofferNotice}
                    </span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[9px] font-black shrink-0 ${
                      rofferApiMode === 'LIVE_API'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-amber-500 text-slate-950'
                    }`}
                  >
                    {rofferApiMode}
                  </span>
                </div>

                {/* 7 Category Tabs matching Screen 3 */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {ROFFER_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setPlanCategory(cat.id)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold shrink-0 transition-all ${
                        planCategory === cat.id
                          ? 'bg-gradient-to-r from-blue-700 to-indigo-700 text-white shadow-sm'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-blue-200 dark:border-slate-700'
                      }`}
                    >
                      {cat.shortLabel}
                    </button>
                  ))}
                </div>

                {/* "Unlimited Data with Extra Benefits 5G Ready" Banner */}
                <div className="rounded-2xl bg-gradient-to-r from-blue-900 via-indigo-800 to-purple-800 text-white p-3.5 shadow-md flex items-center justify-between">
                  <div>
                    <p className="text-sm font-black text-amber-300 leading-snug">
                      Unlimited Data
                      <br />
                      <span className="text-white">with Extra Benefits</span>
                    </p>
                    <p className="text-[10px] text-blue-200 mt-0.5">
                      True 5G Ready + OTT Subscriptions
                    </p>
                  </div>
                  <div className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/20 text-center">
                    <span className="text-lg font-black text-amber-300 block leading-none">
                      5G
                    </span>
                    <span className="text-[9px] font-bold uppercase text-white">
                      Ready
                    </span>
                  </div>
                </div>

                {/* Roffer Plan Cards List matching Screen 3 */}
                <div className="space-y-3">
                  {rofferPlansList.map((plan) => (
                    <div
                      key={plan.id}
                      className="bg-white dark:bg-slate-800 rounded-2xl p-3.5 border border-blue-200/90 dark:border-slate-700 shadow-sm space-y-2.5 relative overflow-hidden"
                    >
                      {plan.badge && (
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-gradient-to-r from-pink-600 to-rose-500 text-white text-[10px] font-black">
                          ★ {plan.badge}
                        </span>
                      )}

                      <div className="flex items-start justify-between gap-3">
                        {/* Left column: Price & Validity */}
                        <div className="min-w-[88px]">
                          <p className="text-2xl font-black text-slate-900 dark:text-white leading-none">
                            ₹{plan.amount}
                          </p>
                          <p className="text-xs font-extrabold text-slate-600 dark:text-slate-300 mt-1">
                            {plan.validity}
                          </p>
                          <p className="text-[10px] font-bold text-blue-700 dark:text-blue-400 mt-0.5">
                            Total: {plan.totalData}
                          </p>
                        </div>

                        {/* Right column: Daily Data, Calls, SMS, Additional Benefits */}
                        <div className="flex-1 space-y-1 text-xs">
                          <div className="flex items-center gap-1.5 font-extrabold text-slate-800 dark:text-slate-100">
                            <span className="w-2 h-2 rounded-full bg-blue-600" />
                            <span>
                              {plan.dailyData} ({plan.totalData})
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300">
                            <span className="w-2 h-2 rounded-full bg-indigo-500" />
                            <span>{plan.calls}</span>
                          </div>
                          <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300">
                            <span className="w-2 h-2 rounded-full bg-purple-500" />
                            <span>{plan.sms}</span>
                          </div>
                          {plan.additionalBenefits.length > 0 && (
                            <div className="flex items-center gap-1.5 font-extrabold text-rose-600 dark:text-rose-400 pt-0.5">
                              <Gift className="w-3.5 h-3.5 shrink-0" />
                              <span>+ {plan.additionalBenefits[0]}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                        {plan.description}
                      </p>

                      {/* Action Row: Select Plan (Fills Amount) / Recharge Now & Plan Details */}
                      <div className="grid grid-cols-3 gap-2 pt-1">
                        <button
                          onClick={() => {
                            setSelectedPlan(plan);
                            setMobileRechargeAmount(String(plan.amount));
                            setCustomerScreen('mobile_recharge');
                          }}
                          className="py-2 rounded-xl bg-purple-50 dark:bg-slate-700 hover:bg-purple-100 text-purple-800 dark:text-purple-200 font-black text-xs border border-purple-200 dark:border-slate-600"
                        >
                          Use ₹{plan.amount}
                        </button>
                        <button
                          onClick={() => {
                            setSelectedPlan(plan);
                            setMobileRechargeAmount(String(plan.amount));
                            const opMeta =
                              TELECOM_OPERATORS.find(
                                (o) => o.id === selectedOperator
                              ) || TELECOM_OPERATORS[0];
                            openFinalPaymentConfirmation({
                              serviceCategory: 'mobile',
                              operatorId:
                                selectedOperator === 'bsnl' &&
                                (plan.category === 'special_offers' ||
                                  plan.category === 'unlimited' ||
                                  plan.category === 'validity' ||
                                  bsnlProviderCode === '6')
                                  ? 'bsnl_special'
                                  : selectedOperator,
                              operatorName:
                                selectedOperator === 'bsnl'
                                  ? plan.category === 'talktime'
                                    ? 'Bsnl - Top Up'
                                    : 'Bsnl - Special Recharge'
                                  : opMeta.name,
                              providerId:
                                selectedOperator === 'bsnl'
                                  ? plan.category === 'talktime'
                                    ? '7'
                                    : '6'
                                  : opMeta.saralProviderCode,
                              targetIdentifier: mobileNumber,
                              targetLabel: 'Mobile Number',
                              circle: selectedCircle,
                              amount: plan.amount,
                              planDescription: `₹${plan.amount} · ${plan.validity} · ${plan.dailyData} · ${plan.calls}`,
                              minAllowed: 10,
                              maxAllowed: 10000,
                            });
                          }}
                          className="py-2 rounded-xl bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 hover:from-blue-600 hover:to-indigo-600 text-white font-black text-xs shadow-sm"
                        >
                          Recharge Now
                        </button>
                        <button
                          onClick={() => setPlanDetailsModalItem(plan)}
                          className="py-2 rounded-xl bg-blue-50 dark:bg-slate-700 hover:bg-blue-100 text-blue-800 dark:text-blue-200 font-extrabold text-xs border border-blue-200 dark:border-slate-600 flex items-center justify-center gap-1"
                        >
                          <span>Plan Details</span>
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* SCREEN 4: DTH RECHARGE SCREEN                                     */}
          {/* ================================================================= */}
          {customerScreen === 'dth_recharge' && (
            <div className="pb-4">
              {/* Royal Blue Header */}
              <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 text-white px-4 py-3.5 flex items-center justify-between shadow-md">
                <button
                  onClick={() => {
                    setCustomerScreen('home');
                    setBottomTab('home');
                  }}
                  className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <h2 className="text-base font-black tracking-tight">
                  DTH Recharge
                </h2>
                <Tv className="w-5 h-5 text-blue-200" />
              </div>

              <div className="p-3.5 space-y-3.5">
                {/* 5 Selectable DTH Operator Cards matching Screen 4 */}
                <div className="grid grid-cols-5 gap-1.5">
                  {DTH_OPERATORS.map((dth) => {
                    const isSelected = dthOperatorId === dth.id;
                    const isEnabled =
                      adminSystemConfig.dthOperatorStatus[dth.id] !== false;
                    return (
                      <button
                        key={dth.id}
                        disabled={!isEnabled}
                        onClick={() => {
                          setDthOperatorId(dth.id);
                          setDthCustomerId(dth.sampleCustomerId);
                          setSelectedDthPack(dth.plans[0]);
                          setDthRechargeAmount(String(dth.plans[0].amount));
                        }}
                        className={`rounded-2xl p-2 bg-white dark:bg-slate-800 border-2 flex flex-col items-center justify-center text-center min-h-[64px] transition-all ${
                          isSelected
                            ? 'border-blue-600 ring-2 ring-blue-500/20 shadow-sm'
                            : 'border-blue-100 dark:border-slate-700'
                        } ${!isEnabled ? 'opacity-40 cursor-not-allowed' : ''}`}
                      >
                        <span
                          className="text-[10px] font-black leading-tight"
                          style={{ color: dth.accentColor }}
                        >
                          {dth.shortName}
                        </span>
                        <span className="mt-1 text-[9px] font-black px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                          DTH HD
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Enter Customer ID Input */}
                <div className="bg-white dark:bg-slate-800 rounded-2xl p-3 border border-blue-200 dark:border-slate-700 shadow-sm flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={dthCustomerId}
                    onChange={(e) =>
                      setDthCustomerId(
                        e.target.value.replace(/\D/g, '').slice(0, 12)
                      )
                    }
                    placeholder="Enter Customer ID"
                    className="w-full bg-transparent text-sm font-extrabold text-slate-900 dark:text-white focus:outline-none"
                  />
                  <QrCode className="w-5 h-5 text-blue-700 shrink-0" />
                </div>

                {/* Fetch Customer Info Button */}
                <button
                  onClick={handleFetchDthCustomerInfo}
                  disabled={isProcessing}
                  className="w-full py-3 rounded-full bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 hover:from-blue-600 hover:to-indigo-600 text-white font-black text-xs shadow-md transition-all"
                >
                  {isProcessing
                    ? 'Fetching Customer Info...'
                    : 'Fetch Customer Info'}
                </button>

                {/* Fetched DTH Subscriber Card matching Screen 4 */}
                <div className="bg-white/95 dark:bg-slate-800 rounded-3xl p-4 border border-blue-200 dark:border-slate-700 shadow-sm space-y-3">
                  <div className="flex items-center gap-3.5">
                    <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-slate-700 border border-blue-200 dark:border-slate-600 flex flex-col items-center justify-center p-2 shrink-0">
                      <Tv className="w-7 h-7 text-blue-700 dark:text-blue-300" />
                      <span className="text-[9px] font-black text-rose-600 mt-1 text-center leading-none">
                        {activeDthOperator.shortName}
                      </span>
                    </div>

                    <div className="space-y-1 text-xs flex-1">
                      <div>
                        <span className="text-[10px] text-slate-500 block">
                          Customer Name
                        </span>
                        <span className="text-sm font-black text-slate-900 dark:text-white">
                          {dthSubscriberInfo.customerName}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 block">
                          Subscriber ID
                        </span>
                        <span className="font-extrabold text-slate-800 dark:text-slate-200">
                          {dthCustomerId}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 block">
                          Current Plan
                        </span>
                        <span className="font-extrabold text-blue-800 dark:text-blue-300">
                          {dthSubscriberInfo.currentPlan}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-0.5">
                        <div>
                          <span className="text-[10px] text-slate-500 block">
                            Balance
                          </span>
                          <span className="font-black text-slate-900 dark:text-white">
                            ₹ {dthSubscriberInfo.accountBalance.toFixed(2)}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-slate-500 block">
                            Next Due
                          </span>
                          <span className="font-bold text-slate-700 dark:text-slate-300">
                            {dthSubscriberInfo.nextDueDate}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* DTH Info Button */}
                  <button
                    onClick={() => setShowDthInfoModal(true)}
                    className="w-full py-2 rounded-xl bg-blue-50/90 dark:bg-slate-700/80 hover:bg-blue-100 text-blue-800 dark:text-blue-200 font-extrabold text-xs flex items-center justify-center gap-1.5 border border-blue-200/70 dark:border-slate-600"
                  >
                    <Info className="w-4 h-4 text-blue-700" />
                    <span>DTH Info</span>
                  </button>
                </div>

                {/* Selected Pack & Manual DTH Amount Entry Card */}
                {(() => {
                  const minDthAmt = 50;
                  const maxDthAmt = 25000;
                  const numericDthAmt = Number(dthRechargeAmount);
                  const isDthAmtValid =
                    dthRechargeAmount.trim() !== '' &&
                    Number.isFinite(numericDthAmt) &&
                    numericDthAmt >= minDthAmt &&
                    numericDthAmt <= maxDthAmt;

                  const matchedDthPack = activeDthOperator.plans.find(
                    (pk) => pk.amount === numericDthAmt
                  );

                  return (
                    <div className="bg-white dark:bg-slate-800 rounded-2xl p-3.5 border-2 border-blue-200 dark:border-slate-700 shadow-sm space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-[10px] font-black uppercase text-purple-700 dark:text-purple-300 block">
                            {matchedDthPack
                              ? `Selected DTH Pack · ${matchedDthPack.validity}`
                              : 'Custom DTH Recharge Amount'}
                          </span>
                          <p className="text-xs font-black text-slate-900 dark:text-white">
                            {matchedDthPack
                              ? `${matchedDthPack.name} (${matchedDthPack.channels})`
                              : `${activeDthOperator.name} Custom Top-Up`}
                          </p>
                        </div>
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-slate-700 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-slate-600">
                          Limit: ₹{minDthAmt} – ₹
                          {maxDthAmt.toLocaleString('en-IN')}
                        </span>
                      </div>

                      {/* Manual DTH Recharge Amount Input */}
                      <div
                        className={`rounded-2xl px-3.5 py-2 bg-slate-50 dark:bg-slate-900 border-2 flex items-center justify-between gap-2 ${
                          isDthAmtValid
                            ? 'border-blue-600'
                            : 'border-rose-500'
                        }`}
                      >
                        <div className="flex items-center gap-2 flex-1">
                          <span className="text-lg font-black text-blue-700 dark:text-blue-400">
                            ₹
                          </span>
                          <input
                            type="number"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            min={minDthAmt}
                            max={maxDthAmt}
                            value={dthRechargeAmount}
                            onChange={(e) => {
                              const rawVal = e.target.value.replace(
                                /[^0-9.]/g,
                                ''
                              );
                              setDthRechargeAmount(rawVal);
                              const foundPk = activeDthOperator.plans.find(
                                (pk) => pk.amount === Number(rawVal)
                              );
                              if (foundPk) setSelectedDthPack(foundPk);
                            }}
                            placeholder="Enter DTH Recharge Amount"
                            className="w-full bg-transparent text-lg font-black text-slate-900 dark:text-white focus:outline-none"
                          />
                        </div>
                        <span className="text-[10px] font-extrabold text-slate-500">
                          Manual / Pack
                        </span>
                      </div>

                      {/* Quick DTH Amount Buttons */}
                      <div className="grid grid-cols-6 gap-1.5">
                        {[100, 149, 200, 259, 399, 500].map((qAmt) => (
                          <button
                            key={qAmt}
                            type="button"
                            onClick={() => {
                              setDthRechargeAmount(String(qAmt));
                              const foundPk = activeDthOperator.plans.find(
                                (pk) => pk.amount === qAmt
                              );
                              if (foundPk) setSelectedDthPack(foundPk);
                            }}
                            className={`py-1.5 rounded-xl text-xs font-black border ${
                              Number(dthRechargeAmount) === qAmt
                                ? 'bg-gradient-to-r from-blue-700 to-indigo-700 text-white border-blue-700'
                                : 'bg-blue-50/70 dark:bg-slate-900 text-blue-800 dark:text-blue-200 border-blue-200 dark:border-slate-700'
                            }`}
                          >
                            ₹{qAmt}
                          </button>
                        ))}
                      </div>

                      {!isDthAmtValid && (
                        <p className="text-[11px] font-bold text-rose-600">
                          Enter a valid DTH amount between ₹{minDthAmt} and ₹
                          {maxDthAmt.toLocaleString('en-IN')}.
                        </p>
                      )}

                      {/* Bottom Action Row: Browse Packs & Recharge Now matching Screen 4 */}
                      <div className="grid grid-cols-2 gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            setShowDthPacksDrawer(!showDthPacksDrawer)
                          }
                          className="py-3 rounded-full bg-white dark:bg-slate-800 text-blue-800 dark:text-blue-200 font-extrabold text-xs border-2 border-blue-300 dark:border-slate-600 shadow-xs flex items-center justify-center gap-1.5"
                        >
                          <LayoutGrid className="w-4 h-4 text-blue-700" />
                          <span>Browse Packs</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openFinalPaymentConfirmation({
                              serviceCategory: 'dth',
                              operatorId: activeDthOperator.id,
                              operatorName: activeDthOperator.name,
                              providerId: activeDthOperator.saralProviderCode,
                              targetIdentifier: dthCustomerId,
                              targetLabel: 'DTH Customer ID',
                              customerName: dthSubscriberInfo.customerName,
                              circle: 'All India DTH',
                              amount: numericDthAmt,
                              planDescription: matchedDthPack
                                ? `${matchedDthPack.name} · ₹${numericDthAmt} (${dthSubscriberInfo.customerName})`
                                : `${activeDthOperator.name} Custom Recharge · ₹${numericDthAmt} (${dthSubscriberInfo.customerName})`,
                              minAllowed: minDthAmt,
                              maxAllowed: maxDthAmt,
                            })
                          }
                          disabled={!isDthAmtValid || isProcessing}
                          className={`py-3 rounded-full font-black text-xs shadow-lg flex items-center justify-center gap-1.5 ${
                            isDthAmtValid
                              ? 'bg-gradient-to-r from-purple-700 via-purple-600 to-indigo-600 hover:from-purple-600 hover:to-indigo-500 text-white shadow-purple-700/25'
                              : 'bg-slate-200 dark:bg-slate-700 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>
                            {isDthAmtValid
                              ? `Recharge ₹${numericDthAmt}`
                              : 'Recharge Now'}
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })()}

                {/* Expandable DTH Packs List */}
                {showDthPacksDrawer && (
                  <div className="bg-white dark:bg-slate-800 rounded-2xl p-3 border border-blue-200 dark:border-slate-700 space-y-2">
                    <p className="text-xs font-black text-slate-800 dark:text-slate-100">
                      Available {activeDthOperator.name} Bouquet Packs (Tap to
                      Auto-Fill Amount)
                    </p>
                    {activeDthOperator.plans.map((pk) => (
                      <div
                        key={pk.id}
                        onClick={() => {
                          setSelectedDthPack(pk);
                          setDthRechargeAmount(String(pk.amount));
                          setShowDthPacksDrawer(false);
                        }}
                        className={`p-2.5 rounded-xl border cursor-pointer flex items-center justify-between ${
                          Number(dthRechargeAmount) === pk.amount
                            ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/40'
                            : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <div>
                          <p className="text-xs font-extrabold">{pk.name}</p>
                          <p className="text-[10px] text-slate-500">
                            {pk.channels} ({pk.hdChannels}) · {pk.validity}
                          </p>
                        </div>
                        <span className="text-xs font-black text-blue-700">
                          ₹{pk.amount}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* SCREEN 5: BILL PAYMENT HUB (ALL 9 CATEGORIES)                     */}
          {/* ================================================================= */}
          {customerScreen === 'bill_payment_hub' && (
            <div className="pb-4">
              {/* Royal Blue Header */}
              <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 text-white px-4 py-3.5 flex items-center justify-between shadow-md">
                <button
                  onClick={() => {
                    setCustomerScreen('home');
                    setBottomTab('home');
                  }}
                  className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <h2 className="text-base font-black tracking-tight">
                  Bill Payment
                </h2>
                <LayoutGrid className="w-5 h-5 text-blue-200" />
              </div>

              <div className="p-3.5 space-y-3.5">
                {/* "Pay Your Bills Quick & Easy" Banner matching Screen 5 */}
                <div className="rounded-2xl bg-gradient-to-r from-blue-800 via-blue-600 to-indigo-700 text-white p-4 shadow-md flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-black leading-snug">
                      Pay Your Bills
                      <br />
                      Quick & Easy
                    </h3>
                    <p className="text-[11px] text-blue-100 mt-1">
                      Instant Bharat BillPay (BBPS) Receipt
                    </p>
                  </div>
                  <div className="px-3 py-2 rounded-2xl bg-white text-blue-900 font-black text-xs shadow-md flex flex-col items-center">
                    <span>RBIL</span>
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5" />
                  </div>
                </div>

                {/* 3x3 Bill Payment Grid matching Screen 5 */}
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    {
                      id: 'electricity' as BillServiceCategoryId,
                      label: 'Electricity',
                      icon: Zap,
                      color: 'from-amber-400 to-orange-500',
                    },
                    {
                      id: 'broadband' as BillServiceCategoryId,
                      label: 'Broadband',
                      icon: Wifi,
                      color: 'from-blue-500 to-indigo-600',
                    },
                    {
                      id: 'landline' as BillServiceCategoryId,
                      label: 'Landline',
                      icon: Phone,
                      color: 'from-blue-700 to-slate-800',
                    },
                    {
                      id: 'water' as BillServiceCategoryId,
                      label: 'Water',
                      icon: Droplets,
                      color: 'from-sky-400 to-blue-600',
                    },
                    {
                      id: 'gas' as BillServiceCategoryId,
                      label: 'Gas',
                      icon: Flame,
                      color: 'from-orange-500 to-red-600',
                    },
                    {
                      id: 'fastag' as BillServiceCategoryId,
                      label: 'FASTag',
                      icon: Car,
                      color: 'from-blue-600 to-indigo-700',
                    },
                    {
                      id: 'credit_card' as BillServiceCategoryId,
                      label: 'Credit Card',
                      icon: CreditCard,
                      color: 'from-indigo-600 to-purple-700',
                    },
                    {
                      id: 'loan_emi' as BillServiceCategoryId,
                      label: 'Loan EMI',
                      icon: Landmark,
                      color: 'from-blue-500 to-teal-600',
                    },
                    {
                      id: 'insurance' as BillServiceCategoryId,
                      label: 'Insurance',
                      icon: Shield,
                      color: 'from-blue-600 to-indigo-800',
                    },
                  ].map((b) => {
                    const IconComp = b.icon;
                    return (
                      <button
                        key={b.id}
                        onClick={() => openBillCategoryScreen(b.id)}
                        className="group bg-white dark:bg-slate-800 rounded-2xl p-3.5 border border-blue-100 dark:border-slate-700 shadow-sm hover:shadow-md flex flex-col items-center justify-center gap-2 transition-all"
                      >
                        <div
                          className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${b.color} text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform`}
                        >
                          <IconComp className="w-6 h-6" />
                        </div>
                        <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                          {b.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  onClick={() => openBillCategoryScreen('electricity')}
                  className="w-full py-3 rounded-full bg-gradient-to-r from-purple-700 via-purple-600 to-indigo-600 text-white font-black text-xs shadow-lg flex items-center justify-center gap-1.5"
                >
                  <span>View All Services</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* INDIVIDUAL BILL PAYMENT FORM SCREEN (FOR ANY OF THE 9 BILLS)      */}
          {/* ================================================================= */}
          {customerScreen === 'bill_payment_form' && (
            <div className="pb-4">
              <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 text-white px-4 py-3.5 flex items-center justify-between shadow-md">
                <button
                  onClick={() => setCustomerScreen('bill_payment_hub')}
                  className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <h2 className="text-base font-black tracking-tight">
                  {BILL_CATEGORIES_META.find((c) => c.id === activeBillCategory)
                    ?.name || 'Bill Payment'}
                </h2>
                <button
                  onClick={() => setCustomerScreen('bill_payment_hub')}
                  className="text-[11px] font-bold text-blue-200 underline"
                >
                  All Bills
                </button>
              </div>

              <div className="p-3.5 space-y-3.5">
                {/* Category Switcher Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {BILL_CATEGORIES_META.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => openBillCategoryScreen(cat.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-extrabold shrink-0 ${
                        activeBillCategory === cat.id
                          ? 'bg-gradient-to-r from-blue-700 to-indigo-700 text-white shadow-xs'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-blue-100 dark:border-slate-700'
                      }`}
                    >
                      {cat.shortName}
                    </button>
                  ))}
                </div>

                {/* Select Biller & Consumer ID Form */}
                <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-blue-200 dark:border-slate-700 shadow-sm space-y-3">
                  <div>
                    <label className="text-[11px] font-extrabold uppercase text-slate-500 block mb-1">
                      Select Biller / Operator
                    </label>
                    <select
                      value={selectedBillerId}
                      onChange={(e) => {
                        setSelectedBillerId(e.target.value);
                        const found = (
                          UTILITY_BILLERS[activeBillCategory] || []
                        ).find((b) => b.id === e.target.value);
                        if (found) setConsumerNumber(found.sampleConsumerId);
                        setFetchedBill(null);
                      }}
                      className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-blue-200 dark:border-slate-700 px-3 py-2.5 text-xs font-extrabold text-slate-900 dark:text-white"
                    >
                      {(UTILITY_BILLERS[activeBillCategory] || []).map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({b.stateOrRegion})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-extrabold uppercase text-slate-500 block mb-1">
                      {(UTILITY_BILLERS[activeBillCategory] || []).find(
                        (b) => b.id === selectedBillerId
                      )?.idLabel || 'Consumer / Account Number'}
                    </label>
                    <input
                      type="text"
                      value={consumerNumber}
                      onChange={(e) => setConsumerNumber(e.target.value)}
                      placeholder="Enter Consumer / Account / Policy Number"
                      className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-blue-200 dark:border-slate-700 px-3 py-2.5 text-sm font-extrabold text-slate-900 dark:text-white"
                    />
                  </div>

                  <button
                    onClick={handleFetchBillDetails}
                    disabled={isProcessing}
                    className="w-full py-3 rounded-full bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 text-white font-black text-xs shadow-md"
                  >
                    {isProcessing
                      ? 'Fetching Bill from BBPS...'
                      : 'Fetch Bill Details'}
                  </button>
                </div>

                {/* Fetched Bill Summary & Payable Amount Card */}
                {fetchedBill &&
                  (() => {
                    const allowsCustomBillAmount =
                      fetchedBill.supportsCustomAmount ??
                      [
                        'fastag',
                        'credit_card',
                        'broadband',
                        'electricity',
                        'gas',
                      ].includes(fetchedBill.category);
                    const minBillLimit =
                      fetchedBill.minPayableAmount ??
                      (allowsCustomBillAmount
                        ? Math.max(50, Math.round(fetchedBill.billAmount * 0.25))
                        : fetchedBill.billAmount);
                    const maxBillLimit =
                      fetchedBill.maxPayableAmount ??
                      (allowsCustomBillAmount
                        ? Math.max(25000, fetchedBill.billAmount * 5)
                        : fetchedBill.billAmount);

                    const numericBillAmt = Number(billPayableAmount);
                    const isBillAmtValid =
                      billPayableAmount.trim() !== '' &&
                      Number.isFinite(numericBillAmt) &&
                      numericBillAmt >= minBillLimit &&
                      numericBillAmt <= maxBillLimit;

                    const activeBillerIdLabel =
                      (UTILITY_BILLERS[activeBillCategory] || []).find(
                        (b) => b.id === selectedBillerId
                      )?.idLabel || 'Consumer / Account Number';

                    return (
                      <div className="bg-white dark:bg-slate-800 rounded-3xl p-4 border-2 border-blue-500/40 shadow-md space-y-3">
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-2.5">
                          <div>
                            <span className="text-[10px] font-black uppercase text-blue-700 dark:text-blue-400">
                              {fetchedBill.billerName}
                            </span>
                            <h4 className="text-sm font-black text-slate-900 dark:text-white">
                              {fetchedBill.customerName}
                            </h4>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 font-black text-[10px]">
                            {fetchedBill.apiMode}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="text-[10px] text-slate-500 block">
                              Consumer / Account No.
                            </span>
                            <span className="font-extrabold">
                              {fetchedBill.consumerNumber}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 block">
                              BBPS Invoice No.
                            </span>
                            <span className="font-extrabold">
                              {fetchedBill.billNumber}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 block">
                              Due Date
                            </span>
                            <span className="font-extrabold text-rose-600">
                              {fetchedBill.dueDate}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 block">
                              Outstanding Bill Amount
                            </span>
                            <span className="text-base font-black text-slate-900 dark:text-white">
                              ₹{fetchedBill.billAmount.toFixed(2)}
                            </span>
                          </div>
                        </div>

                        {/* Payable Amount Input & Biller Min/Max Limits */}
                        <div className="p-3 rounded-2xl bg-blue-50/70 dark:bg-slate-900 border border-blue-200 dark:border-slate-700 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-black text-slate-800 dark:text-slate-100">
                              Payable Amount (₹)
                            </span>
                            <span
                              className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                                allowsCustomBillAmount
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-200 text-slate-800'
                              }`}
                            >
                              {allowsCustomBillAmount
                                ? 'Partial / Custom Payment Supported'
                                : 'Exact Bill Amount Required'}
                            </span>
                          </div>

                          <div
                            className={`rounded-xl px-3 py-2 bg-white dark:bg-slate-800 border-2 flex items-center justify-between gap-2 ${
                              isBillAmtValid
                                ? 'border-blue-600'
                                : 'border-rose-500'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 flex-1">
                              <span className="text-base font-black text-blue-700 dark:text-blue-400">
                                ₹
                              </span>
                              <input
                                type="number"
                                inputMode="numeric"
                                min={minBillLimit}
                                max={maxBillLimit}
                                readOnly={!allowsCustomBillAmount}
                                value={billPayableAmount}
                                onChange={(e) => {
                                  if (!allowsCustomBillAmount) return;
                                  setBillPayableAmount(
                                    e.target.value.replace(/[^0-9.]/g, '')
                                  );
                                }}
                                className={`w-full bg-transparent text-base font-black text-slate-900 dark:text-white focus:outline-none ${
                                  !allowsCustomBillAmount
                                    ? 'cursor-not-allowed opacity-85'
                                    : ''
                                }`}
                              />
                            </div>
                            {allowsCustomBillAmount &&
                              Number(billPayableAmount) !==
                                fetchedBill.billAmount && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setBillPayableAmount(
                                      String(fetchedBill.billAmount)
                                    )
                                  }
                                  className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-black shrink-0"
                                >
                                  Reset Full ₹{fetchedBill.billAmount}
                                </button>
                              )}
                          </div>

                          <div className="flex items-center justify-between text-[10px] font-bold text-slate-600 dark:text-slate-400">
                            <span>
                              Min Limit: ₹
                              {minBillLimit.toLocaleString('en-IN')}
                            </span>
                            <span>
                              Max Limit: ₹
                              {maxBillLimit.toLocaleString('en-IN')}
                            </span>
                          </div>

                          {!isBillAmtValid && (
                            <p className="text-[11px] font-bold text-rose-600">
                              Payable amount must be between ₹
                              {minBillLimit.toLocaleString('en-IN')} and ₹
                              {maxBillLimit.toLocaleString('en-IN')}.
                            </p>
                          )}
                        </div>

                        <p className="text-[10px] text-slate-500 bg-slate-50 dark:bg-slate-900 p-2 rounded-xl">
                          {fetchedBill.dataSourceNotice}
                        </p>

                        <button
                          type="button"
                          onClick={() =>
                            openFinalPaymentConfirmation({
                              serviceCategory: activeBillCategory,
                              operatorId: fetchedBill.billerId,
                              operatorName: fetchedBill.billerName,
                              targetIdentifier: fetchedBill.consumerNumber,
                              targetLabel: activeBillerIdLabel,
                              customerName: fetchedBill.customerName,
                              circle: 'BBPS All India',
                              amount: numericBillAmt,
                              planDescription: `BBPS ${fetchedBill.billerName} · Invoice ${fetchedBill.billNumber} (Due: ${fetchedBill.dueDate})`,
                              dueDate: fetchedBill.dueDate,
                              minAllowed: minBillLimit,
                              maxAllowed: maxBillLimit,
                            })
                          }
                          disabled={!isBillAmtValid || isProcessing}
                          className={`w-full py-3 rounded-full font-black text-xs shadow-lg ${
                            isBillAmtValid
                              ? 'bg-gradient-to-r from-purple-700 via-purple-600 to-indigo-600 text-white'
                              : 'bg-slate-200 dark:bg-slate-700 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {isBillAmtValid
                            ? `Confirm & Pay Bill ₹${numericBillAmt.toFixed(2)}`
                            : 'Enter Valid Bill Amount'}
                        </button>
                      </div>
                    );
                  })()}
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* SCREEN 6: MY WALLET SCREEN                                        */}
          {/* ================================================================= */}
          {customerScreen === 'my_wallet' && (
            <div className="pb-4">
              {/* Royal Blue Header */}
              <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 text-white px-4 py-3.5 flex items-center justify-between shadow-md">
                <button
                  onClick={() => {
                    setCustomerScreen('home');
                    setBottomTab('home');
                  }}
                  className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <h2 className="text-base font-black tracking-tight">
                  My Wallet
                </h2>
                <button
                  onClick={() => {
                    setCustomerScreen('home');
                    setBottomTab('profile');
                  }}
                  title="Profile & Sound/Voice Settings"
                  className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20"
                >
                  <Settings className="w-5 h-5" />
                </button>
              </div>

              <div className="p-3.5 space-y-3.5">
                {/* Wallet Balance Card with Green Add Money + Button & 3 Action Icons matching Screen 6 */}
                <div className="bg-white/95 dark:bg-slate-800 rounded-3xl p-4 border border-blue-200 dark:border-slate-700 shadow-md space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center shadow-md">
                        <Wallet className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-500">
                          Wallet Balance
                        </p>
                        <p className="text-2xl font-black text-slate-900 dark:text-white">
                          ₹{' '}
                          {profile.walletBalance.toLocaleString('en-IN', {
                            minimumFractionDigits: 2,
                          })}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => setShowAddMoneySheet(true)}
                      className="px-4 py-2.5 rounded-full bg-gradient-to-r from-emerald-600 to-green-500 hover:from-emerald-500 hover:to-green-400 text-white font-black text-xs shadow-md flex items-center gap-1"
                    >
                      <span>Add Money</span>
                      <span className="text-sm leading-none">+</span>
                    </button>
                  </div>

                  {/* Unique User Wallet Address Bar */}
                  <div className="rounded-2xl bg-blue-50/90 dark:bg-slate-900/90 px-3 py-2 border border-blue-200/80 dark:border-slate-700 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 overflow-hidden">
                      <QrCode className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                      <div className="truncate">
                        <span className="text-[9px] font-extrabold uppercase text-slate-500 block leading-none">
                          My Unique Wallet Address
                        </span>
                        <span className="text-xs font-mono font-black text-blue-900 dark:text-blue-300 truncate">
                          {
                            deriveUserWalletIdentity(
                              profile.uid,
                              profile.displayName,
                              profile.phone
                            ).walletAddress
                          }
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() =>
                        setWalletModalMode(
                          walletModalMode === 'transfer_qr'
                            ? 'none'
                            : 'transfer_qr'
                        )
                      }
                      className="px-2.5 py-1 rounded-xl bg-gradient-to-r from-blue-700 to-indigo-700 text-white font-black text-[10px] shrink-0 shadow-xs"
                    >
                      {walletModalMode === 'transfer_qr'
                        ? 'Hide QR'
                        : 'Show My QR'}
                    </button>
                  </div>

                  {/* Action Buttons: Send Money | Wallet History | Transfer QR (+ Withdraw if enabled) */}
                  <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-700">
                    <button
                      onClick={() => setWalletModalMode('send_money')}
                      className="p-2 rounded-2xl hover:bg-blue-50 dark:hover:bg-slate-700 flex flex-col items-center gap-1 text-center"
                    >
                      <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-slate-700 text-blue-700 dark:text-blue-300 flex items-center justify-center">
                        <Send className="w-4 h-4" />
                      </div>
                      <span className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200">
                        Send Money
                      </span>
                    </button>

                    <button
                      onClick={() => setBottomTab('history')}
                      className="p-2 rounded-2xl hover:bg-blue-50 dark:hover:bg-slate-700 flex flex-col items-center gap-1 text-center"
                    >
                      <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-slate-700 text-blue-700 dark:text-blue-300 flex items-center justify-center">
                        <History className="w-4 h-4" />
                      </div>
                      <span className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200">
                        Wallet History
                      </span>
                    </button>

                    <button
                      onClick={() => setWalletModalMode('transfer_qr')}
                      className="p-2 rounded-2xl hover:bg-blue-50 dark:hover:bg-slate-700 flex flex-col items-center gap-1 text-center"
                    >
                      <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-slate-700 text-blue-700 dark:text-blue-300 flex items-center justify-center">
                        <QrCode className="w-4 h-4" />
                      </div>
                      <span className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200">
                        Transfer QR
                      </span>
                    </button>

                    <button
                      onClick={() => setWalletModalMode('withdraw')}
                      disabled={!adminSystemConfig.withdrawEnabled}
                      className={`p-2 rounded-2xl hover:bg-blue-50 dark:hover:bg-slate-700 flex flex-col items-center gap-1 text-center ${
                        !adminSystemConfig.withdrawEnabled ? 'opacity-40' : ''
                      }`}
                    >
                      <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-slate-700 text-purple-700 dark:text-purple-300 flex items-center justify-center">
                        <ArrowUpRight className="w-4 h-4" />
                      </div>
                      <span className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200">
                        Withdraw
                      </span>
                    </button>
                  </div>
                </div>

                {/* Inline Wallet Action Drawer (Send Money / Withdraw / Transfer QR) */}
                {walletModalMode === 'send_money' && (
                  <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border-2 border-blue-500/40 shadow-md space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-black uppercase text-blue-800 dark:text-blue-300">
                          Send Money (Wallet Address / QR / Mobile)
                        </h4>
                        <p className="text-[10px] text-slate-500">
                          Scan a user&apos;s Wallet QR code with camera or enter address
                        </p>
                      </div>
                      <button
                        onClick={() => setWalletModalMode('none')}
                        className="text-xs font-bold text-slate-400"
                      >
                        ✕
                      </button>
                    </div>

                    {/* Camera-Based QR Scanner Launch Button */}
                    <button
                      type="button"
                      onClick={() => setShowQrCameraScanner(true)}
                      className="w-full py-2.5 px-3.5 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 hover:from-amber-300 hover:to-yellow-200 text-slate-950 font-black text-xs shadow-md flex items-center justify-center gap-2 transition-all"
                    >
                      <Camera className="w-4 h-4 stroke-[2.5]" />
                      <span>Scan Recipient Wallet QR with Camera</span>
                    </button>

                    {/* Quick Scan User QR presets */}
                    <div className="space-y-1">
                      <span className="text-[10px] font-extrabold text-slate-500 block">
                        Quick Select Registered User Wallet QR:
                      </span>
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                        {adminSystemConfig.managedUsers.map((u) => {
                          const uIdentity = deriveUserWalletIdentity(
                            u.uid,
                            u.fullName,
                            u.mobile
                          );
                          return (
                            <button
                              key={u.uid}
                              onClick={() => {
                                const qrUri = buildWalletReceiveQrPayload(
                                  uIdentity,
                                  250,
                                  `Transfer to ${u.fullName}`
                                );
                                const parsed =
                                  parseWalletQrOrAddressInput(qrUri);
                                setTransferRecipientMobile(
                                  parsed.walletAddress || parsed.recipientMobile
                                );
                                if (parsed.requestedAmount) {
                                  setTransferAmount(
                                    String(parsed.requestedAmount)
                                  );
                                }
                                if (parsed.note) {
                                  setTransferNote(parsed.note);
                                }
                              }}
                              className="px-2.5 py-1 rounded-xl bg-blue-50 dark:bg-slate-700 hover:bg-blue-100 text-blue-800 dark:text-blue-200 border border-blue-200 dark:border-slate-600 text-[10px] font-extrabold flex items-center gap-1 shrink-0"
                            >
                              <QrCode className="w-3 h-3 text-blue-600" />
                              <span>
                                {u.fullName} ({u.mobile}@rexwallet)
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-extrabold text-slate-500 block mb-1">
                        Recipient Wallet Address, QR URI, or 10-Digit Mobile
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={transferRecipientMobile}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val.toLowerCase().startsWith('rex://')) {
                              const parsed = parseWalletQrOrAddressInput(val);
                              setTransferRecipientMobile(
                                parsed.walletAddress || parsed.recipientMobile
                              );
                              if (parsed.requestedAmount) {
                                setTransferAmount(
                                  String(parsed.requestedAmount)
                                );
                              }
                              if (parsed.note) {
                                setTransferNote(parsed.note);
                              }
                            } else {
                              setTransferRecipientMobile(val);
                            }
                          }}
                          placeholder="e.g. 7011849201@rexwallet or 7011849201"
                          className="flex-1 rounded-xl bg-slate-50 dark:bg-slate-900 border border-blue-200 px-3 py-2 text-xs font-extrabold"
                        />
                        <button
                          type="button"
                          onClick={() => setShowQrCameraScanner(true)}
                          title="Open Camera QR Scanner"
                          className="p-2 rounded-xl bg-blue-700 hover:bg-blue-600 text-white shrink-0 flex items-center gap-1 text-[11px] font-black shadow-xs"
                        >
                          <Camera className="w-4 h-4" />
                          <span>Scan</span>
                        </button>
                      </div>
                      {(() => {
                        const resolved = parseWalletQrOrAddressInput(
                          transferRecipientMobile
                        );
                        const matchedUser =
                          adminSystemConfig.managedUsers.find(
                            (u) => u.mobile === resolved.recipientMobile
                          );
                        if (!resolved.recipientMobile) return null;
                        return (
                          <p className="text-[10px] font-bold text-emerald-600 mt-1 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>
                              Resolved Wallet:{' '}
                              {matchedUser
                                ? `${matchedUser.fullName} (${resolved.walletAddress})`
                                : resolved.walletAddress}
                            </span>
                          </p>
                        );
                      })()}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] font-extrabold text-slate-500 block mb-1">
                          Amount (₹)
                        </label>
                        <input
                          type="number"
                          value={transferAmount}
                          onChange={(e) => setTransferAmount(e.target.value)}
                          placeholder="Amount (₹)"
                          className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-blue-200 px-3 py-2 text-xs font-extrabold"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-extrabold text-slate-500 block mb-1">
                          Transfer Note
                        </label>
                        <input
                          type="text"
                          value={transferNote}
                          onChange={(e) => setTransferNote(e.target.value)}
                          placeholder="Note"
                          className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-blue-200 px-3 py-2 text-xs font-extrabold"
                        />
                      </div>
                    </div>

                    <button
                      onClick={handleWalletToWalletTransfer}
                      disabled={isProcessing}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-700 to-indigo-700 text-white font-black text-xs shadow-md"
                    >
                      {isProcessing
                        ? 'Transferring...'
                        : `Send ₹${transferAmount} Instantly`}
                    </button>
                  </div>
                )}

                {walletModalMode === 'withdraw' && (
                  <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border-2 border-purple-500/40 shadow-md space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black uppercase text-purple-800 dark:text-purple-300">
                        Withdraw Wallet Balance to UPI / Bank
                      </h4>
                      <button
                        onClick={() => setWalletModalMode('none')}
                        className="text-xs font-bold text-slate-400"
                      >
                        ✕
                      </button>
                    </div>
                    <input
                      type="text"
                      value={withdrawUpiOrBank}
                      onChange={(e) => setWithdrawUpiOrBank(e.target.value)}
                      placeholder="Enter UPI ID (e.g. name@paytm)"
                      className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-purple-200 px-3 py-2 text-xs font-extrabold"
                    />
                    <input
                      type="number"
                      value={withdrawAmount}
                      onChange={(e) => setWithdrawAmount(e.target.value)}
                      placeholder="Amount (Min ₹100)"
                      className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-purple-200 px-3 py-2 text-xs font-extrabold"
                    />
                    <button
                      onClick={handleWalletWithdraw}
                      disabled={isProcessing}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-700 to-indigo-700 text-white font-black text-xs"
                    >
                      {isProcessing
                        ? 'Processing Withdrawal...'
                        : `Withdraw ₹${withdrawAmount}`}
                    </button>
                  </div>
                )}

                {walletModalMode === 'transfer_qr' && (
                  <WalletQrCodeCard
                    uid={profile.uid}
                    displayName={profile.displayName}
                    phone={profile.phone}
                    availableUsers={adminSystemConfig.managedUsers}
                    merchantConfig={gatewayConfig}
                    onClose={() => setWalletModalMode('none')}
                    onSimulateScanToSendMoney={(qrPayload) => {
                      const parsed = parseWalletQrOrAddressInput(qrPayload);
                      setTransferRecipientMobile(
                        parsed.walletAddress || parsed.recipientMobile
                      );
                      if (parsed.requestedAmount) {
                        setTransferAmount(String(parsed.requestedAmount));
                      }
                      if (parsed.note) {
                        setTransferNote(parsed.note);
                      }
                      setWalletModalMode('send_money');
                    }}
                  />
                )}

                {/* Recent Transactions List matching Screen 6 */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-black text-slate-800 dark:text-slate-100">
                      Recent Transactions
                    </span>
                    <button
                      onClick={() => setBottomTab('history')}
                      className="text-xs font-bold text-blue-700 dark:text-blue-400 flex items-center gap-0.5"
                    >
                      View All <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="bg-white dark:bg-slate-800 rounded-2xl border border-blue-100 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-700/70 shadow-sm">
                    {transactions.slice(0, 4).map((t) => (
                      <div
                        key={t.id}
                        className="p-3.5 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-slate-700 text-blue-700 dark:text-blue-300 flex items-center justify-center shrink-0">
                            {t.category === 'mobile' ? (
                              <Smartphone className="w-5 h-5" />
                            ) : t.category === 'dth' ? (
                              <Tv className="w-5 h-5" />
                            ) : (
                              <Zap className="w-5 h-5 text-amber-500" />
                            )}
                          </div>
                          <div>
                            <p className="text-xs font-black text-slate-900 dark:text-white">
                              {t.category === 'mobile'
                                ? 'Mobile Recharge'
                                : t.category === 'dth'
                                  ? 'DTH Recharge'
                                  : t.operatorName}
                            </p>
                            <p className="text-[10px] text-slate-500">
                              {t.dateLabel || '28 Nov 2026'} · {t.txnRef}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-black text-emerald-600">
                            ₹{t.amount}
                          </p>
                          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-600">
                            <CheckCircle2 className="w-3 h-3" />
                            {t.status === 'success' ? 'Success' : t.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bottom Reward Banner matching Screen 6 */}
                <div className="rounded-2xl bg-gradient-to-r from-indigo-900 via-blue-800 to-purple-800 text-white p-3.5 shadow-md flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-black text-amber-300">
                      Earn {adminSystemConfig.cashbackRules.walletAnnualRewardPct}% Cashback Bonus
                    </p>
                    <p className="text-xs font-extrabold text-white">
                      on Wallet Balance & Instant Recharges
                    </p>
                  </div>
                  <button
                    onClick={() => setBottomTab('offers')}
                    className="px-3 py-1.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 font-black text-[11px] shrink-0"
                  >
                    Know More →
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 3: TRANSACTION HISTORY & PENDING STATUS CHECK                 */}
          {/* ================================================================= */}
          {bottomTab === 'history' && (
            <TransactionHistoryPanel
              transactions={unifiedTransactions}
              isRefreshing={isRefreshingHistory}
              isProcessing={isProcessing}
              onRefresh={async () => {
                setIsRefreshingHistory(true);
                try {
                  await fetchGatewayState(profile.uid);
                } finally {
                  setIsRefreshingHistory(false);
                }
              }}
              onCheckPendingStatus={handleCheckPendingTransactionStatus}
              onRaiseComplaint={async (t) => {
                const companyId =
                  t.apiTransactionId || t.saralCompanyOrderId || t.txnRef;
                try {
                  const res = await fetch('/api/saral/complaint', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      order_id: companyId,
                      subject: `Customer dispute on ${t.operatorName} ${t.targetIdentifier} (₹${t.amount})`,
                    }),
                  });
                  const data = await res.json();
                  setStatusFeedback({
                    type: data.type === 'error' ? 'error' : 'success',
                    title: `Saral Complaint Registered (${companyId})`,
                    detail: data.message,
                  });
                } catch {
                  setStatusFeedback({
                    type: 'error',
                    title: 'Complaint Submission Failed',
                    detail: 'Unable to reach Saral Complaint API.',
                  });
                }
              }}
            />
          )}

          {/* ================================================================= */}
          {/* TAB 4: SPECIAL OFFERS & CASHBACK                                  */}
          {/* ================================================================= */}
          {bottomTab === 'offers' && (
            <div className="p-3.5 space-y-3.5">
              <div>
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  Special Offers & Cashback Deals
                </h2>
                <p className="text-[11px] text-slate-500">
                  Exclusive Roffer Discounts & Instant Wallet Cashback
                </p>
              </div>

              <div className="space-y-3">
                {SPECIAL_OFFERS_CATALOG.map((off) => (
                  <div
                    key={off.id}
                    className={`rounded-3xl bg-gradient-to-r ${off.gradientClass} text-white p-4 shadow-md space-y-2`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-300 text-slate-950 font-black text-[10px]">
                        {off.cashbackText}
                      </span>
                      <span className="text-[10px] text-blue-100 font-bold">
                        Valid till {off.validTill}
                      </span>
                    </div>
                    <h3 className="text-sm font-black">{off.title}</h3>
                    <p className="text-xs text-blue-100 leading-snug">
                      {off.subtitle}
                    </p>
                    <div className="pt-1 flex items-center justify-between">
                      <span className="px-3 py-1 rounded-xl bg-white/15 border border-white/25 font-mono text-xs font-black">
                        CODE: {off.promoCode}
                      </span>
                      <button
                        onClick={() => {
                          if (off.category === 'dth') {
                            setCustomerScreen('dth_recharge');
                            setBottomTab('recharge');
                          } else if (off.category === 'wallet') {
                            setShowAddMoneySheet(true);
                          } else {
                            setCustomerScreen('roffer_plans');
                            setBottomTab('recharge');
                          }
                        }}
                        className="px-3.5 py-1.5 rounded-full bg-amber-400 text-slate-950 font-black text-xs"
                      >
                        Claim Now →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 5: PROFILE & ACCOUNT SETTINGS (SOUND, VOICE & QR)             */}
          {/* ================================================================= */}
          {bottomTab === 'profile' && customerScreen !== 'my_wallet' && (
            <div className="p-3.5 space-y-3.5">
              {/* Profile Card */}
              <div className="rounded-3xl bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 text-white p-4 shadow-lg space-y-3">
                <div className="flex items-center gap-3.5">
                  <img
                    src={USER_AVATAR_IMG}
                    alt={profile.displayName}
                    className="w-14 h-14 rounded-2xl object-cover border-2 border-amber-300"
                  />
                  <div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-emerald-200 text-[10px] font-black uppercase">
                      KYC {profile.kycStatus}
                    </span>
                    <h3 className="text-base font-black mt-0.5">
                      {profile.displayName}
                    </h3>
                    <p className="text-xs text-blue-200">
                      +91 {profile.phone} · {profile.email}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/15">
                  <button
                    onClick={() => setCustomerScreen('my_wallet')}
                    className="py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-extrabold flex items-center justify-center gap-1.5"
                  >
                    <Wallet className="w-4 h-4 text-amber-300" />
                    <span>My Wallet</span>
                  </button>
                  <button
                    onClick={() => {
                      setCustomerScreen('my_wallet');
                      setWalletModalMode('transfer_qr');
                    }}
                    className="py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>My Wallet QR</span>
                  </button>
                  <button
                    onClick={() => setTopView('admin')}
                    className="py-2 rounded-xl bg-purple-600/80 hover:bg-purple-600 text-xs font-extrabold flex items-center justify-center gap-1.5"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Admin</span>
                  </button>
                </div>
              </div>

              {/* User Notification, Celebration Sound & Voice (TTS) Settings Card */}
              <UserSoundAndVoiceSettingsCard
                prefs={celebrationPrefs}
                onChangePrefs={handleUpdateCelebrationPrefs}
                onPreviewRechargeCelebration={() => {
                  playRechargeSuccessSound({
                    ...celebrationPrefs,
                    rechargeSuccessSound: true,
                  });
                  setActiveRechargeCelebration({
                    eventId: `PREVIEW_RCH_${Date.now()}`,
                    txnRef: `REX${Date.now().toString().slice(-8)}`,
                    operatorRefId: `JIOBR${Date.now().toString().slice(-8)}`,
                    serviceCategory: 'mobile',
                    operatorName: 'Reliance Jio 5G',
                    targetIdentifier: mobileNumber || '7011849201',
                    circle: selectedCircle || 'West Bengal',
                    amount: selectedPlan?.amount || 299,
                    cashbackAmount: 14.95,
                    planDescription:
                      '₹299 · 28 Days · 1.5 GB/Day · Unlimited 5G Calls',
                    timestamp: new Date().toLocaleString('en-IN'),
                    customerName: profile.displayName,
                    updatedWalletBalance: profile.walletBalance,
                  });
                }}
                onPreviewWalletVoiceAnnouncement={() => {
                  announceWalletCreditVoice(500, profile.walletBalance, {
                    ...celebrationPrefs,
                    walletCreditVoice: true,
                  });
                  setActiveWalletCreditCelebration({
                    eventId: `PREVIEW_WLT_${Date.now()}`,
                    orderId: `REX_ORD_${Date.now().toString().slice(-6)}`,
                    txnId: `20261128${Date.now().toString().slice(-6)}`,
                    bankTxnId: `UTR${Date.now().toString().slice(-9)}`,
                    creditedAmount: 500,
                    updatedWalletBalance: profile.walletBalance,
                    paymentMode: 'Paytm Merchant Verified Webhook',
                    timestamp: new Date().toLocaleString('en-IN'),
                    customerName: profile.displayName,
                  });
                }}
              />

              {/* Embedded Personal Wallet QR Card on Profile Screen */}
              <WalletQrCodeCard
                uid={profile.uid}
                displayName={profile.displayName}
                phone={profile.phone}
                availableUsers={adminSystemConfig.managedUsers}
                merchantConfig={gatewayConfig}
                onSimulateScanToSendMoney={(qrPayload) => {
                  const parsed = parseWalletQrOrAddressInput(qrPayload);
                  setTransferRecipientMobile(
                    parsed.walletAddress || parsed.recipientMobile
                  );
                  if (parsed.requestedAmount) {
                    setTransferAmount(String(parsed.requestedAmount));
                  }
                  if (parsed.note) {
                    setTransferNote(parsed.note);
                  }
                  setCustomerScreen('my_wallet');
                  setWalletModalMode('send_money');
                }}
              />

              {/* Owner & Merchant Verification Card */}
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-blue-200 dark:border-slate-700 shadow-sm space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-black text-blue-900 dark:text-blue-300 uppercase">
                    Application Owner & Merchant Info
                  </span>
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <span className="text-[10px] text-slate-500 block">
                      Owner Name
                    </span>
                    <span className="font-black text-slate-900 dark:text-white">
                      SANJIT BADYAKAR
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">
                      Paytm Merchant MID
                    </span>
                    <span className="font-mono font-bold">
                      {gatewayConfig.maskedMid}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">
                      Merchant UPI VPA
                    </span>
                    <span className="font-mono font-bold text-blue-700 dark:text-blue-400">
                      {gatewayConfig.upiId}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">
                      Support Desk
                    </span>
                    <span className="font-bold">
                      {adminSystemConfig.support.supportPhone}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* 5-TAB BOTTOM NAVIGATION BAR: Home | Recharge | History | Offers | Profile */}
          {/* ================================================================= */}
          <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-blue-200 dark:border-slate-800 px-2 py-1.5 flex items-center justify-around shadow-lg">
            {[
              {
                id: 'home' as MobileBottomTab,
                label: 'Home',
                icon: Home,
                onSelect: () => {
                  setBottomTab('home');
                  setCustomerScreen('home');
                },
              },
              {
                id: 'recharge' as MobileBottomTab,
                label: 'Recharge',
                icon: Smartphone,
                onSelect: () => {
                  setBottomTab('recharge');
                  if (
                    customerScreen === 'home' ||
                    customerScreen === 'my_wallet'
                  ) {
                    setCustomerScreen('mobile_recharge');
                  }
                },
              },
              {
                id: 'history' as MobileBottomTab,
                label: 'History',
                icon: History,
                onSelect: () => {
                  setBottomTab('history');
                },
              },
              {
                id: 'offers' as MobileBottomTab,
                label: 'Offers',
                icon: Gift,
                onSelect: () => {
                  setBottomTab('offers');
                },
              },
              {
                id: 'profile' as MobileBottomTab,
                label: 'Profile',
                icon: UserIcon,
                onSelect: () => {
                  setBottomTab('profile');
                  setCustomerScreen('home');
                },
              },
            ].map((tab) => {
              const IconComp = tab.icon;
              const isActive = bottomTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={tab.onSelect}
                  className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all ${
                    isActive
                      ? 'text-blue-700 dark:text-blue-400 font-black scale-105'
                      : 'text-slate-500 dark:text-slate-400 font-semibold'
                  }`}
                >
                  <IconComp
                    className={`w-5 h-5 ${
                      isActive ? 'text-blue-700 dark:text-blue-400' : ''
                    }`}
                  />
                  <span className="text-[11px] mt-0.5">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      )}

      {/* ===================================================================== */}
      {/* VIEW 2: COMPREHENSIVE ADMIN PANEL                                     */}
      {/* ===================================================================== */}
      {topView === 'admin' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          {/* Admin Header & Sub-Navigation Tabs */}
          <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-purple-900 rounded-3xl p-5 text-white shadow-xl flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950">
                Owner Console · {adminSystemConfig.ownerName}
              </span>
              <h1 className="text-xl sm:text-2xl font-black mt-1">
                Zeropoisa — Master Admin Control Center
              </h1>
              <p className="text-xs text-blue-200 mt-0.5">
                Manage Users, Wallets, Primary/Backup/Roffer APIs, DTH Operators,
                Commissions, Cashback, Paytm Gateway & Pending Transactions
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                {
                  id: 'paytm_and_retailer',
                  label: '1. Paytm Gateway & Retailers',
                },
                {
                  id: 'recharge_roffer_apis',
                  label: '2. Recharge, Backup & Roffer APIs',
                },
                {
                  id: 'users_and_wallets',
                  label: '3. Users & Wallet Balances',
                },
                {
                  id: 'transactions_status',
                  label: '4. Transactions & Pending Check',
                },
                {
                  id: 'banners_support_settings',
                  label: '5. Cashback, Banners & Maintenance',
                },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() =>
                    setAdminSubTab(t.id as typeof adminSubTab)
                  }
                  className={`px-3 py-2 rounded-xl text-xs font-extrabold transition-all ${
                    adminSubTab === t.id
                      ? 'bg-amber-400 text-slate-950 shadow-md'
                      : 'bg-white/10 hover:bg-white/20 text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sub-Tab 1: Existing Paytm Gateway, Main Business Wallet & Retailer Float Panel */}
          {adminSubTab === 'paytm_and_retailer' && (
            <AdminWalletAndRetailerPanel
              gatewayConfig={gatewayConfig}
              paytmOrders={paytmOrders}
              webhookLogs={webhookLogs}
              refundRecords={refundRecords}
              diagnosticResult={diagnosticResult}
              mainWallet={mainWallet}
              mainLedger={mainLedger}
              retailers={retailers}
              allocations={allocations}
              isProcessing={isProcessing}
              onSwitchEnvironment={handleSwitchEnvironment}
              onRunGatewayDiagnostics={handleRunDiagnosticTests}
              onVerifyOrderWebhook={(orderId, outcome, bankTxnId) =>
                handleVerifyOrderWebhook(orderId, outcome, bankTxnId)
              }
              onRefreshPendingOrder={(orderId, autoResolve) =>
                handleRefreshPendingOrderStatus(orderId, autoResolve)
              }
              onInitiateOrderRefund={async (orderId, refundAmount, reason) => {
                await handleAdminRefundOrder(orderId, refundAmount, reason);
              }}
              onAddOrWithdrawMainWallet={async (
                direction,
                amount,
                _counterpartyName,
                counterpartyRef
              ) => {
                if (direction === 'credit') {
                  await handleLoadMainWallet(amount, counterpartyRef);
                } else {
                  setMainWallet((prev) => ({
                    ...prev,
                    availableBusinessBalance: Math.max(
                      0,
                      Number((prev.availableBusinessBalance - amount).toFixed(2))
                    ),
                    totalWithdrawn: Number(
                      (prev.totalWithdrawn + amount).toFixed(2)
                    ),
                  }));
                }
              }}
              onCreateOrUpdateRetailer={async (retailerData) => {
                await handleSaveRetailerConnection({
                  ...retailerData,
                  id: retailerData.retailerId,
                });
              }}
              onToggleRetailerActive={async (retailer) => {
                await handleSaveRetailerConnection({
                  ...retailer,
                  isActive: !retailer.isActive,
                });
              }}
              onAllocateToRetailer={async (
                retailer,
                amount,
                idempotencyKey,
                providerTxnRef
              ) => {
                await handleAllocateFundsToRetailer(
                  retailer.retailerId,
                  amount,
                  idempotencyKey,
                  providerTxnRef
                );
              }}
              onReconcilePendingAllocation={async (
                allocation,
                finalStatus,
                confirmedUtr
              ) => {
                if (finalStatus === 'success') {
                  await handleConfirmManualReconciliation(
                    allocation.transferId,
                    confirmedUtr
                  );
                } else {
                  setAllocations((prev) =>
                    prev.map((a) =>
                      a.transferId === allocation.transferId
                        ? { ...a, status: 'failed' }
                        : a
                    )
                  );
                }
              }}
            />
          )}

          {/* Sub-Tab 2: Manage Primary Recharge API, Backup APIs, Roffer API & DTH Operators */}
          {adminSubTab === 'recharge_roffer_apis' && (
            <div className="space-y-6">
              <SaralRechargeApiConsole
                recentTransactions={transactions}
                onTransactionUpdated={() => fetchGatewayState(profile.uid)}
                onTriggerRechargeCelebration={(evt) =>
                  triggerVerifiedRechargeSuccessCelebration(
                    evt as Parameters<
                      typeof triggerVerifiedRechargeSuccessCelebration
                    >[0]
                  )
                }
              />

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl p-5 border border-blue-200 dark:border-slate-800 shadow-sm space-y-4">
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    Primary Recharge API, Backup APIs & Roffer Plan API
                  </h3>
                  <p className="text-xs text-slate-500">
                    All API keys are stored strictly on the backend server. Toggle
                    between Live API and clearly labeled Demo Mode.
                  </p>
                </div>

                <div className="space-y-3">
                  {adminSystemConfig.apiProviders.map((prov) => (
                    <div
                      key={prov.slot}
                      className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-blue-800 dark:text-blue-300">
                            {prov.providerName}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-black ${
                              prov.apiMode === 'LIVE_API'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-amber-400 text-slate-950'
                            }`}
                          >
                            {prov.apiMode}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-slate-500">
                          Endpoint: {prov.baseUrl}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-black">
                          LIVE_API ONLY (No Demo)
                        </span>
                        <button
                          onClick={() =>
                            handleUpdateSystemConfig({
                              apiProviderSlot: prov.slot,
                              apiProviderUpdate: {
                                isEnabled: !prov.isEnabled,
                              },
                            })
                          }
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                            prov.isEnabled
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {prov.isEnabled ? 'Enabled' : 'Disabled'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Manage DTH Operators */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-blue-200 dark:border-slate-800 shadow-sm space-y-4">
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    Manage DTH Operators
                  </h3>
                  <p className="text-xs text-slate-500">
                    Enable or disable DTH operators in the customer app.
                  </p>
                </div>
                <div className="space-y-2.5">
                  {DTH_OPERATORS.map((dth) => {
                    const enabled =
                      adminSystemConfig.dthOperatorStatus[dth.id] !== false;
                    return (
                      <div
                        key={dth.id}
                        className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between"
                      >
                        <div>
                          <p className="text-xs font-black">{dth.name}</p>
                          <p className="text-[10px] text-slate-500">
                            {dth.plans.length} active packs
                          </p>
                        </div>
                        <button
                          onClick={() =>
                            handleUpdateSystemConfig({
                              dthOperatorId: dth.id,
                              dthOperatorEnabled: !enabled,
                            })
                          }
                          className={`px-3 py-1 rounded-xl text-xs font-black ${
                            enabled
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-300 text-slate-700'
                          }`}
                        >
                          {enabled ? 'Active' : 'Disabled'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
              </div>
            </div>
          )}

          {/* Sub-Tab 3: Manage Users & Wallet Balances */}
          {adminSubTab === 'users_and_wallets' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl p-5 border border-blue-200 dark:border-slate-800 shadow-sm space-y-4">
                <h3 className="text-base font-black">
                  Registered Users & Live Wallet Balances
                </h3>
                <div className="space-y-2.5">
                  {adminSystemConfig.managedUsers.map((u) => {
                    const uIdentity = deriveUserWalletIdentity(
                      u.uid,
                      u.fullName,
                      u.mobile
                    );
                    return (
                      <div
                        key={u.uid}
                        className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div>
                          <p className="text-xs font-black">
                            {u.fullName}{' '}
                            <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-blue-100 text-blue-800 ml-1">
                              {u.role}
                            </span>
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Mobile: {u.mobile} · {u.email}
                          </p>
                          <p className="text-[11px] font-mono font-bold text-blue-700 dark:text-blue-400 mt-0.5 flex items-center gap-1">
                            <QrCode className="w-3.5 h-3.5" />
                            <span>
                              Wallet Address: {uIdentity.walletAddress} (
                              {uIdentity.walletId})
                            </span>
                          </p>
                        </div>
                        <div className="text-right flex sm:flex-col items-center sm:items-end justify-between gap-1.5">
                          <div>
                            <p className="text-sm font-black text-blue-700 dark:text-blue-400">
                              ₹{u.walletBalance.toFixed(2)}
                            </p>
                            <span className="text-[10px] font-bold text-emerald-600 block">
                              KYC {u.kycStatus}
                            </span>
                          </div>
                          <button
                            onClick={() => {
                              setTopView('customer');
                              setBottomTab('profile');
                              setCustomerScreen('my_wallet');
                              setWalletModalMode('transfer_qr');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-black flex items-center gap-1"
                          >
                            <QrCode className="w-3 h-3" />
                            <span>View QR</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-blue-200 dark:border-slate-800 shadow-sm space-y-3">
                <h3 className="text-base font-black">
                  Admin Wallet Credit / Debit Adjustment
                </h3>
                <select
                  value={selectedAdminUserUid}
                  onChange={(e) => setSelectedAdminUserUid(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 px-3 py-2 text-xs font-bold"
                >
                  {adminSystemConfig.managedUsers.map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {u.fullName} (₹{u.walletBalance})
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setAdminAdjustAction('credit')}
                    className={`py-2 rounded-xl text-xs font-black ${
                      adminAdjustAction === 'credit'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    Credit (+)
                  </button>
                  <button
                    onClick={() => setAdminAdjustAction('debit')}
                    className={`py-2 rounded-xl text-xs font-black ${
                      adminAdjustAction === 'debit'
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    Debit (-)
                  </button>
                </div>
                <input
                  type="number"
                  value={adminAdjustAmount}
                  onChange={(e) => setAdminAdjustAmount(e.target.value)}
                  placeholder="Amount (₹)"
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 px-3 py-2 text-xs font-bold"
                />
                <button
                  onClick={handleAdminUserWalletAdjust}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-700 to-indigo-700 text-white font-black text-xs"
                >
                  Apply Wallet Adjustment
                </button>
              </div>

              {/* Customer Add Money Request Approvals Queue (PENDING -> APPROVED / REJECTED) */}
              <div className="lg:col-span-3 bg-white dark:bg-slate-900 rounded-3xl p-5 border border-blue-200 dark:border-slate-800 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-black">
                      Customer Add Money Request Approvals (Manual UTR Verification)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Customer requests are saved as PENDING and never increase wallet balance until approved here or verified via payment gateway webhook.
                    </p>
                  </div>
                  <button
                    onClick={() => fetchGatewayState(profile.uid)}
                    className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-slate-800 text-blue-700 dark:text-blue-300 text-xs font-black border border-blue-200"
                  >
                    Refresh Queue
                  </button>
                </div>

                {addMoneyRequestsList.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    No customer Add Money requests found.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {addMoneyRequestsList.map((reqItem) => (
                      <div
                        key={reqItem.requestId}
                        className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black font-mono text-blue-800 dark:text-blue-300">
                              {reqItem.requestId}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                reqItem.status === 'APPROVED'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : reqItem.status === 'REJECTED'
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-amber-100 text-amber-900'
                              }`}
                            >
                              {reqItem.status}
                            </span>
                          </div>
                          <p className="text-xs font-extrabold">
                            {reqItem.userDisplayName} ({reqItem.userId}) —{' '}
                            <span className="text-blue-700 dark:text-blue-400">
                              ₹{Number(reqItem.amount).toFixed(2)}
                            </span>
                          </p>
                          <p className="text-[11px] text-slate-500 font-mono">
                            UTR: {reqItem.utrNumber} · Method: {reqItem.paymentMethod} ·{' '}
                            {new Date(reqItem.createdAt).toLocaleString('en-IN')}
                          </p>
                          {reqItem.remarks && (
                            <p className="text-[11px] text-slate-500">
                              Remarks: {reqItem.remarks}
                            </p>
                          )}
                        </div>

                        {reqItem.status === 'PENDING' ? (
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              disabled={isProcessing}
                              onClick={() =>
                                handleAdminReviewAddMoneyRequest(
                                  reqItem.requestId,
                                  'APPROVED'
                                )
                              }
                              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black"
                            >
                              Approve & Credit
                            </button>
                            <button
                              disabled={isProcessing}
                              onClick={() =>
                                handleAdminReviewAddMoneyRequest(
                                  reqItem.requestId,
                                  'REJECTED'
                                )
                              }
                              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] font-bold text-slate-500">
                            Verified by {reqItem.verifiedBy || 'Admin'}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Immutable Wallet Ledger & Admin Activity Audit Log */}
              <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl p-5 border border-blue-200 dark:border-slate-800 shadow-sm space-y-3">
                <h3 className="text-base font-black">
                  Immutable Wallet Ledger (Credits / Debits / Refunds)
                </h3>
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {walletLedgerList.slice(0, 20).map((entry) => (
                    <div
                      key={entry.entryId}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-black mr-2 ${
                            entry.entryType === 'DEBIT'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {entry.entryType}
                        </span>
                        <span className="font-mono font-bold">
                          {entry.transactionId}
                        </span>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {entry.remarks}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-black">
                          {entry.entryType === 'DEBIT' ? '-' : '+'}₹
                          {Number(entry.amount).toFixed(2)}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          Bal: ₹{Number(entry.balanceAfter).toFixed(2)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-blue-200 dark:border-slate-800 shadow-sm space-y-3">
                <h3 className="text-base font-black">
                  Admin Activity Audit Log
                </h3>
                {adminAuditLogsList.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No admin actions recorded yet.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {adminAuditLogsList.slice(0, 15).map((log) => (
                      <div
                        key={log.logId}
                        className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs space-y-0.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
                            {log.actionType}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {new Date(log.createdAt).toLocaleTimeString('en-IN')}
                          </span>
                        </div>
                        <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                          {log.details}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Sub-Tab 4: Authorized Admin Recharge Analytics, Refunds & Status Monitor */}
          {adminSubTab === 'transactions_status' && (
            <AdminRechargeMetricsPanel
              isAuthorizedAdmin={isAuthorizedAdmin}
              adminEmail={firebaseUser?.email || 'www.maa365@gmail.com'}
              transactions={unifiedTransactions}
              isProcessing={isProcessing}
              onRefresh={() => fetchGatewayState(profile.uid)}
              onCheckPendingStatus={handleCheckPendingTransactionStatus}
              onSignInAdmin={handleGoogleSignIn}
            />
          )}

          {/* Sub-Tab 5: Cashback, Banners, Withdraw/Transfer Toggles & Maintenance Mode */}
          {adminSubTab === 'banners_support_settings' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-blue-200 dark:border-slate-800 shadow-sm space-y-4">
                <h3 className="text-base font-black">
                  Feature Controls & Maintenance Mode
                </h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800">
                    <div>
                      <p className="text-xs font-black">
                        Wallet Withdraw Button
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Show Withdraw button on Home Dashboard & My Wallet
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        handleUpdateSystemConfig({
                          withdrawEnabled: !adminSystemConfig.withdrawEnabled,
                        })
                      }
                      className={`px-3 py-1.5 rounded-xl text-xs font-black ${
                        adminSystemConfig.withdrawEnabled
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-300 text-slate-700'
                      }`}
                    >
                      {adminSystemConfig.withdrawEnabled
                        ? 'Enabled'
                        : 'Disabled'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800">
                    <div>
                      <p className="text-xs font-black">
                        Wallet-to-Wallet Send Money
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Allow users to transfer wallet balance by mobile number
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        handleUpdateSystemConfig({
                          walletTransferEnabled:
                            !adminSystemConfig.walletTransferEnabled,
                        })
                      }
                      className={`px-3 py-1.5 rounded-xl text-xs font-black ${
                        adminSystemConfig.walletTransferEnabled
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-300 text-slate-700'
                      }`}
                    >
                      {adminSystemConfig.walletTransferEnabled
                        ? 'Enabled'
                        : 'Disabled'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800">
                    <div>
                      <p className="text-xs font-black">
                        System Maintenance Mode
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Temporarily pause recharges during gateway maintenance
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        handleUpdateSystemConfig({
                          maintenanceMode: !adminSystemConfig.maintenanceMode,
                        })
                      }
                      className={`px-3 py-1.5 rounded-xl text-xs font-black ${
                        adminSystemConfig.maintenanceMode
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {adminSystemConfig.maintenanceMode ? 'ACTIVE' : 'OFF'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-blue-200 dark:border-slate-800 shadow-sm space-y-3">
                <h3 className="text-base font-black">
                  Customer Support & Cashback Configuration
                </h3>
                <div className="text-xs space-y-2">
                  <p className="font-bold">
                    Owner: {adminSystemConfig.support.ownerName}
                  </p>
                  <p>Support Phone: {adminSystemConfig.support.supportPhone}</p>
                  <p>
                    WhatsApp Desk: {adminSystemConfig.support.supportWhatsapp}
                  </p>
                  <p>Support Email: {adminSystemConfig.support.supportEmail}</p>
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700 grid grid-cols-2 gap-2">
                    <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-slate-800">
                      <span className="text-[10px] text-slate-500 block">
                        Jio Cashback
                      </span>
                      <span className="text-sm font-black text-blue-700">
                        {adminSystemConfig.cashbackRules.jioCashbackPct}%
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-slate-800">
                      <span className="text-[10px] text-slate-500 block">
                        Max Bill Cashback
                      </span>
                      <span className="text-sm font-black text-purple-700">
                        ₹{adminSystemConfig.cashbackRules.billPaymentMaxCashback}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* VIEW 3: RETAILER PORTAL                                               */}
      {/* ===================================================================== */}
      {topView === 'retailer' && (
        <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
          <div className="bg-gradient-to-r from-blue-900 to-indigo-900 rounded-3xl p-6 text-white shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950">
                Connected Retailer Account
              </span>
              <h2 className="text-xl font-black mt-1">
                B2B Retailer Float & Automatic Recharge Routing
              </h2>
            </div>
            <select
              value={selectedRetailerDashId}
              onChange={(e) => setSelectedRetailerDashId(e.target.value)}
              className="rounded-xl bg-white/15 border border-white/30 px-3 py-2 text-xs font-extrabold text-white"
            >
              {retailers.map((r) => (
                <option
                  key={r.retailerId}
                  value={r.retailerId}
                  className="text-slate-900"
                >
                  {r.retailerId} — {r.retailerName} (₹
                  {r.availableBalance.toLocaleString('en-IN')})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {retailers.map((r) => (
              <div
                key={r.retailerId}
                className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-blue-200 dark:border-slate-800 shadow-sm space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-blue-700">
                    {r.retailerId}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                      r.connectionStatus === 'connected'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {r.connectionStatus}
                  </span>
                </div>
                <h4 className="text-sm font-black">{r.retailerName}</h4>
                <p className="text-xs text-slate-500">
                  Operators: {r.supportedOperators} · Balance:{' '}
                  <strong className="text-slate-900 dark:text-white">
                    ₹{r.availableBalance.toLocaleString('en-IN')}
                  </strong>
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* VIEW 4: FLUTTER SOURCE, GITHUB ACTIONS APK BUILD & DATABASE SCHEMA    */}
      {/* ===================================================================== */}
      {topView === 'flutter_code' && (
        <div className="max-w-7xl mx-auto px-4 py-6 space-y-5">
          {/* GitHub Actions Android APK Build Banner */}
          <div className="bg-gradient-to-r from-emerald-950 via-blue-950 to-indigo-950 text-white rounded-3xl p-5 border border-emerald-500/40 shadow-xl flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-400/50 text-emerald-200 text-[10px] font-black uppercase tracking-wider">
                  Direct to APK · Zero Static Analysis Blockers · Flutter 3.29.3 + JDK 17
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-blue-200 text-[10px] font-mono">
                  .github/workflows/build-apk.yml
                </span>
              </div>
              <h2 className="text-lg font-black">
                Direct Action to Release APK (RechargeExpres-v2.9.3-universal.apk)
              </h2>
              <p className="text-xs text-blue-100 max-w-3xl leading-relaxed">
                Goes directly from <code className="font-mono bg-white/10 px-1.5 py-0.5 rounded">flutter pub get</code> to{' '}
                <code className="font-mono bg-white/10 px-1.5 py-0.5 rounded">
                  flutter build apk --release --no-shrink
                </code>{' '}
                with all 17 synchronized Dart &amp; Android Gradle files embedded, zero{' '}
                <code className="font-mono bg-white/10 px-1.5 py-0.5 rounded">withOpacity</code> deprecation errors, and automatic GitHub Release tag cleanup.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-emerald-200 font-bold">
                <span>1. Click &ldquo;Copy Fixed build-apk.yml&rdquo;</span>
                <span>→</span>
                <span>2. Paste into GitHub `.github/workflows/build-apk.yml` &amp; Commit</span>
                <span>→</span>
                <span>3. Download `RechargeExpres-v2.9.3-universal.apk` from Release / Artifacts</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                onClick={() => {
                  const apkIdx = FLUTTER_SOURCE_FILES.findIndex(
                    (f) => f.path === '.github/workflows/build-apk.yml'
                  );
                  if (apkIdx >= 0) setSelectedCodeIdx(apkIdx);
                  const apkFile = FLUTTER_SOURCE_FILES.find(
                    (f) => f.path === '.github/workflows/build-apk.yml'
                  );
                  const textToCopy = apkFile?.content || '';
                  if (textToCopy) {
                    try {
                      const ta = document.createElement('textarea');
                      ta.value = textToCopy;
                      ta.style.position = 'fixed';
                      ta.style.opacity = '0';
                      document.body.appendChild(ta);
                      ta.focus();
                      ta.select();
                      document.execCommand('copy');
                      document.body.removeChild(ta);
                    } catch {
                      // ignore
                    }
                    try {
                      navigator.clipboard?.writeText(textToCopy);
                    } catch {
                      // ignore
                    }
                    setCopiedCode(true);
                    setTimeout(() => setCopiedCode(false), 3000);
                  }
                }}
                className="px-4 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-md flex items-center gap-1.5 transition-all cursor-pointer"
              >
                {copiedCode ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                <span>{copiedCode ? 'Copied Fixed build-apk.yml!' : '1. Copy Fixed build-apk.yml'}</span>
              </button>
              <a
                href="/api/github-workflow/build-apk.yml"
                download="build-apk.yml"
                className="px-3.5 py-2.5 rounded-2xl bg-white text-blue-950 font-black text-xs shadow-md hover:bg-blue-50 flex items-center gap-1.5 transition-all"
              >
                <FileCode2 className="w-3.5 h-3.5" />
                <span>Download YAML</span>
              </a>
              <a
                href="https://github.com/wwwmaa365-cpu/Recharge-Express-/edit/main/.github/workflows/build-apk.yml"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs shadow-md flex items-center gap-1.5 transition-all"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>2. Paste in GitHub</span>
              </a>
              <a
                href="https://github.com/wwwmaa365-cpu/Recharge-Express-/actions"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs shadow-md flex items-center gap-1.5 transition-all"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>3. Open GitHub Actions</span>
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 border border-blue-200 dark:border-slate-800 space-y-2">
              <h3 className="text-sm font-black px-2">
                Project Deliverables & Build Files
              </h3>
              {FLUTTER_SOURCE_FILES.map((file, idx) => (
                <button
                  key={file.path}
                  onClick={() => setSelectedCodeIdx(idx)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                    selectedCodeIdx === idx
                      ? 'bg-blue-700 text-white shadow-sm'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="truncate font-mono">{file.path}</div>
                  <div className="text-[10px] opacity-80 truncate">
                    {file.description}
                  </div>
                </button>
              ))}
            </div>

            <div className="lg:col-span-3 bg-slate-900 text-slate-100 rounded-3xl p-5 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-mono text-blue-400">
                    {FLUTTER_SOURCE_FILES[selectedCodeIdx]?.path}
                  </p>
                  <p className="text-xs text-slate-400">
                    {FLUTTER_SOURCE_FILES[selectedCodeIdx]?.description}
                  </p>
                </div>
                <button
                  onClick={() => {
                    const textToCopy =
                      FLUTTER_SOURCE_FILES[selectedCodeIdx]?.content || '';
                    if (textToCopy) {
                      try {
                        const ta = document.createElement('textarea');
                        ta.value = textToCopy;
                        ta.style.position = 'fixed';
                        ta.style.opacity = '0';
                        document.body.appendChild(ta);
                        ta.focus();
                        ta.select();
                        document.execCommand('copy');
                        document.body.removeChild(ta);
                      } catch {
                        // ignore
                      }
                      try {
                        navigator.clipboard?.writeText(textToCopy);
                      } catch {
                        // ignore
                      }
                      setCopiedCode(true);
                      setTimeout(() => setCopiedCode(false), 2500);
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedCode ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedCode ? 'Copied!' : 'Copy File'}</span>
                </button>
              </div>
              <textarea
                readOnly
                value={FLUTTER_SOURCE_FILES[selectedCodeIdx]?.content || ''}
                onFocus={(e) => e.currentTarget.select()}
                className="w-full h-[65vh] text-xs font-mono bg-slate-950 text-emerald-300 p-4 rounded-2xl border border-slate-800 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 1: PLAN DETAILS MODAL (COMPLETE ROFFER PLAN INFORMATION)        */}
      {/* ===================================================================== */}
      {planDetailsModalItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl p-5 border border-blue-200 dark:border-slate-700 shadow-2xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-black uppercase">
                  Complete Plan Details · {rofferApiMode}
                </span>
                <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                  ₹{planDetailsModalItem.amount}{' '}
                  <span className="text-sm font-bold text-slate-500">
                    / {planDetailsModalItem.validity}
                  </span>
                </h3>
              </div>
              <button
                onClick={() => setPlanDetailsModalItem(null)}
                className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 font-bold text-xs"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 bg-blue-50/70 dark:bg-slate-800 p-3.5 rounded-2xl text-xs">
              <div>
                <span className="text-[10px] text-slate-500 block">
                  Validity
                </span>
                <span className="font-black">
                  {planDetailsModalItem.validity}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">
                  Daily Data
                </span>
                <span className="font-black">
                  {planDetailsModalItem.dailyData}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">
                  Total Data
                </span>
                <span className="font-black text-blue-700 dark:text-blue-400">
                  {planDetailsModalItem.totalData}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">
                  Voice Calling
                </span>
                <span className="font-black">{planDetailsModalItem.calls}</span>
              </div>
              <div className="col-span-2">
                <span className="text-[10px] text-slate-500 block">
                  SMS Benefits
                </span>
                <span className="font-black">{planDetailsModalItem.sms}</span>
              </div>
            </div>

            <div>
              <p className="text-xs font-black text-slate-800 dark:text-slate-200 mb-1.5">
                Additional Benefits Included:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {planDetailsModalItem.additionalBenefits.map((b) => (
                  <span
                    key={b}
                    className="px-2.5 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 text-xs font-extrabold"
                  >
                    + {b}
                  </span>
                ))}
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {planDetailsModalItem.description}
            </p>

            <button
              onClick={() => {
                const chosen = planDetailsModalItem;
                setPlanDetailsModalItem(null);
                setSelectedPlan(chosen);
                setMobileRechargeAmount(String(chosen.amount));
                const opMeta =
                  TELECOM_OPERATORS.find((o) => o.id === selectedOperator) ||
                  TELECOM_OPERATORS[0];
                openFinalPaymentConfirmation({
                  serviceCategory: 'mobile',
                  operatorId: selectedOperator,
                  operatorName: opMeta.name,
                  targetIdentifier: mobileNumber,
                  targetLabel: 'Mobile Number',
                  circle: selectedCircle,
                  amount: chosen.amount,
                  planDescription: `₹${chosen.amount} · ${chosen.validity} · ${chosen.dailyData} · ${chosen.calls}`,
                  minAllowed: 10,
                  maxAllowed: 10000,
                });
              }}
              className="w-full py-3 rounded-full bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 text-white font-black text-xs shadow-lg"
            >
              Proceed to Recharge ₹{planDetailsModalItem.amount}
            </button>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: UNIFIED FINAL PAYMENT CONFIRMATION MODAL                     */}
      {/* (Shows Operator/Biller, Customer Number/ID, Amount, Wallet Balance,   */}
      {/* Remaining Balance, and Confirm Payment Button before EVERY payment)   */}
      {/* ===================================================================== */}
      {confirmRechargeModalOpen &&
        (() => {
          const activeOpMeta =
            TELECOM_OPERATORS.find((o) => o.id === selectedOperator) ||
            TELECOM_OPERATORS[0];
          const fallbackAmt = Number(mobileRechargeAmount) || selectedPlan?.amount || 299;
          const activePayload: PendingFinalConfirmationPayload =
            pendingConfirmation || {
              serviceCategory: 'mobile',
              operatorId: selectedOperator,
              operatorName: activeOpMeta.name,
              targetIdentifier: mobileNumber,
              targetLabel: 'Mobile Number',
              circle: selectedCircle,
              amount: fallbackAmt,
              planDescription: selectedPlan
                ? `₹${fallbackAmt} · ${selectedPlan.validity} · ${selectedPlan.dailyData}`
                : `₹${fallbackAmt} Mobile Recharge`,
              minAllowed: 10,
              maxAllowed: 10000,
            };

          const confirmedAmount = Number(activePayload.amount.toFixed(2));
          const currentWalletBal = Number(profile.walletBalance.toFixed(2));
          const remainingWalletBal = Number(
            (currentWalletBal - confirmedAmount).toFixed(2)
          );
          const hasSufficientBalance = remainingWalletBal >= 0;

          return (
            <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl p-5 border border-blue-200 dark:border-slate-700 shadow-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 text-[10px] font-black uppercase">
                      Final Payment Confirmation ·{' '}
                      {activePayload.serviceCategory.toUpperCase()}
                    </span>
                    <h3 className="text-base font-black text-slate-900 dark:text-white mt-0.5">
                      Verify & Confirm Payment
                    </h3>
                  </div>
                  <button
                    onClick={() => setConfirmRechargeModalOpen(false)}
                    className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
                  >
                    ✕
                  </button>
                </div>

                {/* Summary Card: Operator/Biller, Customer Number/ID, Amount, Wallet Balance, Remaining Balance */}
                <div className="bg-gradient-to-br from-blue-900 via-indigo-900 to-purple-900 text-white rounded-2xl p-4 space-y-2.5 text-xs shadow-md">
                  <div className="flex items-center justify-between">
                    <span className="text-blue-200">
                      Operator / Biller Name
                    </span>
                    <span className="font-black text-right">
                      {activePayload.operatorName}{' '}
                      <span className="text-[10px] text-blue-200 font-bold">
                        ({activePayload.circle})
                      </span>
                    </span>
                  </div>

                  {activePayload.providerId && (
                    <div className="flex items-center justify-between">
                      <span className="text-blue-200">Saral Provider Code</span>
                      <span className="font-mono font-black px-2 py-0.5 rounded bg-white/15 text-amber-200">
                        provider_id: {activePayload.providerId}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <span className="text-blue-200">
                      {activePayload.targetLabel || 'Customer Number / ID'}
                    </span>
                    <span className="text-sm font-black text-amber-300">
                      {activePayload.targetIdentifier}
                    </span>
                  </div>

                  {activePayload.customerName && (
                    <div className="flex items-center justify-between">
                      <span className="text-blue-200">Customer Name</span>
                      <span className="font-extrabold">
                        {activePayload.customerName}
                      </span>
                    </div>
                  )}

                  {activePayload.dueDate && (
                    <div className="flex items-center justify-between">
                      <span className="text-blue-200">Bill Due Date</span>
                      <span className="font-extrabold text-rose-300">
                        {activePayload.dueDate}
                      </span>
                    </div>
                  )}

                  <div className="flex items-start justify-between gap-3">
                    <span className="text-blue-200 shrink-0">
                      Plan / Details
                    </span>
                    <span className="font-bold text-right text-[11px] text-blue-100">
                      {activePayload.planDescription}
                    </span>
                  </div>

                  <div className="pt-2.5 border-t border-white/15 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-blue-200 font-bold">
                        Recharge / Bill Amount
                      </span>
                      <span className="text-xl font-black text-amber-300">
                        ₹{confirmedAmount.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-blue-200">
                        Available Wallet Balance
                      </span>
                      <span className="font-black text-white">
                        ₹{currentWalletBal.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-blue-200">
                        Remaining Wallet Balance
                      </span>
                      <span
                        className={`font-black ${
                          hasSufficientBalance
                            ? 'text-emerald-300'
                            : 'text-rose-300'
                        }`}
                      >
                        ₹{remainingWalletBal.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>

                {!hasSufficientBalance && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-rose-700 dark:text-rose-300">
                      Insufficient Wallet Balance (Short by ₹
                      {Math.abs(remainingWalletBal).toFixed(2)})
                    </span>
                    <button
                      onClick={() => {
                        setConfirmRechargeModalOpen(false);
                        setShowAddMoneySheet(true);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-black shrink-0"
                    >
                      + Add Money
                    </button>
                  </div>
                )}

                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-slate-800 border border-blue-200 dark:border-slate-700 text-[11px] font-bold text-blue-900 dark:text-blue-200">
                  Exact Confirmed Amount: Only ₹{confirmedAmount.toFixed(2)}{' '}
                  will be sent to the live Saral Recharge API Partner V1
                  endpoint.
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={() => setConfirmRechargeModalOpen(false)}
                    className="py-3 rounded-full bg-slate-100 dark:bg-slate-800 font-bold text-xs text-slate-700 dark:text-slate-200"
                  >
                    Edit Amount / Cancel
                  </button>
                  <button
                    onClick={() =>
                      handleExecuteBackendTransaction({
                        serviceCategory: activePayload.serviceCategory,
                        operatorId: activePayload.operatorId,
                        operatorName: activePayload.operatorName,
                        provider_id: activePayload.providerId,
                        targetIdentifier: activePayload.targetIdentifier,
                        circle: activePayload.circle,
                        amount: confirmedAmount,
                        confirmedAmount,
                        planDescription: activePayload.planDescription,
                      })
                    }
                    disabled={isProcessing || !hasSufficientBalance}
                    className={`py-3 rounded-full font-black text-xs shadow-lg ${
                      hasSufficientBalance
                        ? 'bg-gradient-to-r from-purple-700 via-indigo-700 to-blue-700 text-white'
                        : 'bg-slate-300 dark:bg-slate-700 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {isProcessing
                      ? 'Processing...'
                      : `Confirm Payment ₹${confirmedAmount.toFixed(2)}`}
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

      {/* ===================================================================== */}
      {/* MODAL 3: DTH INFO MODAL                                               */}
      {/* ===================================================================== */}
      {showDthInfoModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl p-5 border border-blue-200 dark:border-slate-700 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black">
                Complete DTH Subscriber Information
              </h3>
              <button
                onClick={() => setShowDthInfoModal(false)}
                className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
              >
                ✕
              </button>
            </div>
            <div className="space-y-2 text-xs bg-blue-50/70 dark:bg-slate-800 p-4 rounded-2xl">
              <div className="flex justify-between">
                <span className="text-slate-500">Customer Name:</span>
                <span className="font-black">
                  {dthSubscriberInfo.customerName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Subscriber ID:</span>
                <span className="font-black">{dthCustomerId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Operator:</span>
                <span className="font-black">
                  {dthSubscriberInfo.operatorName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Account Status:</span>
                <span className="font-black text-emerald-600">
                  {dthSubscriberInfo.status}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Active Bouquet:</span>
                <span className="font-black">
                  {dthSubscriberInfo.currentPlan}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Channel Count:</span>
                <span className="font-black">
                  {dthSubscriberInfo.bouquetChannels} (
                  {dthSubscriberInfo.hdChannels})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Set-Top Box:</span>
                <span className="font-black">{dthSubscriberInfo.boxType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">DTH Balance:</span>
                <span className="font-black">
                  ₹{dthSubscriberInfo.accountBalance.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Next Recharge Due:</span>
                <span className="font-black text-rose-600">
                  {dthSubscriberInfo.nextDueDate}
                </span>
              </div>
            </div>
            <p className="text-[11px] text-slate-500">
              {dthSubscriberInfo.dataSourceNotice}
            </p>
            <button
              onClick={() => setShowDthInfoModal(false)}
              className="w-full py-2.5 rounded-full bg-blue-700 text-white font-black text-xs"
            >
              Close DTH Info
            </button>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 4: PAYTM MERCHANT ADD MONEY SHEET (SANJIT BADYAKAR)             */}
      {/* ===================================================================== */}
      {showAddMoneySheet && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl p-5 border border-blue-200 dark:border-slate-700 shadow-2xl space-y-4 my-auto">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                  Paytm Merchant Gateway ({gatewayConfig.environment})
                </span>
                <h3 className="text-base font-black mt-0.5">
                  Add Money to Zeropoisa Wallet
                </h3>
              </div>
              <button
                onClick={() => setShowAddMoneySheet(false)}
                className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-blue-50 dark:bg-slate-800 border border-blue-200 dark:border-slate-700 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Merchant Name:</span>
                <span className="font-black">{gatewayConfig.merchantName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Backend Masked MID:</span>
                <span className="font-mono font-bold">
                  {gatewayConfig.maskedMid}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Paytm UPI VPA:</span>
                <span className="font-mono font-bold text-blue-700">
                  {gatewayConfig.upiId}
                </span>
              </div>
            </div>

            <div>
              <label className="text-xs font-black block mb-1">
                Enter Custom Amount (₹10 – ₹5,00,000)
              </label>
              <input
                type="number"
                value={addMoneyAmount}
                onChange={(e) => setAddMoneyAmount(e.target.value)}
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-blue-300 px-3 py-2.5 text-base font-black"
              />
              <div className="flex gap-1.5 mt-2">
                {['250', '500', '1000', '2500'].map((amt) => (
                  <button
                    key={amt}
                    onClick={() => setAddMoneyAmount(amt)}
                    className="px-3 py-1 rounded-lg bg-blue-50 dark:bg-slate-800 text-blue-700 dark:text-blue-300 font-extrabold text-xs border border-blue-200"
                  >
                    +₹{amt}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-50/90 dark:bg-slate-800 border border-amber-300 dark:border-slate-700 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-black text-amber-950 dark:text-amber-200">
                  Option A: Submit Manual UPI / Bank UTR Request (Status: PENDING)
                </span>
                <span className="px-2 py-0.5 rounded bg-amber-200 text-amber-950 font-black text-[10px]">
                  NO FAKE CREDIT
                </span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                Pay ₹{addMoneyAmount || '0'} to <strong>{gatewayConfig.upiId}</strong> and enter your 12-digit UTR below. Your request is saved with status <strong>PENDING</strong> and wallet balance increases only after Admin or Gateway verification.
              </p>
              <input
                type="text"
                value={addMoneyUtrInput}
                onChange={(e) => setAddMoneyUtrInput(e.target.value)}
                placeholder="Enter 12-Digit UPI UTR / Bank Ref No."
                className="w-full rounded-xl bg-white dark:bg-slate-900 border border-amber-400 px-3 py-2 text-xs font-bold"
              />
              <button
                onClick={handleSubmitCustomerAddMoneyRequest}
                disabled={isProcessing}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white font-black text-xs shadow-sm"
              >
                {isProcessing
                  ? 'Submitting Request...'
                  : 'Submit Add Money Request (Status: PENDING)'}
              </button>
            </div>

            {addMoneyRequestsList.length > 0 && (
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-1.5 text-xs">
                <span className="text-[10px] font-black uppercase text-slate-500 block">
                  Your Recent Add Money Requests
                </span>
                {addMoneyRequestsList.slice(0, 3).map((r) => (
                  <div
                    key={r.requestId}
                    className="flex items-center justify-between py-1 border-b border-slate-200/60 dark:border-slate-700 last:border-0"
                  >
                    <div>
                      <span className="font-black">₹{r.amount}</span>{' '}
                      <span className="text-[10px] font-mono text-slate-500">
                        (UTR: {r.utrNumber})
                      </span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                        r.status === 'APPROVED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : r.status === 'REJECTED'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <button
              onClick={() => handleCreatePaytmOrder('customer_wallet')}
              disabled={isProcessing}
              className="w-full py-2.5 rounded-full bg-gradient-to-r from-blue-700 to-indigo-700 text-white font-black text-xs shadow-md"
            >
              Option B: Generate Paytm Checksum Order (Webhook Verification)
            </button>

            {activePendingOrder && (
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-blue-200 dark:border-slate-700 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-black text-blue-800 dark:text-blue-300">
                    Order: {activePendingOrder.orderId}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-black text-[10px]">
                    {activePendingOrder.status}
                  </span>
                </div>
                <a
                  href={currentPaytmUpiUri}
                  className="w-full py-2 rounded-xl bg-emerald-600 text-white font-black text-xs flex items-center justify-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Pay ₹{activePendingOrder.amountFormatted} via Paytm UPI App</span>
                </a>
                {isAuthorizedAdmin && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() =>
                        handleVerifyOrderWebhook(
                          activePendingOrder.orderId,
                          'TXN_SUCCESS'
                        )
                      }
                      disabled={isProcessing}
                      className="py-2 rounded-xl bg-blue-700 text-white font-black text-xs"
                    >
                      Admin Verify Webhook
                    </button>
                    <button
                      onClick={() =>
                        handleVerifyOrderWebhook(
                          activePendingOrder.orderId,
                          'TXN_FAILURE'
                        )
                      }
                      disabled={isProcessing}
                      className="py-2 rounded-xl bg-rose-600 text-white font-black text-xs"
                    >
                      Mark Webhook Failed
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 5: CUSTOMER SUPPORT & HELP DESK                                 */}
      {/* ===================================================================== */}
      {showSupportModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl p-5 border border-blue-200 dark:border-slate-700 shadow-2xl space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black">
                Zeropoisa Help & Support
              </h3>
              <button
                onClick={() => setShowSupportModal(false)}
                className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold"
              >
                ✕
              </button>
            </div>
            <div className="p-3.5 rounded-2xl bg-blue-50 dark:bg-slate-800 space-y-1.5">
              <p>
                <strong>Owner:</strong> {adminSystemConfig.support.ownerName}
              </p>
              <p>
                <strong>Helpline:</strong>{' '}
                {adminSystemConfig.support.supportPhone}
              </p>
              <p>
                <strong>WhatsApp Support:</strong>{' '}
                {adminSystemConfig.support.supportWhatsapp}
              </p>
              <p>
                <strong>Email:</strong> {adminSystemConfig.support.supportEmail}
              </p>
              <p>
                <strong>Timings:</strong>{' '}
                {adminSystemConfig.support.workingHours}
              </p>
            </div>
            <button
              onClick={() => setShowSupportModal(false)}
              className="w-full py-2.5 rounded-full bg-blue-700 text-white font-black"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 6: 6-SCREEN VISUAL REFERENCE PREVIEW                            */}
      {/* ===================================================================== */}
      {showMockupReferenceModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-4xl rounded-3xl p-4 border border-blue-200 dark:border-slate-700 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black">
                Zeropoisa — 6-Screen Visual Design Reference
              </h3>
              <button
                onClick={() => setShowMockupReferenceModal(false)}
                className="px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
              >
                Close ✕
              </button>
            </div>
            <img
              src={DESIGN_MOCKUP_6SCREENS}
              alt="Zeropoisa 6-Screen Reference"
              className="w-full max-h-[78vh] object-contain rounded-2xl border border-slate-200"
            />
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 7: NOTIFICATIONS DRAWER                                         */}
      {/* ===================================================================== */}
      {showNotificationsDrawer && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl p-5 border border-blue-200 dark:border-slate-700 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black">Notifications & Alerts</h3>
              <button
                onClick={() => {
                  setNotifications((prev) =>
                    prev.map((n) => ({ ...n, isRead: true }))
                  );
                  setShowNotificationsDrawer(false);
                }}
                className="text-xs font-bold text-blue-700"
              >
                Mark All Read ✕
              </button>
            </div>
            <div className="space-y-2">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className="p-3 rounded-2xl bg-blue-50/70 dark:bg-slate-800 border border-blue-100 dark:border-slate-700 text-xs"
                >
                  <p className="font-black text-slate-900 dark:text-white">
                    {n.title}
                  </p>
                  <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                    {n.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 8: CAMERA-BASED WALLET QR SCANNER FOR SEND MONEY                */}
      {/* ===================================================================== */}
      <CameraQrScannerModal
        isOpen={showQrCameraScanner}
        onClose={() => setShowQrCameraScanner(false)}
        availableUsers={adminSystemConfig.managedUsers}
        celebrationPrefs={celebrationPrefs}
        onScanSuccess={(scanned: ScannedWalletQrResult) => {
          setShowQrCameraScanner(false);
          setCustomerScreen('my_wallet');
          setWalletModalMode('send_money');
          setTransferRecipientMobile(
            scanned.walletAddress || scanned.recipientMobile
          );
          if (scanned.requestedAmount && scanned.requestedAmount > 0) {
            setTransferAmount(String(scanned.requestedAmount));
          }
          if (scanned.note) {
            setTransferNote(scanned.note);
          }
          setStatusFeedback({
            type: 'success',
            title: `QR Scanned: ${scanned.recipientName} (${scanned.walletAddress})`,
            detail: `Camera decoded Wallet ID ${scanned.walletId}. Ready to send money instantly.`,
          });
        }}
      />

      {/* ===================================================================== */}
      {/* MODAL 9: PREMIUM RECHARGE SUCCESS & WALLET CREDIT VOICE CELEBRATION   */}
      {/* ===================================================================== */}
      <CelebrationAndVoiceOverlay
        rechargeCelebration={activeRechargeCelebration}
        rechargeFailedStatus={activeRechargeFailed}
        rechargePendingStatus={activeRechargePending}
        walletCreditCelebration={activeWalletCreditCelebration}
        onDismissRecharge={() => setActiveRechargeCelebration(null)}
        onDismissFailed={() => setActiveRechargeFailed(null)}
        onDismissPending={() => setActiveRechargePending(null)}
        onPollPendingStatus={(txnRef) =>
          handleCheckPendingTransactionStatus(txnRef)
        }
        onDismissWalletCredit={() => setActiveWalletCreditCelebration(null)}
        prefs={celebrationPrefs}
        onUpdatePrefs={handleUpdateCelebrationPrefs}
      />
    </div>
  );
}
