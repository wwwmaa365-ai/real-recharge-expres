import 'package:flutter/material.dart';

import '../services/network_connectivity_service.dart';

/// Attractive, non-blocking No Internet Connection banner + expandable troubleshooting
/// sheet with live Retry button and automatic dismissal when internet returns.
///
/// Designed so it NEVER blocks Login, Registration, Wallet, or Transaction History
/// screens while still giving the user clear diagnostics and one-tap recovery.
class NoInternetConnectionBanner extends StatelessWidget {
  final VoidCallback? onRetrySuccess;

  const NoInternetConnectionBanner({
    super.key,
    this.onRetrySuccess,
  });

  @override
  Widget build(BuildContext context) {
    final service = NetworkConnectivityService.instance;

    return AnimatedBuilder(
      animation: service,
      builder: (context, _) {
        if (!service.shouldShowOfflineBanner) {
          return const SizedBox.shrink();
        }

        final isChecking = service.isChecking;

        return Container(
          width: double.infinity,
          margin: const EdgeInsets.fromLTRB(12, 8, 12, 4),
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              colors: [Color(0xFF7F1D1D), Color(0xFF991B1B)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(16),
            boxShadow: [
              BoxShadow(
                color: const Color(0xFF991B1B).withValues(alpha: 0.28),
                blurRadius: 12,
                offset: const Offset(0, 4),
              ),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.15),
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(
                      Icons.wifi_off_rounded,
                      color: Colors.white,
                      size: 20,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'No Internet Connection',
                          style: TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.w800,
                            fontSize: 14,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          'Check Wi-Fi or Mobile Data (${service.transportDisplayLabel}). Cached wallet & history remain available.',
                          style: TextStyle(
                            color: Colors.white.withValues(alpha: 0.88),
                            fontSize: 11.5,
                            height: 1.3,
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: service.dismissOfflineBannerTemporarily,
                    icon: const Icon(
                      Icons.close_rounded,
                      color: Colors.white70,
                      size: 18,
                    ),
                    tooltip: 'Hide banner',
                    visualDensity: VisualDensity.compact,
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: FilledButton.icon(
                      onPressed: isChecking
                          ? null
                          : () async {
                              final res = await service
                                  .verifyInternetAndGateway(force: true);
                              if (res.hasDeviceInternet &&
                                  onRetrySuccess != null) {
                                onRetrySuccess!();
                              }
                            },
                      style: FilledButton.styleFrom(
                        backgroundColor: Colors.white,
                        foregroundColor: const Color(0xFF991B1B),
                        padding: const EdgeInsets.symmetric(vertical: 9),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(10),
                        ),
                      ),
                      icon: isChecking
                          ? const SizedBox(
                              width: 14,
                              height: 14,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: Color(0xFF991B1B),
                              ),
                            )
                          : const Icon(Icons.refresh_rounded, size: 16),
                      label: Text(
                        isChecking ? 'Checking Network...' : 'Retry Connection',
                        style: const TextStyle(
                          fontWeight: FontWeight.w800,
                          fontSize: 12.5,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  OutlinedButton.icon(
                    onPressed: () {
                      NoInternetConnectionSheet.show(
                        context,
                        onRetrySuccess: onRetrySuccess,
                      );
                    },
                    style: OutlinedButton.styleFrom(
                      foregroundColor: Colors.white,
                      side: BorderSide(color: Colors.white.withValues(alpha: 0.35)),
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 9,
                      ),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(10),
                      ),
                    ),
                    icon: const Icon(Icons.network_check_rounded, size: 16),
                    label: const Text(
                      'Diagnose',
                      style: TextStyle(
                        fontWeight: FontWeight.w700,
                        fontSize: 12,
                      ),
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
}

/// Full-featured No Internet Connection screen / modal sheet with animated radar icon,
/// Wi-Fi & Mobile Data checks, Retry button, and automatic dismissal when internet returns.
class NoInternetConnectionSheet extends StatelessWidget {
  final VoidCallback? onRetrySuccess;

  const NoInternetConnectionSheet({
    super.key,
    this.onRetrySuccess,
  });

  static Future<void> show(
    BuildContext context, {
    VoidCallback? onRetrySuccess,
  }) async {
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => NoInternetConnectionSheet(
        onRetrySuccess: onRetrySuccess,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final service = NetworkConnectivityService.instance;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return AnimatedBuilder(
      animation: service,
      builder: (context, _) {
        // Automatically close the modal sheet when internet returns!
        if (service.hasInternet) {
          WidgetsBinding.instance.addPostFrameCallback((_) {
            if (Navigator.of(context).canPop()) {
              Navigator.of(context).pop();
            }
          });
        }

        return Container(
          padding: const EdgeInsets.fromLTRB(22, 16, 22, 28),
          decoration: BoxDecoration(
            color: isDark ? const Color(0xFF1E293B) : Colors.white,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
          ),
          child: SafeArea(
            top: false,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 44,
                  height: 4,
                  decoration: BoxDecoration(
                    color: Colors.grey.withValues(alpha: 0.35),
                    borderRadius: BorderRadius.circular(99),
                  ),
                ),
                const SizedBox(height: 22),
                Container(
                  width: 78,
                  height: 78,
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: service.hasInternet
                          ? const [Color(0xFF059669), Color(0xFF10B981)]
                          : const [Color(0xFFDC2626), Color(0xFFEF4444)],
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                    ),
                    shape: BoxShape.circle,
                    boxShadow: [
                      BoxShadow(
                        color: (service.hasInternet
                                ? const Color(0xFF10B981)
                                : const Color(0xFFEF4444))
                            .withValues(alpha: 0.3),
                        blurRadius: 18,
                        offset: const Offset(0, 8),
                      ),
                    ],
                  ),
                  child: Icon(
                    service.hasInternet
                        ? Icons.wifi_rounded
                        : Icons.signal_wifi_connected_no_internet_4_rounded,
                    color: Colors.white,
                    size: 38,
                  ),
                ),
                const SizedBox(height: 18),
                Text(
                  service.hasInternet
                      ? 'Internet Connection Restored!'
                      : 'No Internet Connection',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w800,
                    color: isDark ? Colors.white : const Color(0xFF0F172A),
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  service.hasInternet
                      ? 'Your connection is back online. Syncing Recharge Expres wallet & transactions...'
                      : 'We could not reach the internet over Wi-Fi or Mobile Data. Recharge Expres will automatically reconnect as soon as your signal returns.',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 13.5,
                    height: 1.45,
                    color: isDark
                        ? const Color(0xFF94A3B8)
                        : const Color(0xFF475569),
                  ),
                ),
                const SizedBox(height: 18),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: isDark
                        ? const Color(0xFF0F172A)
                        : const Color(0xFFF8FAFC),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(
                      color: isDark
                          ? const Color(0xFF334155)
                          : const Color(0xFFE2E8F0),
                    ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _buildCheckItem(
                        icon: Icons.sim_card_rounded,
                        title: 'Active Network Transport',
                        subtitle: service.transportDisplayLabel,
                        isDark: isDark,
                      ),
                      const Divider(height: 16),
                      _buildCheckItem(
                        icon: Icons.security_rounded,
                        title: 'Duplicate Recharge Protection',
                        subtitle:
                            'Enabled · In-flight transactions are never charged twice during retries.',
                        isDark: isDark,
                      ),
                      const Divider(height: 16),
                      _buildCheckItem(
                        icon: Icons.account_balance_wallet_rounded,
                        title: 'Offline Wallet & History Access',
                        subtitle:
                            'Available · You can view cached balance & past recharges anytime.',
                        isDark: isDark,
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 20),
                SizedBox(
                  width: double.infinity,
                  child: FilledButton.icon(
                    onPressed: service.isChecking
                        ? null
                        : () async {
                            final res = await service.verifyInternetAndGateway(
                              force: true,
                            );
                            if (res.hasDeviceInternet) {
                              onRetrySuccess?.call();
                              if (context.mounted &&
                                  Navigator.of(context).canPop()) {
                                Navigator.of(context).pop();
                              }
                            }
                          },
                    style: FilledButton.styleFrom(
                      backgroundColor: const Color(0xFF1E40AF),
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 15),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                    icon: service.isChecking
                        ? const SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(
                              strokeWidth: 2.2,
                              color: Colors.white,
                            ),
                          )
                        : const Icon(Icons.refresh_rounded),
                    label: Text(
                      service.isChecking
                          ? 'Verifying Internet & Saral Gateway...'
                          : 'Retry Connection Now',
                      style: const TextStyle(
                        fontWeight: FontWeight.w800,
                        fontSize: 15,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 10),
                SizedBox(
                  width: double.infinity,
                  child: TextButton(
                    onPressed: () {
                      service.dismissOfflineBannerTemporarily();
                      Navigator.of(context).pop();
                    },
                    child: Text(
                      'Continue to App (Use Cached Wallet & History)',
                      style: TextStyle(
                        fontWeight: FontWeight.w700,
                        color: isDark
                            ? const Color(0xFF93C5FD)
                            : const Color(0xFF1E40AF),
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

  Widget _buildCheckItem({
    required IconData icon,
    required String title,
    required String subtitle,
    required bool isDark,
  }) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(
          icon,
          size: 18,
          color: const Color(0xFF3B82F6),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: TextStyle(
                  fontWeight: FontWeight.w700,
                  fontSize: 12.5,
                  color: isDark ? Colors.white : const Color(0xFF0F172A),
                ),
              ),
              const SizedBox(height: 2),
              Text(
                subtitle,
                style: TextStyle(
                  fontSize: 11.5,
                  color: isDark
                      ? const Color(0xFF94A3B8)
                      : const Color(0xFF64748B),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
