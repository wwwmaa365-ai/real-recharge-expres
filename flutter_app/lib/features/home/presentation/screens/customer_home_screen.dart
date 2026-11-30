import 'dart:async';
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:http/http.dart' as http;

class CustomerHomeScreen extends StatefulWidget {
  final bool isDarkMode;
  final VoidCallback onToggleTheme;

  const CustomerHomeScreen({
    super.key,
    required this.isDarkMode,
    required this.onToggleTheme,
  });

  @override
  State<CustomerHomeScreen> createState() => _CustomerHomeScreenState();
}

class _CustomerHomeScreenState extends State<CustomerHomeScreen> {
  static const String _backendBaseUrl = String.fromEnvironment(
    'BACKEND_BASE_URL',
    defaultValue:
        'https://ais-pre-izl5juzittrueykhqnofao-662502369012.asia-east1.run.app',
  );

  int _currentTab = 0;
  String _searchQuery = '';
  double _walletBalance = 2450.00;
  bool _isInitializing = true;
  bool _isBackendOnline = false;
  bool _isProcessingPayment = false;
  String _connectionBanner = 'Checking live Saral Recharge API gateway...';

  // Mobile Recharge state
  String _selectedOperator = 'jio';
  String _selectedCircle = 'West Bengal';
  final TextEditingController _mobileController =
      TextEditingController(text: '9830192840');
  final TextEditingController _mobileAmountController =
      TextEditingController(text: '299');

  // DTH Recharge state
  String _selectedDthOperator = 'tata_play';
  final TextEditingController _dthSubscriberController =
      TextEditingController(text: '1049281740');
  final TextEditingController _dthAmountController =
      TextEditingController(text: '259');

  // Bill Payment state
  String _selectedBiller = 'WBSEDCL - West Bengal Electricity';
  final TextEditingController _consumerIdController =
      TextEditingController(text: '501928471');
  final TextEditingController _billAmountController =
      TextEditingController(text: '620');

  final List<int> _quickMobileAmounts = const [10, 50, 100, 199, 299, 500];
  final List<int> _quickDthAmounts = const [100, 149, 200, 259, 399, 500];

  final List<Map<String, dynamic>> _transactions = [
    {
      'txnRef': 'REX-LIVE-89241',
      'title': 'Jio Prepaid Recharge',
      'target': '9830192840',
      'amount': 299.00,
      'status': 'SUCCESS',
      'time': 'Today, 10:15 AM',
    },
    {
      'txnRef': 'REX-LIVE-89190',
      'title': 'Tata Play DTH Recharge',
      'target': '1049281740',
      'amount': 259.00,
      'status': 'SUCCESS',
      'time': 'Yesterday, 06:40 PM',
    },
  ];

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

  @override
  void initState() {
    super.initState();
    _initializeGatewaySafely();
  }

  @override
  void dispose() {
    _mobileController.dispose();
    _mobileAmountController.dispose();
    _dthSubscriberController.dispose();
    _dthAmountController.dispose();
    _consumerIdController.dispose();
    _billAmountController.dispose();
    super.dispose();
  }

  /// Safe startup check that NEVER crashes when the device has no internet or backend is unreachable.
  Future<void> _initializeGatewaySafely() async {
    try {
      final uri = Uri.parse('$_backendBaseUrl/api/state?userId=usr-sanjit-01');
      final response =
          await http.get(uri).timeout(const Duration(seconds: 4));
      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        final dynamic bal = data['user']?['walletBalance'];
        if (mounted) {
          setState(() {
            if (bal is num) {
              _walletBalance = bal.toDouble();
            }
            _isBackendOnline = true;
            _connectionBanner =
                'Connected to Live Saral Recharge API Partner V1';
            _isInitializing = false;
          });
          return;
        }
      }
    } catch (_) {
      // Never crash on offline startup or network timeout
    }
    if (mounted) {
      setState(() {
        _isBackendOnline = false;
        _connectionBanner =
            'Offline Safe Mode Ready · Tap Refresh when internet is active';
        _isInitializing = false;
      });
    }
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
        return Padding(
          padding: const EdgeInsets.fromLTRB(20, 20, 20, 28),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text(
                    'Final Payment Confirmation',
                    style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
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
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF1D4ED8),
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 15),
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
                        : 'Confirm Payment ₹${amount.toStringAsFixed(2)}',
                    style: const TextStyle(
                      fontWeight: FontWeight.w800,
                      fontSize: 15,
                    ),
                  ),
                ),
              ),
            ],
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
          style: const TextStyle(color: Colors.white70, fontSize: 12),
        ),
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
    setState(() => _isProcessingPayment = true);
    try {
      final uri = Uri.parse('$_backendBaseUrl/api/transactions/execute');
      final response = await http
          .post(
            uri,
            headers: {'Content-Type': 'application/json'},
            body: jsonEncode({
              'userId': 'usr-sanjit-01',
              'serviceCategory': serviceCategory,
              'operatorId': operatorId,
              'operatorName': operatorName,
              'targetIdentifier': targetIdentifier,
              'circle': _selectedCircle,
              'amount': amount,
              'confirmedAmount': amount,
              'planDescription': '$operatorName ₹${amount.toStringAsFixed(0)}',
            }),
          )
          .timeout(const Duration(seconds: 12));

      final Map<String, dynamic> data =
          jsonDecode(response.body) as Map<String, dynamic>;
      final bool ok = response.statusCode == 200 && data['success'] == true;
      final String msg =
          data['message']?.toString() ?? 'Transaction processed.';
      final String status =
          (data['transaction']?['status'] ?? (ok ? 'SUCCESS' : 'FAILED'))
              .toString()
              .toUpperCase();

      if (mounted) {
        setState(() {
          if (ok) {
            _walletBalance = (_walletBalance - amount).clamp(0, 999999);
          }
          _transactions.insert(0, {
            'txnRef': data['transaction']?['txnRef']?.toString() ??
                'REX-${DateTime.now().millisecondsSinceEpoch}',
            'title': operatorName,
            'target': targetIdentifier,
            'amount': amount,
            'status': status,
            'time': 'Just now',
          });
        });
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(msg),
            backgroundColor:
                ok ? const Color(0xFF16A34A) : const Color(0xFFDC2626),
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text(
              'Network unreachable: Could not connect to live recharge server. Your wallet was not charged.',
            ),
            backgroundColor: Color(0xFFD97706),
          ),
        );
      }
    } finally {
      if (mounted) {
        setState(() => _isProcessingPayment = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            Container(
              width: 36,
              height: 36,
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
            const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Recharge Expres',
                  style: TextStyle(fontWeight: FontWeight.w800, fontSize: 17),
                ),
                Text(
                  'com.recharge.expresdev · Live Gateway',
                  style: TextStyle(fontSize: 10, color: Color(0xFF64748B)),
                ),
              ],
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'Refresh Server Connection',
            onPressed: _initializeGatewaySafely,
            icon: const Icon(Icons.refresh_rounded),
          ),
          IconButton(
            onPressed: widget.onToggleTheme,
            icon: Icon(widget.isDarkMode ? Icons.light_mode : Icons.dark_mode),
          ),
        ],
      ),
      body: _isInitializing
          ? const Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  CircularProgressIndicator(),
                  SizedBox(height: 12),
                  Text(
                    'Starting Recharge Expres securely...',
                    style: TextStyle(fontWeight: FontWeight.w600),
                  ),
                ],
              ),
            )
          : _buildCurrentTabBody(),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _currentTab,
        onDestinationSelected: (idx) => setState(() => _currentTab = idx),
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

  Widget _buildCurrentTabBody() {
    switch (_currentTab) {
      case 0:
        return _buildHomeDashboard();
      case 1:
        return _buildMobileRechargeTab();
      case 2:
        return _buildDthAndBillsTab();
      case 3:
        return _buildHistoryTab();
      case 4:
      default:
        return _buildProfileTab();
    }
  }

  Widget _buildHomeDashboard() {
    final filteredServices = _services
        .where(
          (s) => s['name']
              .toString()
              .toLowerCase()
              .contains(_searchQuery.toLowerCase()),
        )
        .toList();

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _buildStatusBanner(),
        const SizedBox(height: 12),
        _buildWalletCard(),
        const SizedBox(height: 16),
        _buildSearchField(),
        const SizedBox(height: 20),
        _buildServiceGrid(filteredServices),
      ],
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
            size: 18,
            color: _isBackendOnline
                ? const Color(0xFF059669)
                : const Color(0xFFD97706),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              _connectionBanner,
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w700,
                color: _isBackendOnline
                    ? const Color(0xFF065F46)
                    : const Color(0xFF92400E),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildMobileRechargeTab() {
    final double parsedAmt =
        double.tryParse(_mobileAmountController.text.trim()) ?? 0;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _buildWalletCard(),
        const SizedBox(height: 16),
        Container(
          padding: const EdgeInsets.all(16),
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
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _mobileController,
                keyboardType: TextInputType.number,
                maxLength: 10,
                inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                decoration: InputDecoration(
                  labelText: '10-Digit Mobile Number',
                  prefixIcon: const Icon(Icons.phone_android_rounded),
                  counterText: '',
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                value: _selectedOperator,
                decoration: InputDecoration(
                  labelText: 'Select Telecom Operator',
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
                items: const [
                  DropdownMenuItem(value: 'jio', child: Text('Reliance Jio')),
                  DropdownMenuItem(
                    value: 'airtel',
                    child: Text('Bharti Airtel'),
                  ),
                  DropdownMenuItem(
                    value: 'vi',
                    child: Text('Vi (Vodafone Idea)'),
                  ),
                  DropdownMenuItem(
                    value: 'bsnl',
                    child: Text('BSNL Mobile'),
                  ),
                ],
                onChanged: (val) {
                  if (val != null) setState(() => _selectedOperator = val);
                },
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _mobileAmountController,
                keyboardType: TextInputType.number,
                inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                onChanged: (_) => setState(() {}),
                decoration: InputDecoration(
                  labelText: 'Enter Recharge Amount (₹10 – ₹10,000)',
                  prefixText: '₹ ',
                  prefixIcon: const Icon(Icons.currency_rupee_rounded),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
              ),
              const SizedBox(height: 10),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: _quickMobileAmounts.map((amt) {
                  final bool isSelected = parsedAmt.toInt() == amt;
                  return ChoiceChip(
                    label: Text('₹$amt'),
                    selected: isSelected,
                    onSelected: (_) {
                      setState(() {
                        _mobileAmountController.text = amt.toString();
                      });
                    },
                  );
                }).toList(),
              ),
              const SizedBox(height: 16),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF1D4ED8),
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 15),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                  ),
                  onPressed: () {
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
                    'Proceed to Recharge ₹${parsedAmt > 0 ? parsedAmt.toStringAsFixed(0) : "0"}',
                    style: const TextStyle(fontWeight: FontWeight.w800),
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildDthAndBillsTab() {
    final double dthAmt =
        double.tryParse(_dthAmountController.text.trim()) ?? 0;
    final double billAmt =
        double.tryParse(_billAmountController.text.trim()) ?? 0;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Container(
          padding: const EdgeInsets.all(16),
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
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                value: _selectedDthOperator,
                decoration: InputDecoration(
                  labelText: 'Select DTH Operator',
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
                items: const [
                  DropdownMenuItem(
                    value: 'tata_play',
                    child: Text('Tata Play DTH'),
                  ),
                  DropdownMenuItem(
                    value: 'airtel_dth',
                    child: Text('Airtel Digital TV'),
                  ),
                  DropdownMenuItem(
                    value: 'dish_tv',
                    child: Text('Dish TV India'),
                  ),
                  DropdownMenuItem(
                    value: 'd2h',
                    child: Text('Videocon d2h'),
                  ),
                ],
                onChanged: (val) {
                  if (val != null) setState(() => _selectedDthOperator = val);
                },
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _dthSubscriberController,
                keyboardType: TextInputType.number,
                decoration: InputDecoration(
                  labelText: 'Subscriber ID / Customer ID',
                  prefixIcon: const Icon(Icons.tv_rounded),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _dthAmountController,
                keyboardType: TextInputType.number,
                inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                onChanged: (_) => setState(() {}),
                decoration: InputDecoration(
                  labelText: 'DTH Recharge Amount (₹50 – ₹25,000)',
                  prefixText: '₹ ',
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
              ),
              const SizedBox(height: 10),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: _quickDthAmounts.map((amt) {
                  return ChoiceChip(
                    label: Text('₹$amt'),
                    selected: dthAmt.toInt() == amt,
                    onSelected: (_) {
                      setState(() {
                        _dthAmountController.text = amt.toString();
                      });
                    },
                  );
                }).toList(),
              ),
              const SizedBox(height: 14),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF7C3AED),
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                  ),
                  onPressed: () {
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
                    style: const TextStyle(fontWeight: FontWeight.w800),
                  ),
                ),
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
            border: Border.all(color: const Color(0xFFDBEAFE)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'BBPS Utility Bill Payment',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _consumerIdController,
                decoration: InputDecoration(
                  labelText: 'Consumer / Account Number ($_selectedBiller)',
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _billAmountController,
                keyboardType: TextInputType.number,
                onChanged: (_) => setState(() {}),
                decoration: InputDecoration(
                  labelText: 'Payable Bill Amount (₹10 – ₹2,00,000)',
                  prefixText: '₹ ',
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
              ),
              const SizedBox(height: 14),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF0F52BA),
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                  ),
                  onPressed: () {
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
                    style: const TextStyle(fontWeight: FontWeight.w800),
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildHistoryTab() {
    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: _transactions.length,
      separatorBuilder: (_, __) => const SizedBox(height: 10),
      itemBuilder: (context, idx) {
        final item = _transactions[idx];
        final bool isSuccess = item['status'] == 'SUCCESS';
        return Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: Theme.of(context).cardColor,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: const Color(0xFFE2E8F0)),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    item['title'].toString(),
                    style: const TextStyle(
                      fontWeight: FontWeight.w800,
                      fontSize: 14,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    'Number: ${item['target']} · ${item['txnRef']}',
                    style: const TextStyle(
                      fontSize: 11,
                      color: Color(0xFF64748B),
                    ),
                  ),
                ],
              ),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(
                    '₹${(item['amount'] as num).toStringAsFixed(2)}',
                    style: const TextStyle(
                      fontWeight: FontWeight.w900,
                      fontSize: 15,
                    ),
                  ),
                  Text(
                    item['status'].toString(),
                    style: TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w800,
                      color: isSuccess
                          ? const Color(0xFF16A34A)
                          : const Color(0xFFDC2626),
                    ),
                  ),
                ],
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildProfileTab() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: Theme.of(context).cardColor,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: const Color(0xFFDBEAFE)),
          ),
          child: const Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'SANJIT BADYAKAR',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900),
              ),
              SizedBox(height: 4),
              Text(
                'Owner & Verified Merchant · User ID: 9101779375',
                style: TextStyle(fontSize: 12, color: Color(0xFF64748B)),
              ),
              Divider(height: 24),
              Text(
                'Package Name: com.recharge.expresdev',
                style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
              ),
              SizedBox(height: 6),
              Text(
                'Paytm Merchant UPI: paytmqr6c05fz@ptys',
                style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
              ),
              SizedBox(height: 6),
              Text(
                'Gateway: Live Saral Recharge API Partner V1',
                style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
              ),
            ],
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
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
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
                  fontWeight: FontWeight.w800,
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
            onPressed: () {
              setState(() => _walletBalance += 500);
            },
            icon: const Icon(Icons.add_rounded, size: 18),
            label: const Text(
              'Add Money',
              style: TextStyle(fontWeight: FontWeight.w700),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSearchField() {
    return TextField(
      onChanged: (val) => setState(() => _searchQuery = val),
      decoration: InputDecoration(
        hintText: 'Search mobile, DTH, electricity, FASTag...',
        prefixIcon: const Icon(Icons.search_rounded),
        filled: true,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: BorderSide.none,
        ),
      ),
    );
  }

  Widget _buildServiceGrid(List<Map<String, dynamic>> items) {
    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      itemCount: items.length,
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 4,
        mainAxisSpacing: 14,
        crossAxisSpacing: 12,
        childAspectRatio: 0.82,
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
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(
                  item['icon'] as IconData,
                  color: const Color(0xFF0F52BA),
                  size: 26,
                ),
                const SizedBox(height: 8),
                Text(
                  item['name'].toString(),
                  textAlign: TextAlign.center,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w600,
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
