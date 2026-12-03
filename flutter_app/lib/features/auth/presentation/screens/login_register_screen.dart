import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../../../core/services/auth_session_service.dart';
import '../../../../core/services/network_connectivity_service.dart';
import '../../../../core/widgets/no_internet_connection_widget.dart';

class LoginRegisterScreen extends StatefulWidget {
  final bool isDarkMode;
  final VoidCallback onToggleTheme;
  final void Function(AppUserSession session, double? initialBalance)
      onAuthenticated;

  const LoginRegisterScreen({
    super.key,
    required this.isDarkMode,
    required this.onToggleTheme,
    required this.onAuthenticated,
  });

  @override
  State<LoginRegisterScreen> createState() => _LoginRegisterScreenState();
}

class _LoginRegisterScreenState extends State<LoginRegisterScreen> {
  bool _isRegisterMode = false;
  bool _isSubmitting = false;
  bool _obscurePassword = true;
  String? _errorBanner;

  final TextEditingController _nameController = TextEditingController();
  final TextEditingController _mobileController = TextEditingController();
  final TextEditingController _emailController = TextEditingController();
  final TextEditingController _passwordController = TextEditingController();

  @override
  void dispose() {
    _nameController.dispose();
    _mobileController.dispose();
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _handleSubmit() async {
    final String mobile = _mobileController.text.replaceAll(RegExp(r'\D'), '');
    final String password = _passwordController.text.trim();
    final String name = _nameController.text.trim();
    final String email = _emailController.text.trim();

    if (_isRegisterMode && name.length < 2) {
      setState(() => _errorBanner = 'Please enter your full name.');
      return;
    }
    if (mobile.length != 10) {
      setState(() => _errorBanner = 'Please enter a valid 10-digit mobile number.');
      return;
    }
    if (password.length < 4) {
      setState(
        () => _errorBanner = 'Please enter a PIN or password (at least 4 characters).',
      );
      return;
    }

    setState(() {
      _isSubmitting = true;
      _errorBanner = null;
    });

    final AuthResult result = _isRegisterMode
        ? await AuthSessionService.register(
            fullName: name,
            mobile: mobile,
            email: email,
            password: password,
          )
        : await AuthSessionService.login(
            mobile: mobile,
            password: password,
          );

    if (!mounted) return;
    setState(() => _isSubmitting = false);

    if (result.success && result.session != null) {
      widget.onAuthenticated(result.session!, result.walletBalance);
    } else {
      setState(() => _errorBanner = result.message);
    }
  }

  @override
  Widget build(BuildContext context) {
    final bool isDark = Theme.of(context).brightness == Brightness.dark;
    final netService = NetworkConnectivityService.instance;

    return Scaffold(
      body: SafeArea(
        child: LayoutBuilder(
          builder: (context, constraints) {
            final double maxCardWidth =
                constraints.maxWidth > 540 ? 480 : constraints.maxWidth;
            return Center(
              child: SingleChildScrollView(
                padding: const EdgeInsets.symmetric(
                  horizontal: 20,
                  vertical: 20,
                ),
                child: ConstrainedBox(
                  constraints: BoxConstraints(maxWidth: maxCardWidth),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          AnimatedBuilder(
                            animation: netService,
                            builder: (context, _) {
                              final bool online = netService.hasInternet;
                              return InkWell(
                                borderRadius: BorderRadius.circular(12),
                                onTap: () {
                                  if (!online) {
                                    NoInternetConnectionSheet.show(
                                      context,
                                      onRetrySuccess: () =>
                                          setState(() => _errorBanner = null),
                                    );
                                  } else {
                                    netService.verifyInternetAndGateway(
                                      force: true,
                                    );
                                  }
                                },
                                child: Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 10,
                                    vertical: 6,
                                  ),
                                  decoration: BoxDecoration(
                                    color: online
                                        ? const Color(0xFF059669)
                                            .withValues(alpha: 0.12)
                                        : const Color(0xFFDC2626)
                                            .withValues(alpha: 0.12),
                                    borderRadius: BorderRadius.circular(12),
                                    border: Border.all(
                                      color: online
                                          ? const Color(0xFF10B981)
                                              .withValues(alpha: 0.4)
                                          : const Color(0xFFEF4444)
                                              .withValues(alpha: 0.4),
                                    ),
                                  ),
                                  child: Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      Icon(
                                        online
                                            ? Icons.wifi_rounded
                                            : Icons.wifi_off_rounded,
                                        size: 14,
                                        color: online
                                            ? const Color(0xFF059669)
                                            : const Color(0xFFDC2626),
                                      ),
                                      const SizedBox(width: 6),
                                      Text(
                                        online
                                            ? 'Online · ${netService.transportDisplayLabel}'
                                            : 'Offline · Tap to Retry',
                                        style: TextStyle(
                                          fontSize: 11.5,
                                          fontWeight: FontWeight.w700,
                                          color: online
                                              ? const Color(0xFF059669)
                                              : const Color(0xFFDC2626),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              );
                            },
                          ),
                          IconButton(
                            tooltip: widget.isDarkMode
                                ? 'Switch to Light Mode'
                                : 'Switch to Dark Mode',
                            onPressed: widget.onToggleTheme,
                            icon: Icon(
                              widget.isDarkMode
                                  ? Icons.light_mode_rounded
                                  : Icons.dark_mode_rounded,
                            ),
                          ),
                        ],
                      ),
                      NoInternetConnectionBanner(
                        onRetrySuccess: () =>
                            setState(() => _errorBanner = null),
                      ),
                      Container(
                        padding: const EdgeInsets.all(22),
                        decoration: BoxDecoration(
                          gradient: const LinearGradient(
                            colors: [
                              Color(0xFF0A2E6E),
                              Color(0xFF1D4ED8),
                              Color(0xFF6D28D9),
                            ],
                            begin: Alignment.topLeft,
                            end: Alignment.bottomRight,
                          ),
                          borderRadius: BorderRadius.circular(24),
                        ),
                        child: Row(
                          children: [
                            Container(
                              width: 56,
                              height: 56,
                              decoration: BoxDecoration(
                                gradient: const LinearGradient(
                                  colors: [
                                    Color(0xFF059669),
                                    Color(0xFF1D4ED8),
                                  ],
                                  begin: Alignment.topLeft,
                                  end: Alignment.bottomRight,
                                ),
                                borderRadius: BorderRadius.circular(16),
                                border: Border.all(
                                  color: const Color(0xFFFDE047),
                                  width: 1.8,
                                ),
                              ),
                              child: const Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  Text(
                                    '₹0',
                                    style: TextStyle(
                                      color: Color(0xFFFDE047),
                                      fontSize: 18,
                                      fontWeight: FontWeight.w900,
                                      height: 1.0,
                                    ),
                                  ),
                                  SizedBox(height: 2),
                                  Text(
                                    'ZP',
                                    style: TextStyle(
                                      color: Colors.white,
                                      fontSize: 9,
                                      fontWeight: FontWeight.w900,
                                      letterSpacing: 1.2,
                                      height: 1.0,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(width: 14),
                            const Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    'Zeropoisa',
                                    style: TextStyle(
                                      color: Colors.white,
                                      fontSize: 22,
                                      fontWeight: FontWeight.w900,
                                    ),
                                  ),
                                  SizedBox(height: 3),
                                  Text(
                                    'Zero-Fee Mobile, DTH & Bill Payments',
                                    style: TextStyle(
                                      color: Color(0xFFDBEAFE),
                                      fontSize: 13,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 18),
                      Container(
                        padding: const EdgeInsets.all(20),
                        decoration: BoxDecoration(
                          color: Theme.of(context).cardColor,
                          borderRadius: BorderRadius.circular(24),
                          border: Border.all(
                            color: isDark
                                ? const Color(0xFF1E293B)
                                : const Color(0xFFDBEAFE),
                          ),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            Row(
                              children: [
                                Expanded(
                                  child: _modeTabButton(
                                    label: 'Sign In',
                                    selected: !_isRegisterMode,
                                    onTap: () => setState(() {
                                      _isRegisterMode = false;
                                      _errorBanner = null;
                                    }),
                                  ),
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: _modeTabButton(
                                    label: 'Create Account',
                                    selected: _isRegisterMode,
                                    onTap: () => setState(() {
                                      _isRegisterMode = true;
                                      _errorBanner = null;
                                    }),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 18),
                            if (_errorBanner != null) ...[
                              Container(
                                padding: const EdgeInsets.all(12),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFFEF2F2),
                                  borderRadius: BorderRadius.circular(12),
                                  border: Border.all(
                                    color: const Color(0xFFFECACA),
                                  ),
                                ),
                                child: Row(
                                  children: [
                                    const Icon(
                                      Icons.error_outline_rounded,
                                      color: Color(0xFFDC2626),
                                      size: 20,
                                    ),
                                    const SizedBox(width: 8),
                                    Expanded(
                                      child: Text(
                                        _errorBanner!,
                                        style: const TextStyle(
                                          color: Color(0xFF991B1B),
                                          fontSize: 13,
                                          fontWeight: FontWeight.w600,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              const SizedBox(height: 14),
                            ],
                            if (_isRegisterMode) ...[
                              TextField(
                                controller: _nameController,
                                textCapitalization: TextCapitalization.words,
                                decoration: const InputDecoration(
                                  labelText: 'Full Name',
                                  prefixIcon: Icon(Icons.person_rounded),
                                ),
                              ),
                              const SizedBox(height: 14),
                            ],
                            TextField(
                              controller: _mobileController,
                              keyboardType: TextInputType.phone,
                              maxLength: 10,
                              inputFormatters: [
                                FilteringTextInputFormatter.digitsOnly,
                              ],
                              decoration: const InputDecoration(
                                labelText: '10-Digit Mobile Number',
                                prefixIcon: Icon(Icons.phone_android_rounded),
                                counterText: '',
                              ),
                            ),
                            const SizedBox(height: 14),
                            if (_isRegisterMode) ...[
                              TextField(
                                controller: _emailController,
                                keyboardType: TextInputType.emailAddress,
                                decoration: const InputDecoration(
                                  labelText: 'Email Address (Optional)',
                                  prefixIcon: Icon(Icons.email_outlined),
                                ),
                              ),
                              const SizedBox(height: 14),
                            ],
                            TextField(
                              controller: _passwordController,
                              obscureText: _obscurePassword,
                              decoration: InputDecoration(
                                labelText: _isRegisterMode
                                    ? 'Create 4+ Digit PIN / Password'
                                    : 'Enter PIN / Password',
                                prefixIcon: const Icon(Icons.lock_rounded),
                                suffixIcon: IconButton(
                                  onPressed: () => setState(
                                    () => _obscurePassword = !_obscurePassword,
                                  ),
                                  icon: Icon(
                                    _obscurePassword
                                        ? Icons.visibility_rounded
                                        : Icons.visibility_off_rounded,
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(height: 20),
                            SizedBox(
                              height: 54,
                              child: ElevatedButton.icon(
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: const Color(0xFF1D4ED8),
                                  foregroundColor: Colors.white,
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(16),
                                  ),
                                ),
                                onPressed: _isSubmitting ? null : _handleSubmit,
                                icon: _isSubmitting
                                    ? const SizedBox(
                                        width: 18,
                                        height: 18,
                                        child: CircularProgressIndicator(
                                          strokeWidth: 2.5,
                                          color: Colors.white,
                                        ),
                                      )
                                    : Icon(
                                        _isRegisterMode
                                            ? Icons.person_add_alt_1_rounded
                                            : Icons.login_rounded,
                                      ),
                                label: Text(
                                  _isSubmitting
                                      ? 'Please wait...'
                                      : _isRegisterMode
                                          ? 'Register & Continue'
                                          : 'Sign In Securely',
                                  style: const TextStyle(
                                    fontSize: 16,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(height: 12),
                            TextButton(
                              onPressed: _isSubmitting
                                  ? null
                                  : () async {
                                      setState(() {
                                        _isRegisterMode = false;
                                        _mobileController.text = '9101779375';
                                        if (_passwordController.text
                                                .trim()
                                                .length <
                                            4) {
                                          _passwordController.text = '9101';
                                        }
                                        _errorBanner = null;
                                      });
                                      await _handleSubmit();
                                    },
                              child: const Text(
                                'One-Tap Merchant Sign In (ID: 9101779375 · PIN: 9101)',
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  fontWeight: FontWeight.w700,
                                  fontSize: 13,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }

  Widget _modeTabButton({
    required String label,
    required bool selected,
    required VoidCallback onTap,
  }) {
    return InkWell(
      borderRadius: BorderRadius.circular(14),
      onTap: onTap,
      child: Container(
        height: 46,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: selected
              ? const Color(0xFF1D4ED8)
              : const Color(0xFF1D4ED8).withValues(alpha: 0.08),
          borderRadius: BorderRadius.circular(14),
        ),
        child: Text(
          label,
          style: TextStyle(
            color: selected ? Colors.white : const Color(0xFF1D4ED8),
            fontWeight: FontWeight.w800,
            fontSize: 14,
          ),
        ),
      ),
    );
  }
}
