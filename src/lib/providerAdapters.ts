export type ProviderAdapterId =
  | 'saral_recharge_v1'
  | 'airtel_mitra_b2b'
  | 'jio_pos_plus_api'
  | 'vi_smart_connect'
  | 'bsnl_sanchar_soft'
  | 'dth_direct_b2b'
  | 'manual_reconciliation_only';

export type ConnectionState =
  | 'connected'
  | 'not_connected'
  | 'manual_reconciliation'
  | 'disabled';

export interface ProviderAdapterSpec {
  id: ProviderAdapterId;
  name: string;
  distributorType: string;
  supportedOperators: string[];
  supportsBalanceInquiry: boolean;
  supportsAutoFundTransfer: boolean;
  requiresServerMpin: boolean;
  requiredCredentials: string[];
  requiredPermissions: string[];
  officialApiDocsNote: string;
}

export const PROVIDER_ADAPTER_SPECS: ProviderAdapterSpec[] = [
  {
    id: 'saral_recharge_v1',
    name: 'Saral Recharge API Partner V1 (saralrecharge.co.in/api/ApiPartner/V1)',
    distributorType: 'Multi-Operator Mobile, DTH & Bill Payment Partner Switch',
    supportedOperators: ['Airtel', 'Jio', 'Vi', 'BSNL', 'DTH'],
    supportsBalanceInquiry: true,
    supportsAutoFundTransfer: true,
    requiresServerMpin: true,
    requiredCredentials: [
      'SARAL_RECHARGE_API_KEY (api_key — Server-Side Only)',
      'SARAL_RECHARGE_PIN (pin — Server-Side Only)',
    ],
    requiredPermissions: [
      'Recharge (/ApiPartner/V1/Recharge with service_id=1 & provider_id)',
      'Transaction Status Check (/ApiPartner/V1/RechargeStatus)',
      'Balance Check (/ApiPartner/V1/Balance)',
      'Complaint (/ApiPartner/V1/RechargeComplaint) & GET Webhook (/api/saral/webhook)',
    ],
    officialApiDocsNote:
      'Supports real-time Recharge, RechargeStatus, Balance Check, RechargeComplaint, and GET Webhook callback with order_id & live operator_id.',
  },
  {
    id: 'airtel_mitra_b2b',
    name: 'Airtel Mitra B2B / Authorized Telecom Aggregator API',
    distributorType: 'Airtel Prepaid & Airtel Digital TV Authorized B2B Partner',
    supportedOperators: ['Airtel', 'DTH'],
    supportsBalanceInquiry: true,
    supportsAutoFundTransfer: true,
    requiresServerMpin: true,
    requiredCredentials: [
      'AIRTEL_B2B_PARTNER_CODE (Dealer/Retailer MSISDN)',
      'AIRTEL_B2B_CLIENT_ID',
      'AIRTEL_B2B_HMAC_SECRET (Server-Side Vault Only)',
      'AIRTEL_MPIN_SHA256_HASH (Server-Side Only)',
    ],
    requiredPermissions: [
      'Static Server IP Whitelisting with Telecom Aggregator',
      'Prepaid Recharge & Balance Inquiry Scope',
      'Distributor-to-Retailer Fund Transfer Scope',
    ],
    officialApiDocsNote:
      'Supports real-time balance inquiry, automated distributor fund transfer, and MPIN-authenticated recharge execution.',
  },
  {
    id: 'jio_pos_plus_api',
    name: 'Reliance Jio B2B / Authorized Recharge Partner Interface',
    distributorType: 'Jio Prepaid & JioFiber Authorized Distributor Gateway',
    supportedOperators: ['Jio'],
    supportsBalanceInquiry: true,
    supportsAutoFundTransfer: true,
    requiresServerMpin: true,
    requiredCredentials: [
      'JIO_PARTNER_POS_ID (10-digit Agent ID)',
      'JIO_API_KEY_SECRET (Server-Side Env Only)',
      'JIO_DISTRIBUTOR_WALLET_ID',
    ],
    requiredPermissions: [
      'TLS 1.2+ Mutual Auth / Static IP Whitelist',
      'ETopUp Balance Check & Recharge Submit API',
    ],
    officialApiDocsNote:
      'Supports automated wallet balance inquiry and idempotent E-TopUp recharge confirmation.',
  },
  {
    id: 'vi_smart_connect',
    name: 'Vi (Vodafone Idea) SmartConnect B2B Partner Interface',
    distributorType: 'Vi Prepaid Authorized Trade Partner',
    supportedOperators: ['Vi'],
    supportsBalanceInquiry: true,
    supportsAutoFundTransfer: false,
    requiresServerMpin: true,
    requiredCredentials: [
      'VI_RETAILER_CODE',
      'VI_API_TOKEN (Server-Side Vault)',
      'VI_MPIN_HASH',
    ],
    requiredPermissions: [
      'Recharge Execution & Status Check API',
      'Manual Distributor Stock Allocation (Auto Transfer Not Supported)',
    ],
    officialApiDocsNote:
      'Supports balance inquiry and recharge execution. Automated fund transfer is not exposed via public API; requires manual distributor stock transfer and UTR reconciliation.',
  },
  {
    id: 'bsnl_sanchar_soft',
    name: 'BSNL CTOPUP / SancharSoft Authorized B2B Interface',
    distributorType: 'BSNL Circle Distributor / CTOPUP Portal',
    supportedOperators: ['BSNL'],
    supportsBalanceInquiry: false,
    supportsAutoFundTransfer: false,
    requiresServerMpin: true,
    requiredCredentials: [
      'BSNL_CTOPUP_MSISDN',
      'BSNL_DEALER_ID',
      'BSNL_MPIN_HASH',
    ],
    requiredPermissions: [
      'Circle-Specific CTOPUP Gateway Access',
      'Manual Balance Reconciliation Workflow',
    ],
    officialApiDocsNote:
      'Balance inquiry API is Not Connected on standard CTOPUP; stock allocation and ledger sync use manual distributor reconciliation.',
  },
  {
    id: 'dth_direct_b2b',
    name: 'Direct Multi-DTH Authorized B2B Aggregator (Tata Play / Dish / d2h / Sun)',
    distributorType: 'All-India DTH Recharge B2B Switch',
    supportedOperators: ['DTH', 'Tata Play', 'Airtel Digital TV', 'Dish TV', 'd2h', 'Sun Direct'],
    supportsBalanceInquiry: true,
    supportsAutoFundTransfer: true,
    requiresServerMpin: false,
    requiredCredentials: [
      'DTH_SWITCH_MERCHANT_ID',
      'DTH_SWITCH_BEARER_TOKEN (Server-Side Env Only)',
    ],
    requiredPermissions: [
      'DTH Subscriber Info Fetch & Instant Top-Up Scope',
      'Webhook Callback Verification Scope',
    ],
    officialApiDocsNote:
      'Supports subscriber validation, real-time partner balance inquiry, and instant DTH recharge confirmation.',
  },
  {
    id: 'manual_reconciliation_only',
    name: 'Offline / Manual Distributor Stock Ledger (No Live API)',
    distributorType: 'Manual NEFT/IMPS/UPI Stock Transfer to Retailer SIM',
    supportedOperators: ['Airtel', 'Jio', 'Vi', 'BSNL', 'DTH'],
    supportsBalanceInquiry: false,
    supportsAutoFundTransfer: false,
    requiresServerMpin: false,
    requiredCredentials: [
      'Retailer Partner ID & Distributor Reference Only (No Live API Credentials Connected)',
    ],
    requiredPermissions: [
      'Admin Manual UTR Reconciliation & Ledger Verification',
    ],
    officialApiDocsNote:
      'API Not Connected. Never simulates transfers—every allocation requires an explicit distributor UTR / reference and admin reconciliation.',
  },
];

export function getAdapterSpec(id: ProviderAdapterId): ProviderAdapterSpec {
  return (
    PROVIDER_ADAPTER_SPECS.find((a) => a.id === id) ||
    PROVIDER_ADAPTER_SPECS[0]
  );
}
