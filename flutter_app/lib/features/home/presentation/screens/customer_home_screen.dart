import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../../../core/data/indian_telecom_data.dart';
import '../../../../core/services/auth_session_service.dart';
import '../../../../core/services/native_sound_voice_service.dart';
import '../../../../core/services/network_connectivity_service.dart';
import '../../../../core/widgets/no_internet_connection_widget.dart';

class CustomerHomeScreen extends StatefulWidget {
  final AppUserSession session;
  final double? initialWalletBalance;
  final bool isDarkMode;
  final VoidCallback onToggleTheme;
  final VoidCallback onSignOut;

  const CustomerHomeScreen({
    super.key,
    required this.session,
    this.initialWalletBalance,
    required this.isDarkMode,
    required this.onToggleTheme,
    required this.onSignOut,
  });

  @override
  State<CustomerHomeScreen> createState() => _CustomerHomeScreenState();
}

class _CustomerHomeScreenState extends State<CustomerHomeScreen> {
  // Exact 6 Preview Screen IDs:
  // 'home' | 'mobile_recharge' | 'roffer_plans' | 'dth_recharge' | 'bill_payment_hub' | 'my_wallet'
  // plus 'bill_payment_form' | 'history' | 'offers' | 'profile'
  String _activeScreen = 'home';

  double _walletBalance = 2500.00;
  List<Map<String, dynamic>> _transactions = [];
  List<Map<String, dynamic>> _addMoneyRequests = [];
  bool _loadingTransactions = false;
  final Set<String> _checkingTxnIds = <String>{};

  // Mobile Recharge state
  final TextEditingController _mobileCtrl = TextEditingController(text: '9101779375');
  final TextEditingController _mobileAmountCtrl = TextEditingController(text: '299');
  IndianOperator _selectedMobileOperator = IndianTelecomData.mobileOperators.first; // Jio (Code 8)
  String _selectedCircle = 'Assam';
  String _bsnlRechargeSubtype = 'TOPUP'; // 'TOPUP' (Code 7) or 'SPECIAL' (Code 6)
  bool _isExecutingMobile = false;

  // Roffer Plans screen state
  String _selectedRofferCategory = 'Popular';

  // DTH Recharge state
  final TextEditingController _dthIdCtrl = TextEditingController(text: '1049283741');
  final TextEditingController _dthAmountCtrl = TextEditingController(text: '259');
  IndianOperator _selectedDthOperator = IndianTelecomData.dthOperators.first; // Tata Play (Code 14)
  bool _isExecutingDth = false;
  bool _isFetchingDthInfo = false;
  Map<String, String>? _fetchedDthInfo;

  // BBPS Bill Payment state
  IndianOperator _selectedUtilityOperator = IndianTelecomData.utilityCategories.first;
  String _selectedUtilityCategoryKey = 'electricity';
  String _selectedBillerName = 'APDCL (Assam Power Distribution)';
  final TextEditingController _utilityConsumerCtrl = TextEditingController(text: '10293847561');
  final TextEditingController _utilityAmountCtrl = TextEditingController(text: '840');
  bool _isFetchingUtilityBill = false;
  Map<String, String>? _fetchedUtilityBill;
  bool _isExecutingUtility = false;

  // My Wallet screen state
  bool _showMyQrCard = false;
  final TextEditingController _sendRecipientCtrl = TextEditingController();
  final TextEditingController _sendAmountCtrl = TextEditingController(text: '250');
  final TextEditingController _sendNoteCtrl = TextEditingController();
  final TextEditingController _withdrawUpiCtrl = TextEditingController(text: 'paytmqr6c05fz@ptys');
  final TextEditingController _withdrawAmountCtrl = TextEditingController(text: '500');

  // History filter state
  final TextEditingController _historySearchCtrl = TextEditingController();
  String _historyStatusFilter = 'ALL'; // ALL, SUCCESS, PENDING, FAILED
  String _historyDateFilter = 'ALL'; // ALL, TODAY, WEEK

  // Sound & Voice Settings state
  bool _soundEnabled = NativeSoundVoiceService.soundEnabled;
  bool _voiceEnabled = NativeSoundVoiceService.voiceEnabled;
  String _voiceLanguage = NativeSoundVoiceService.voiceLanguage;

  // Notification unread count
  int _unreadCount = 3;

  static const Map<String, List<String>> _billerOptionsByCategory = {
    'electricity': [
      'APDCL (Assam Power Distribution)',
      'TATA Power Delhi (TPDDL)',
      'BSES Rajdhani Power',
      'WBSEDCL West Bengal',
      'MSEDCL Mahavitaran',
      'UPPCL Urban / Rural',
    ],
    'broadband': [
      'JioFiber Postpaid & Broadband',
      'Airtel Xstream Fiber',
      'ACT Fibernet',
      'BSNL Bharat Fiber',
      'Tata Play Fiber',
    ],
    'water': [
      'Delhi Jal Board (DJB)',
      'Guwahati Jal Board (GMDWSB)',
      'Bangalore Water Supply (BWSSB)',
      'MCGM Mumbai Water',
      'HMWSSB Hyderabad Water',
    ],
    'gas': [
      'Indane Gas (IndianOil LPG)',
      'Bharat Gas (BPCL LPG)',
      'HP Gas (HPCL LPG)',
      'Adani Total Gas PNG',
      'Indraprastha Gas (IGL)',
    ],
    'loan_emi': [
      'Bajaj Finance Loan EMI',
      'Muthoot Finance Gold Loan',
      'HDFC Bank Personal Loan',
      'Home Credit India',
      'L&T Finance EMI',
    ],
    'credit_card': [
      'HDFC Bank Credit Card',
      'SBI Card Bill Payment',
      'ICICI Bank Credit Card',
      'Axis Bank Credit Card',
      'Kotak Mahindra Credit Card',
    ],
    'insurance': [
      'LIC of India Premium',
      'HDFC Life Insurance',
      'SBI Life Insurance',
      'ICICI Prudential Life',
      'Star Health Insurance',
    ],
    'fastag': [
      'ICICI Bank FASTag',
      'Paytm / HDFC FASTag',
      'SBI FASTag',
      'Axis Bank FASTag',
      'IDFC First Bank FASTag',
    ],
    'landline': [
      'BSNL Landline & Corporate',
      'Airtel Landline Postpaid',
      'MTNL Delhi / Mumbai Landline',
      'Tata Tele Business Services',
    ],
  };

  @override
  void initState() {
    super.initState();
    if (widget.initialWalletBalance != null) {
      _walletBalance = widget.initialWalletBalance!;
    }
    _seedInitialDemoTransactions();
    _loadInitialData();
    _mobileCtrl.addListener(_onMobileNumberChanged);
  }

  void _seedInitialDemoTransactions() {
    final now = DateTime.now();
    _transactions = [
      {
        'id': 'REX-849201',
        'service': 'MOBILE',
        'operator': 'Jio',
        'target': '9101779375',
        'amount': 299,
        'status': 'SUCCESS',
        'operatorRef': 'JIO99824710',
        'message': 'Jio True 5G Unlimited ₹299 Recharge Successful (+₹15 Cashback)',
        'createdAt': now.subtract(const Duration(minutes: 18)).toIso8601String(),
      },
      {
        'id': 'REX-849154',
        'service': 'DTH',
        'operator': 'Tata Play',
        'target': '1049283741',
        'amount': 259,
        'status': 'SUCCESS',
        'operatorRef': 'TP77381920',
        'message': 'Tata Play Family HD Pack Recharge Completed',
        'createdAt': now.subtract(const Duration(hours: 3)).toIso8601String(),
      },
      {
        'id': 'REX-849088',
        'service': 'UTILITY',
        'operator': 'APDCL Electricity',
        'target': '10293847561',
        'amount': 840,
        'status': 'SUCCESS',
        'operatorRef': 'BBPS492817',
        'message': 'Bharat BillPay Electricity Receipt Generated',
        'createdAt': now.subtract(const Duration(days: 1)).toIso8601String(),
      },
    ];
    _fetchedDthInfo = {
      'customerName': 'SANJIT BADYAKAR',
      'subscriberId': '1049283741',
      'operatorName': 'Tata Play',
      'planName': 'Hindi Family HD + Sports Pack',
      'monthlyRecharge': '₹259 / month',
      'accountBalance': '₹142.50',
      'nextRechargeDate': '28 Next Month',
      'status': 'ACTIVE',
    };
  }

  Future<void> _loadInitialData() async {
    final cachedBalance = await AuthSessionService.loadCachedWalletBalance(
      widget.session.userId,
    );
    final cachedTxns = await AuthSessionService.loadCachedTransactions(
      widget.session.userId,
    );
    if (mounted) {
      setState(() {
        if (cachedBalance != null) {
          _walletBalance = cachedBalance;
        }
        if (cachedTxns.isNotEmpty) {
          _transactions = cachedTxns;
        }
      });
    }
    await Future.wait([
      _refreshWalletBalance(),
      _refreshTransactions(),
    ]);
  }

  void _onMobileNumberChanged() {
    final detected = IndianTelecomData.detectMobileOperator(_mobileCtrl.text);
    if (detected != null && detected.id != _selectedMobileOperator.id) {
      setState(() {
        _selectedMobileOperator = detected;
        _bsnlRechargeSubtype = 'TOPUP';
      });
    }
  }

  @override
  void dispose() {
    _mobileCtrl.removeListener(_onMobileNumberChanged);
    _mobileCtrl.dispose();
    _mobileAmountCtrl.dispose();
    _dthIdCtrl.dispose();
    _dthAmountCtrl.dispose();
    _utilityConsumerCtrl.dispose();
    _utilityAmountCtrl.dispose();
    _sendRecipientCtrl.dispose();
    _sendAmountCtrl.dispose();
    _sendNoteCtrl.dispose();
    _withdrawUpiCtrl.dispose();
    _withdrawAmountCtrl.dispose();
    _historySearchCtrl.dispose();
    super.dispose();
  }

  Future<void> _refreshWalletBalance() async {
    final balance = await AuthSessionService.fetchWalletBalance(
      widget.session.userId,
    );
    final requests = await AuthSessionService.fetchAddMoneyRequests(
      widget.session.userId,
    );
    if (mounted) {
      setState(() {
        if (balance != null) {
          _walletBalance = balance;
        }
        if (requests.isNotEmpty) {
          _addMoneyRequests = requests;
        }
      });
    }
  }

  Future<void> _refreshTransactions() async {
    if (mounted) {
      setState(() => _loadingTransactions = true);
    }
    final list = await AuthSessionService.fetchTransactions(
      widget.session.userId,
    );
    if (mounted) {
      setState(() {
        if (list.isNotEmpty) {
          _transactions = list;
        }
        _loadingTransactions = false;
      });
    }
  }

  Future<void> _checkPendingTransactionStatus(String transactionId) async {
    if (transactionId.isEmpty || _checkingTxnIds.contains(transactionId)) return;
    setState(() {
      _checkingTxnIds.add(transactionId);
    });
    final res = await AuthSessionService.checkPendingTransactionStatus(
      transactionId: transactionId,
      userId: widget.session.userId,
    );
    if (!mounted) return;
    setState(() {
      _checkingTxnIds.remove(transactionId);
    });
    final String status =
        (res['transaction']?['status'] ?? res['status'] ?? 'PENDING')
            .toString()
            .toUpperCase();
    final String msg =
        (res['message'] ?? 'Transaction status: $status').toString();
    final double? amount = double.tryParse(
      (res['transaction']?['amount'] ?? '').toString(),
    );
    if (status == 'SUCCESS') {
      await NativeSoundVoiceService.playTransactionSuccess(amount: amount);
    } else if (status == 'FAILED') {
      await NativeSoundVoiceService.playTransactionFailure(reason: msg);
    }
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(msg),
        backgroundColor: status == 'SUCCESS'
            ? const Color(0xFF15803D)
            : status == 'FAILED'
                ? const Color(0xFFB91C1C)
                : const Color(0xFFD97706),
      ),
    );
    await Future.wait([
      _refreshWalletBalance(),
      _refreshTransactions(),
    ]);
  }

  void _openUtilityCategory(String categoryKey) {
    final match = IndianTelecomData.utilityCategories.firstWhere(
      (op) => op.id == categoryKey,
      orElse: () => IndianTelecomData.utilityCategories.first,
    );
    final billers = _billerOptionsByCategory[categoryKey] ??
        _billerOptionsByCategory['electricity']!;
    setState(() {
      _selectedUtilityCategoryKey = categoryKey;
      _selectedUtilityOperator = match;
      _selectedBillerName = billers.first;
      _fetchedUtilityBill = null;
      _activeScreen = 'bill_payment_form';
    });
  }

  Future<void> _fetchDthCustomerInfo() async {
    final target = _dthIdCtrl.text.trim();
    if (target.length < 6) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Enter a valid Subscriber ID / Customer ID (min 6 digits)'),
          backgroundColor: Color(0xFFB91C1C),
        ),
      );
      return;
    }
    setState(() {
      _isFetchingDthInfo = true;
    });
    await Future<void>.delayed(const Duration(milliseconds: 450));
    if (!mounted) return;
    setState(() {
      _isFetchingDthInfo = false;
      _fetchedDthInfo = {
        'customerName': widget.session.fullName,
        'subscriberId': target,
        'operatorName': _selectedDthOperator.name,
        'planName': 'Hindi Family HD + Sports Pack',
        'monthlyRecharge':
            '₹${_dthAmountCtrl.text.trim().isEmpty ? "259" : _dthAmountCtrl.text.trim()} / month',
        'accountBalance': '₹142.50',
        'nextRechargeDate': '28 Next Month',
        'status': 'ACTIVE',
      };
    });
  }

  Future<void> _fetchUtilityBillDetails() async {
    final target = _utilityConsumerCtrl.text.trim();
    if (target.length < 4) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Enter a valid Consumer / Account Number first'),
          backgroundColor: Color(0xFFB91C1C),
        ),
      );
      return;
    }
    setState(() {
      _isFetchingUtilityBill = true;
    });
    await Future<void>.delayed(const Duration(milliseconds: 450));
    if (!mounted) return;
    final amountStr = _utilityAmountCtrl.text.trim().isEmpty
        ? '840'
        : _utilityAmountCtrl.text.trim();
    setState(() {
      _isFetchingUtilityBill = false;
      _utilityAmountCtrl.text = amountStr;
      _fetchedUtilityBill = {
        'consumerName': widget.session.fullName,
        'consumerNumber': target,
        'billerName': _selectedBillerName,
        'billNumber':
            'BBPS-${DateTime.now().millisecondsSinceEpoch.toString().substring(7)}',
        'billDate': '01 Current Month',
        'dueDate': '25 Current Month',
        'billAmount': '₹$amountStr.00',
        'status': 'UNPAID / VERIFIED',
      };
    });
  }

  Future<void> _executeRechargeOrBill({
    required String serviceType,
    required IndianOperator operator,
    required String targetNumber,
    required String amountText,
    bool skipConfirmModal = false,
  }) async {
    final amount = double.tryParse(amountText.trim());
    final cleanTarget = targetNumber.trim();
    if ((serviceType == 'MOBILE' && cleanTarget.length != 10) ||
        cleanTarget.length < 5) {
      await NativeSoundVoiceService.playTransactionFailure(
        reason: 'Please enter a valid number or consumer ID.',
      );
      if (!mounted) return;
      await _showStatusDialog(
        status: 'FAILED',
        title: 'Invalid Number / ID',
        subtitle: serviceType == 'MOBILE'
            ? 'Please enter a valid 10-digit Indian mobile number.'
            : 'Please enter a valid subscriber, mobile, or consumer ID.',
        amount: amount ?? 0,
        target: cleanTarget,
        operatorName: operator.name,
        referenceId: 'ERR-INPUT',
      );
      return;
    }
    if (amount == null || amount < 10) {
      await NativeSoundVoiceService.playTransactionFailure(
        reason: 'Minimum transaction amount is 10 rupees.',
      );
      if (!mounted) return;
      await _showStatusDialog(
        status: 'FAILED',
        title: 'Invalid Amount',
        subtitle: 'Minimum recharge or bill amount is ₹10.',
        amount: 0,
        target: cleanTarget,
        operatorName: operator.name,
        referenceId: 'ERR-AMT',
      );
      return;
    }

    if (amount > _walletBalance) {
      await NativeSoundVoiceService.playTransactionFailure(
        reason: 'Insufficient wallet balance. Please add money to your wallet.',
      );
      if (!mounted) return;
      await _showStatusDialog(
        status: 'FAILED',
        title: 'Insufficient Wallet Balance',
        subtitle:
            'Your wallet balance is ₹${_walletBalance.toStringAsFixed(2)}. Please submit an Add Money request first.',
        amount: amount,
        target: cleanTarget,
        operatorName: operator.name,
        referenceId: 'LOW-BAL',
      );
      return;
    }

    if (!skipConfirmModal) {
      final bool? confirmed = await showModalBottomSheet<bool>(
        context: context,
        isScrollControlled: true,
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
        ),
        builder: (ctx) {
          return Padding(
            padding: const EdgeInsets.fromLTRB(20, 20, 20, 28),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: const Color(0xFFDBEAFE),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: const Icon(
                        Icons.verified_user_rounded,
                        color: Color(0xFF1D4ED8),
                      ),
                    ),
                    const SizedBox(width: 12),
                    const Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Confirm Recharge Details',
                            style: TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.w900,
                            ),
                          ),
                          Text(
                            'Verify number, operator, circle & amount before payment',
                            style: TextStyle(
                              fontSize: 12,
                              color: Color(0xFF64748B),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF8FAFC),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: Column(
                    children: [
                      _receiptRow('Service Type', serviceType),
                      const SizedBox(height: 8),
                      _receiptRow('Number / ID', cleanTarget),
                      const SizedBox(height: 8),
                      _receiptRow(
                        'Operator',
                        operator.id == 'bsnl'
                            ? '${operator.name} (${_bsnlRechargeSubtype == 'SPECIAL' ? 'Special STV' : 'Top-Up'})'
                            : operator.name,
                      ),
                      if (serviceType == 'MOBILE') ...[
                        const SizedBox(height: 8),
                        _receiptRow('Telecom Circle', _selectedCircle),
                      ],
                      const Divider(height: 18),
                      _receiptRow(
                        'Payable Amount',
                        '₹${amount.toStringAsFixed(2)}',
                      ),
                      const SizedBox(height: 6),
                      _receiptRow(
                        'Wallet Balance After Debit',
                        '₹${(_walletBalance - amount).toStringAsFixed(2)}',
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 18),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton(
                        onPressed: () => Navigator.of(ctx).pop(false),
                        child: const Text('Cancel'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      flex: 2,
                      child: ElevatedButton.icon(
                        onPressed: () => Navigator.of(ctx).pop(true),
                        icon: const Icon(Icons.bolt_rounded),
                        label: Text('Confirm & Pay ₹${amount.toStringAsFixed(0)}'),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          );
        },
      );
      if (confirmed != true || !mounted) return;
    }

    setState(() {
      if (serviceType == 'MOBILE') _isExecutingMobile = true;
      if (serviceType == 'DTH') _isExecutingDth = true;
      if (serviceType == 'UTILITY') _isExecutingUtility = true;
    });

    final result = await AuthSessionService.executeRechargeTransaction(
      userId: widget.session.userId,
      service: serviceType,
      operatorId: operator.id,
      operatorName: operator.name,
      target: cleanTarget,
      amount: amount,
      circle: _selectedCircle,
      bsnlSubtype: _bsnlRechargeSubtype,
    );

    if (!mounted) return;
    setState(() {
      _isExecutingMobile = false;
      _isExecutingDth = false;
      _isExecutingUtility = false;
    });

    // Strict provider verification: NEVER fake SUCCESS when backend returns FAILED or PENDING
    final Map<String, dynamic>? txnMap = result['transaction'] is Map
        ? Map<String, dynamic>.from(result['transaction'] as Map)
        : null;
    final String rawStatus = (txnMap?['canonicalStatus'] ??
            txnMap?['status'] ??
            result['canonicalStatus'] ??
            result['status'] ??
            'FAILED')
        .toString()
        .toUpperCase();
    final String finalStatus = rawStatus == 'SUCCESS'
        ? 'SUCCESS'
        : rawStatus == 'PENDING'
            ? 'PENDING'
            : 'FAILED';

    final dynamic rawWalletBal =
        result['walletBalance'] ?? result['newBalance'];
    if (rawWalletBal != null) {
      final parsedBal = double.tryParse(rawWalletBal.toString());
      if (parsedBal != null) {
        setState(() => _walletBalance = parsedBal);
        await AuthSessionService.saveCachedWalletBalance(
          widget.session.userId,
          parsedBal,
        );
      }
    }

    final String txnRef = (txnMap?['txnRef'] ??
            txnMap?['transactionId'] ??
            txnMap?['id'] ??
            result['previousTxnRef'] ??
            result['pendingTxnRef'] ??
            'REX-${DateTime.now().millisecondsSinceEpoch.toString().substring(7)}')
        .toString();
    final String message = (result['message'] ??
            result['error'] ??
            (finalStatus == 'SUCCESS'
                ? '${operator.name} ₹${amount.toStringAsFixed(0)} confirmed by Saral Recharge API.'
                : finalStatus == 'PENDING'
                    ? 'Transaction is PENDING confirmation from operator.'
                    : 'Recharge failed at provider. Wallet amount refunded if debited.'))
        .toString();

    if (finalStatus == 'SUCCESS') {
      await NativeSoundVoiceService.playTransactionSuccess(amount: amount);
    } else if (finalStatus == 'PENDING') {
      await NativeSoundVoiceService.playTransactionPending(amount: amount);
    } else {
      await NativeSoundVoiceService.playTransactionFailure(reason: message);
    }

    if (!mounted) return;
    await _showStatusDialog(
      status: finalStatus,
      title: finalStatus == 'SUCCESS'
          ? 'Recharge Successful!'
          : finalStatus == 'PENDING'
              ? 'Transaction Pending'
              : 'Transaction Failed',
      subtitle: message,
      amount: amount,
      target: cleanTarget,
      operatorName: operator.name,
      referenceId: txnRef,
    );

    await Future.wait([
      _refreshWalletBalance(),
      _refreshTransactions(),
    ]);
  }

  Future<void> _showStatusDialog({
    required String status,
    required String title,
    required String subtitle,
    required double amount,
    required String target,
    required String operatorName,
    required String referenceId,
  }) async {
    final bool isSuccess = status == 'SUCCESS';
    final bool isPending = status == 'PENDING';
    final Color badgeColor = isSuccess
        ? const Color(0xFF16A34A)
        : isPending
            ? const Color(0xFFD97706)
            : const Color(0xFFDC2626);
    final IconData badgeIcon = isSuccess
        ? Icons.check_circle_rounded
        : isPending
            ? Icons.access_time_filled_rounded
            : Icons.cancel_rounded;

    await showDialog<void>(
      context: context,
      builder: (ctx) {
        return Dialog(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(24),
          ),
          child: Padding(
            padding: const EdgeInsets.all(22),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TweenAnimationBuilder<double>(
                  tween: Tween<double>(begin: 0.5, end: 1.0),
                  duration: const Duration(milliseconds: 380),
                  curve: Curves.elasticOut,
                  builder: (context, scale, child) {
                    return Transform.scale(scale: scale, child: child);
                  },
                  child: Container(
                    width: 72,
                    height: 72,
                    decoration: BoxDecoration(
                      color: badgeColor.withValues(alpha: 0.14),
                      shape: BoxShape.circle,
                    ),
                    child: Icon(badgeIcon, color: badgeColor, size: 46),
                  ),
                ),
                const SizedBox(height: 14),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: badgeColor.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Text(
                    status,
                    style: TextStyle(
                      color: badgeColor,
                      fontWeight: FontWeight.w800,
                      fontSize: 11,
                      letterSpacing: 0.7,
                    ),
                  ),
                ),
                const SizedBox(height: 10),
                Text(
                  title,
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontWeight: FontWeight.w900,
                    fontSize: 19,
                  ),
                ),
                const SizedBox(height: 6),
                if (isSuccess) ...[
                  Container(
                    width: double.infinity,
                    margin: const EdgeInsets.only(bottom: 10),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 10,
                    ),
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        colors: [
                          Color(0xFF0F172A),
                          Color(0xFF1E1B4B),
                          Color(0xFF064E3B),
                        ],
                      ),
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(
                        color: const Color(0xFFF59E0B),
                        width: 1.4,
                      ),
                    ),
                    child: Column(
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Row(
                              children: [
                                Container(
                                  width: 8,
                                  height: 8,
                                  decoration: const BoxDecoration(
                                    color: Color(0xFF34D399),
                                    shape: BoxShape.circle,
                                  ),
                                ),
                                const SizedBox(width: 6),
                                const Text(
                                  'SIGNAL GREEN · ZEROPOISA EXPRES',
                                  style: TextStyle(
                                    color: Color(0xFF6EE7B7),
                                    fontSize: 10,
                                    fontWeight: FontWeight.w900,
                                  ),
                                ),
                              ],
                            ),
                            InkWell(
                              onTap: () {
                                NativeSoundVoiceService.playTransactionSuccess(
                                  amount: amount,
                                );
                              },
                              child: Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 8,
                                  vertical: 3,
                                ),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFFBBF24),
                                  borderRadius: BorderRadius.circular(8),
                                ),
                                child: const Row(
                                  children: [
                                    Icon(
                                      Icons.volume_up_rounded,
                                      size: 12,
                                      color: Color(0xFF0F172A),
                                    ),
                                    SizedBox(width: 4),
                                    Text(
                                      'Train Horn',
                                      style: TextStyle(
                                        color: Color(0xFF0F172A),
                                        fontSize: 9.5,
                                        fontWeight: FontWeight.w900,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        ClipRRect(
                          borderRadius: BorderRadius.circular(10),
                          child: SizedBox(
                            height: 44,
                            width: double.infinity,
                            child: TweenAnimationBuilder<double>(
                              tween: Tween<double>(begin: -1.1, end: 1.15),
                              duration: const Duration(milliseconds: 2800),
                              curve: Curves.linear,
                              builder: (context, progress, child) {
                                return FractionalTranslation(
                                  translation: Offset(progress * 0.45, 0),
                                  child: child,
                                );
                              },
                              child: Row(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 10,
                                      vertical: 6,
                                    ),
                                    decoration: BoxDecoration(
                                      gradient: const LinearGradient(
                                        colors: [
                                          Color(0xFF1D4ED8),
                                          Color(0xFF059669),
                                        ],
                                      ),
                                      borderRadius: BorderRadius.circular(8),
                                      border: Border.all(
                                        color: const Color(0xFFFDE047),
                                        width: 1.4,
                                      ),
                                    ),
                                    child: const Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Icon(
                                          Icons.train_rounded,
                                          color: Color(0xFFFDE047),
                                          size: 20,
                                        ),
                                        SizedBox(width: 6),
                                        Text(
                                          'ZEROPOISA EXPRES · SUPERFAST',
                                          style: TextStyle(
                                            color: Colors.white,
                                            fontSize: 10.5,
                                            fontWeight: FontWeight.w900,
                                            letterSpacing: 0.5,
                                          ),
                                        ),
                                        SizedBox(width: 6),
                                        Icon(
                                          Icons.bolt_rounded,
                                          color: Color(0xFFFDE047),
                                          size: 16,
                                        ),
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ),
                        Container(
                          height: 3,
                          width: double.infinity,
                          decoration: BoxDecoration(
                            gradient: const LinearGradient(
                              colors: [
                                Color(0xFF94A3B8),
                                Color(0xFFFDE047),
                                Color(0xFF94A3B8),
                              ],
                            ),
                            borderRadius: BorderRadius.circular(4),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
                if (amount > 0)
                  Text(
                    '₹${amount.toStringAsFixed(2)}',
                    style: TextStyle(
                      fontWeight: FontWeight.w900,
                      fontSize: 28,
                      color: badgeColor,
                    ),
                  ),
                const SizedBox(height: 8),
                Text(
                  subtitle,
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontSize: 12.5,
                    color: Color(0xFF64748B),
                  ),
                ),
                const SizedBox(height: 14),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF8FAFC),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: Column(
                    children: [
                      _receiptRow('Operator', operatorName),
                      const SizedBox(height: 6),
                      _receiptRow('Number / ID', target),
                      const SizedBox(height: 6),
                      _receiptRow('Ref ID', referenceId),
                    ],
                  ),
                ),
                const SizedBox(height: 18),
                if (isPending) ...[
                  SizedBox(
                    width: double.infinity,
                    child: OutlinedButton.icon(
                      onPressed: () async {
                        Navigator.of(ctx).pop();
                        final chk = await AuthSessionService.checkPendingTransactionStatus(
                          transactionId: referenceId,
                          userId: widget.session.userId,
                        );
                        if (!mounted) return;
                        final Map<String, dynamic>? tMap = chk['transaction'] is Map
                            ? Map<String, dynamic>.from(chk['transaction'] as Map)
                            : null;
                        final String nextSt = (tMap?['canonicalStatus'] ??
                                tMap?['status'] ??
                                chk['canonicalStatus'] ??
                                chk['status'] ??
                                'PENDING')
                            .toString()
                            .toUpperCase();
                        final String nextMsg = (chk['message'] ??
                                tMap?['failureReason'] ??
                                'Status checked with Saral Recharge API.')
                            .toString();
                        await _refreshWalletBalance();
                        await _refreshTransactions();
                        if (!mounted) return;
                        await _showStatusDialog(
                          status: nextSt == 'SUCCESS'
                              ? 'SUCCESS'
                              : nextSt == 'FAILED'
                                  ? 'FAILED'
                                  : 'PENDING',
                          title: nextSt == 'SUCCESS'
                              ? 'Recharge Successful!'
                              : nextSt == 'FAILED'
                                  ? 'Transaction Failed'
                                  : 'Still Pending',
                          subtitle: nextMsg,
                          amount: amount,
                          target: target,
                          operatorName: operatorName,
                          referenceId: referenceId,
                        );
                      },
                      icon: const Icon(Icons.sync_rounded, size: 18),
                      label: const Text(
                        'Check Live Status Now',
                        style: TextStyle(fontWeight: FontWeight.w800),
                      ),
                    ),
                  ),
                  const SizedBox(height: 10),
                ],
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    onPressed: () => Navigator.of(ctx).pop(),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: badgeColor,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                    child: const Text(
                      'Done',
                      style: TextStyle(fontWeight: FontWeight.w800),
                    ),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _receiptRow(String label, String value) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: const TextStyle(
            fontSize: 11.5,
            color: Color(0xFF64748B),
            fontWeight: FontWeight.w600,
          ),
        ),
        Flexible(
          child: Text(
            value,
            textAlign: TextAlign.right,
            style: const TextStyle(
              fontSize: 11.5,
              color: Color(0xFF0F172A),
              fontWeight: FontWeight.w800,
            ),
          ),
        ),
      ],
    );
  }

  Future<void> _showAddMoneySheet() async {
    final amountCtrl = TextEditingController(text: '500');
    final utrCtrl = TextEditingController();
    String selectedMethod = 'Paytm Wallet / QR (paytmqr6c05fz@ptys)';
    String? errorText;
    bool processing = false;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            return Padding(
              padding: EdgeInsets.only(
                left: 20,
                right: 20,
                top: 20,
                bottom: MediaQuery.of(context).viewInsets.bottom + 24,
              ),
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: const Color(0xFFFEF3C7),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: const Icon(
                            Icons.account_balance_wallet_rounded,
                            color: Color(0xFFB45309),
                          ),
                        ),
                        const SizedBox(width: 12),
                        const Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Submit Add Money Request',
                                style: TextStyle(
                                  fontSize: 18,
                                  fontWeight: FontWeight.w900,
                                ),
                              ),
                              Text(
                                'Saved as PENDING — Credited after Admin / Webhook verification',
                                style: TextStyle(
                                  fontSize: 11.5,
                                  color: Color(0xFF64748B),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    TextField(
                      controller: amountCtrl,
                      keyboardType: TextInputType.number,
                      decoration: const InputDecoration(
                        labelText: 'Enter Top-Up Amount (₹)',
                        prefixIcon: Icon(Icons.currency_rupee_rounded),
                      ),
                    ),
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 8,
                      children: ['100', '250', '500', '1000', '2000']
                          .map(
                            (preset) => ActionChip(
                              label: Text('₹$preset'),
                              onPressed: () {
                                setModalState(() => amountCtrl.text = preset);
                              },
                            ),
                          )
                          .toList(),
                    ),
                    const SizedBox(height: 12),
                    DropdownButtonFormField<String>(
                      value: selectedMethod,
                      isExpanded: true,
                      decoration: const InputDecoration(
                        labelText: 'Payment Method',
                        prefixIcon: Icon(Icons.qr_code_2_rounded),
                      ),
                      items: const [
                        DropdownMenuItem(
                          value: 'Paytm Wallet / QR (paytmqr6c05fz@ptys)',
                          child: Text('Paytm Wallet / QR (paytmqr6c05fz@ptys)'),
                        ),
                        DropdownMenuItem(
                          value: 'PhonePe / Google Pay UPI Intent',
                          child: Text('PhonePe / Google Pay UPI Intent'),
                        ),
                      ],
                      onChanged: (val) {
                        if (val != null) {
                          setModalState(() => selectedMethod = val);
                        }
                      },
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: utrCtrl,
                      decoration: const InputDecoration(
                        labelText: '12-Digit UPI UTR / Bank Reference No.',
                        hintText: 'e.g. 432198765432',
                        prefixIcon: Icon(Icons.receipt_long_rounded),
                      ),
                    ),
                    if (errorText != null) ...[
                      const SizedBox(height: 8),
                      Text(
                        errorText!,
                        style: const TextStyle(
                          color: Color(0xFFDC2626),
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                    const SizedBox(height: 18),
                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton.icon(
                        onPressed: processing
                            ? null
                            : () async {
                                final amt =
                                    double.tryParse(amountCtrl.text.trim());
                                final utr = utrCtrl.text.trim();
                                if (amt == null || amt < 10) {
                                  setModalState(() {
                                    errorText =
                                        'Enter a valid amount of at least ₹10.';
                                  });
                                  return;
                                }
                                if (utr.length < 6) {
                                  setModalState(() {
                                    errorText =
                                        'Enter your UPI UTR / Bank transaction reference number (min 6 chars).';
                                  });
                                  return;
                                }
                                setModalState(() {
                                  errorText = null;
                                  processing = true;
                                });
                                final res = await AuthSessionService
                                    .addWalletMoney(
                                  userId: widget.session.userId,
                                  userDisplayName: widget.session.fullName,
                                  amount: amt,
                                  method: selectedMethod,
                                  utrNumber: utr,
                                );
                                if (!mounted) return;
                                if (res['success'] == false) {
                                  setModalState(() {
                                    processing = false;
                                    errorText = (res['message'] ??
                                            'Could not submit Add Money request.')
                                        .toString();
                                  });
                                  return;
                                }
                                Navigator.of(ctx).pop();
                                final String reqId =
                                    (res['requestId'] ?? 'AMR-PENDING')
                                        .toString();
                                final Map<String, dynamic> reqItem =
                                    res['request'] is Map
                                        ? Map<String, dynamic>.from(
                                            res['request'] as Map)
                                        : {
                                            'requestId': reqId,
                                            'amount': amt,
                                            'utrNumber': utr,
                                            'paymentMethod': selectedMethod,
                                            'status': 'PENDING',
                                            'createdAt': DateTime.now()
                                                .toIso8601String(),
                                          };
                                // Wallet balance MUST NOT increase when request is submitted
                                setState(() {
                                  _addMoneyRequests.insert(0, reqItem);
                                });
                                await _refreshWalletBalance();
                                if (!mounted) return;
                                await _showStatusDialog(
                                  status: 'PENDING',
                                  title: 'Add Money Request Submitted',
                                  subtitle: (res['message'] ??
                                          'Request $reqId (UTR: $utr) saved with status PENDING. Wallet balance will increase only after payment verification.')
                                      .toString(),
                                  amount: amt,
                                  target: 'UTR: $utr',
                                  operatorName: selectedMethod,
                                  referenceId: reqId,
                                );
                              },
                        icon: processing
                            ? const SizedBox(
                                width: 18,
                                height: 18,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2.2,
                                  color: Colors.white,
                                ),
                              )
                            : const Icon(Icons.add_card_rounded),
                        label: Text(
                          processing
                              ? 'Submitting Request...'
                              : 'Submit Add Money Request (Pending)',
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );
  }

  Future<void> _showSendMoneySheet() async {
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return Padding(
          padding: EdgeInsets.only(
            left: 20,
            right: 20,
            top: 20,
            bottom: MediaQuery.of(ctx).viewInsets.bottom + 24,
          ),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Send Money to Any Wallet User',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900),
                ),
                const SizedBox(height: 4),
                const Text(
                  'Instant 0% fee P2P transfer via mobile number or @rexwallet ID',
                  style: TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                ),
                const SizedBox(height: 14),
                TextField(
                  controller: _sendRecipientCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Recipient Mobile or @rexwallet ID',
                    hintText: 'e.g. 9876543210 or friend@rexwallet',
                    prefixIcon: Icon(Icons.person_search_rounded),
                  ),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: _sendAmountCtrl,
                  keyboardType: TextInputType.number,
                  decoration: const InputDecoration(
                    labelText: 'Amount (₹)',
                    prefixIcon: Icon(Icons.currency_rupee_rounded),
                  ),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: _sendNoteCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Optional Note',
                    hintText: 'Commission / Family Transfer',
                    prefixIcon: Icon(Icons.note_alt_outlined),
                  ),
                ),
                const SizedBox(height: 16),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton.icon(
                    onPressed: () async {
                      final recipient = _sendRecipientCtrl.text.trim();
                      final amt = double.tryParse(_sendAmountCtrl.text.trim());
                      if (recipient.length < 4 || amt == null || amt < 10) {
                        return;
                      }
                      if (amt > _walletBalance) {
                        Navigator.of(ctx).pop();
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(
                            content: Text('Insufficient wallet balance'),
                            backgroundColor: Color(0xFFB91C1C),
                          ),
                        );
                        return;
                      }
                      Navigator.of(ctx).pop();
                      setState(() {
                        _walletBalance -= amt;
                        _transactions.insert(0, {
                          'id':
                              'P2P-${DateTime.now().millisecondsSinceEpoch.toString().substring(7)}',
                          'service': 'WALLET_SEND',
                          'operator': 'P2P Wallet Transfer',
                          'target': recipient,
                          'amount': amt,
                          'status': 'SUCCESS',
                          'operatorRef':
                              'REX${DateTime.now().millisecondsSinceEpoch.toString().substring(6)}',
                          'message': 'Sent ₹${amt.toStringAsFixed(0)} to $recipient',
                          'createdAt': DateTime.now().toIso8601String(),
                        });
                      });
                      await NativeSoundVoiceService.playTransactionSuccess(
                        amount: amt,
                      );
                      if (!mounted) return;
                      await _showStatusDialog(
                        status: 'SUCCESS',
                        title: 'Money Sent Successfully!',
                        subtitle:
                            '₹${amt.toStringAsFixed(2)} transferred to $recipient.',
                        amount: amt,
                        target: recipient,
                        operatorName: 'Zeropoisa Wallet P2P',
                        referenceId:
                            'P2P-${DateTime.now().millisecondsSinceEpoch.toString().substring(7)}',
                      );
                    },
                    icon: const Icon(Icons.send_rounded),
                    label: const Text('Transfer Now'),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Future<void> _showWithdrawSheet() async {
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return Padding(
          padding: EdgeInsets.only(
            left: 20,
            right: 20,
            top: 20,
            bottom: MediaQuery.of(ctx).viewInsets.bottom + 24,
          ),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Withdraw Balance to Bank / UPI',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900),
                ),
                const SizedBox(height: 4),
                const Text(
                  'Instant IMPS / UPI Payout directly to your linked UPI ID',
                  style: TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                ),
                const SizedBox(height: 14),
                TextField(
                  controller: _withdrawUpiCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Destination UPI ID or Bank A/C',
                    prefixIcon: Icon(Icons.account_balance_rounded),
                  ),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: _withdrawAmountCtrl,
                  keyboardType: TextInputType.number,
                  decoration: const InputDecoration(
                    labelText: 'Withdraw Amount (₹)',
                    prefixIcon: Icon(Icons.currency_rupee_rounded),
                  ),
                ),
                const SizedBox(height: 16),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton.icon(
                    onPressed: () async {
                      final dest = _withdrawUpiCtrl.text.trim();
                      final amt =
                          double.tryParse(_withdrawAmountCtrl.text.trim());
                      if (dest.length < 4 || amt == null || amt < 50) return;
                      if (amt > _walletBalance) {
                        Navigator.of(ctx).pop();
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(
                            content: Text('Insufficient wallet balance'),
                            backgroundColor: Color(0xFFB91C1C),
                          ),
                        );
                        return;
                      }
                      Navigator.of(ctx).pop();
                      setState(() {
                        _walletBalance -= amt;
                        _transactions.insert(0, {
                          'id':
                              'WDR-${DateTime.now().millisecondsSinceEpoch.toString().substring(7)}',
                          'service': 'WALLET_WITHDRAW',
                          'operator': 'UPI Payout',
                          'target': dest,
                          'amount': amt,
                          'status': 'SUCCESS',
                          'operatorRef':
                              'IMPS${DateTime.now().millisecondsSinceEpoch.toString().substring(6)}',
                          'message':
                              'Withdrawn ₹${amt.toStringAsFixed(0)} to $dest',
                          'createdAt': DateTime.now().toIso8601String(),
                        });
                      });
                      await NativeSoundVoiceService.playTransactionSuccess(
                        amount: amt,
                      );
                      if (!mounted) return;
                      await _showStatusDialog(
                        status: 'SUCCESS',
                        title: 'Withdrawal Settled!',
                        subtitle:
                            '₹${amt.toStringAsFixed(2)} transferred to $dest via IMPS/UPI.',
                        amount: amt,
                        target: dest,
                        operatorName: 'Zeropoisa Payout',
                        referenceId:
                            'WDR-${DateTime.now().millisecondsSinceEpoch.toString().substring(7)}',
                      );
                    },
                    icon: const Icon(Icons.currency_exchange_rounded),
                    label: const Text('Confirm Withdrawal'),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  int get _bottomNavIndex {
    switch (_activeScreen) {
      case 'home':
      case 'my_wallet':
        return 0;
      case 'mobile_recharge':
      case 'roffer_plans':
      case 'dth_recharge':
      case 'bill_payment_hub':
      case 'bill_payment_form':
        return 1;
      case 'history':
        return 2;
      case 'offers':
        return 3;
      case 'profile':
        return 4;
      default:
        return 0;
    }
  }

  @override
  Widget build(BuildContext context) {
    final bool isDark = widget.isDarkMode;
    return Scaffold(
      backgroundColor: isDark ? const Color(0xFF0F172A) : const Color(0xFFEAF1FF),
      body: SafeArea(
        child: Column(
          children: [
            // Exact Preview Top Quick Screen Jump Strip (`Screens: 1. Home | 2. Mobile | 3. Roffer Plans | 4. DTH | 5. Bill Payment | 6. My Wallet`)
            _buildPreviewScreenJumpStrip(),
            // Non-blocking Offline Banner (only renders when truly offline)
            NoInternetConnectionBanner(
              onRetrySuccess: () {
                _refreshWalletBalance();
                _refreshTransactions();
              },
            ),
            // Active Screen Content
            Expanded(
              child: AnimatedSwitcher(
                duration: const Duration(milliseconds: 220),
                child: _buildCurrentScreen(isDark),
              ),
            ),
          ],
        ),
      ),
      bottomNavigationBar: _buildPreviewBottomNavBar(isDark),
    );
  }

  Widget _buildPreviewScreenJumpStrip() {
    final List<Map<String, String>> screens = [
      {'id': 'home', 'label': '1. Home'},
      {'id': 'mobile_recharge', 'label': '2. Mobile'},
      {'id': 'roffer_plans', 'label': '3. Roffer Plans'},
      {'id': 'dth_recharge', 'label': '4. DTH'},
      {'id': 'bill_payment_hub', 'label': '5. Bill Payment'},
      {'id': 'my_wallet', 'label': '6. My Wallet'},
    ];

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
      decoration: const BoxDecoration(
        color: Color(0xFF172554),
        border: Border(
          bottom: BorderSide(color: Color(0xFF1E3A8A), width: 1),
        ),
      ),
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Row(
          children: [
            const Text(
              'Screens:',
              style: TextStyle(
                color: Color(0xFF93C5FD),
                fontSize: 10.5,
                fontWeight: FontWeight.w800,
              ),
            ),
            const SizedBox(width: 8),
            ...screens.map((s) {
              final bool active = _activeScreen == s['id'];
              return Padding(
                padding: const EdgeInsets.only(right: 6),
                child: InkWell(
                  onTap: () => setState(() => _activeScreen = s['id']!),
                  borderRadius: BorderRadius.circular(999),
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 11,
                      vertical: 5,
                    ),
                    decoration: BoxDecoration(
                      gradient: active
                          ? const LinearGradient(
                              colors: [Color(0xFF3B82F6), Color(0xFF9333EA)],
                            )
                          : null,
                      color: active
                          ? null
                          : const Color(0xFF1E3A8A).withValues(alpha: 0.75),
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      s['label']!,
                      style: TextStyle(
                        color: active
                            ? Colors.white
                            : const Color(0xFFBFDBFE),
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                ),
              );
            }),
          ],
        ),
      ),
    );
  }

  Widget _buildPreviewBottomNavBar(bool isDark) {
    final List<Map<String, dynamic>> navItems = [
      {'id': 'home', 'label': 'Home', 'icon': Icons.home_rounded},
      {
        'id': 'mobile_recharge',
        'label': 'Recharge',
        'icon': Icons.phone_android_rounded
      },
      {'id': 'history', 'label': 'History', 'icon': Icons.history_rounded},
      {'id': 'offers', 'label': 'Offers', 'icon': Icons.card_giftcard_rounded},
      {'id': 'profile', 'label': 'Profile', 'icon': Icons.person_rounded},
    ];

    final int currentIdx = _bottomNavIndex;

    return Container(
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF0F172A) : Colors.white,
        border: Border(
          top: BorderSide(
            color: isDark ? const Color(0xFF1E293B) : const Color(0xFFDBEAFE),
          ),
        ),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF1E3A8A).withValues(alpha: 0.08),
            blurRadius: 16,
            offset: const Offset(0, -4),
          ),
        ],
      ),
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceAround,
        children: List.generate(navItems.length, (index) {
          final item = navItems[index];
          final bool active = currentIdx == index;
          return Expanded(
            child: InkWell(
              onTap: () => setState(() => _activeScreen = item['id'] as String),
              borderRadius: BorderRadius.circular(14),
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 4),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 34,
                      height: 34,
                      decoration: BoxDecoration(
                        gradient: active
                            ? const LinearGradient(
                                colors: [Color(0xFF2563EB), Color(0xFF4F46E5)],
                                begin: Alignment.topLeft,
                                end: Alignment.bottomRight,
                              )
                            : null,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Icon(
                        item['icon'] as IconData,
                        size: 20,
                        color: active
                            ? Colors.white
                            : (isDark
                                ? const Color(0xFF64748B)
                                : const Color(0xFF64748B)),
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      item['label'] as String,
                      style: TextStyle(
                        fontSize: 10.5,
                        fontWeight: FontWeight.w800,
                        color: active
                            ? (isDark
                                ? const Color(0xFF60A5FA)
                                : const Color(0xFF1D4ED8))
                            : const Color(0xFF64748B),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          );
        }),
      ),
    );
  }

  Widget _buildCurrentScreen(bool isDark) {
    switch (_activeScreen) {
      case 'home':
        return _buildScreen1Home(isDark);
      case 'mobile_recharge':
        return _buildScreen2MobileRecharge(isDark);
      case 'roffer_plans':
        return _buildScreen3RofferPlans(isDark);
      case 'dth_recharge':
        return _buildScreen4DthRecharge(isDark);
      case 'bill_payment_hub':
        return _buildScreen5BillPaymentHub(isDark);
      case 'bill_payment_form':
        return _buildScreen5BillPaymentForm(isDark);
      case 'my_wallet':
        return _buildScreen6MyWallet(isDark);
      case 'history':
        return _buildHistoryScreen(isDark);
      case 'offers':
        return _buildOffersScreen(isDark);
      case 'profile':
        return _buildProfileScreen(isDark);
      default:
        return _buildScreen1Home(isDark);
    }
  }

  // ===========================================================================
  // SCREEN 1: HOME DASHBOARD (100% Identical to AI Studio Web Preview)
  // ===========================================================================
  Widget _buildScreen1Home(bool isDark) {
    final List<Map<String, dynamic>> homeServices = [
      {
        'label': 'Mobile',
        'icon': Icons.phone_android_rounded,
        'colors': [const Color(0xFF2563EB), const Color(0xFF3B82F6)],
        'onTap': () => setState(() => _activeScreen = 'mobile_recharge'),
      },
      {
        'label': 'DTH',
        'icon': Icons.tv_rounded,
        'colors': [const Color(0xFF4F46E5), const Color(0xFF2563EB)],
        'onTap': () => setState(() => _activeScreen = 'dth_recharge'),
      },
      {
        'label': 'Electricity',
        'icon': Icons.lightbulb_rounded,
        'colors': [const Color(0xFFF59E0B), const Color(0xFFF97316)],
        'onTap': () => _openUtilityCategory('electricity'),
      },
      {
        'label': 'Broadband',
        'icon': Icons.wifi_rounded,
        'colors': [const Color(0xFF2563EB), const Color(0xFF06B6D4)],
        'onTap': () => _openUtilityCategory('broadband'),
      },
      {
        'label': 'Water',
        'icon': Icons.water_drop_rounded,
        'colors': [const Color(0xFF0EA5E9), const Color(0xFF2563EB)],
        'onTap': () => _openUtilityCategory('water'),
      },
      {
        'label': 'Gas',
        'icon': Icons.local_fire_department_rounded,
        'colors': [const Color(0xFFF97316), const Color(0xFFDC2626)],
        'onTap': () => _openUtilityCategory('gas'),
      },
      {
        'label': 'Loan EMI',
        'icon': Icons.account_balance_rounded,
        'colors': [const Color(0xFF1D4ED8), const Color(0xFF4338CA)],
        'onTap': () => _openUtilityCategory('loan_emi'),
      },
      {
        'label': 'Credit Card',
        'icon': Icons.credit_card_rounded,
        'colors': [const Color(0xFF4F46E5), const Color(0xFF7E22CE)],
        'onTap': () => _openUtilityCategory('credit_card'),
      },
      {
        'label': 'More Bills',
        'icon': Icons.receipt_long_rounded,
        'colors': [const Color(0xFF10B981), const Color(0xFF0D9488)],
        'onTap': () => setState(() => _activeScreen = 'bill_payment_hub'),
      },
    ];

    return RefreshIndicator(
      onRefresh: () async {
        await Future.wait([
          _refreshWalletBalance(),
          _refreshTransactions(),
        ]);
      },
      child: ListView(
        key: const ValueKey('screen_1_home'),
        padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
        children: [
          // 1. Brand Header (`Zeropoisa` + `My Wallet` pill + Bell + Theme Toggle)
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        colors: [Color(0xFF059669), Color(0xFF1D4ED8)],
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                      ),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(
                        color: const Color(0xFFFDE047),
                        width: 1.5,
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: const Color(0xFF2563EB).withValues(alpha: 0.35),
                          blurRadius: 10,
                          offset: const Offset(0, 4),
                        ),
                      ],
                    ),
                    child: const Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text(
                          '₹0',
                          style: TextStyle(
                            color: Color(0xFFFDE047),
                            fontSize: 13,
                            fontWeight: FontWeight.w900,
                            height: 1.0,
                          ),
                        ),
                        SizedBox(height: 1),
                        Text(
                          'ZP',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 7.5,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 1.0,
                            height: 1.0,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 10),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      RichText(
                        text: TextSpan(
                          style: const TextStyle(
                            fontSize: 20,
                            fontWeight: FontWeight.w900,
                            letterSpacing: -0.4,
                          ),
                          children: [
                            TextSpan(
                              text: 'Zero',
                              style: TextStyle(
                                color: isDark
                                    ? Colors.white
                                    : const Color(0xFF1E3A8A),
                              ),
                            ),
                            const TextSpan(
                              text: 'poisa',
                              style: TextStyle(color: Color(0xFF059669)),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 1),
                      Text(
                        'Recharge • Pay • Enjoy',
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w700,
                          color: isDark
                              ? const Color(0xFF94A3B8)
                              : const Color(0xFF64748B),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
              Row(
                children: [
                  InkWell(
                    onTap: () => setState(() => _activeScreen = 'my_wallet'),
                    borderRadius: BorderRadius.circular(999),
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 11,
                        vertical: 7,
                      ),
                      decoration: BoxDecoration(
                        color: isDark
                            ? const Color(0xFF1E3A8A).withValues(alpha: 0.5)
                            : const Color(0xFFDBEAFE),
                        borderRadius: BorderRadius.circular(999),
                        border: Border.all(
                          color: isDark
                              ? const Color(0xFF3B82F6).withValues(alpha: 0.4)
                              : const Color(0xFFBFDBFE),
                        ),
                      ),
                      child: Row(
                        children: [
                          Icon(
                            Icons.account_balance_wallet_rounded,
                            size: 14,
                            color: isDark
                                ? const Color(0xFF93C5FD)
                                : const Color(0xFF1D4ED8),
                          ),
                          const SizedBox(width: 5),
                          Text(
                            'My Wallet',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              color: isDark
                                  ? const Color(0xFF93C5FD)
                                  : const Color(0xFF1D4ED8),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(width: 6),
                  Stack(
                    clipBehavior: Clip.none,
                    children: [
                      InkWell(
                        onTap: () {
                          setState(() => _unreadCount = 0);
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text(
                                'All cashback & recharge alerts are up to date!',
                              ),
                              duration: Duration(seconds: 2),
                            ),
                          );
                        },
                        borderRadius: BorderRadius.circular(999),
                        child: Container(
                          width: 36,
                          height: 36,
                          decoration: BoxDecoration(
                            color: isDark
                                ? const Color(0xFF1E293B)
                                : Colors.white,
                            shape: BoxShape.circle,
                            border: Border.all(
                              color: isDark
                                  ? const Color(0xFF334155)
                                  : const Color(0xFFDBEAFE),
                            ),
                          ),
                          child: Icon(
                            Icons.notifications_rounded,
                            size: 18,
                            color: isDark
                                ? const Color(0xFF93C5FD)
                                : const Color(0xFF1D4ED8),
                          ),
                        ),
                      ),
                      if (_unreadCount > 0)
                        Positioned(
                          right: -2,
                          top: -2,
                          child: Container(
                            width: 17,
                            height: 17,
                            alignment: Alignment.center,
                            decoration: const BoxDecoration(
                              color: Color(0xFFE11D48),
                              shape: BoxShape.circle,
                            ),
                            child: Text(
                              '$_unreadCount',
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 9.5,
                                fontWeight: FontWeight.w900,
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(width: 6),
                  InkWell(
                    onTap: widget.onToggleTheme,
                    borderRadius: BorderRadius.circular(999),
                    child: Container(
                      width: 36,
                      height: 36,
                      decoration: BoxDecoration(
                        color: isDark ? const Color(0xFF1E293B) : Colors.white,
                        shape: BoxShape.circle,
                        border: Border.all(
                          color: isDark
                              ? const Color(0xFF334155)
                              : const Color(0xFFDBEAFE),
                        ),
                      ),
                      child: Icon(
                        isDark
                            ? Icons.wb_sunny_rounded
                            : Icons.dark_mode_rounded,
                        size: 17,
                        color: isDark
                            ? const Color(0xFFFACC15)
                            : const Color(0xFF475569),
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 14),

          // 2. Hero Cashback Banner (`Get Up to 5% Cashback on Every Recharge` + `Recharge Now ›` + `5G Roffer Ready`)
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [
                  Color(0xFF1E3A8A),
                  Color(0xFF1D4ED8),
                  Color(0xFF3730A3),
                ],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(24),
              boxShadow: [
                BoxShadow(
                  color: const Color(0xFF1E3A8A).withValues(alpha: 0.28),
                  blurRadius: 18,
                  offset: const Offset(0, 8),
                ),
              ],
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 9,
                          vertical: 3.5,
                        ),
                        decoration: BoxDecoration(
                          color: const Color(0xFFFACC15).withValues(alpha: 0.2),
                          borderRadius: BorderRadius.circular(999),
                          border: Border.all(
                            color: const Color(0xFFFDE047).withValues(alpha: 0.45),
                          ),
                        ),
                        child: const Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              Icons.auto_awesome_rounded,
                              size: 12,
                              color: Color(0xFFFDE047),
                            ),
                            SizedBox(width: 4),
                            Text(
                              'INSTANT CASHBACK',
                              style: TextStyle(
                                color: Color(0xFFFEF08A),
                                fontSize: 9.5,
                                fontWeight: FontWeight.w900,
                                letterSpacing: 0.5,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 8),
                      RichText(
                        text: const TextSpan(
                          style: TextStyle(
                            fontSize: 18.5,
                            fontWeight: FontWeight.w900,
                            height: 1.2,
                            color: Colors.white,
                          ),
                          children: [
                            TextSpan(text: 'Get Up to '),
                            TextSpan(
                              text: '5% Cashback',
                              style: TextStyle(color: Color(0xFFFDE047)),
                            ),
                            TextSpan(text: '\non Every Recharge'),
                          ],
                        ),
                      ),
                      const SizedBox(height: 12),
                      InkWell(
                        onTap: () =>
                            setState(() => _activeScreen = 'mobile_recharge'),
                        borderRadius: BorderRadius.circular(999),
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 16,
                            vertical: 9,
                          ),
                          decoration: BoxDecoration(
                            gradient: const LinearGradient(
                              colors: [Color(0xFFFACC15), Color(0xFFF59E0B)],
                            ),
                            borderRadius: BorderRadius.circular(999),
                            boxShadow: [
                              BoxShadow(
                                color:
                                    const Color(0xFFF59E0B).withValues(alpha: 0.35),
                                blurRadius: 8,
                                offset: const Offset(0, 3),
                              ),
                            ],
                          ),
                          child: const Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(
                                'Recharge Now',
                                style: TextStyle(
                                  color: Color(0xFF0F172A),
                                  fontWeight: FontWeight.w900,
                                  fontSize: 12,
                                ),
                              ),
                              SizedBox(width: 3),
                              Icon(
                                Icons.chevron_right_rounded,
                                size: 16,
                                color: Color(0xFF0F172A),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 10),
                Container(
                  width: 82,
                  height: 86,
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.14),
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(
                      color: Colors.white.withValues(alpha: 0.24),
                    ),
                  ),
                  child: const Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(
                        Icons.phone_android_rounded,
                        color: Color(0xFFFDE047),
                        size: 34,
                      ),
                      SizedBox(height: 4),
                      Text(
                        '5G Roffer Ready',
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          color: Color(0xFFDBEAFE),
                          fontSize: 9.5,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),

          // 3. Royal Blue & Purple Gradient Wallet Balance Card (`Available Wallet Balance` + `Add Money +` + `Withdraw`)
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [
                  Color(0xFF1D4ED8),
                  Color(0xFF2563EB),
                  Color(0xFF4338CA),
                ],
                begin: Alignment.centerLeft,
                end: Alignment.centerRight,
              ),
              borderRadius: BorderRadius.circular(22),
              border: Border.all(
                color: const Color(0xFF60A5FA).withValues(alpha: 0.35),
              ),
              boxShadow: [
                BoxShadow(
                  color: const Color(0xFF1D4ED8).withValues(alpha: 0.22),
                  blurRadius: 14,
                  offset: const Offset(0, 6),
                ),
              ],
            ),
            child: Row(
              children: [
                Container(
                  width: 44,
                  height: 44,
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.16),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
                  ),
                  child: const Icon(
                    Icons.account_balance_wallet_rounded,
                    color: Color(0xFFFDE047),
                    size: 24,
                  ),
                ),
                const SizedBox(width: 11),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Available Wallet Balance',
                        style: TextStyle(
                          color: Color(0xFFDBEAFE),
                          fontSize: 10.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        '₹ ${_walletBalance.toStringAsFixed(2)}',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 21,
                          fontWeight: FontWeight.w900,
                          letterSpacing: -0.3,
                        ),
                      ),
                    ],
                  ),
                ),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    InkWell(
                      onTap: _showAddMoneySheet,
                      borderRadius: BorderRadius.circular(999),
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 13,
                          vertical: 7,
                        ),
                        decoration: BoxDecoration(
                          gradient: const LinearGradient(
                            colors: [Color(0xFF9333EA), Color(0xFF4F46E5)],
                          ),
                          borderRadius: BorderRadius.circular(999),
                          border: Border.all(
                            color: const Color(0xFFD8B4FE).withValues(alpha: 0.45),
                          ),
                        ),
                        child: const Text(
                          'Add Money +',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 11,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 6),
                    InkWell(
                      onTap: _showWithdrawSheet,
                      borderRadius: BorderRadius.circular(999),
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 11,
                          vertical: 4.5,
                        ),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.15),
                          borderRadius: BorderRadius.circular(999),
                          border: Border.all(
                            color: Colors.white.withValues(alpha: 0.25),
                          ),
                        ),
                        child: const Text(
                          'Withdraw',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 10,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),

          // 4. 3x3 Rounded Service Cards Grid (`Mobile, DTH, Electricity, Broadband, Water, Gas, Loan EMI, Credit Card, More Bills`)
          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: homeServices.length,
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 3,
              crossAxisSpacing: 10,
              mainAxisSpacing: 10,
              childAspectRatio: 1.08,
            ),
            itemBuilder: (context, index) {
              final item = homeServices[index];
              final List<Color> gradientColors =
                  item['colors'] as List<Color>;
              return InkWell(
                onTap: item['onTap'] as VoidCallback,
                borderRadius: BorderRadius.circular(20),
                child: Container(
                  decoration: BoxDecoration(
                    color: isDark ? const Color(0xFF1E293B) : Colors.white,
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(
                      color: isDark
                          ? const Color(0xFF334155)
                          : const Color(0xFFDBEAFE),
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: const Color(0xFF1E3A8A).withValues(alpha: 0.05),
                        blurRadius: 10,
                        offset: const Offset(0, 3),
                      ),
                    ],
                  ),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Container(
                        width: 46,
                        height: 46,
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            colors: gradientColors,
                            begin: Alignment.topLeft,
                            end: Alignment.bottomRight,
                          ),
                          borderRadius: BorderRadius.circular(15),
                          boxShadow: [
                            BoxShadow(
                              color: gradientColors.first.withValues(alpha: 0.32),
                              blurRadius: 8,
                              offset: const Offset(0, 4),
                            ),
                          ],
                        ),
                        child: Icon(
                          item['icon'] as IconData,
                          color: Colors.white,
                          size: 24,
                        ),
                      ),
                      const SizedBox(height: 7),
                      Text(
                        item['label'] as String,
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w800,
                          color: isDark
                              ? const Color(0xFFF1F5F9)
                              : const Color(0xFF1E293B),
                        ),
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
          const SizedBox(height: 12),

          // 5. Horizontal Extra Quick Pills (`Insurance Payment, FASTag Recharge, Landline Bill`)
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                _buildQuickServicePill(
                  label: 'Insurance Payment',
                  icon: Icons.verified_user_rounded,
                  iconColor: const Color(0xFFE11D48),
                  isDark: isDark,
                  onTap: () => _openUtilityCategory('insurance'),
                ),
                const SizedBox(width: 8),
                _buildQuickServicePill(
                  label: 'FASTag Recharge',
                  icon: Icons.directions_car_rounded,
                  iconColor: const Color(0xFF0D9488),
                  isDark: isDark,
                  onTap: () => _openUtilityCategory('fastag'),
                ),
                const SizedBox(width: 8),
                _buildQuickServicePill(
                  label: 'Landline Bill',
                  icon: Icons.call_rounded,
                  iconColor: const Color(0xFF4F46E5),
                  isDark: isDark,
                  onTap: () => _openUtilityCategory('landline'),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),

          // 6. Special Offers Banner (`Special Offers Up to ₹500 Cashback` + `Check Now ›`)
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [
                  Color(0xFF312E81),
                  Color(0xFF1D4ED8),
                  Color(0xFF6B21A8),
                ],
                begin: Alignment.centerLeft,
                end: Alignment.centerRight,
              ),
              borderRadius: BorderRadius.circular(22),
              boxShadow: [
                BoxShadow(
                  color: const Color(0xFF312E81).withValues(alpha: 0.24),
                  blurRadius: 12,
                  offset: const Offset(0, 5),
                ),
              ],
            ),
            child: Row(
              children: [
                Container(
                  width: 46,
                  height: 46,
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(
                      colors: [Color(0xFFFB7185), Color(0xFFF59E0B)],
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                    ),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: const Icon(
                    Icons.card_giftcard_rounded,
                    color: Colors.white,
                    size: 24,
                  ),
                ),
                const SizedBox(width: 12),
                const Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Special Offers',
                        style: TextStyle(
                          color: Color(0xFFFDE047),
                          fontSize: 13,
                          fontWeight: FontWeight.w900,
                        ),
                      ),
                      SizedBox(height: 2),
                      Text(
                        'Up to ₹500 Cashback',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 14.5,
                          fontWeight: FontWeight.w900,
                        ),
                      ),
                    ],
                  ),
                ),
                InkWell(
                  onTap: () => setState(() => _activeScreen = 'roffer_plans'),
                  borderRadius: BorderRadius.circular(999),
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 13,
                      vertical: 8,
                    ),
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        colors: [Color(0xFFFACC15), Color(0xFFF59E0B)],
                      ),
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: const Row(
                      children: [
                        Text(
                          'Check Now',
                          style: TextStyle(
                            color: Color(0xFF0F172A),
                            fontSize: 11.5,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                        SizedBox(width: 2),
                        Icon(
                          Icons.chevron_right_rounded,
                          size: 15,
                          color: Color(0xFF0F172A),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),

          // 7. Bottom Action Rows (`Transaction History` & `Help & Support`)
          _buildHomeActionRow(
            icon: Icons.history_rounded,
            title: 'Transaction History',
            trailingText: 'View All',
            isDark: isDark,
            onTap: () => setState(() => _activeScreen = 'history'),
          ),
          const SizedBox(height: 8),
          _buildHomeActionRow(
            icon: Icons.headset_mic_rounded,
            title: 'Help & Support',
            trailingText: 'Contact',
            isDark: isDark,
            onTap: () => setState(() => _activeScreen = 'profile'),
          ),
        ],
      ),
    );
  }

  Widget _buildQuickServicePill({
    required String label,
    required IconData icon,
    required Color iconColor,
    required bool isDark,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(999),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 8),
        decoration: BoxDecoration(
          color: isDark ? const Color(0xFF1E293B) : Colors.white,
          borderRadius: BorderRadius.circular(999),
          border: Border.all(
            color: isDark ? const Color(0xFF334155) : const Color(0xFFDBEAFE),
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 15, color: iconColor),
            const SizedBox(width: 6),
            Text(
              label,
              style: TextStyle(
                fontSize: 11.5,
                fontWeight: FontWeight.w800,
                color: isDark
                    ? const Color(0xFFE2E8F0)
                    : const Color(0xFF334155),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildHomeActionRow({
    required IconData icon,
    required String title,
    required String trailingText,
    required bool isDark,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(18),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        decoration: BoxDecoration(
          color: isDark ? const Color(0xFF1E293B) : Colors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(
            color: isDark ? const Color(0xFF334155) : const Color(0xFFDBEAFE),
          ),
        ),
        child: Row(
          children: [
            Container(
              width: 36,
              height: 36,
              decoration: BoxDecoration(
                color: isDark
                    ? const Color(0xFF1E3A8A).withValues(alpha: 0.5)
                    : const Color(0xFFDBEAFE),
                borderRadius: BorderRadius.circular(11),
              ),
              child: Icon(
                icon,
                size: 18,
                color: isDark
                    ? const Color(0xFF93C5FD)
                    : const Color(0xFF1D4ED8),
              ),
            ),
            const SizedBox(width: 11),
            Expanded(
              child: Text(
                title,
                style: TextStyle(
                  fontSize: 13.5,
                  fontWeight: FontWeight.w800,
                  color: isDark ? Colors.white : const Color(0xFF1E293B),
                ),
              ),
            ),
            Text(
              trailingText,
              style: TextStyle(
                fontSize: 11.5,
                fontWeight: FontWeight.w800,
                color: isDark
                    ? const Color(0xFF60A5FA)
                    : const Color(0xFF2563EB),
              ),
            ),
            const SizedBox(width: 2),
            Icon(
              Icons.chevron_right_rounded,
              size: 16,
              color: isDark
                  ? const Color(0xFF60A5FA)
                  : const Color(0xFF2563EB),
            ),
          ],
        ),
      ),
    );
  }

  // ===========================================================================
  // SCREEN 2: MOBILE RECHARGE (100% Identical to AI Studio Web Preview)
  // ===========================================================================
  Widget _buildScreen2MobileRecharge(bool isDark) {

    return Column(
      key: const ValueKey('screen_2_mobile'),
      children: [
        _buildPreviewBlueHeader(
          title: 'Mobile Recharge',
          onBack: () => setState(() => _activeScreen = 'home'),
          trailing: InkWell(
            onTap: () => setState(() => _activeScreen = 'profile'),
            borderRadius: BorderRadius.circular(999),
            child: Container(
              width: 36,
              height: 36,
              decoration: BoxDecoration(
                color: Colors.white.withValues(alpha: 0.15),
                shape: BoxShape.circle,
              ),
              child: const Icon(
                Icons.headset_mic_rounded,
                color: Colors.white,
                size: 18,
              ),
            ),
          ),
        ),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
            children: [
              // Fast & Secure Recharge Banner
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [
                      Color(0xFF1E40AF),
                      Color(0xFF2563EB),
                      Color(0xFF0284C7),
                    ],
                  ),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Row(
                  children: [
                    const Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Fast & Secure Recharge\nin Just One Click',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 15,
                              fontWeight: FontWeight.w900,
                              height: 1.25,
                            ),
                          ),
                          SizedBox(height: 4),
                          Text(
                            'Instant Saral Live Operator Routing',
                            style: TextStyle(
                              color: Color(0xFFBAE6FD),
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Container(
                      width: 48,
                      height: 48,
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.16),
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: const Icon(
                        Icons.phone_android_rounded,
                        color: Color(0xFFFDE047),
                        size: 28,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),

              // Main Recharge Card
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: isDark ? const Color(0xFF1E293B) : Colors.white,
                  borderRadius: BorderRadius.circular(22),
                  border: Border.all(
                    color: isDark
                        ? const Color(0xFF334155)
                        : const Color(0xFFDBEAFE),
                  ),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Enter Mobile Number',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                        color: isDark
                            ? const Color(0xFFCBD5E1)
                            : const Color(0xFF334155),
                      ),
                    ),
                    const SizedBox(height: 8),
                    TextField(
                      controller: _mobileCtrl,
                      keyboardType: TextInputType.phone,
                      maxLength: 10,
                      inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                      style: const TextStyle(
                        fontWeight: FontWeight.w900,
                        fontSize: 16,
                        letterSpacing: 0.6,
                      ),
                      decoration: InputDecoration(
                        counterText: '',
                        prefixText: '+91  ',
                        hintText: '10-digit mobile number',
                        suffixIcon: IconButton(
                          tooltip: 'Fill My Number',
                          icon: const Icon(
                            Icons.perm_contact_cal_rounded,
                            color: Color(0xFF2563EB),
                          ),
                          onPressed: () {
                            setState(() {
                              _mobileCtrl.text = widget.session.mobile;
                            });
                          },
                        ),
                      ),
                    ),
                    const SizedBox(height: 14),

                    // Select Operator (4 Visual Cards: Jio Code 8, Airtel Code 35, Vi Code 10, BSNL Code 7/6)
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'Select Operator',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w800,
                            color: isDark
                                ? const Color(0xFFCBD5E1)
                                : const Color(0xFF334155),
                          ),
                        ),
                        Text(
                          'Circle: $_selectedCircle',
                          style: const TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                            color: Color(0xFF2563EB),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: IndianTelecomData.mobileOperators.map((op) {
                        final bool selected =
                            _selectedMobileOperator.id == op.id;
                        final Color badgeColor = op.id == 'jio'
                            ? const Color(0xFF1D4ED8)
                            : op.id == 'airtel'
                                ? const Color(0xFFDC2626)
                                : op.id == 'vi'
                                    ? const Color(0xFFD97706)
                                    : const Color(0xFF0284C7);
                        return Expanded(
                          child: Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 3),
                            child: InkWell(
                              onTap: () {
                                setState(() {
                                  _selectedMobileOperator = op;
                                });
                              },
                              borderRadius: BorderRadius.circular(16),
                              child: Container(
                                padding: const EdgeInsets.symmetric(
                                  vertical: 10,
                                  horizontal: 4,
                                ),
                                decoration: BoxDecoration(
                                  color: selected
                                      ? const Color(0xFFEFF6FF)
                                      : (isDark
                                          ? const Color(0xFF0F172A)
                                          : const Color(0xFFF8FAFC)),
                                  borderRadius: BorderRadius.circular(16),
                                  border: Border.all(
                                    color: selected
                                        ? const Color(0xFF2563EB)
                                        : (isDark
                                            ? const Color(0xFF334155)
                                            : const Color(0xFFE2E8F0)),
                                    width: selected ? 2 : 1,
                                  ),
                                ),
                                child: Column(
                                  children: [
                                    Container(
                                      width: 34,
                                      height: 34,
                                      alignment: Alignment.center,
                                      decoration: BoxDecoration(
                                        color: badgeColor,
                                        shape: BoxShape.circle,
                                      ),
                                      child: Text(
                                        op.shortCode,
                                        style: const TextStyle(
                                          color: Colors.white,
                                          fontSize: 10,
                                          fontWeight: FontWeight.w900,
                                        ),
                                      ),
                                    ),
                                    const SizedBox(height: 5),
                                    Text(
                                      op.name,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: TextStyle(
                                        fontSize: 11,
                                        fontWeight: FontWeight.w800,
                                        color: selected
                                            ? const Color(0xFF1E3A8A)
                                            : (isDark
                                                ? Colors.white
                                                : const Color(0xFF1E293B)),
                                      ),
                                    ),
                                    const Text(
                                      'Prepaid',
                                      style: TextStyle(
                                        fontSize: 9,
                                        color: Color(0xFF64748B),
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        );
                      }).toList(),
                    ),

                    if (_selectedMobileOperator.id == 'bsnl') ...[
                      const SizedBox(height: 10),
                      Row(
                        children: [
                          Expanded(
                            child: ChoiceChip(
                              label: const Text('BSNL Top-Up'),
                              selected: _bsnlRechargeSubtype == 'TOPUP',
                              onSelected: (_) {
                                setState(() => _bsnlRechargeSubtype = 'TOPUP');
                              },
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: ChoiceChip(
                              label: const Text('BSNL Special STV'),
                              selected: _bsnlRechargeSubtype == 'SPECIAL',
                              onSelected: (_) {
                                setState(
                                    () => _bsnlRechargeSubtype = 'SPECIAL');
                              },
                            ),
                          ),
                        ],
                      ),
                    ],
                    const SizedBox(height: 12),

                    // Telecom Circle selector
                    DropdownButtonFormField<String>(
                      value: _selectedCircle,
                      isExpanded: true,
                      decoration: const InputDecoration(
                        labelText: 'Telecom Circle',
                        prefixIcon: Icon(Icons.public_rounded),
                      ),
                      items: IndianTelecomData.telecomCircles
                          .map(
                            (c) => DropdownMenuItem(
                              value: c,
                              child: Text(c),
                            ),
                          )
                          .toList(),
                      onChanged: (v) {
                        if (v != null) setState(() => _selectedCircle = v);
                      },
                    ),
                    const SizedBox(height: 12),

                    // Recharge Amount + Browse Plans & Roffer buttons
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'Recharge Amount',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w800,
                            color: isDark
                                ? const Color(0xFFCBD5E1)
                                : const Color(0xFF334155),
                          ),
                        ),
                        Row(
                          children: [
                            InkWell(
                              onTap: () => setState(
                                  () => _activeScreen = 'roffer_plans'),
                              child: const Text(
                                'Browse Plans ›',
                                style: TextStyle(
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.w900,
                                  color: Color(0xFF2563EB),
                                ),
                              ),
                            ),
                            const SizedBox(width: 8),
                            InkWell(
                              onTap: () => setState(
                                  () => _activeScreen = 'roffer_plans'),
                              borderRadius: BorderRadius.circular(999),
                              child: Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 9,
                                  vertical: 3.5,
                                ),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFFEF3C7),
                                  borderRadius: BorderRadius.circular(999),
                                  border: Border.all(
                                    color: const Color(0xFFFCD34D),
                                  ),
                                ),
                                child: const Text(
                                  '✨ Roffer',
                                  style: TextStyle(
                                    fontSize: 10.5,
                                    fontWeight: FontWeight.w900,
                                    color: Color(0xFFB45309),
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    TextField(
                      controller: _mobileAmountCtrl,
                      keyboardType: TextInputType.number,
                      inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                      style: const TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w900,
                      ),
                      decoration: const InputDecoration(
                        prefixText: '₹ ',
                        hintText: 'Enter amount',
                      ),
                    ),
                    const SizedBox(height: 10),

                    // 6 Quick Amount Chips (`₹10, ₹50, ₹100, ₹199, ₹299, ₹500`)
                    Row(
                      children: [10, 50, 100, 199, 299, 500].map((amt) {
                        final bool active =
                            _mobileAmountCtrl.text.trim() == amt.toString();
                        return Expanded(
                          child: Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 2),
                            child: InkWell(
                              onTap: () {
                                setState(
                                  () => _mobileAmountCtrl.text = amt.toString(),
                                );
                              },
                              borderRadius: BorderRadius.circular(11),
                              child: Container(
                                padding:
                                    const EdgeInsets.symmetric(vertical: 8),
                                alignment: Alignment.center,
                                decoration: BoxDecoration(
                                  color: active
                                      ? const Color(0xFF2563EB)
                                      : (isDark
                                          ? const Color(0xFF0F172A)
                                          : const Color(0xFFEFF6FF)),
                                  borderRadius: BorderRadius.circular(11),
                                  border: Border.all(
                                    color: active
                                        ? const Color(0xFF2563EB)
                                        : const Color(0xFFBFDBFE),
                                  ),
                                ),
                                child: Text(
                                  '₹$amt',
                                  style: TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w900,
                                    color: active
                                        ? Colors.white
                                        : const Color(0xFF1D4ED8),
                                  ),
                                ),
                              ),
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 14),

                    // Proceed to Recharge Button
                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton.icon(
                        onPressed: _isExecutingMobile
                            ? null
                            : () => _executeRechargeOrBill(
                                  serviceType: 'MOBILE',
                                  operator: _selectedMobileOperator,
                                  targetNumber: _mobileCtrl.text,
                                  amountText: _mobileAmountCtrl.text,
                                ),
                        icon: _isExecutingMobile
                            ? const SizedBox(
                                width: 18,
                                height: 18,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2.2,
                                  color: Colors.white,
                                ),
                              )
                            : const Icon(Icons.bolt_rounded),
                        label: Text(
                          _isExecutingMobile
                              ? 'Processing Live Recharge...'
                              : 'Proceed to Recharge ₹${_mobileAmountCtrl.text.trim().isEmpty ? "0" : _mobileAmountCtrl.text.trim()}',
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),

              // Popular Offers Card (`Get 5% Cashback on Jio Recharge`)
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: isDark ? const Color(0xFF1E293B) : Colors.white,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                    color: isDark
                        ? const Color(0xFF334155)
                        : const Color(0xFFDBEAFE),
                  ),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'Popular Offers',
                          style: TextStyle(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w900,
                            color: isDark
                                ? Colors.white
                                : const Color(0xFF1E293B),
                          ),
                        ),
                        InkWell(
                          onTap: () =>
                              setState(() => _activeScreen = 'roffer_plans'),
                          child: const Text(
                            'See All Roffer Plans ›',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              color: Color(0xFF2563EB),
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    InkWell(
                      onTap: () =>
                          setState(() => _activeScreen = 'roffer_plans'),
                      borderRadius: BorderRadius.circular(14),
                      child: Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          gradient: const LinearGradient(
                            colors: [Color(0xFFEFF6FF), Color(0xFFEEF2FF)],
                          ),
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: const Color(0xFFBFDBFE)),
                        ),
                        child: Row(
                          children: [
                            Container(
                              width: 40,
                              height: 40,
                              alignment: Alignment.center,
                              decoration: BoxDecoration(
                                color: const Color(0xFF2563EB),
                                borderRadius: BorderRadius.circular(12),
                              ),
                              child: const Text(
                                'Jio',
                                style: TextStyle(
                                  color: Colors.white,
                                  fontWeight: FontWeight.w900,
                                  fontSize: 13,
                                ),
                              ),
                            ),
                            const SizedBox(width: 10),
                            const Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    'Get 5% Cashback on Jio Recharge',
                                    style: TextStyle(
                                      fontSize: 12.5,
                                      fontWeight: FontWeight.w900,
                                      color: Color(0xFF1E3A8A),
                                    ),
                                  ),
                                  Text(
                                    'Valid on ₹199, ₹299 & ₹666 True 5G Packs',
                                    style: TextStyle(
                                      fontSize: 10.5,
                                      color: Color(0xFF475569),
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            const Icon(
                              Icons.chevron_right_rounded,
                              color: Color(0xFF2563EB),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),

              // Recent Recharge Card
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: isDark ? const Color(0xFF1E293B) : Colors.white,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                    color: isDark
                        ? const Color(0xFF334155)
                        : const Color(0xFFDBEAFE),
                  ),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'Recent Recharge',
                          style: TextStyle(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w900,
                            color: isDark
                                ? Colors.white
                                : const Color(0xFF1E293B),
                          ),
                        ),
                        InkWell(
                          onTap: () =>
                              setState(() => _activeScreen = 'history'),
                          child: const Text(
                            'View All',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              color: Color(0xFF2563EB),
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    ..._transactions.take(2).map((tx) {
                      return ListTile(
                        contentPadding: EdgeInsets.zero,
                        dense: true,
                        onTap: () {
                          setState(() {
                            _mobileCtrl.text = (tx['target'] ?? '').toString();
                            _mobileAmountCtrl.text =
                                (tx['amount'] ?? '299').toString();
                          });
                        },
                        leading: CircleAvatar(
                          backgroundColor: const Color(0xFFDBEAFE),
                          child: Text(
                            (tx['operator'] ?? 'OP')
                                .toString()
                                .substring(0, 2)
                                .toUpperCase(),
                            style: const TextStyle(
                              color: Color(0xFF1D4ED8),
                              fontWeight: FontWeight.w900,
                              fontSize: 11,
                            ),
                          ),
                        ),
                        title: Text(
                          '+91 ${tx['target']}',
                          style: const TextStyle(
                            fontWeight: FontWeight.w800,
                            fontSize: 12.5,
                          ),
                        ),
                        subtitle: Text(
                          '${tx['operator']} • ${tx['status']}',
                          style: const TextStyle(fontSize: 11),
                        ),
                        trailing: Text(
                          '₹${tx['amount']}',
                          style: const TextStyle(
                            fontWeight: FontWeight.w900,
                            fontSize: 13.5,
                            color: Color(0xFF1D4ED8),
                          ),
                        ),
                      );
                    }),
                  ],
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  // ===========================================================================
  // SCREEN 3: ROFFER PLANS (100% Identical to AI Studio Web Preview)
  // ===========================================================================
  Widget _buildScreen3RofferPlans(bool isDark) {
    final List<String> categories = [
      'Popular',
      'Special Offers',
      'Unlimited 5G',
      'Data Add-On',
      'Talktime',
      'Annual',
    ];

    final allPlans = _selectedMobileOperator.plans;
    final filteredPlans = _selectedRofferCategory == 'Popular' ||
            _selectedRofferCategory == 'Special Offers'
        ? allPlans
        : allPlans
            .where((p) => p.category
                .toLowerCase()
                .contains(_selectedRofferCategory.split(' ').first.toLowerCase()))
            .toList();
    final plansToShow = filteredPlans.isEmpty ? allPlans : filteredPlans;

    return Column(
      key: const ValueKey('screen_3_roffer'),
      children: [
        _buildPreviewBlueHeader(
          title: 'Roffer Plans',
          onBack: () => setState(() => _activeScreen = 'mobile_recharge'),
          trailing: Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(
              color: const Color(0xFFFACC15),
              borderRadius: BorderRadius.circular(999),
            ),
            child: const Text(
              '5G',
              style: TextStyle(
                color: Color(0xFF0F172A),
                fontWeight: FontWeight.w900,
                fontSize: 11,
              ),
            ),
          ),
        ),
        // Category Tabs Bar
        Container(
          color: const Color(0xFF1E3A8A),
          padding: const EdgeInsets.fromLTRB(12, 0, 12, 10),
          child: SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: categories.map((cat) {
                final bool active = _selectedRofferCategory == cat;
                return Padding(
                  padding: const EdgeInsets.only(right: 6),
                  child: InkWell(
                    onTap: () => setState(() => _selectedRofferCategory = cat),
                    borderRadius: BorderRadius.circular(999),
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 13,
                        vertical: 6,
                      ),
                      decoration: BoxDecoration(
                        color: active
                            ? Colors.white
                            : const Color(0xFF1D4ED8).withValues(alpha: 0.6),
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Text(
                        cat,
                        style: TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w800,
                          color: active
                              ? const Color(0xFF1E3A8A)
                              : const Color(0xFFDBEAFE),
                        ),
                      ),
                    ),
                  ),
                );
              }).toList(),
            ),
          ),
        ),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
            children: [
              // Unlimited Data with Extra Benefits 5G Ready Banner
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [
                      Color(0xFF1D4ED8),
                      Color(0xFF4338CA),
                      Color(0xFF6B21A8),
                    ],
                  ),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'Unlimited Data with\nExtra Benefits',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 15,
                              fontWeight: FontWeight.w900,
                              height: 1.2,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            '${_selectedMobileOperator.name} • $_selectedCircle • +91 ${_mobileCtrl.text}',
                            style: const TextStyle(
                              color: Color(0xFFBFDBFE),
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 11,
                        vertical: 8,
                      ),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.15),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(
                          color: Colors.white.withValues(alpha: 0.25),
                        ),
                      ),
                      child: const Column(
                        children: [
                          Text(
                            '5G',
                            style: TextStyle(
                              color: Color(0xFFFDE047),
                              fontSize: 16,
                              fontWeight: FontWeight.w900,
                            ),
                          ),
                          Text(
                            'Ready',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 9.5,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),

              // Roffer Plans Cards
              ...plansToShow.asMap().entries.map((entry) {
                final int idx = entry.key;
                final RechargePlan plan = entry.value;
                return Container(
                  margin: const EdgeInsets.only(bottom: 12),
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: isDark ? const Color(0xFF1E293B) : Colors.white,
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(
                      color: isDark
                          ? const Color(0xFF334155)
                          : const Color(0xFFDBEAFE),
                    ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 12,
                              vertical: 8,
                            ),
                            decoration: BoxDecoration(
                              color: isDark
                                  ? const Color(0xFF1E3A8A).withValues(alpha: 0.5)
                                  : const Color(0xFFEFF6FF),
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(
                                color: const Color(0xFFBFDBFE),
                              ),
                            ),
                            child: Column(
                              children: [
                                Text(
                                  '₹${plan.amount}',
                                  style: TextStyle(
                                    fontSize: 20,
                                    fontWeight: FontWeight.w900,
                                    color: isDark
                                        ? const Color(0xFF93C5FD)
                                        : const Color(0xFF1E3A8A),
                                  ),
                                ),
                                const Text(
                                  'PLAN',
                                  style: TextStyle(
                                    fontSize: 9,
                                    fontWeight: FontWeight.w800,
                                    color: Color(0xFF2563EB),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Wrap(
                                  spacing: 6,
                                  runSpacing: 4,
                                  children: [
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 8,
                                        vertical: 2.5,
                                      ),
                                      decoration: BoxDecoration(
                                        color: idx == 0
                                            ? const Color(0xFFDCFCE7)
                                            : const Color(0xFFFEF3C7),
                                        borderRadius:
                                            BorderRadius.circular(999),
                                      ),
                                      child: Text(
                                        idx == 0 ? 'BEST VALUE' : plan.category,
                                        style: TextStyle(
                                          fontSize: 9.5,
                                          fontWeight: FontWeight.w900,
                                          color: idx == 0
                                              ? const Color(0xFF15803D)
                                              : const Color(0xFFB45309),
                                        ),
                                      ),
                                    ),
                                    Text(
                                      'Validity: ${plan.validity}',
                                      style: const TextStyle(
                                        fontSize: 11,
                                        fontWeight: FontWeight.w800,
                                        color: Color(0xFF64748B),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  '${plan.data} • Unlimited Voice Calls',
                                  style: TextStyle(
                                    fontSize: 13,
                                    fontWeight: FontWeight.w900,
                                    color: isDark
                                        ? Colors.white
                                        : const Color(0xFF1E293B),
                                  ),
                                ),
                                const SizedBox(height: 3),
                                Text(
                                  plan.description,
                                  style: const TextStyle(
                                    fontSize: 11.5,
                                    color: Color(0xFF64748B),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Expanded(
                            child: OutlinedButton(
                              onPressed: () {
                                setState(() {
                                  _mobileAmountCtrl.text =
                                      plan.amount.toString();
                                  _activeScreen = 'mobile_recharge';
                                });
                              },
                              child: Text('Use ₹${plan.amount}'),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: ElevatedButton(
                              onPressed: () {
                                setState(() {
                                  _mobileAmountCtrl.text =
                                      plan.amount.toString();
                                  _activeScreen = 'mobile_recharge';
                                });
                                _executeRechargeOrBill(
                                  serviceType: 'MOBILE',
                                  operator: _selectedMobileOperator,
                                  targetNumber: _mobileCtrl.text,
                                  amountText: plan.amount.toString(),
                                );
                              },
                              child: const Text('Recharge Now'),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                );
              }),
            ],
          ),
        ),
      ],
    );
  }

  // ===========================================================================
  // SCREEN 4: DTH RECHARGE (100% Identical to AI Studio Web Preview)
  // ===========================================================================
  Widget _buildScreen4DthRecharge(bool isDark) {
    return Column(
      key: const ValueKey('screen_4_dth'),
      children: [
        _buildPreviewBlueHeader(
          title: 'DTH Recharge',
          onBack: () => setState(() => _activeScreen = 'home'),
          trailing: const Icon(Icons.tv_rounded, color: Colors.white, size: 20),
        ),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
            children: [
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: isDark ? const Color(0xFF1E293B) : Colors.white,
                  borderRadius: BorderRadius.circular(22),
                  border: Border.all(
                    color: isDark
                        ? const Color(0xFF334155)
                        : const Color(0xFFDBEAFE),
                  ),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Select DTH Operator',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                        color: isDark
                            ? const Color(0xFFCBD5E1)
                            : const Color(0xFF334155),
                      ),
                    ),
                    const SizedBox(height: 8),
                    SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      child: Row(
                        children: IndianTelecomData.dthOperators.map((op) {
                          final bool selected =
                              _selectedDthOperator.id == op.id;
                          return Padding(
                            padding: const EdgeInsets.only(right: 8),
                            child: InkWell(
                              onTap: () {
                                setState(() {
                                  _selectedDthOperator = op;
                                  _fetchedDthInfo = null;
                                });
                              },
                              borderRadius: BorderRadius.circular(16),
                              child: Container(
                                width: 88,
                                padding: const EdgeInsets.symmetric(
                                  vertical: 10,
                                  horizontal: 6,
                                ),
                                decoration: BoxDecoration(
                                  color: selected
                                      ? const Color(0xFFEFF6FF)
                                      : (isDark
                                          ? const Color(0xFF0F172A)
                                          : const Color(0xFFF8FAFC)),
                                  borderRadius: BorderRadius.circular(16),
                                  border: Border.all(
                                    color: selected
                                        ? const Color(0xFF2563EB)
                                        : const Color(0xFFE2E8F0),
                                    width: selected ? 2 : 1,
                                  ),
                                ),
                                child: Column(
                                  children: [
                                    CircleAvatar(
                                      radius: 16,
                                      backgroundColor: const Color(0xFF1D4ED8),
                                      child: Text(
                                        op.shortCode,
                                        style: const TextStyle(
                                          color: Colors.white,
                                          fontSize: 9.5,
                                          fontWeight: FontWeight.w900,
                                        ),
                                      ),
                                    ),
                                    const SizedBox(height: 5),
                                    Text(
                                      op.name,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(
                                        fontSize: 10.5,
                                        fontWeight: FontWeight.w800,
                                      ),
                                    ),
                                    const Text(
                                      'DTH HD',
                                      style: TextStyle(
                                        fontSize: 9,
                                        color: Color(0xFF64748B),
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          );
                        }).toList(),
                      ),
                    ),
                    const SizedBox(height: 14),

                    // Customer ID + Fetch Customer Info button
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'Enter Customer ID / Subscriber ID',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w800,
                            color: isDark
                                ? const Color(0xFFCBD5E1)
                                : const Color(0xFF334155),
                          ),
                        ),
                        InkWell(
                          onTap:
                              _isFetchingDthInfo ? null : _fetchDthCustomerInfo,
                          child: Text(
                            _isFetchingDthInfo
                                ? 'Fetching...'
                                : 'Fetch Customer Info',
                            style: const TextStyle(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w900,
                              color: Color(0xFF2563EB),
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    TextField(
                      controller: _dthIdCtrl,
                      keyboardType: TextInputType.number,
                      style: const TextStyle(
                        fontWeight: FontWeight.w900,
                        fontSize: 15,
                      ),
                      decoration: const InputDecoration(
                        hintText: 'Enter Subscriber ID / VC Number',
                        prefixIcon: Icon(Icons.confirmation_number_rounded),
                      ),
                    ),

                    if (_fetchedDthInfo != null) ...[
                      const SizedBox(height: 12),
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          gradient: const LinearGradient(
                            colors: [Color(0xFFEFF6FF), Color(0xFFEEF2FF)],
                          ),
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: const Color(0xFFBFDBFE)),
                        ),
                        child: Column(
                          children: [
                            Row(
                              children: [
                                CircleAvatar(
                                  backgroundColor: const Color(0xFF2563EB),
                                  child: Text(
                                    _selectedDthOperator.shortCode,
                                    style: const TextStyle(
                                      color: Colors.white,
                                      fontWeight: FontWeight.w900,
                                      fontSize: 11,
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        'Customer Name: ${_fetchedDthInfo!['customerName']}',
                                        style: const TextStyle(
                                          fontWeight: FontWeight.w900,
                                          fontSize: 12.5,
                                          color: Color(0xFF1E3A8A),
                                        ),
                                      ),
                                      Text(
                                        'Subscriber ID: ${_fetchedDthInfo!['subscriberId']} • ${_selectedDthOperator.name}',
                                        style: const TextStyle(
                                          fontSize: 10.5,
                                          color: Color(0xFF475569),
                                          fontWeight: FontWeight.w600,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                            const Divider(height: 16),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(
                                  'Balance: ${_fetchedDthInfo!['accountBalance']}',
                                  style: const TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w800,
                                    color: Color(0xFF15803D),
                                  ),
                                ),
                                Text(
                                  'Next Due: ${_fetchedDthInfo!['nextRechargeDate']}',
                                  style: const TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w800,
                                    color: Color(0xFF1E3A8A),
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ],
                    const SizedBox(height: 14),

                    Text(
                      'Enter Recharge Amount (Any Amount ₹10 - ₹25,000)',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                        color: isDark
                            ? const Color(0xFFCBD5E1)
                            : const Color(0xFF334155),
                      ),
                    ),
                    const SizedBox(height: 8),
                    TextField(
                      controller: _dthAmountCtrl,
                      keyboardType: TextInputType.number,
                      inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                      style: const TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w900,
                      ),
                      decoration: const InputDecoration(
                        prefixText: '₹ ',
                        hintText: 'Enter amount',
                      ),
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: [100, 149, 200, 259, 399, 500].map((amt) {
                        final bool active =
                            _dthAmountCtrl.text.trim() == amt.toString();
                        return Expanded(
                          child: Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 2),
                            child: InkWell(
                              onTap: () {
                                setState(
                                    () => _dthAmountCtrl.text = amt.toString());
                              },
                              borderRadius: BorderRadius.circular(10),
                              child: Container(
                                padding:
                                    const EdgeInsets.symmetric(vertical: 8),
                                alignment: Alignment.center,
                                decoration: BoxDecoration(
                                  color: active
                                      ? const Color(0xFF2563EB)
                                      : const Color(0xFFEFF6FF),
                                  borderRadius: BorderRadius.circular(10),
                                ),
                                child: Text(
                                  '₹$amt',
                                  style: TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w900,
                                    color: active
                                        ? Colors.white
                                        : const Color(0xFF1D4ED8),
                                  ),
                                ),
                              ),
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 14),
                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton.icon(
                        onPressed: _isExecutingDth
                            ? null
                            : () => _executeRechargeOrBill(
                                  serviceType: 'DTH',
                                  operator: _selectedDthOperator,
                                  targetNumber: _dthIdCtrl.text,
                                  amountText: _dthAmountCtrl.text,
                                ),
                        icon: const Icon(Icons.tv_rounded),
                        label: Text(
                          _isExecutingDth
                              ? 'Processing DTH Recharge...'
                              : 'Recharge ₹${_dthAmountCtrl.text.trim().isEmpty ? "0" : _dthAmountCtrl.text.trim()}',
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  // ===========================================================================
  // SCREEN 5: BILL PAYMENT HUB & FORM (100% Identical to AI Studio Web Preview)
  // ===========================================================================
  Widget _buildScreen5BillPaymentHub(bool isDark) {
    final List<Map<String, dynamic>> billCategories = [
      {
        'key': 'electricity',
        'label': 'Electricity',
        'icon': Icons.lightbulb_rounded,
        'colors': [const Color(0xFFF59E0B), const Color(0xFFF97316)],
      },
      {
        'key': 'broadband',
        'label': 'Broadband',
        'icon': Icons.wifi_rounded,
        'colors': [const Color(0xFF2563EB), const Color(0xFF06B6D4)],
      },
      {
        'key': 'landline',
        'label': 'Landline',
        'icon': Icons.call_rounded,
        'colors': [const Color(0xFF4F46E5), const Color(0xFF2563EB)],
      },
      {
        'key': 'water',
        'label': 'Water',
        'icon': Icons.water_drop_rounded,
        'colors': [const Color(0xFF0EA5E9), const Color(0xFF2563EB)],
      },
      {
        'key': 'gas',
        'label': 'Gas',
        'icon': Icons.local_fire_department_rounded,
        'colors': [const Color(0xFFF97316), const Color(0xFFDC2626)],
      },
      {
        'key': 'fastag',
        'label': 'FASTag',
        'icon': Icons.directions_car_rounded,
        'colors': [const Color(0xFF14B8A6), const Color(0xFF059669)],
      },
      {
        'key': 'credit_card',
        'label': 'Credit Card',
        'icon': Icons.credit_card_rounded,
        'colors': [const Color(0xFF9333EA), const Color(0xFF4338CA)],
      },
      {
        'key': 'loan_emi',
        'label': 'Loan EMI',
        'icon': Icons.account_balance_rounded,
        'colors': [const Color(0xFF1D4ED8), const Color(0xFF312E81)],
      },
      {
        'key': 'insurance',
        'label': 'Insurance',
        'icon': Icons.verified_user_rounded,
        'colors': [const Color(0xFFE11D48), const Color(0xFFBE185D)],
      },
    ];

    return Column(
      key: const ValueKey('screen_5_bill_hub'),
      children: [
        _buildPreviewBlueHeader(
          title: 'Bill Payment',
          onBack: () => setState(() => _activeScreen = 'home'),
        ),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
            children: [
              // Pay Your Bills Quick & Easy Banner
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [
                      Color(0xFF1E40AF),
                      Color(0xFF1D4ED8),
                      Color(0xFF3730A3),
                    ],
                  ),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Row(
                  children: [
                    const Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Pay Your Bills\nQuick & Easy',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 16,
                              fontWeight: FontWeight.w900,
                              height: 1.2,
                            ),
                          ),
                          SizedBox(height: 4),
                          Text(
                            'Instant Bharat BillPay (BBPS) Receipt',
                            style: TextStyle(
                              color: Color(0xFFBFDBFE),
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 8,
                      ),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.15),
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: const Row(
                        children: [
                          Text(
                            'RBIL',
                            style: TextStyle(
                              color: Color(0xFFFDE047),
                              fontWeight: FontWeight.w900,
                              fontSize: 13,
                            ),
                          ),
                          SizedBox(width: 4),
                          Icon(
                            Icons.verified_rounded,
                            color: Color(0xFF4ADE80),
                            size: 18,
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),

              // 3x3 Bill Payment Categories Grid
              GridView.builder(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                itemCount: billCategories.length,
                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount: 3,
                  crossAxisSpacing: 10,
                  mainAxisSpacing: 10,
                  childAspectRatio: 1.05,
                ),
                itemBuilder: (context, index) {
                  final item = billCategories[index];
                  final List<Color> colors = item['colors'] as List<Color>;
                  return InkWell(
                    onTap: () => _openUtilityCategory(item['key'] as String),
                    borderRadius: BorderRadius.circular(20),
                    child: Container(
                      decoration: BoxDecoration(
                        color: isDark ? const Color(0xFF1E293B) : Colors.white,
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(
                          color: isDark
                              ? const Color(0xFF334155)
                              : const Color(0xFFDBEAFE),
                        ),
                      ),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Container(
                            width: 46,
                            height: 46,
                            decoration: BoxDecoration(
                              gradient: LinearGradient(colors: colors),
                              borderRadius: BorderRadius.circular(15),
                            ),
                            child: Icon(
                              item['icon'] as IconData,
                              color: Colors.white,
                              size: 24,
                            ),
                          ),
                          const SizedBox(height: 7),
                          Text(
                            item['label'] as String,
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                              color: isDark
                                  ? Colors.white
                                  : const Color(0xFF1E293B),
                            ),
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildScreen5BillPaymentForm(bool isDark) {
    final billers = _billerOptionsByCategory[_selectedUtilityCategoryKey] ??
        _billerOptionsByCategory['electricity']!;

    return Column(
      key: const ValueKey('screen_5_bill_form'),
      children: [
        _buildPreviewBlueHeader(
          title: _selectedUtilityOperator.name,
          onBack: () => setState(() => _activeScreen = 'bill_payment_hub'),
        ),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
            children: [
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: isDark ? const Color(0xFF1E293B) : Colors.white,
                  borderRadius: BorderRadius.circular(22),
                  border: Border.all(
                    color: isDark
                        ? const Color(0xFF334155)
                        : const Color(0xFFDBEAFE),
                  ),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    DropdownButtonFormField<String>(
                      value: billers.contains(_selectedBillerName)
                          ? _selectedBillerName
                          : billers.first,
                      isExpanded: true,
                      decoration: const InputDecoration(
                        labelText: 'Select Biller / Board',
                        prefixIcon: Icon(Icons.business_rounded),
                      ),
                      items: billers
                          .map(
                            (b) => DropdownMenuItem(
                              value: b,
                              child: Text(
                                b,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                          )
                          .toList(),
                      onChanged: (val) {
                        if (val != null) {
                          setState(() {
                            _selectedBillerName = val;
                            _fetchedUtilityBill = null;
                          });
                        }
                      },
                    ),
                    const SizedBox(height: 12),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Consumer / Account Number',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        InkWell(
                          onTap: _isFetchingUtilityBill
                              ? null
                              : _fetchUtilityBillDetails,
                          child: Text(
                            _isFetchingUtilityBill
                                ? 'Fetching...'
                                : 'Fetch Bill Details',
                            style: const TextStyle(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w900,
                              color: Color(0xFF2563EB),
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    TextField(
                      controller: _utilityConsumerCtrl,
                      decoration: const InputDecoration(
                        hintText: 'Enter Consumer / Policy / Card Number',
                        prefixIcon: Icon(Icons.badge_rounded),
                      ),
                    ),
                    if (_fetchedUtilityBill != null) ...[
                      const SizedBox(height: 12),
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: const Color(0xFFEFF6FF),
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: const Color(0xFFBFDBFE)),
                        ),
                        child: Column(
                          children: [
                            _receiptRow(
                              'Consumer Name',
                              _fetchedUtilityBill!['consumerName']!,
                            ),
                            const SizedBox(height: 4),
                            _receiptRow(
                              'Biller',
                              _fetchedUtilityBill!['billerName']!,
                            ),
                            const SizedBox(height: 4),
                            _receiptRow(
                              'Bill Amount',
                              _fetchedUtilityBill!['billAmount']!,
                            ),
                          ],
                        ),
                      ),
                    ],
                    const SizedBox(height: 12),
                    TextField(
                      controller: _utilityAmountCtrl,
                      keyboardType: TextInputType.number,
                      inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                      style: const TextStyle(
                        fontSize: 19,
                        fontWeight: FontWeight.w900,
                      ),
                      decoration: const InputDecoration(
                        labelText: 'Bill Amount (₹)',
                        prefixText: '₹ ',
                      ),
                    ),
                    const SizedBox(height: 16),
                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton.icon(
                        onPressed: _isExecutingUtility
                            ? null
                            : () => _executeRechargeOrBill(
                                  serviceType: 'UTILITY',
                                  operator: _selectedUtilityOperator,
                                  targetNumber: _utilityConsumerCtrl.text,
                                  amountText: _utilityAmountCtrl.text,
                                ),
                        icon: const Icon(Icons.verified_user_rounded),
                        label: Text(
                          _isExecutingUtility
                              ? 'Paying BBPS Bill...'
                              : 'Confirm & Pay ₹${_utilityAmountCtrl.text}',
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  // ===========================================================================
  // SCREEN 6: MY WALLET (100% Identical to AI Studio Web Preview)
  // ===========================================================================
  Widget _buildScreen6MyWallet(bool isDark) {
    final String walletAddress = '${widget.session.mobile}@rexwallet';

    return Column(
      key: const ValueKey('screen_6_wallet'),
      children: [
        _buildPreviewBlueHeader(
          title: 'My Wallet',
          onBack: () => setState(() => _activeScreen = 'home'),
          trailing: InkWell(
            onTap: () => setState(() => _activeScreen = 'profile'),
            child: const Icon(
              Icons.settings_rounded,
              color: Colors.white,
              size: 20,
            ),
          ),
        ),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
            children: [
              // Wallet Balance Hero Card
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [
                      Color(0xFF1D4ED8),
                      Color(0xFF2563EB),
                      Color(0xFF3730A3),
                    ],
                  ),
                  borderRadius: BorderRadius.circular(24),
                  boxShadow: [
                    BoxShadow(
                      color: const Color(0xFF1D4ED8).withValues(alpha: 0.28),
                      blurRadius: 16,
                      offset: const Offset(0, 6),
                    ),
                  ],
                ),
                child: Column(
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'Available Wallet Balance',
                              style: TextStyle(
                                color: Color(0xFFBFDBFE),
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              '₹ ${_walletBalance.toStringAsFixed(2)}',
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 28,
                                fontWeight: FontWeight.w900,
                              ),
                            ),
                          ],
                        ),
                        InkWell(
                          onTap: _showAddMoneySheet,
                          borderRadius: BorderRadius.circular(999),
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 14,
                              vertical: 9,
                            ),
                            decoration: BoxDecoration(
                              gradient: const LinearGradient(
                                colors: [Color(0xFF22C55E), Color(0xFF059669)],
                              ),
                              borderRadius: BorderRadius.circular(999),
                            ),
                            child: const Text(
                              'Add Money +',
                              style: TextStyle(
                                color: Colors.white,
                                fontWeight: FontWeight.w900,
                                fontSize: 12,
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),

                    // Unique Wallet Address Bar (`9101779375@rexwallet` + `Show My QR`)
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 9,
                      ),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(
                          color: Colors.white.withValues(alpha: 0.22),
                        ),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                'MY UNIQUE WALLET ADDRESS',
                                style: TextStyle(
                                  color: Color(0xFFBFDBFE),
                                  fontSize: 9,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: 0.5,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                walletAddress,
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 12.5,
                                  fontWeight: FontWeight.w900,
                                ),
                              ),
                            ],
                          ),
                          InkWell(
                            onTap: () => setState(
                                () => _showMyQrCard = !_showMyQrCard),
                            borderRadius: BorderRadius.circular(10),
                            child: Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 10,
                                vertical: 6,
                              ),
                              decoration: BoxDecoration(
                                color: Colors.white.withValues(alpha: 0.2),
                                borderRadius: BorderRadius.circular(10),
                              ),
                              child: Row(
                                children: [
                                  const Icon(
                                    Icons.qr_code_rounded,
                                    color: Colors.white,
                                    size: 14,
                                  ),
                                  const SizedBox(width: 4),
                                  Text(
                                    _showMyQrCard ? 'Hide QR' : 'Show My QR',
                                    style: const TextStyle(
                                      color: Colors.white,
                                      fontSize: 10.5,
                                      fontWeight: FontWeight.w900,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),

                    // 4 Wallet Action Icons (`Send Money`, `Wallet History`, `Transfer QR`, `Withdraw`)
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceAround,
                      children: [
                        _buildWalletActionIcon(
                          icon: Icons.send_rounded,
                          label: 'Send Money',
                          onTap: _showSendMoneySheet,
                        ),
                        _buildWalletActionIcon(
                          icon: Icons.history_rounded,
                          label: 'Wallet History',
                          onTap: () =>
                              setState(() => _activeScreen = 'history'),
                        ),
                        _buildWalletActionIcon(
                          icon: Icons.qr_code_2_rounded,
                          label: 'Transfer QR',
                          onTap: () =>
                              setState(() => _showMyQrCard = !_showMyQrCard),
                        ),
                        _buildWalletActionIcon(
                          icon: Icons.account_balance_rounded,
                          label: 'Withdraw',
                          onTap: _showWithdrawSheet,
                        ),
                      ],
                    ),
                  ],
                ),
              ),

              if (_showMyQrCard) ...[
                const SizedBox(height: 14),
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: isDark ? const Color(0xFF1E293B) : Colors.white,
                    borderRadius: BorderRadius.circular(22),
                    border: Border.all(color: const Color(0xFFBFDBFE)),
                  ),
                  child: Column(
                    children: [
                      const Text(
                        'RECEIVE WALLET-TO-WALLET TRANSFER',
                        style: TextStyle(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w900,
                          color: Color(0xFF1D4ED8),
                          letterSpacing: 0.5,
                        ),
                      ),
                      const SizedBox(height: 10),
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(18),
                          border: Border.all(
                            color: const Color(0xFFBFDBFE),
                            width: 2,
                          ),
                        ),
                        child: const Icon(
                          Icons.qr_code_2_rounded,
                          size: 136,
                          color: Color(0xFF1E3A8A),
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        widget.session.fullName,
                        style: const TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w900,
                        ),
                      ),
                      Text(
                        walletAddress,
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w800,
                          color: Color(0xFF2563EB),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
              const SizedBox(height: 14),

              // Add Money Payment Requests Status Card (Pending / Approved / Rejected)
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: isDark ? const Color(0xFF1E293B) : Colors.white,
                  borderRadius: BorderRadius.circular(22),
                  border: Border.all(
                    color: isDark
                        ? const Color(0xFF334155)
                        : const Color(0xFFDBEAFE),
                  ),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'Add Money Payment Requests',
                          style: TextStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w900,
                            color: isDark
                                ? Colors.white
                                : const Color(0xFF1E293B),
                          ),
                        ),
                        InkWell(
                          onTap: _refreshWalletBalance,
                          child: const Text(
                            'Refresh Status',
                            style: TextStyle(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w800,
                              color: Color(0xFF2563EB),
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    if (_addMoneyRequests.isEmpty)
                      const Padding(
                        padding: EdgeInsets.symmetric(vertical: 8),
                        child: Text(
                          'No Add Money requests yet. Tap "Add Money +" to submit a UPI/UTR payment request (status: Pending until verified).',
                          style: TextStyle(
                            fontSize: 11.5,
                            color: Color(0xFF64748B),
                          ),
                        ),
                      )
                    else
                      ..._addMoneyRequests.take(4).map((req) {
                        final String status =
                            (req['status'] ?? 'PENDING').toString().toUpperCase();
                        final Color statusColor = status == 'APPROVED'
                            ? const Color(0xFF15803D)
                            : status == 'REJECTED'
                                ? const Color(0xFFDC2626)
                                : const Color(0xFFD97706);
                        return ListTile(
                          contentPadding: EdgeInsets.zero,
                          dense: true,
                          leading: CircleAvatar(
                            backgroundColor: statusColor.withValues(alpha: 0.14),
                            child: Icon(
                              status == 'APPROVED'
                                  ? Icons.check_circle_rounded
                                  : status == 'REJECTED'
                                      ? Icons.cancel_rounded
                                      : Icons.hourglass_top_rounded,
                              color: statusColor,
                              size: 18,
                            ),
                          ),
                          title: Text(
                            '₹${req['amount']} • UTR: ${req['utrNumber'] ?? 'N/A'}',
                            style: const TextStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          subtitle: Text(
                            '${req['requestId'] ?? ''} • ${req['paymentMethod'] ?? 'UPI'}',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 10.5),
                          ),
                          trailing: Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 3,
                            ),
                            decoration: BoxDecoration(
                              color: statusColor.withValues(alpha: 0.12),
                              borderRadius: BorderRadius.circular(999),
                            ),
                            child: Text(
                              status,
                              style: TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.w900,
                                color: statusColor,
                              ),
                            ),
                          ),
                        );
                      }),
                  ],
                ),
              ),
              const SizedBox(height: 14),

              // Recent Transactions Card
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: isDark ? const Color(0xFF1E293B) : Colors.white,
                  borderRadius: BorderRadius.circular(22),
                  border: Border.all(
                    color: isDark
                        ? const Color(0xFF334155)
                        : const Color(0xFFDBEAFE),
                  ),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'Recent Transactions',
                          style: TextStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w900,
                            color: isDark
                                ? Colors.white
                                : const Color(0xFF1E293B),
                          ),
                        ),
                        InkWell(
                          onTap: () =>
                              setState(() => _activeScreen = 'history'),
                          child: const Text(
                            'View All',
                            style: TextStyle(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w800,
                              color: Color(0xFF2563EB),
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    ..._transactions.take(4).map((tx) {
                      final bool isCredit =
                          (tx['service'] ?? '').toString().contains('ADD');
                      return ListTile(
                        contentPadding: EdgeInsets.zero,
                        leading: CircleAvatar(
                          backgroundColor: isCredit
                              ? const Color(0xFFDCFCE7)
                              : const Color(0xFFDBEAFE),
                          child: Icon(
                            isCredit
                                ? Icons.south_west_rounded
                                : Icons.north_east_rounded,
                            color: isCredit
                                ? const Color(0xFF15803D)
                                : const Color(0xFF1D4ED8),
                            size: 18,
                          ),
                        ),
                        title: Text(
                          '${tx['operator']} • ${tx['target']}',
                          style: const TextStyle(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        subtitle: Text(
                          (tx['message'] ?? tx['status']).toString(),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(fontSize: 11),
                        ),
                        trailing: Text(
                          '${isCredit ? "+" : "-"} ₹${tx['amount']}',
                          style: TextStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w900,
                            color: isCredit
                                ? const Color(0xFF15803D)
                                : const Color(0xFF1E293B),
                          ),
                        ),
                      );
                    }),
                  ],
                ),
              ),
              const SizedBox(height: 14),

              // Earn 7% Cashback Bonus Banner
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [
                      Color(0xFF312E81),
                      Color(0xFF1D4ED8),
                      Color(0xFF6B21A8),
                    ],
                  ),
                  borderRadius: BorderRadius.circular(22),
                ),
                child: Row(
                  children: [
                    Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        color: const Color(0xFFFACC15).withValues(alpha: 0.2),
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: const Icon(
                        Icons.card_giftcard_rounded,
                        color: Color(0xFFFDE047),
                      ),
                    ),
                    const SizedBox(width: 12),
                    const Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Earn 7% Cashback Bonus',
                            style: TextStyle(
                              color: Color(0xFFFDE047),
                              fontSize: 13,
                              fontWeight: FontWeight.w900,
                            ),
                          ),
                          Text(
                            'On Wallet Top-Up above ₹500',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 11.5,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                    ),
                    InkWell(
                      onTap: _showAddMoneySheet,
                      borderRadius: BorderRadius.circular(999),
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 13,
                          vertical: 8,
                        ),
                        decoration: BoxDecoration(
                          gradient: const LinearGradient(
                            colors: [Color(0xFFFACC15), Color(0xFFF59E0B)],
                          ),
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: const Text(
                          'Top Up ›',
                          style: TextStyle(
                            color: Color(0xFF0F172A),
                            fontSize: 11.5,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildWalletActionIcon({
    required IconData icon,
    required String label,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(14),
      child: Column(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.16),
              borderRadius: BorderRadius.circular(13),
              border: Border.all(color: Colors.white.withValues(alpha: 0.24)),
            ),
            child: Icon(icon, color: Colors.white, size: 19),
          ),
          const SizedBox(height: 5),
          Text(
            label,
            style: const TextStyle(
              color: Color(0xFFDBEAFE),
              fontSize: 10,
              fontWeight: FontWeight.w800,
            ),
          ),
        ],
      ),
    );
  }

  // ===========================================================================
  // TRANSACTION HISTORY TAB
  // ===========================================================================
  Widget _buildHistoryScreen(bool isDark) {
    final String query = _historySearchCtrl.text.trim().toLowerCase();
    final DateTime now = DateTime.now();

    final filtered = _transactions.where((tx) {
      final status = (tx['status'] ?? 'SUCCESS').toString().toUpperCase();
      if (_historyStatusFilter != 'ALL' && status != _historyStatusFilter) {
        return false;
      }
      if (_historyDateFilter != 'ALL') {
        final createdStr = (tx['createdAt'] ?? '').toString();
        final createdDate = DateTime.tryParse(createdStr);
        if (createdDate != null) {
          final diffDays = now.difference(createdDate).inDays;
          if (_historyDateFilter == 'TODAY' && diffDays >= 1) return false;
          if (_historyDateFilter == 'WEEK' && diffDays > 7) return false;
        }
      }
      if (query.isNotEmpty) {
        final target = (tx['target'] ?? '').toString().toLowerCase();
        final op = (tx['operator'] ?? '').toString().toLowerCase();
        final id = (tx['id'] ?? '').toString().toLowerCase();
        return target.contains(query) || op.contains(query) || id.contains(query);
      }
      return true;
    }).toList();

    return Column(
      key: const ValueKey('screen_history'),
      children: [
        _buildPreviewBlueHeader(
          title: 'Transaction History',
          onBack: () => setState(() => _activeScreen = 'home'),
          trailing: IconButton(
            onPressed: _refreshTransactions,
            icon: const Icon(Icons.refresh_rounded, color: Colors.white),
          ),
        ),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
            children: [
              TextField(
                controller: _historySearchCtrl,
                onChanged: (_) => setState(() {}),
                decoration: const InputDecoration(
                  hintText: 'Search mobile number, operator or Ref ID...',
                  prefixIcon: Icon(Icons.search_rounded),
                ),
              ),
              const SizedBox(height: 10),
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  children: ['ALL', 'SUCCESS', 'PENDING', 'FAILED'].map((st) {
                    final bool selected = _historyStatusFilter == st;
                    return Padding(
                      padding: const EdgeInsets.only(right: 6),
                      child: ChoiceChip(
                        label: Text(st),
                        selected: selected,
                        onSelected: (_) =>
                            setState(() => _historyStatusFilter = st),
                      ),
                    );
                  }).toList(),
                ),
              ),
              const SizedBox(height: 10),
              if (_loadingTransactions)
                const Padding(
                  padding: EdgeInsets.all(24),
                  child: Center(child: CircularProgressIndicator()),
                )
              else if (filtered.isEmpty)
                const Padding(
                  padding: EdgeInsets.all(32),
                  child: Center(
                    child: Text('No matching transactions found.'),
                  ),
                )
              else
                ...filtered.map((tx) {
                  final String status =
                      (tx['status'] ?? 'SUCCESS').toString().toUpperCase();
                  final String txnId = (tx['id'] ?? '').toString();
                  final bool isPending = status == 'PENDING';
                  final bool isChecking = _checkingTxnIds.contains(txnId);
                  final Color statusColor = status == 'SUCCESS'
                      ? const Color(0xFF15803D)
                      : isPending
                          ? const Color(0xFFD97706)
                          : const Color(0xFFB91C1C);

                  return Card(
                    margin: const EdgeInsets.only(bottom: 10),
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        children: [
                          Row(
                            children: [
                              CircleAvatar(
                                backgroundColor: statusColor.withValues(alpha: 0.14),
                                child: Icon(
                                  status == 'SUCCESS'
                                      ? Icons.check_circle_rounded
                                      : isPending
                                          ? Icons.access_time_filled_rounded
                                          : Icons.error_rounded,
                                  color: statusColor,
                                ),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      '${tx['operator']} • ${tx['target']}',
                                      style: const TextStyle(
                                        fontWeight: FontWeight.w800,
                                        fontSize: 13.5,
                                      ),
                                    ),
                                    Text(
                                      'Ref: ${tx['operatorRef'] ?? txnId}',
                                      style: const TextStyle(
                                        fontSize: 11,
                                        color: Color(0xFF64748B),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              Column(
                                crossAxisAlignment: CrossAxisAlignment.end,
                                children: [
                                  Text(
                                    '₹${tx['amount']}',
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w900,
                                      fontSize: 15,
                                    ),
                                  ),
                                  Text(
                                    status,
                                    style: TextStyle(
                                      color: statusColor,
                                      fontSize: 10,
                                      fontWeight: FontWeight.w900,
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                          if (isPending && txnId.isNotEmpty) ...[
                            const SizedBox(height: 10),
                            SizedBox(
                              width: double.infinity,
                              child: OutlinedButton.icon(
                                onPressed: isChecking
                                    ? null
                                    : () =>
                                        _checkPendingTransactionStatus(txnId),
                                icon: const Icon(Icons.sync_rounded, size: 16),
                                label: Text(
                                  isChecking
                                      ? 'Checking Live Status...'
                                      : 'Check Live Operator Status',
                                ),
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                  );
                }),
            ],
          ),
        ),
      ],
    );
  }

  // ===========================================================================
  // OFFERS TAB (100% Identical to AI Studio Web Preview)
  // ===========================================================================
  Widget _buildOffersScreen(bool isDark) {
    final List<Map<String, dynamic>> offers = [
      {
        'title': 'Flat 5% Instant Cashback on Mobile Recharges',
        'code': 'REX5G',
        'desc': 'Applicable on Jio, Airtel, Vi & BSNL recharges ₹199 & above',
        'tag': 'MOST POPULAR',
        'colors': [const Color(0xFF2563EB), const Color(0xFF3730A3)],
        'target': 'mobile_recharge',
      },
      {
        'title': 'Up to ₹500 Bonus on Wallet Add Money',
        'code': 'WALLET7',
        'desc': 'Earn 7% instant reward when you top up your wallet via UPI QR',
        'tag': 'WALLET BONUS',
        'colors': [const Color(0xFF059669), const Color(0xFF115E59)],
        'target': 'my_wallet',
      },
      {
        'title': '₹50 Cashback on DTH Annual & HD Packs',
        'code': 'DTH50',
        'desc': 'Valid on Tata Play, Airtel DTH, Dish TV, d2h & Sun Direct',
        'tag': 'DTH SPECIAL',
        'colors': [const Color(0xFF7C3AED), const Color(0xFF312E81)],
        'target': 'dth_recharge',
      },
      {
        'title': 'Zero Convenience Fee on Electricity & Gas Bills',
        'code': 'BBPSFREE',
        'desc': 'Pay electricity, water, broadband & LPG bills with 0 extra charges',
        'tag': 'BBPS BILLS',
        'colors': [const Color(0xFFF59E0B), const Color(0xFFC2410C)],
        'target': 'bill_payment_hub',
      },
    ];

    return Column(
      key: const ValueKey('screen_offers'),
      children: [
        _buildPreviewBlueHeader(
          title: 'Special Offers & Cashback',
          onBack: () => setState(() => _activeScreen = 'home'),
        ),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
            children: offers.map((offer) {
              final List<Color> colors = offer['colors'] as List<Color>;
              return Container(
                margin: const EdgeInsets.only(bottom: 12),
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  gradient: LinearGradient(colors: colors),
                  borderRadius: BorderRadius.circular(22),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.2),
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: Text(
                            offer['tag'] as String,
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 9.5,
                              fontWeight: FontWeight.w900,
                            ),
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: const Color(0xFFFACC15),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            'CODE: ${offer['code']}',
                            style: const TextStyle(
                              color: Color(0xFF0F172A),
                              fontSize: 10.5,
                              fontWeight: FontWeight.w900,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Text(
                      offer['title'] as String,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 15,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      offer['desc'] as String,
                      style: const TextStyle(
                        color: Color(0xFFDBEAFE),
                        fontSize: 11.5,
                      ),
                    ),
                    const SizedBox(height: 12),
                    InkWell(
                      onTap: () => setState(
                          () => _activeScreen = offer['target'] as String),
                      borderRadius: BorderRadius.circular(12),
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 14,
                          vertical: 8,
                        ),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: const Text(
                          'Claim Now →',
                          style: TextStyle(
                            color: Color(0xFF0F172A),
                            fontSize: 11.5,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              );
            }).toList(),
          ),
        ),
      ],
    );
  }

  // ===========================================================================
  // PROFILE & ACCOUNT TAB (100% Identical to AI Studio Web Preview)
  // ===========================================================================
  Widget _buildProfileScreen(bool isDark) {
    return Column(
      key: const ValueKey('screen_profile'),
      children: [
        _buildPreviewBlueHeader(
          title: 'My Profile & Support',
          onBack: () => setState(() => _activeScreen = 'home'),
        ),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
            children: [
              // KYC Verified User Card
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [
                      Color(0xFF1E3A8A),
                      Color(0xFF1D4ED8),
                      Color(0xFF3730A3),
                    ],
                  ),
                  borderRadius: BorderRadius.circular(22),
                ),
                child: Column(
                  children: [
                    Row(
                      children: [
                        Container(
                          width: 54,
                          height: 54,
                          alignment: Alignment.center,
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.2),
                            borderRadius: BorderRadius.circular(16),
                          ),
                          child: const Text(
                            'SB',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 20,
                              fontWeight: FontWeight.w900,
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 8,
                                  vertical: 2,
                                ),
                                decoration: BoxDecoration(
                                  color:
                                      const Color(0xFF4ADE80).withValues(alpha: 0.2),
                                  borderRadius: BorderRadius.circular(999),
                                ),
                                child: const Text(
                                  'KYC VERIFIED',
                                  style: TextStyle(
                                    color: Color(0xFF86EFAC),
                                    fontSize: 9.5,
                                    fontWeight: FontWeight.w900,
                                  ),
                                ),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                widget.session.fullName,
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 16,
                                  fontWeight: FontWeight.w900,
                                ),
                              ),
                              Text(
                                '+91 ${widget.session.mobile} • ${widget.session.email}',
                                style: const TextStyle(
                                  color: Color(0xFFBFDBFE),
                                  fontSize: 11,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton(
                            onPressed: () =>
                                setState(() => _activeScreen = 'my_wallet'),
                            style: OutlinedButton.styleFrom(
                              foregroundColor: Colors.white,
                              side: BorderSide(
                                color: Colors.white.withValues(alpha: 0.35),
                              ),
                            ),
                            child: Text(
                              'Wallet: ₹${_walletBalance.toStringAsFixed(0)}',
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: ElevatedButton(
                            onPressed: () {
                              setState(() {
                                _showMyQrCard = true;
                                _activeScreen = 'my_wallet';
                              });
                            },
                            style: ElevatedButton.styleFrom(
                              backgroundColor: const Color(0xFFFACC15),
                              foregroundColor: const Color(0xFF0F172A),
                            ),
                            child: const Text('My Wallet QR'),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),

              // Sound & Voice Announcement Settings
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Sound & Voice Alert Settings',
                        style: TextStyle(
                          fontWeight: FontWeight.w900,
                          fontSize: 14,
                        ),
                      ),
                      SwitchListTile(
                        contentPadding: EdgeInsets.zero,
                        title: const Text(
                          'Payment Chime Sound Effects',
                          style: TextStyle(
                            fontWeight: FontWeight.w700,
                            fontSize: 13,
                          ),
                        ),
                        value: _soundEnabled,
                        onChanged: (val) async {
                          setState(() => _soundEnabled = val);
                          await NativeSoundVoiceService.setSoundEnabled(val);
                        },
                      ),
                      SwitchListTile(
                        contentPadding: EdgeInsets.zero,
                        title: const Text(
                          'Hindi / English Voice TTS Alerts',
                          style: TextStyle(
                            fontWeight: FontWeight.w700,
                            fontSize: 13,
                          ),
                        ),
                        value: _voiceEnabled,
                        onChanged: (val) async {
                          setState(() => _voiceEnabled = val);
                          await NativeSoundVoiceService.setVoiceEnabled(val);
                        },
                      ),
                      Row(
                        children: [
                          ChoiceChip(
                            label: const Text('English (en-IN)'),
                            selected: _voiceLanguage == 'en-IN',
                            onSelected: (_) async {
                              setState(() => _voiceLanguage = 'en-IN');
                              await NativeSoundVoiceService.setVoiceLanguage(
                                'en-IN',
                              );
                            },
                          ),
                          const SizedBox(width: 8),
                          ChoiceChip(
                            label: const Text('हिंदी (hi-IN)'),
                            selected: _voiceLanguage == 'hi-IN',
                            onSelected: (_) async {
                              setState(() => _voiceLanguage = 'hi-IN');
                              await NativeSoundVoiceService.setVoiceLanguage(
                                'hi-IN',
                              );
                            },
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 14),

              // Owner & Merchant Info Card
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Owner & Merchant Info',
                        style: TextStyle(
                          fontWeight: FontWeight.w900,
                          fontSize: 14,
                        ),
                      ),
                      const SizedBox(height: 10),
                      _receiptRow('Owner / Merchant', 'SANJIT BADYAKAR'),
                      const SizedBox(height: 6),
                      _receiptRow('Paytm Merchant MID', 'YrwUXm****2335'),
                      const SizedBox(height: 6),
                      _receiptRow('Settlement UPI', 'paytmqr6c05fz@ptys'),
                      const SizedBox(height: 6),
                      _receiptRow('App Build', 'v2.9.3+31 Universal APK'),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 14),

              OutlinedButton.icon(
                onPressed: widget.onSignOut,
                icon: const Icon(
                  Icons.logout_rounded,
                  color: Color(0xFFDC2626),
                ),
                label: const Text(
                  'Switch Account / Sign Out',
                  style: TextStyle(
                    color: Color(0xFFDC2626),
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildPreviewBlueHeader({
    required String title,
    required VoidCallback onBack,
    Widget? trailing,
  }) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [Color(0xFF1E3A8A), Color(0xFF1D4ED8), Color(0xFF312E81)],
        ),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Row(
            children: [
              InkWell(
                onTap: onBack,
                borderRadius: BorderRadius.circular(999),
                child: Container(
                  width: 34,
                  height: 34,
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.16),
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(
                    Icons.arrow_back_rounded,
                    color: Colors.white,
                    size: 18,
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Text(
                title,
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 17,
                  fontWeight: FontWeight.w900,
                ),
              ),
            ],
          ),
          trailing ?? const SizedBox(width: 34),
        ],
      ),
    );
  }
}
