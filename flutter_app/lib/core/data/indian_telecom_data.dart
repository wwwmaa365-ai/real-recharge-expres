class RechargePlan {
  final int amount;
  final String validity;
  final String data;
  final String category;
  final String description;

  const RechargePlan({
    required this.amount,
    required this.validity,
    required this.data,
    required this.category,
    required this.description,
  });
}

class IndianOperator {
  final String id;
  final String name;
  final String shortCode;
  final String category; // 'MOBILE' | 'DTH' | 'UTILITY'
  final String saralOperatorCode;
  final List<RechargePlan> plans;

  const IndianOperator({
    required this.id,
    required this.name,
    required this.shortCode,
    required this.category,
    required this.saralOperatorCode,
    this.plans = const [],
  });
}

class IndianTelecomData {
  static const List<String> telecomCircles = [
    'Assam',
    'Andhra Pradesh & Telangana',
    'Bihar & Jharkhand',
    'Chennai',
    'Delhi NCR',
    'Gujarat',
    'Haryana',
    'Himachal Pradesh',
    'Jammu & Kashmir',
    'Karnataka',
    'Kerala',
    'Kolkata',
    'Madhya Pradesh & Chhattisgarh',
    'Maharashtra & Goa',
    'Mumbai',
    'North East',
    'Odisha',
    'Punjab',
    'Rajasthan',
    'Tamil Nadu',
    'UP East',
    'UP West & Uttarakhand',
    'West Bengal',
  ];

  static const List<RechargePlan> _defaultMobilePlans = [
    RechargePlan(
      amount: 299,
      validity: '28 Days',
      data: '1.5 GB/Day',
      category: 'Popular',
      description: 'Unlimited 5G Data + Unlimited Voice Calls + 100 SMS/Day',
    ),
    RechargePlan(
      amount: 199,
      validity: '18 Days',
      data: '1.5 GB/Day',
      category: 'Popular',
      description: 'True 5G Ready Pack + Unlimited Voice Calls + 100 SMS/Day',
    ),
    RechargePlan(
      amount: 349,
      validity: '28 Days',
      data: '2 GB/Day',
      category: 'Unlimited 5G',
      description: 'Hero Unlimited 5G Data + OTT Benefits + 100 SMS/Day',
    ),
    RechargePlan(
      amount: 479,
      validity: '56 Days',
      data: '1.5 GB/Day',
      category: 'Popular',
      description: 'Long Validity 56 Days + Unlimited Calls + 100 SMS/Day',
    ),
    RechargePlan(
      amount: 666,
      validity: '77 Days',
      data: '1.5 GB/Day',
      category: 'Unlimited 5G',
      description: 'Unlimited True 5G Data + Free Caller Tunes + 100 SMS/Day',
    ),
    RechargePlan(
      amount: 749,
      validity: '72 Days',
      data: '2 GB/Day + 20 GB Extra',
      category: 'Special Offers',
      description: 'Festive Extra 20 GB Data Bonus + Unlimited True 5G',
    ),
    RechargePlan(
      amount: 29,
      validity: 'Base Plan',
      data: '2 GB Data',
      category: 'Data Add-On',
      description: 'High-Speed 4G/5G Data Booster Voucher',
    ),
    RechargePlan(
      amount: 100,
      validity: 'Unlimited',
      data: '₹81.75 Talktime',
      category: 'Talktime',
      description: 'Main Balance Talktime Top-Up Voucher',
    ),
    RechargePlan(
      amount: 2999,
      validity: '365 Days',
      data: '2.5 GB/Day',
      category: 'Annual',
      description: 'Full Year 365 Days Unlimited 5G + OTT Subscription',
    ),
  ];

  static const List<IndianOperator> mobileOperators = [
    IndianOperator(
      id: 'jio',
      name: 'Jio',
      shortCode: 'JIO',
      category: 'MOBILE',
      saralOperatorCode: '8',
      plans: _defaultMobilePlans,
    ),
    IndianOperator(
      id: 'airtel',
      name: 'Airtel',
      shortCode: 'AIR',
      category: 'MOBILE',
      saralOperatorCode: '35',
      plans: _defaultMobilePlans,
    ),
    IndianOperator(
      id: 'vi',
      name: 'Vi',
      shortCode: 'VI',
      category: 'MOBILE',
      saralOperatorCode: '10',
      plans: _defaultMobilePlans,
    ),
    IndianOperator(
      id: 'bsnl',
      name: 'BSNL',
      shortCode: 'BSNL',
      category: 'MOBILE',
      saralOperatorCode: '7',
      plans: _defaultMobilePlans,
    ),
  ];

  static const List<IndianOperator> dthOperators = [
    IndianOperator(
      id: 'tataplay',
      name: 'Tata Play',
      shortCode: 'TP',
      category: 'DTH',
      saralOperatorCode: '14',
    ),
    IndianOperator(
      id: 'airteldth',
      name: 'Airtel DTH',
      shortCode: 'ADTH',
      category: 'DTH',
      saralOperatorCode: '11',
    ),
    IndianOperator(
      id: 'dishtv',
      name: 'Dish TV',
      shortCode: 'DISH',
      category: 'DTH',
      saralOperatorCode: '12',
    ),
    IndianOperator(
      id: 'd2h',
      name: 'Videocon d2h',
      shortCode: 'D2H',
      category: 'DTH',
      saralOperatorCode: '15',
    ),
    IndianOperator(
      id: 'sundirect',
      name: 'Sun Direct',
      shortCode: 'SUN',
      category: 'DTH',
      saralOperatorCode: '13',
    ),
  ];

  static const List<IndianOperator> utilityCategories = [
    IndianOperator(
      id: 'electricity',
      name: 'Electricity Bill',
      shortCode: 'ELEC',
      category: 'UTILITY',
      saralOperatorCode: '101',
    ),
    IndianOperator(
      id: 'broadband',
      name: 'Broadband & Fiber',
      shortCode: 'BB',
      category: 'UTILITY',
      saralOperatorCode: '102',
    ),
    IndianOperator(
      id: 'water',
      name: 'Water Bill',
      shortCode: 'WTR',
      category: 'UTILITY',
      saralOperatorCode: '103',
    ),
    IndianOperator(
      id: 'gas',
      name: 'LPG Gas Cylinder',
      shortCode: 'GAS',
      category: 'UTILITY',
      saralOperatorCode: '104',
    ),
    IndianOperator(
      id: 'loan_emi',
      name: 'Loan EMI Payment',
      shortCode: 'EMI',
      category: 'UTILITY',
      saralOperatorCode: '105',
    ),
    IndianOperator(
      id: 'credit_card',
      name: 'Credit Card Bill',
      shortCode: 'CC',
      category: 'UTILITY',
      saralOperatorCode: '106',
    ),
    IndianOperator(
      id: 'insurance',
      name: 'Insurance Premium',
      shortCode: 'INS',
      category: 'UTILITY',
      saralOperatorCode: '107',
    ),
    IndianOperator(
      id: 'fastag',
      name: 'FASTag Recharge',
      shortCode: 'FAST',
      category: 'UTILITY',
      saralOperatorCode: '108',
    ),
    IndianOperator(
      id: 'landline',
      name: 'Landline Postpaid',
      shortCode: 'LAND',
      category: 'UTILITY',
      saralOperatorCode: '109',
    ),
  ];

  static IndianOperator? detectMobileOperator(String rawInput) {
    final digits = rawInput.replaceAll(RegExp(r'\D'), '');
    if (digits.length < 4) return null;
    final prefix2 = digits.substring(0, 2);
    if (['91', '70', '88', '89', '60', '69'].contains(prefix2)) {
      return mobileOperators[0]; // Jio
    }
    if (['98', '99', '97', '96', '80', '81'].contains(prefix2)) {
      return mobileOperators[1]; // Airtel
    }
    if (['90', '92', '93', '95', '82', '83'].contains(prefix2)) {
      return mobileOperators[2]; // Vi
    }
    if (['94', '84', '75'].contains(prefix2)) {
      return mobileOperators[3]; // BSNL
    }
    return null;
  }
}
