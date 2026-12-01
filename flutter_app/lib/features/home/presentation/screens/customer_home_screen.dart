import 'dart:async';
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:http/http.dart' as http;
import '../../../../core/services/auth_session_service.dart';
import '../../../../core/services/native_sound_voice_service.dart';
import '../../../../core/services/network_connectivity_service.dart';
import '../../../../core/widgets/no_internet_connection_widget.dart';

class CustomerHomeScreen extends StatefulWidget {
  final AppUserSession session;
  final double? initialWalletBalance;
  final bool isDarkMode;
  final VoidCallback onToggleTheme;
  final Future<void> Function() onSignOut;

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

class _CustomerHomeScreenState extends State<CustomerHomeScreen>
    with WidgetsBindingObserver {
  static const List<Map<String, String>> _dateFilterOptions = [
    {'id': 'ALL', 'label': 'All Dates'},
    {'id': 'TODAY', 'label': 'Today'},
    {'id': 'LAST_7_DAYS', 'label': 'Last 7 Days'},
  ];

  int _currentTab = 0;
  String _searchQuery = '';
  double _walletBalance = 0.00;
  bool _hasLoadedInitialWallet = false;
  bool _isInitializing = true;
  bool _isBackendOnline = false;
  bool _isProcessingPayment = false;
  bool _isRefreshingHistory = false;
  String _connectionBanner = 'Connecting to live Saral Recharge API gateway...';
  String? _walletCreditBanner;
  Timer? _foregroundWalletSyncTimer;

  // Audio & voice toggles
  bool _soundEnabled = NativeSoundVoiceService.soundEnabled;
  bool _voiceEnabled = NativeSoundVoiceService.voiceEnabled;

  // Transaction History Filters
  String _historySearch = '';
  String _historyStatusFilter = 'ALL'; // ALL | SUCCESS | PENDING | FAILED
  String _historyDateFilter = 'ALL'; // ALL | TODAY | LAST_7_DAYS

  // Mobile Recharge state
  String _selectedOperator = 'jio';
  String _selectedCircle = 'West Bengal';
  final TextEditingController _mobileController = TextEditingController();
  final TextEditingController _mobileAmountController =
      TextEditingController(text: '299');

  // DTH Recharge state
  String _selectedDthOperator = 'tata_play';
  final TextEditingController _dthSubscriberController =
      TextEditingController();
  final TextEditingController _dthAmountController =
      TextEditingController(text: '259');

  // Bill Payment state
  String _selectedBiller = 'WBSEDCL - West Bengal Electricity';
  final TextEditingController _consumerIdController = TextEditingController();
  final TextEditingController _billAmountController =
      TextEditingController(text: '620');

  final List<int> _quickMobileAmounts = const [10, 50, 100, 199, 299, 500];
  final List<int> _quickDthAmounts = const [100, 149, 200, 259, 399, 500];

  // Populated from live backend database & persisted local cache — zero fake transactions
  final List<Map<String, dynamic>> _transactions = [];

  // In-flight idempotency guard so retries or rapid taps never duplicate a recharge
  final Set<String> _inFlightPaymentFingerprints = <String>{};

  final List<Map<String, dynamic>> _services = const [
    {
      'id': 'mobile',
      'name': 'Mobile Recharge',
      'icon': Icons.smartphone_rounded,
      'subtitle': 'Airtel, Jio, Vi, BSNL',
    },
    {
      'id': 'dth',
      'name': 'DTH Recharge',
      'icon': Icons.tv_rounded,
      'subtitle': 'Tata Play, Airtel, Dish',
    },
    {
      'id': 'electricity',
      'name': 'Electricity Bill',
      'icon': Icons.bolt_rounded,
      'subtitle': 'All State Discoms',
    },
    {
      'id': 'water',
      'name': 'Water Bill',
      'icon': Icons.water_drop_rounded,
      'subtitle': 'Municipal Boards',
    },
    {
      'id': 'gas',
      'name': 'Piped & LPG Gas',
      'icon': Icons.local_fire_department_rounded,
      'subtitle': 'Indane, HP, Bharat',
    },
    {
      'id': 'broadband',
      'name': 'Broadband',
      'icon': Icons.router_rounded,
      'subtitle': 'JioFiber, Airtel Xstream',
    },
    {
      'id': 'fastag',
      'name': 'FASTag Recharge',
      'icon': Icons.directions_car_rounded,
      'subtitle': 'NETC Supported Banks',
    },
    {
      'id': 'more',
      'name': 'BBPS Utilities',
      'icon': Icons.grid_view_rounded,
      'subtitle': 'Insurance, Loan EMI',
    },
  ];

  static const Map<String, String> _saralProviderCodes = {
    'bsnl_special': '6',
    'airtel': '35',
    'vi': '10',
    'jio': '8',
    'bsnl': '7',
    'airtel_dth': '11',
    'dish_tv': '12',
    'sun_direct': '13',
    'tata_play': '14',
    'd2h': '15',
  };

  String get _userId => widget.session.userId;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    if (widget.initialWalletBalance != null) {
      _walletBalance = widget.initialWalletBalance!;
      _hasLoadedInitialWallet = true;
    }
    NetworkConnectivityService.instance
        .registerOnInternetRestored(_handleInternetRestored);
    _hydrateCachedWalletAndTransactions();
    _initializeGatewaySafely();
    _foregroundWalletSyncTimer = Timer.periodic(
      const Duration(seconds: 20),
      (_) {
        if (mounted && !_isProcessingPayment) {
          _initializeGatewaySafely(silent: true);
        }
      },
    );
  }

  Future<void> _hydrateCachedWalletAndTransactions() async {
    final cachedBal = await AuthSessionService.loadCachedWalletBalance(_userId);
    final cachedTxns = await AuthSessionService.loadCachedTransactions(_userId);
    if (!mounted) return;
    setState(() {
      if (cachedBal != null && !_hasLoadedInitialWallet) {
        _walletBalance = cachedBal;
        _hasLoadedInitialWallet = true;
      }
      if (_transactions.isEmpty && cachedTxns.isNotEmpty) {
        _transactions.addAll(cachedTxns);
      }
    });
  }

  Future<void> _handleInternetRestored() async {
    if (!mounted) return;
    await _initializeGatewaySafely(silent: true);
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text(
          'Internet connection restored · Wallet & transactions synced automatically.',
        ),
        backgroundColor: Color(0xFF059669),
        duration: Duration(seconds: 3),
      ),
    );
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed && mounted) {
      NetworkConnectivityService.instance.verifyInternetAndGateway(force: true);
      _initializeGatewaySafely(silent: true);
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    NetworkConnectivityService.instance
        .unregisterOnInternetRestored(_handleInternetRestored);
    _foregroundWalletSyncTimer?.cancel();
    _mobileController.dispose();
    _mobileAmountController.dispose();
    _dthSubscriberController.dispose();
    _dthAmountController.dispose();
    _consumerIdController.dispose();
    _billAmountController.dispose();
    super.dispose();
  }

  double _asDouble(dynamic value) {
    if (value is num) return value.toDouble();
    return double.tryParse(value?.toString() ?? '') ?? 0.0;
  }

  String _canonicalStatus(Map<String, dynamic> txn) {
    final raw = (txn['canonicalStatus'] ?? txn['status'] ?? 'PENDING')
        .toString()
        .toUpperCase();
    if (raw == 'SUCCESS') return 'SUCCESS';
    if (raw == 'FAILED' || raw == 'REFUNDED') return 'FAILED';
    return 'PENDING';
  }

  String _formatDateTime(String? iso) {
    if (iso == null || iso.isEmpty) return 'Just now';
    final dt = DateTime.tryParse(iso)?.toLocal();
    if (dt == null) return iso;
    const months = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    final hr = dt.hour % 12 == 0 ? 12 : dt.hour % 12;
    final min = dt.minute.toString().padLeft(2, '0');
    final ampm = dt.hour >= 12 ? 'PM' : 'AM';
    return '${dt.day.toString().padLeft(2, '0')} ${months[dt.month - 1]} ${dt.year}, $hr:$min $ampm';
  }

  void _upsertTransaction(Map<String, dynamic> txn) {
    final String id =
        (txn['transactionId'] ?? txn['txnRef'] ?? '').toString();
    if (id.isEmpty) return;
    final idx = _transactions.indexWhere(
      (t) => (t['transactionId'] ?? t['txnRef'] ?? '').toString() == id,
    );
    if (idx >= 0) {
      _transactions[idx] = txn;
    } else {
      _transactions.insert(0, txn);
    }
    AuthSessionService.saveCachedTransactions(_userId, _transactions);
  }

  /// Safe startup, pull-to-refresh, and background-resume sync with automatic network retry.
  /// Automatically speaks a Voice Notification whenever the wallet receives money.
  Future<void> _initializeGatewaySafely({bool silent = false}) async {
    if (mounted && !silent) {
      setState(() => _isRefreshingHistory = true);
    }
    final activeBaseUrl = await AuthSessionService.getActiveBackendUrl();
    const retryDelays = [Duration(milliseconds: 500), Duration(milliseconds: 1200)];
    final uri = Uri.parse(
      '$activeBaseUrl/api/transactions?userId=${Uri.encodeComponent(_userId)}',
    );

    for (int attempt = 0; attempt <= retryDelays.length; attempt++) {
      try {
        final response = await http
            .get(uri, headers: widget.session.authHeaders())
            .timeout(const Duration(seconds: 7));

        if (response.statusCode == 401) {
          if (mounted && !silent) {
            setState(() {
              _isBackendOnline = false;
              _connectionBanner =
                  'Session expired · Please sign out and sign in again';
              _isInitializing = false;
              _isRefreshingHistory = false;
            });
          }
          return;
        }

        if (response.statusCode >= 500 && attempt < retryDelays.length) {
          await Future.delayed(retryDelays[attempt]);
          continue;
        }

        final data = AuthSessionService.tryDecodeJsonMap(response.body);
        if (response.statusCode == 200 && data != null) {
          final dynamic bal = data['walletBalance'];
          final dynamic txns = data['transactions'];
          double? creditedDelta;
          double nextBalance = _walletBalance;

          if (bal is num) {
            nextBalance = bal.toDouble();
            if (_hasLoadedInitialWallet &&
                nextBalance > _walletBalance + 0.009) {
              creditedDelta = double.parse(
                (nextBalance - _walletBalance).toStringAsFixed(2),
              );
            }
          }

          if (mounted) {
            setState(() {
              if (bal is num) {
                _walletBalance = nextBalance;
                _hasLoadedInitialWallet = true;
              }
              if (txns is List) {
                _transactions
                  ..clear()
                  ..addAll(
                    txns
                        .whereType<Map>()
                        .map((e) => Map<String, dynamic>.from(e)),
                  );
              }
              _isBackendOnline = true;
              _connectionBanner =
                  'Connected via Secure Fixed-IP Backend Gateway';
              _isInitializing = false;
              _isRefreshingHistory = false;
              if (creditedDelta != null && creditedDelta > 0) {
                _walletCreditBanner =
                    '₹${creditedDelta.toStringAsFixed(2)} received in your Recharge Expres Wallet! Updated balance: ₹${nextBalance.toStringAsFixed(2)}';
              }
            });

            AuthSessionService.saveCachedWalletBalance(_userId, _walletBalance);
            AuthSessionService.saveCachedTransactions(_userId, _transactions);

            if (creditedDelta != null && creditedDelta > 0) {
              NativeSoundVoiceService.announceWalletMoneyReceived(
                creditedAmount: creditedDelta,
                updatedBalance: nextBalance,
              );
            }
            return;
          }
        }
        // If preview proxy returned non-JSON HTML 404/302, exit retry loop immediately
        if (data == null) {
          break;
        }
      } catch (_) {
        if (attempt < retryDelays.length) {
          await Future.delayed(retryDelays[attempt]);
          continue;
        }
      }
    }

    final netDiag = await NetworkConnectivityService.instance
        .verifyInternetAndGateway(force: false);

    if (mounted) {
      setState(() {
        if (!_hasLoadedInitialWallet) {
          _walletBalance = widget.initialWalletBalance ?? 2500.0;
          _hasLoadedInitialWallet = true;
        }
        _isBackendOnline = netDiag.hasDeviceInternet;
        _connectionBanner = netDiag.hasDeviceInternet
            ? 'Online (${NetworkConnectivityService.instance.transportDisplayLabel}) · Signed in as ${widget.session.fullName}'
            : 'No internet signal · Viewing cached wallet & history';
        _isInitializing = false;
        _isRefreshingHistory = false;
      });
    }
  }

  Future<Map<String, dynamic>?> _checkTransactionStatus(String txnRef) async {
    final activeBaseUrl = await AuthSessionService.getActiveBackendUrl();
    const retryDelays = [Duration(milliseconds: 600), Duration(milliseconds: 1400)];
    final uri = Uri.parse(
      '$activeBaseUrl/api/transactions/${Uri.encodeComponent(txnRef)}/check-status',
    );

    for (int attempt = 0; attempt <= retryDelays.length; attempt++) {
      try {
        final response = await http
            .post(
              uri,
              headers: widget.session.authHeaders(jsonContentType: true),
              body: jsonEncode({}),
            )
            .timeout(const Duration(seconds: 12));

        if (response.statusCode >= 500 && attempt < retryDelays.length) {
          await Future.delayed(retryDelays[attempt]);
          continue;
        }

        final Map<String, dynamic>? data =
            AuthSessionService.tryDecodeJsonMap(response.body);
        if (data == null) return null;
        if (mounted) {
          setState(() {
            if (data['walletBalance'] is num) {
              _walletBalance = (data['walletBalance'] as num).toDouble();
              _hasLoadedInitialWallet = true;
            }
            if (data['transaction'] is Map) {
              _upsertTransaction(
                Map<String, dynamic>.from(data['transaction'] as Map),
              );
            }
          });
        }
        return data;
      } catch (_) {
        if (attempt < retryDelays.length) {
          await Future.delayed(retryDelays[attempt]);
          continue;
        }
      }
    }
    return null;
  }

  void _openFinalConfirmationSheet({
    required String serviceCategory,
    required String operatorId,
    required String operatorName,
    required String targetNumber,
    required String targetLabel,
    required double amount,
    required double minAllowed,
    required double maxAllowed,
  }) {
    final cleanTarget = targetNumber.trim();
    if (cleanTarget.length < 4) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Please enter a valid $targetLabel'),
          backgroundColor: const Color(0xFFDC2626),
        ),
      );
      return;
    }
    if (serviceCategory == 'mobile' &&
        cleanTarget.replaceAll(RegExp(r'\D'), '').length != 10) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Please enter a valid 10-digit mobile number'),
          backgroundColor: Color(0xFFDC2626),
        ),
      );
      return;
    }
    if (amount < minAllowed || amount > maxAllowed) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            'Amount must be between ₹${minAllowed.toInt()} and ₹${maxAllowed.toInt()}',
          ),
          backgroundColor: const Color(0xFFDC2626),
        ),
      );
      return;
    }

    final double remainingBalance = _walletBalance - amount;

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      builder: (sheetCtx) {
        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 20, 20, 24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text(
                      'Confirm Payment',
                      style:
                          TextStyle(fontSize: 18, fontWeight: FontWeight.w900),
                    ),
                    IconButton(
                      onPressed: () => Navigator.of(sheetCtx).pop(),
                      icon: const Icon(Icons.close_rounded),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(
                      colors: [Color(0xFF1E3A8A), Color(0xFF4C1D95)],
                    ),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Column(
                    children: [
                      _summaryRow('Operator / Biller', operatorName),
                      const SizedBox(height: 8),
                      _summaryRow(targetLabel, cleanTarget),
                      const Divider(color: Colors.white24, height: 20),
                      _summaryRow(
                        'Recharge / Bill Amount',
                        '₹${amount.toStringAsFixed(2)}',
                        isBold: true,
                      ),
                      const SizedBox(height: 8),
                      _summaryRow(
                        'Wallet Balance',
                        '₹${_walletBalance.toStringAsFixed(2)}',
                      ),
                      const SizedBox(height: 8),
                      _summaryRow(
                        'Remaining Balance',
                        '₹${remainingBalance.toStringAsFixed(2)}',
                        valueColor: remainingBalance >= 0
                            ? const Color(0xFF6EE7B7)
                            : const Color(0xFFFCA5A5),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
                SizedBox(
                  width: double.infinity,
                  height: 54,
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF1D4ED8),
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(16),
                      ),
                    ),
                    onPressed: remainingBalance < 0 || _isProcessingPayment
                        ? null
                        : () {
                            Navigator.of(sheetCtx).pop();
                            _executeRechargeOrBillPayment(
                              serviceCategory: serviceCategory,
                              operatorId: operatorId,
                              operatorName: operatorName,
                              targetIdentifier: cleanTarget,
                              amount: amount,
                            );
                          },
                    child: Text(
                      remainingBalance < 0
                          ? 'Insufficient Wallet Balance'
                          : 'Pay ₹${amount.toStringAsFixed(2)} Now',
                      style: const TextStyle(
                        fontWeight: FontWeight.w800,
                        fontSize: 16,
                      ),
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

  Widget _summaryRow(
    String label,
    String value, {
    bool isBold = false,
    Color valueColor = Colors.white,
  }) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: const TextStyle(color: Colors.white70, fontSize: 13),
        ),
        const SizedBox(width: 8),
        Flexible(
          child: Text(
            value,
            textAlign: TextAlign.right,
            style: TextStyle(
              color: valueColor,
              fontSize: isBold ? 18 : 13,
              fontWeight: isBold ? FontWeight.w900 : FontWeight.w700,
            ),
          ),
        ),
      ],
    );
  }

  Future<void> _executeRechargeOrBillPayment({
    required String serviceCategory,
    required String operatorId,
    required String operatorName,
    required String targetIdentifier,
    required double amount,
  }) async {
    final String paymentFingerprint =
        '$serviceCategory:$operatorId:${targetIdentifier.trim()}:${amount.toStringAsFixed(2)}';
    if (_isProcessingPayment ||
        _inFlightPaymentFingerprints.contains(paymentFingerprint)) {
      return;
    }

    _inFlightPaymentFingerprints.add(paymentFingerprint);
    setState(() => _isProcessingPayment = true);
    // Stable unique IDs generated ONCE per user intent — retries always send the exact same
    // transactionId + clientRequestId so the backend never creates a duplicate recharge.
    final String generatedTxnId =
        'REX${DateTime.now().millisecondsSinceEpoch.toString().substring(4)}';
    final String clientRequestId = 'APP_$generatedTxnId';

    try {
      final activeBaseUrl = await AuthSessionService.getActiveBackendUrl();
      final String? providerCode = _saralProviderCodes[operatorId];
      final uri = Uri.parse('$activeBaseUrl/api/transactions/execute');
      final requestBody = jsonEncode({
        'userId': _userId,
        'transactionId': generatedTxnId,
        'clientRequestId': clientRequestId,
        'paymentMethod': 'Wallet',
        'serviceCategory': serviceCategory,
        'operatorId': operatorId,
        'operatorName': operatorName,
        if (providerCode != null) 'provider_id': providerCode,
        'targetIdentifier': targetIdentifier,
        'circle': _selectedCircle,
        'amount': amount,
        'confirmedAmount': amount,
        'planDescription': '$operatorName ₹${amount.toStringAsFixed(0)}',
      });

      const retryDelays = [Duration(milliseconds: 800), Duration(milliseconds: 1600)];
      http.Response? response;
      Object? lastErr;

      for (int attempt = 0; attempt <= retryDelays.length; attempt++) {
        try {
          final attemptRes = await http
              .post(
                uri,
                headers: widget.session.authHeaders(jsonContentType: true),
                body: requestBody,
              )
              .timeout(const Duration(seconds: 18));

          // Retry transient 502/503/504 gateway glitches safely with identical clientRequestId
          if ((attemptRes.statusCode == 502 ||
                  attemptRes.statusCode == 503 ||
                  attemptRes.statusCode == 504) &&
              attempt < retryDelays.length) {
            await Future.delayed(retryDelays[attempt]);
            continue;
          }
          response = attemptRes;
          break;
        } catch (err) {
          lastErr = err;
          if (attempt < retryDelays.length) {
            await Future.delayed(retryDelays[attempt]);
            continue;
          }
        }
      }

      if (response == null) {
        throw lastErr ?? Exception('Network interrupted while contacting backend');
      }

      final Map<String, dynamic> data =
          AuthSessionService.tryDecodeJsonMap(response.body) ??
              <String, dynamic>{
                'success': false,
                'message':
                    'Backend preview URL returned HTTP ${response.statusCode}. Publish/Deploy the backend to Cloud Run with your whitelisted Static IPv4 to execute live Saral API recharges. ₹0.00 deducted from wallet.',
                'refunded': false,
              };
      final Map<String, dynamic>? serverTxn = data['transaction'] is Map
          ? Map<String, dynamic>.from(data['transaction'] as Map)
          : null;

      if (mounted) {
        setState(() {
          if (data['walletBalance'] is num) {
            _walletBalance = (data['walletBalance'] as num).toDouble();
            _hasLoadedInitialWallet = true;
            AuthSessionService.saveCachedWalletBalance(_userId, _walletBalance);
          }
          if (serverTxn != null) {
            _upsertTransaction(serverTxn);
          }
        });

        final String canonical = serverTxn != null
            ? _canonicalStatus(serverTxn)
            : (response.statusCode == 200 && data['success'] == true
                ? 'SUCCESS'
                : 'FAILED');

        if (canonical == 'SUCCESS') {
          NativeSoundVoiceService.playRechargeSuccess(
            amount: amount,
            operatorName: operatorName,
          );
          _showRechargeStatusDialog(
            status: 'SUCCESS',
            txn: serverTxn ??
                {
                  'transactionId': generatedTxnId,
                  'operatorName': operatorName,
                  'mobileNumber': targetIdentifier,
                  'amount': amount,
                  'createdAt': DateTime.now().toIso8601String(),
                },
            message: data['message']?.toString() ??
                'Recharge completed successfully.',
          );
        } else if (canonical == 'PENDING') {
          NativeSoundVoiceService.playRechargePending();
          _showRechargeStatusDialog(
            status: 'PENDING',
            txn: serverTxn ??
                {
                  'transactionId': generatedTxnId,
                  'operatorName': operatorName,
                  'mobileNumber': targetIdentifier,
                  'amount': amount,
                  'createdAt': DateTime.now().toIso8601String(),
                },
            message: data['message']?.toString() ??
                'Recharge is pending operator confirmation. Checking status automatically.',
          );
        } else {
          NativeSoundVoiceService.playRechargeFailed();
          _showRechargeStatusDialog(
            status: 'FAILED',
            txn: serverTxn ??
                {
                  'transactionId': generatedTxnId,
                  'operatorName': operatorName,
                  'mobileNumber': targetIdentifier,
                  'amount': amount,
                  'failureReason': data['message']?.toString() ??
                      'Recharge failed at Saral API.',
                  'refundStatus':
                      data['refunded'] == true ? 'refunded' : 'none',
                  'refundTransactionId':
                      data['refundTransactionId']?.toString() ?? '',
                  'createdAt': DateTime.now().toIso8601String(),
                },
            message: data['message']?.toString() ??
                'Recharge could not be completed.',
          );
        }
      }
    } catch (err) {
      final diag = NetworkConnectivityService.instance.classifyException(err);
      // Safe post-error check: ask backend status for generatedTxnId in case request landed before drop
      final recovered = await _checkTransactionStatus(generatedTxnId);
      if (mounted && recovered != null && recovered['transaction'] is Map) {
        final Map<String, dynamic> recoveredTxn =
            Map<String, dynamic>.from(recovered['transaction'] as Map);
        final String recoveredStatus = _canonicalStatus(recoveredTxn);
        _showRechargeStatusDialog(
          status: recoveredStatus,
          txn: recoveredTxn,
          message: recovered['message']?.toString() ??
              'Recovered live transaction status after network interruption.',
        );
      } else if (mounted) {
        await NetworkConnectivityService.instance
            .verifyInternetAndGateway(force: true);
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              '${diag.userMessage} (Ref: $generatedTxnId · No duplicate charge).',
            ),
            backgroundColor: const Color(0xFFD97706),
            duration: const Duration(seconds: 5),
          ),
        );
        _initializeGatewaySafely(silent: true);
      }
    } finally {
      _inFlightPaymentFingerprints.remove(paymentFingerprint);
      if (mounted) {
        setState(() => _isProcessingPayment = false);
      }
    }
  }

  /// Displays animated Green SUCCESS, Red FAILED (with single auto-refund info),
  /// or Orange PENDING (with 5-second auto status-check polling).
  void _showRechargeStatusDialog({
    required String status,
    required Map<String, dynamic> txn,
    required String message,
  }) {
    String currentStatus = status;
    Map<String, dynamic> currentTxn = Map<String, dynamic>.from(txn);
    String currentMessage = message;
    Timer? pollTimer;
    bool isChecking = false;

    showDialog<void>(
      context: context,
      barrierDismissible: false,
      builder: (dialogCtx) {
        return StatefulBuilder(
          builder: (ctx, setDialogState) {
            if (currentStatus == 'PENDING' && pollTimer == null) {
              pollTimer = Timer.periodic(const Duration(seconds: 5), (t) async {
                final String txnRef =
                    (currentTxn['transactionId'] ?? currentTxn['txnRef'] ?? '')
                        .toString();
                if (txnRef.isEmpty || isChecking) return;
                isChecking = true;
                final updated = await _checkTransactionStatus(txnRef);
                isChecking = false;
                if (updated != null && updated['transaction'] is Map) {
                  final nextTxn =
                      Map<String, dynamic>.from(updated['transaction'] as Map);
                  final nextStatus = _canonicalStatus(nextTxn);
                  if (nextStatus != 'PENDING') {
                    t.cancel();
                    if (nextStatus == 'SUCCESS') {
                      NativeSoundVoiceService.playRechargeSuccess(
                        amount: _asDouble(nextTxn['amount']),
                        operatorName:
                            (nextTxn['operatorName'] ?? 'Operator').toString(),
                      );
                    } else {
                      NativeSoundVoiceService.playRechargeFailed();
                    }
                  }
                  if (ctx.mounted) {
                    setDialogState(() {
                      currentTxn = nextTxn;
                      currentStatus = nextStatus;
                      currentMessage =
                          updated['message']?.toString() ?? currentMessage;
                    });
                  }
                }
              });
            }

            final bool isSuccess = currentStatus == 'SUCCESS';
            final bool isFailed = currentStatus == 'FAILED';
            final Color primaryColor = isSuccess
                ? const Color(0xFF16A34A)
                : isFailed
                    ? const Color(0xFFDC2626)
                    : const Color(0xFFD97706);
            final IconData statusIcon = isSuccess
                ? Icons.check_circle_rounded
                : isFailed
                    ? Icons.cancel_rounded
                    : Icons.hourglass_top_rounded;
            final String heading = isSuccess
                ? 'Recharge Successful!'
                : isFailed
                    ? 'Recharge Failed'
                    : 'Recharge Pending';

            final String txnId =
                (currentTxn['transactionId'] ?? currentTxn['txnRef'] ?? 'N/A')
                    .toString();
            final String mobile = (currentTxn['mobileNumber'] ??
                    currentTxn['targetIdentifier'] ??
                    '')
                .toString();
            final String opName =
                (currentTxn['operatorName'] ?? 'Operator').toString();
            final double amt = _asDouble(currentTxn['amount']);
            final double commission = _asDouble(currentTxn['commission']);
            final String refundStatus =
                (currentTxn['refundStatus'] ?? 'none').toString();
            final String refundTxnId =
                (currentTxn['refundTransactionId'] ?? '').toString();
            final String failureReason =
                (currentTxn['failureReason'] ?? currentMessage).toString();

            return Dialog(
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(24),
              ),
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(20),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    TweenAnimationBuilder<double>(
                      key: ValueKey('icon_$currentStatus'),
                      tween: Tween<double>(begin: 0.6, end: 1.0),
                      duration: const Duration(milliseconds: 420),
                      curve: Curves.elasticOut,
                      builder: (context, scale, child) {
                        return Transform.scale(scale: scale, child: child);
                      },
                      child: Container(
                        width: 72,
                        height: 72,
                        decoration: BoxDecoration(
                          color: primaryColor.withOpacity(0.14),
                          shape: BoxShape.circle,
                        ),
                        child: Icon(statusIcon, color: primaryColor, size: 46),
                      ),
                    ),
                    const SizedBox(height: 12),
                    Text(
                      heading,
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w900,
                        color: primaryColor,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      isFailed ? failureReason : currentMessage,
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        fontSize: 13,
                        color: Color(0xFF475569),
                      ),
                    ),
                    const SizedBox(height: 14),
                    Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: const Color(0xFFF8FAFC),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: const Color(0xFFE2E8F0)),
                      ),
                      child: Column(
                        children: [
                          _detailRow('Transaction ID', txnId),
                          _detailRow('Operator', opName),
                          _detailRow('Mobile / ID', mobile),
                          _detailRow('Amount', '₹${amt.toStringAsFixed(2)}'),
                          if (isSuccess && commission > 0)
                            _detailRow(
                              'Commission',
                              '+₹${commission.toStringAsFixed(2)}',
                            ),
                          _detailRow(
                            'Date & Time',
                            _formatDateTime(
                              currentTxn['createdAt']?.toString(),
                            ),
                          ),
                          _detailRow(
                            'Wallet Balance',
                            '₹${_walletBalance.toStringAsFixed(2)}',
                          ),
                          if (isFailed)
                            _detailRow(
                              'Refund Status',
                              refundStatus == 'refunded'
                                  ? 'Refunded (${refundTxnId.isNotEmpty ? refundTxnId : "Auto"})'
                                  : 'Not Deducted / No Refund Needed',
                            ),
                        ],
                      ),
                    ),
                    if (currentStatus == 'PENDING') ...[
                      const SizedBox(height: 12),
                      const Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          SizedBox(
                            width: 14,
                            height: 14,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: Color(0xFFD97706),
                            ),
                          ),
                          SizedBox(width: 8),
                          Flexible(
                            child: Text(
                              'Auto-checking status every 5s (No refund while pending)',
                              style: TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w600,
                                color: Color(0xFFB45309),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                    const SizedBox(height: 16),
                    SizedBox(
                      width: double.infinity,
                      height: 50,
                      child: ElevatedButton(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: primaryColor,
                          foregroundColor: Colors.white,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                        onPressed: () {
                          pollTimer?.cancel();
                          Navigator.of(dialogCtx).pop();
                        },
                        child: Text(
                          currentStatus == 'PENDING'
                              ? 'Continue in Background'
                              : 'Done',
                          style: const TextStyle(
                            fontWeight: FontWeight.w800,
                            fontSize: 15,
                          ),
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
    ).then((_) {
      pollTimer?.cancel();
    });
  }

  Widget _detailRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: const TextStyle(fontSize: 12, color: Color(0xFF64748B)),
          ),
          const SizedBox(width: 10),
          Flexible(
            child: Text(
              value,
              textAlign: TextAlign.right,
              style: const TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w700,
                color: Color(0xFF0F172A),
              ),
            ),
          ),
        ],
      ),
    );
  }

  void _openTransactionDetailsSheet(Map<String, dynamic> item) {
    final String status = _canonicalStatus(item);
    final Color badgeColor = status == 'SUCCESS'
        ? const Color(0xFF16A34A)
        : status == 'FAILED'
            ? const Color(0xFFDC2626)
            : const Color(0xFFD97706);
    final String txnId =
        (item['transactionId'] ?? item['txnRef'] ?? 'N/A').toString();

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (sheetCtx) {
        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 18, 20, 24),
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'Transaction Details',
                        style: TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w900,
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: badgeColor.withOpacity(0.14),
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Text(
                          status,
                          style: TextStyle(
                            color: badgeColor,
                            fontSize: 12,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  _detailRow('Transaction ID', txnId),
                  _detailRow(
                    'Mobile / Account',
                    (item['mobileNumber'] ?? item['targetIdentifier'] ?? '')
                        .toString(),
                  ),
                  _detailRow(
                    'Operator',
                    (item['operatorName'] ?? 'Operator').toString(),
                  ),
                  _detailRow(
                    'Amount',
                    '₹${_asDouble(item['amount']).toStringAsFixed(2)}',
                  ),
                  _detailRow(
                    'Payment Method',
                    (item['paymentMethod'] ?? 'Wallet').toString(),
                  ),
                  _detailRow(
                    'Commission',
                    '₹${_asDouble(item['commission']).toStringAsFixed(2)}',
                  ),
                  _detailRow(
                    'Refund Status',
                    (item['refundStatus'] ?? 'none').toString().toUpperCase(),
                  ),
                  if ((item['refundTransactionId'] ?? '').toString().isNotEmpty)
                    _detailRow(
                      'Refund Txn ID',
                      item['refundTransactionId'].toString(),
                    ),
                  if ((item['apiTransactionId'] ?? '').toString().isNotEmpty)
                    _detailRow(
                      'Saral Order ID',
                      item['apiTransactionId'].toString(),
                    ),
                  if ((item['operatorRefId'] ?? '').toString().isNotEmpty)
                    _detailRow('Operator Ref', item['operatorRefId'].toString()),
                  _detailRow(
                    'Date & Time',
                    _formatDateTime(item['createdAt']?.toString()),
                  ),
                  if ((item['failureReason'] ?? '').toString().isNotEmpty) ...[
                    const SizedBox(height: 8),
                    Text(
                      'Status Note: ${item['failureReason']}',
                      style: TextStyle(
                        fontSize: 13,
                        color: status == 'FAILED'
                            ? const Color(0xFFDC2626)
                            : const Color(0xFF475569),
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                  if (status == 'PENDING') ...[
                    const SizedBox(height: 16),
                    SizedBox(
                      width: double.infinity,
                      height: 50,
                      child: ElevatedButton.icon(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFFD97706),
                          foregroundColor: Colors.white,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                        onPressed: () async {
                          Navigator.of(sheetCtx).pop();
                          final res = await _checkTransactionStatus(txnId);
                          if (mounted &&
                              res != null &&
                              res['transaction'] is Map) {
                            final nextTxn = Map<String, dynamic>.from(
                              res['transaction'] as Map,
                            );
                            _showRechargeStatusDialog(
                              status: _canonicalStatus(nextTxn),
                              txn: nextTxn,
                              message: res['message']?.toString() ??
                                  'Status updated from Saral API.',
                            );
                          }
                        },
                        icon: const Icon(Icons.sync_rounded),
                        label: const Text(
                          'Check Live Status Now',
                          style: TextStyle(fontWeight: FontWeight.w800),
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [Color(0xFF1D4ED8), Color(0xFF7C3AED)],
                ),
                borderRadius: BorderRadius.circular(10),
              ),
              child: const Icon(
                Icons.bolt_rounded,
                color: Colors.white,
                size: 22,
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Recharge Expres',
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(fontWeight: FontWeight.w800, fontSize: 17),
                  ),
                  Text(
                    widget.session.fullName,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 11,
                      color: Color(0xFF64748B),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
        actions: [
          AnimatedBuilder(
            animation: NetworkConnectivityService.instance,
            builder: (context, _) {
              final online = NetworkConnectivityService.instance.hasInternet;
              return IconButton(
                tooltip: online
                    ? 'Connected (${NetworkConnectivityService.instance.transportDisplayLabel})'
                    : 'No Internet Connection · Tap to Retry',
                onPressed: () {
                  if (!online) {
                    NoInternetConnectionSheet.show(
                      context,
                      onRetrySuccess: _initializeGatewaySafely,
                    );
                  } else {
                    NetworkConnectivityService.instance
                        .verifyInternetAndGateway(force: true);
                    _initializeGatewaySafely();
                  }
                },
                icon: Icon(
                  online ? Icons.wifi_rounded : Icons.wifi_off_rounded,
                  color: online
                      ? const Color(0xFF059669)
                      : const Color(0xFFDC2626),
                ),
              );
            },
          ),
          IconButton(
            tooltip: 'Refresh Wallet & History',
            onPressed: _initializeGatewaySafely,
            icon: const Icon(Icons.refresh_rounded),
          ),
          IconButton(
            tooltip: widget.isDarkMode ? 'Light Mode' : 'Dark Mode',
            onPressed: widget.onToggleTheme,
            icon: Icon(
              widget.isDarkMode
                  ? Icons.light_mode_rounded
                  : Icons.dark_mode_rounded,
            ),
          ),
        ],
      ),
      body: SafeArea(
        child: Column(
          children: [
            NoInternetConnectionBanner(
              onRetrySuccess: _initializeGatewaySafely,
            ),
            Expanded(
              child: _isInitializing
                  ? const Center(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          CircularProgressIndicator(),
                          SizedBox(height: 12),
                          Text(
                            'Loading your Recharge Expres wallet...',
                            style: TextStyle(fontWeight: FontWeight.w600),
                          ),
                        ],
                      ),
                    )
                  : LayoutBuilder(
                      builder: (context, constraints) {
                        final double width = constraints.maxWidth;
                        final double horizontalPad = width < 360 ? 12 : 16;
                        return Center(
                          child: ConstrainedBox(
                            constraints: const BoxConstraints(maxWidth: 740),
                            child: AnimatedSwitcher(
                              duration: const Duration(milliseconds: 220),
                              child: KeyedSubtree(
                                key: ValueKey('tab_$_currentTab'),
                                child:
                                    _buildCurrentTabBody(width, horizontalPad),
                              ),
                            ),
                          ),
                        );
                      },
                    ),
            ),
          ],
        ),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _currentTab,
        onDestinationSelected: (idx) {
          setState(() => _currentTab = idx);
          if (idx == 3 || idx == 0) {
            _initializeGatewaySafely(silent: true);
          }
        },
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home_rounded),
            label: 'Home',
          ),
          NavigationDestination(
            icon: Icon(Icons.smartphone_outlined),
            selectedIcon: Icon(Icons.smartphone_rounded),
            label: 'Recharge',
          ),
          NavigationDestination(
            icon: Icon(Icons.tv_outlined),
            selectedIcon: Icon(Icons.tv_rounded),
            label: 'DTH & Bills',
          ),
          NavigationDestination(
            icon: Icon(Icons.receipt_long_outlined),
            selectedIcon: Icon(Icons.receipt_long_rounded),
            label: 'History',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline_rounded),
            selectedIcon: Icon(Icons.person_rounded),
            label: 'Profile',
          ),
        ],
      ),
    );
  }

  Widget _buildCurrentTabBody(double screenWidth, double horizontalPad) {
    switch (_currentTab) {
      case 0:
        return _buildHomeDashboard(screenWidth, horizontalPad);
      case 1:
        return _buildMobileRechargeTab(horizontalPad);
      case 2:
        return _buildDthAndBillsTab(horizontalPad);
      case 3:
        return _buildHistoryTab(horizontalPad);
      case 4:
      default:
        return _buildProfileTab(horizontalPad);
    }
  }

  Widget _buildHomeDashboard(double screenWidth, double horizontalPad) {
    final filteredServices = _services
        .where(
          (s) => s['name']
              .toString()
              .toLowerCase()
              .contains(_searchQuery.toLowerCase()),
        )
        .toList();

    final int gridCols = screenWidth < 350
        ? 3
        : screenWidth >= 600
            ? 4
            : 4;

    return RefreshIndicator(
      onRefresh: _initializeGatewaySafely,
      child: ListView(
        padding: EdgeInsets.all(horizontalPad),
        children: [
          _buildStatusBanner(),
          if (_walletCreditBanner != null) ...[
            const SizedBox(height: 10),
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: const Color(0xFFDCFCE7),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: const Color(0xFF86EFAC)),
              ),
              child: Row(
                children: [
                  const Icon(
                    Icons.volume_up_rounded,
                    color: Color(0xFF15803D),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      _walletCreditBanner!,
                      style: const TextStyle(
                        color: Color(0xFF14532D),
                        fontSize: 13,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                  IconButton(
                    onPressed: () =>
                        setState(() => _walletCreditBanner = null),
                    icon: const Icon(
                      Icons.close_rounded,
                      size: 18,
                      color: Color(0xFF15803D),
                    ),
                  ),
                ],
              ),
            ),
          ],
          const SizedBox(height: 12),
          _buildWalletCard(),
          const SizedBox(height: 16),
          _buildSearchField(),
          const SizedBox(height: 18),
          const Text(
            'Quick Recharge & Bill Payments',
            style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 12),
          _buildServiceGrid(filteredServices, gridCols),
        ],
      ),
    );
  }

  Widget _buildStatusBanner() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
      decoration: BoxDecoration(
        color: _isBackendOnline
            ? const Color(0xFFECFDF5)
            : const Color(0xFFFFFBEB),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
          color: _isBackendOnline
              ? const Color(0xFFA7F3D0)
              : const Color(0xFFFDE68A),
        ),
      ),
      child: Row(
        children: [
          Icon(
            _isBackendOnline
                ? Icons.verified_rounded
                : Icons.wifi_tethering_error_rounded,
            size: 19,
            color: _isBackendOnline
                ? const Color(0xFF059669)
                : const Color(0xFFD97706),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              _connectionBanner,
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w700,
                color: _isBackendOnline
                    ? const Color(0xFF065F46)
                    : const Color(0xFF92400E),
              ),
            ),
          ),
          if (!_isBackendOnline)
            TextButton(
              onPressed: _initializeGatewaySafely,
              child: const Text(
                'Retry',
                style: TextStyle(fontWeight: FontWeight.w800),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildMobileRechargeTab(double horizontalPad) {
    final double parsedAmt =
        double.tryParse(_mobileAmountController.text.trim()) ?? 0;

    return ListView(
      padding: EdgeInsets.all(horizontalPad),
      children: [
        _buildWalletCard(),
        const SizedBox(height: 16),
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            color: Theme.of(context).cardColor,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: const Color(0xFFDBEAFE)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Mobile Prepaid Recharge',
                style: TextStyle(fontSize: 17, fontWeight: FontWeight.w900),
              ),
              const SizedBox(height: 14),
              TextField(
                controller: _mobileController,
                keyboardType: TextInputType.phone,
                maxLength: 10,
                inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                decoration: const InputDecoration(
                  labelText: '10-Digit Mobile Number',
                  prefixIcon: Icon(Icons.phone_android_rounded),
                  counterText: '',
                ),
              ),
              const SizedBox(height: 14),
              DropdownButtonFormField<String>(
                value: _selectedOperator,
                isExpanded: true,
                decoration: const InputDecoration(
                  labelText: 'Select Telecom Operator',
                ),
                items: const [
                  DropdownMenuItem(
                    value: 'jio',
                    child: Text('Reliance Jio (Code: 8)'),
                  ),
                  DropdownMenuItem(
                    value: 'airtel',
                    child: Text('Airtel (Code: 35)'),
                  ),
                  DropdownMenuItem(
                    value: 'vi',
                    child: Text('VI (Code: 10)'),
                  ),
                  DropdownMenuItem(
                    value: 'bsnl',
                    child: Text('Bsnl - Top Up (Code: 7)'),
                  ),
                  DropdownMenuItem(
                    value: 'bsnl_special',
                    child: Text('Bsnl - Special Recharge (Code: 6)'),
                  ),
                ],
                onChanged: (val) {
                  if (val != null) setState(() => _selectedOperator = val);
                },
              ),
              const SizedBox(height: 14),
              TextField(
                controller: _mobileAmountController,
                keyboardType: TextInputType.number,
                inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                onChanged: (_) => setState(() {}),
                decoration: const InputDecoration(
                  labelText: 'Recharge Amount (₹10 – ₹10,000)',
                  prefixText: '₹ ',
                  prefixIcon: Icon(Icons.currency_rupee_rounded),
                ),
              ),
              const SizedBox(height: 12),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: _quickMobileAmounts.map((amt) {
                  final bool isSelected = parsedAmt.toInt() == amt;
                  return ChoiceChip(
                    label: Text(
                      '₹$amt',
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    selected: isSelected,
                    onSelected: (_) {
                      setState(() {
                        _mobileAmountController.text = amt.toString();
                      });
                    },
                  );
                }).toList(),
              ),
              const SizedBox(height: 18),
              SizedBox(
                width: double.infinity,
                height: 54,
                child: ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF1D4ED8),
                    foregroundColor: Colors.white,
                  ),
                  onPressed: _isProcessingPayment
                      ? null
                      : () {
                          _openFinalConfirmationSheet(
                            serviceCategory: 'mobile',
                            operatorId: _selectedOperator,
                            operatorName: _selectedOperator.toUpperCase(),
                            targetNumber: _mobileController.text,
                            targetLabel: 'Mobile Number',
                            amount: parsedAmt,
                            minAllowed: 10,
                            maxAllowed: 10000,
                          );
                        },
                  icon: const Icon(Icons.bolt_rounded),
                  label: Text(
                    _isProcessingPayment
                        ? 'Processing Recharge...'
                        : 'Proceed to Recharge ₹${parsedAmt > 0 ? parsedAmt.toStringAsFixed(0) : "0"}',
                    style: const TextStyle(
                      fontWeight: FontWeight.w800,
                      fontSize: 16,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildDthAndBillsTab(double horizontalPad) {
    final double dthAmt =
        double.tryParse(_dthAmountController.text.trim()) ?? 0;
    final double billAmt =
        double.tryParse(_billAmountController.text.trim()) ?? 0;

    return ListView(
      padding: EdgeInsets.all(horizontalPad),
      children: [
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            color: Theme.of(context).cardColor,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: const Color(0xFFDBEAFE)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'DTH Television Recharge',
                style: TextStyle(fontSize: 17, fontWeight: FontWeight.w900),
              ),
              const SizedBox(height: 14),
              DropdownButtonFormField<String>(
                value: _selectedDthOperator,
                isExpanded: true,
                decoration: const InputDecoration(
                  labelText: 'Select DTH Operator',
                ),
                items: const [
                  DropdownMenuItem(
                    value: 'airtel_dth',
                    child: Text('Airtel Digital Tv (Code: 11)'),
                  ),
                  DropdownMenuItem(
                    value: 'dish_tv',
                    child: Text('Dish Tv (Code: 12)'),
                  ),
                  DropdownMenuItem(
                    value: 'sun_direct',
                    child: Text('Sun Direct (Code: 13)'),
                  ),
                  DropdownMenuItem(
                    value: 'tata_play',
                    child: Text('Tata Sky (Code: 14)'),
                  ),
                  DropdownMenuItem(
                    value: 'd2h',
                    child: Text('Videocon D2h (Code: 15)'),
                  ),
                ],
                onChanged: (val) {
                  if (val != null) setState(() => _selectedDthOperator = val);
                },
              ),
              const SizedBox(height: 14),
              TextField(
                controller: _dthSubscriberController,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(
                  labelText: 'Subscriber ID / Customer ID',
                  prefixIcon: Icon(Icons.tv_rounded),
                ),
              ),
              const SizedBox(height: 14),
              TextField(
                controller: _dthAmountController,
                keyboardType: TextInputType.number,
                inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                onChanged: (_) => setState(() {}),
                decoration: const InputDecoration(
                  labelText: 'DTH Recharge Amount (₹50 – ₹25,000)',
                  prefixText: '₹ ',
                ),
              ),
              const SizedBox(height: 12),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: _quickDthAmounts.map((amt) {
                  return ChoiceChip(
                    label: Text(
                      '₹$amt',
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    selected: dthAmt.toInt() == amt,
                    onSelected: (_) {
                      setState(() {
                        _dthAmountController.text = amt.toString();
                      });
                    },
                  );
                }).toList(),
              ),
              const SizedBox(height: 16),
              SizedBox(
                width: double.infinity,
                height: 54,
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF7C3AED),
                    foregroundColor: Colors.white,
                  ),
                  onPressed: _isProcessingPayment
                      ? null
                      : () {
                          _openFinalConfirmationSheet(
                            serviceCategory: 'dth',
                            operatorId: _selectedDthOperator,
                            operatorName: _selectedDthOperator.toUpperCase(),
                            targetNumber: _dthSubscriberController.text,
                            targetLabel: 'Customer ID',
                            amount: dthAmt,
                            minAllowed: 50,
                            maxAllowed: 25000,
                          );
                        },
                  child: Text(
                    'Recharge DTH ₹${dthAmt.toStringAsFixed(0)}',
                    style: const TextStyle(
                      fontWeight: FontWeight.w800,
                      fontSize: 16,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            color: Theme.of(context).cardColor,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: const Color(0xFFDBEAFE)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'BBPS Utility Bill Payment',
                style: TextStyle(fontSize: 17, fontWeight: FontWeight.w900),
              ),
              const SizedBox(height: 14),
              TextField(
                controller: _consumerIdController,
                decoration: InputDecoration(
                  labelText: 'Consumer / Account Number ($_selectedBiller)',
                ),
              ),
              const SizedBox(height: 14),
              TextField(
                controller: _billAmountController,
                keyboardType: TextInputType.number,
                onChanged: (_) => setState(() {}),
                decoration: const InputDecoration(
                  labelText: 'Payable Bill Amount (₹10 – ₹2,00,000)',
                  prefixText: '₹ ',
                ),
              ),
              const SizedBox(height: 16),
              SizedBox(
                width: double.infinity,
                height: 54,
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF0F52BA),
                    foregroundColor: Colors.white,
                  ),
                  onPressed: _isProcessingPayment
                      ? null
                      : () {
                          _openFinalConfirmationSheet(
                            serviceCategory: 'electricity',
                            operatorId: 'wbsetcl-wb',
                            operatorName: _selectedBiller,
                            targetNumber: _consumerIdController.text,
                            targetLabel: 'Consumer ID',
                            amount: billAmt,
                            minAllowed: 10,
                            maxAllowed: 200000,
                          );
                        },
                  child: Text(
                    'Confirm & Pay Bill ₹${billAmt.toStringAsFixed(0)}',
                    style: const TextStyle(
                      fontWeight: FontWeight.w800,
                      fontSize: 16,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildHistoryTab(double horizontalPad) {
    final now = DateTime.now();
    final filtered = _transactions.where((item) {
      final status = _canonicalStatus(item);
      if (_historyStatusFilter != 'ALL' && status != _historyStatusFilter) {
        return false;
      }
      if (_historySearch.trim().isNotEmpty) {
        final q = _historySearch.trim().toLowerCase();
        final id = (item['transactionId'] ?? item['txnRef'] ?? '')
            .toString()
            .toLowerCase();
        final numStr = (item['mobileNumber'] ?? item['targetIdentifier'] ?? '')
            .toString()
            .toLowerCase();
        final op = (item['operatorName'] ?? '').toString().toLowerCase();
        if (!id.contains(q) && !numStr.contains(q) && !op.contains(q)) {
          return false;
        }
      }
      if (_historyDateFilter != 'ALL') {
        final dt = DateTime.tryParse(item['createdAt']?.toString() ?? '');
        if (dt != null) {
          final local = dt.toLocal();
          if (_historyDateFilter == 'TODAY') {
            if (local.year != now.year ||
                local.month != now.month ||
                local.day != now.day) {
              return false;
            }
          } else if (_historyDateFilter == 'LAST_7_DAYS') {
            if (now.difference(local).inDays > 7) return false;
          }
        }
      }
      return true;
    }).toList();

    return RefreshIndicator(
      onRefresh: _initializeGatewaySafely,
      child: ListView(
        padding: EdgeInsets.all(horizontalPad),
        children: [
          TextField(
            onChanged: (v) => setState(() => _historySearch = v),
            decoration: const InputDecoration(
              hintText: 'Search by Mobile Number or Transaction ID...',
              prefixIcon: Icon(Icons.search_rounded),
            ),
          ),
          const SizedBox(height: 10),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: ['ALL', 'SUCCESS', 'PENDING', 'FAILED'].map((st) {
                return Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: ChoiceChip(
                    label: Text(st),
                    selected: _historyStatusFilter == st,
                    onSelected: (_) =>
                        setState(() => _historyStatusFilter = st),
                  ),
                );
              }).toList(),
            ),
          ),
          const SizedBox(height: 8),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: _dateFilterOptions.map((opt) {
                final String optId = opt['id'] ?? 'ALL';
                final String optLabel = opt['label'] ?? 'All Dates';
                return Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: ChoiceChip(
                    label: Text(optLabel),
                    selected: _historyDateFilter == optId,
                    onSelected: (_) =>
                        setState(() => _historyDateFilter = optId),
                  ),
                );
              }).toList(),
            ),
          ),
          const SizedBox(height: 14),
          if (_isRefreshingHistory && filtered.isEmpty)
            const Padding(
              padding: EdgeInsets.all(32),
              child: Center(child: CircularProgressIndicator()),
            )
          else if (filtered.isEmpty)
            Container(
              padding: const EdgeInsets.all(28),
              decoration: BoxDecoration(
                color: Theme.of(context).cardColor,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: const Column(
                children: [
                  Icon(
                    Icons.receipt_long_rounded,
                    size: 42,
                    color: Color(0xFF94A3B8),
                  ),
                  SizedBox(height: 10),
                  Text(
                    'No recharge transactions found',
                    style: TextStyle(fontWeight: FontWeight.w800, fontSize: 16),
                  ),
                  SizedBox(height: 4),
                  Text(
                    'Pull down to refresh or complete a live recharge to see real records here.',
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 13, color: Color(0xFF64748B)),
                  ),
                ],
              ),
            )
          else
            ...filtered.map((item) {
              final String status = _canonicalStatus(item);
              final Color statusColor = status == 'SUCCESS'
                  ? const Color(0xFF16A34A)
                  : status == 'FAILED'
                      ? const Color(0xFFDC2626)
                      : const Color(0xFFD97706);
              final double amount = _asDouble(item['amount']);
              final double commission = _asDouble(item['commission']);
              final String refundStatus =
                  (item['refundStatus'] ?? 'none').toString();

              return Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: InkWell(
                  borderRadius: BorderRadius.circular(18),
                  onTap: () => _openTransactionDetailsSheet(item),
                  child: Container(
                    padding: const EdgeInsets.all(15),
                    decoration: BoxDecoration(
                      color: Theme.of(context).cardColor,
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    (item['operatorName'] ?? 'Operator')
                                        .toString(),
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w800,
                                      fontSize: 15,
                                    ),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    '${item['mobileNumber'] ?? item['targetIdentifier'] ?? ''} · ${item['transactionId'] ?? item['txnRef'] ?? ''}',
                                    style: const TextStyle(
                                      fontSize: 12,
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
                                  '₹${amount.toStringAsFixed(2)}',
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w900,
                                    fontSize: 16,
                                  ),
                                ),
                                Text(
                                  status,
                                  style: TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w900,
                                    color: statusColor,
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Flexible(
                              child: Text(
                                '${_formatDateTime(item['createdAt']?.toString())} · ${item['paymentMethod'] ?? 'Wallet'}',
                                style: const TextStyle(
                                  fontSize: 11,
                                  color: Color(0xFF64748B),
                                ),
                              ),
                            ),
                            if (status == 'SUCCESS' && commission > 0)
                              Text(
                                'Comm: +₹${commission.toStringAsFixed(2)}',
                                style: const TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w700,
                                  color: Color(0xFF059669),
                                ),
                              )
                            else if (refundStatus == 'refunded')
                              const Text(
                                'REFUNDED TO WALLET',
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w800,
                                  color: Color(0xFF2563EB),
                                ),
                              ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
              );
            }),
        ],
      ),
    );
  }

  Widget _buildProfileTab(double horizontalPad) {
    return ListView(
      padding: EdgeInsets.all(horizontalPad),
      children: [
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: Theme.of(context).cardColor,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: const Color(0xFFDBEAFE)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                widget.session.fullName,
                style: const TextStyle(
                  fontSize: 19,
                  fontWeight: FontWeight.w900,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                'Mobile: ${widget.session.mobile.isNotEmpty ? widget.session.mobile : "Verified"} · Role: ${widget.session.role.toUpperCase()}',
                style: const TextStyle(fontSize: 13, color: Color(0xFF64748B)),
              ),
              const Divider(height: 24),
              Text(
                'Account ID: ${widget.session.userId}',
                style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 6),
              const Text(
                'Package Name: com.recharge.expresdev (v2.8.0)',
                style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 6),
              const Text(
                'Gateway: Live Saral Recharge API Partner V1 (Server-Secured)',
                style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: Theme.of(context).cardColor,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: const Color(0xFFE2E8F0)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Sound, Voice & Display Settings',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 8),
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('Recharge Sound Alerts'),
                subtitle: const Text(
                  'Play distinct tones for Success, Pending, and Failed',
                ),
                value: _soundEnabled,
                onChanged: (val) {
                  setState(() => _soundEnabled = val);
                  NativeSoundVoiceService.setSoundEnabled(val);
                },
              ),
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('Wallet Money Received Voice Alert'),
                subtitle: const Text(
                  'Announce aloud when money is credited to your wallet',
                ),
                value: _voiceEnabled,
                onChanged: (val) {
                  setState(() => _voiceEnabled = val);
                  NativeSoundVoiceService.setVoiceEnabled(val);
                },
              ),
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('Dark Mode'),
                subtitle: const Text('Switch between Light and Dark theme'),
                value: widget.isDarkMode,
                onChanged: (_) => widget.onToggleTheme(),
              ),
              const SizedBox(height: 8),
              SizedBox(
                width: double.infinity,
                child: OutlinedButton.icon(
                  onPressed: () {
                    NativeSoundVoiceService.announceWalletMoneyReceived(
                      creditedAmount: 500,
                      updatedBalance: _walletBalance,
                    );
                  },
                  icon: const Icon(Icons.volume_up_rounded),
                  label: const Text(
                    'Test Wallet Voice Notification',
                    style: TextStyle(fontWeight: FontWeight.w700),
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        SizedBox(
          width: double.infinity,
          height: 52,
          child: ElevatedButton.icon(
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFFDC2626),
              foregroundColor: Colors.white,
            ),
            onPressed: () async {
              await widget.onSignOut();
            },
            icon: const Icon(Icons.logout_rounded),
            label: const Text(
              'Sign Out',
              style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildWalletCard() {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF0A2E6E), Color(0xFF1D4ED8), Color(0xFF6D28D9)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(24),
      ),
      child: Wrap(
        spacing: 12,
        runSpacing: 12,
        alignment: WrapAlignment.spaceBetween,
        crossAxisAlignment: WrapCrossAlignment.center,
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Available Wallet Balance',
                style: TextStyle(color: Colors.white70, fontSize: 13),
              ),
              const SizedBox(height: 6),
              Text(
                '₹${_walletBalance.toStringAsFixed(2)}',
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 28,
                  fontWeight: FontWeight.w900,
                ),
              ),
            ],
          ),
          ElevatedButton.icon(
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.white,
              foregroundColor: const Color(0xFF0A2E6E),
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(14),
              ),
            ),
            onPressed: _initializeGatewaySafely,
            icon: const Icon(Icons.sync_rounded, size: 18),
            label: const Text(
              'Sync Wallet',
              style: TextStyle(fontWeight: FontWeight.w800),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSearchField() {
    return TextField(
      onChanged: (val) => setState(() => _searchQuery = val),
      decoration: const InputDecoration(
        hintText: 'Search mobile, DTH, electricity, FASTag...',
        prefixIcon: Icon(Icons.search_rounded),
      ),
    );
  }

  Widget _buildServiceGrid(List<Map<String, dynamic>> items, int crossAxisCount) {
    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      itemCount: items.length,
      gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: crossAxisCount,
        mainAxisSpacing: 12,
        crossAxisSpacing: 10,
        childAspectRatio: crossAxisCount <= 3 ? 0.92 : 0.80,
      ),
      itemBuilder: (context, index) {
        final item = items[index];
        return InkWell(
          borderRadius: BorderRadius.circular(18),
          onTap: () {
            final String id = item['id'].toString();
            setState(() {
              if (id == 'mobile') {
                _currentTab = 1;
              } else {
                _currentTab = 2;
              }
            });
          },
          child: Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: Theme.of(context).cardColor,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(
                  item['icon'] as IconData,
                  color: const Color(0xFF0F52BA),
                  size: 28,
                ),
                const SizedBox(height: 8),
                Text(
                  item['name'].toString(),
                  textAlign: TextAlign.center,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
