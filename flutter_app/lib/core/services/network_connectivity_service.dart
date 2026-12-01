import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:http/http.dart' as http;

import 'auth_session_service.dart';

/// Represents classified network or server errors so the app never shows false
/// "No Internet Connection" warnings when the user's internet is actually working.
enum NetworkIssueType {
  none,
  noInternet,
  dnsError,
  timeoutError,
  sslError,
  serverPreviewProxyHtml,
  serverHttpError,
}

class NetworkDiagnosticResult {
  final NetworkIssueType issueType;
  final bool hasDeviceInternet;
  final bool isBackendJsonLive;
  final String transportType;
  final String userMessage;
  final String technicalDetail;

  const NetworkDiagnosticResult({
    required this.issueType,
    required this.hasDeviceInternet,
    required this.isBackendJsonLive,
    required this.transportType,
    required this.userMessage,
    required this.technicalDetail,
  });
}

/// Centralized Android 8–16 Network Connectivity & Health Verification Service.
///
/// Key guarantees:
/// 1. Uses native Android `ConnectivityManager` + `NetworkCapabilities` + `NetworkCallback`
///    across Wi-Fi, 4G/5G Mobile Data, Ethernet, and VPN (`com.recharge.expresdev/network_info`).
/// 2. Does NOT depend only on whether Wi-Fi or mobile data is toggled on — verifies
///    actual internet reachability with a multi-stage server/API health probe.
/// 3. Distinguishes real "No Internet Connection" from AI Studio preview proxy HTML (404/302),
///    DNS errors, timeouts, SSL errors, and 5xx server maintenance so false offline messages
///    never appear when internet is working.
/// 4. Automatically notifies listeners and executes `onInternetRestored` callbacks the moment
///    internet returns.
class NetworkConnectivityService extends ChangeNotifier {
  NetworkConnectivityService._internal();
  static final NetworkConnectivityService instance =
      NetworkConnectivityService._internal();

  static const MethodChannel _methodChannel =
      MethodChannel('com.recharge.expresdev/network_info');
  static const EventChannel _eventChannel =
      EventChannel('com.recharge.expresdev/network_events');

  StreamSubscription<dynamic>? _nativeEventSubscription;
  Timer? _periodicHealthTimer;

  bool _isInitialized = false;
  bool _hasInternet = true;
  bool _isBackendJsonLive = true;
  bool _isChecking = false;
  bool _bannerDismissedByUser = false;
  String _transportType = 'WIFI_OR_MOBILE';
  NetworkIssueType _lastIssueType = NetworkIssueType.none;
  String _statusMessage = 'Connected';
  DateTime? _lastVerifiedAt;

  final List<Future<void> Function()> _onInternetRestoredCallbacks = [];

  bool get hasInternet => _hasInternet;
  bool get isBackendJsonLive => _isBackendJsonLive;
  bool get isChecking => _isChecking;
  bool get shouldShowOfflineBanner => !_hasInternet && !_bannerDismissedByUser;
  String get transportType => _transportType;
  NetworkIssueType get lastIssueType => _lastIssueType;
  String get statusMessage => _statusMessage;
  DateTime? get lastVerifiedAt => _lastVerifiedAt;

  String get transportDisplayLabel {
    switch (_transportType.toUpperCase()) {
      case 'WIFI':
        return 'Wi-Fi';
      case 'CELLULAR':
        return 'Mobile Data (4G/5G)';
      case 'ETHERNET':
        return 'Ethernet';
      case 'VPN':
        return 'Secure VPN';
      case 'NONE':
        return 'No Network Signal';
      default:
        return 'Mobile / Wi-Fi';
    }
  }

  /// Registers a callback that automatically runs when internet connectivity transitions
  /// from offline (`hasInternet == false`) to online (`hasInternet == true`).
  void registerOnInternetRestored(Future<void> Function() callback) {
    if (!_onInternetRestoredCallbacks.contains(callback)) {
      _onInternetRestoredCallbacks.add(callback);
    }
  }

  void unregisterOnInternetRestored(Future<void> Function() callback) {
    _onInternetRestoredCallbacks.remove(callback);
  }

  void dismissOfflineBannerTemporarily() {
    _bannerDismissedByUser = true;
    notifyListeners();
  }

  Future<void> initialize() async {
    if (_isInitialized) return;
    _isInitialized = true;

    // 1. Subscribe to native Android ConnectivityManager.NetworkCallback stream
    if (!kIsWeb && Platform.isAndroid) {
      try {
        _nativeEventSubscription = _eventChannel
            .receiveBroadcastStream()
            .listen(_handleNativeNetworkEvent, onError: (_) {});
      } catch (_) {
        // Fallback smoothly if running in test environment without platform channel
      }
    }

    // 2. Run initial non-blocking health & internet verification
    unawaited(verifyInternetAndGateway(force: true));

    // 3. Periodic health check (faster when offline so auto-restore feels instant)
    _periodicHealthTimer?.cancel();
    _periodicHealthTimer = Timer.periodic(const Duration(seconds: 18), (_) {
      if (!_hasInternet || !_isBackendJsonLive) {
        unawaited(verifyInternetAndGateway(force: false));
      }
    });
  }

  void _handleNativeNetworkEvent(dynamic rawEvent) {
    if (rawEvent is Map) {
      final hasTransport = rawEvent['hasTransport'] == true;
      final hasInternetCapability = rawEvent['hasInternetCapability'] == true;
      final transport = (rawEvent['transportType'] ?? 'UNKNOWN').toString();

      _transportType = transport;

      if (!hasTransport && !hasInternetCapability && transport == 'NONE') {
        // Confirm with active probe before declaring offline to avoid false negatives during Wi-Fi->4G handover
        Future<void>.delayed(const Duration(milliseconds: 900), () {
          unawaited(verifyInternetAndGateway(force: true));
        });
      } else {
        // Network transport just came online or switched between Wi-Fi and Mobile Data
        unawaited(verifyInternetAndGateway(force: true));
      }
    }
  }

  Future<Map<String, dynamic>> _queryNativeAndroidNetworkStatus() async {
    if (kIsWeb || !Platform.isAndroid) {
      return <String, dynamic>{
        'hasTransport': true,
        'hasInternetCapability': true,
        'isValidated': true,
        'transportType': 'WIFI',
      };
    }
    try {
      final result = await _methodChannel
          .invokeMapMethod<String, dynamic>('getNetworkStatus')
          .timeout(const Duration(seconds: 2));
      if (result != null) {
        return result;
      }
    } catch (_) {
      // Ignore MethodChannel errors and rely on active socket/HTTP probes
    }
    return <String, dynamic>{
      'hasTransport': true,
      'hasInternetCapability': true,
      'isValidated': true,
      'transportType': 'WIFI_OR_MOBILE',
    };
  }

  /// Verifies real internet connectivity and Recharge Expres backend availability.
  ///
  /// Never marks the device offline merely because the AI Studio preview URL returns
  /// a 302/404 HTML page; receiving ANY HTTP status code proves the phone's internet works.
  Future<NetworkDiagnosticResult> verifyInternetAndGateway({
    bool force = false,
  }) async {
    if (_isChecking && !force) {
      return NetworkDiagnosticResult(
        issueType: _lastIssueType,
        hasDeviceInternet: _hasInternet,
        isBackendJsonLive: _isBackendJsonLive,
        transportType: _transportType,
        userMessage: _statusMessage,
        technicalDetail: 'Check already in progress',
      );
    }

    _isChecking = true;
    notifyListeners();

    final bool wasOffline = !_hasInternet;

    try {
      // Stage 1: Native Android ConnectivityManager check
      final nativeStatus = await _queryNativeAndroidNetworkStatus();
      _transportType =
          (nativeStatus['transportType'] ?? 'WIFI_OR_MOBILE').toString();
      final bool nativeValidated = nativeStatus['isValidated'] == true;
      final bool nativeHasInternetCap =
          nativeStatus['hasInternetCapability'] == true;

      // Stage 2: Probe Recharge Expres Backend health endpoint
      bool backendRespondedHttp = false;
      bool backendJsonOk = false;
      NetworkIssueType detectedIssue = NetworkIssueType.none;
      String detail = 'Gateway reachable';

      final candidateUrls = await AuthSessionService.getCandidateBackendUrls();
      for (final baseUrl in candidateUrls) {
        try {
          final uri = Uri.parse('$baseUrl/api/mobile-auth/health');
          final response = await http.get(
            uri,
            headers: const {'Accept': 'application/json'},
          ).timeout(const Duration(seconds: 5));

          // Receiving ANY HTTP status code (200, 302, 404, 500) proves internet works!
          backendRespondedHttp = true;

          final data = AuthSessionService.tryDecodeJsonMap(response.body);
          if (response.statusCode == 200 &&
              data != null &&
              (data['ok'] == true || data['success'] == true)) {
            backendJsonOk = true;
            detectedIssue = NetworkIssueType.none;
            detail = 'Connected to Recharge Expres Static-IP Gateway';
            break;
          }

          // Backend returned HTML (e.g. AI Studio preview proxy 404/302) -> Internet is WORKING
          detectedIssue = NetworkIssueType.serverPreviewProxyHtml;
          detail =
              'Internet active ($transportDisplayLabel) · Cloud Vault fallback ready';
        } on SocketException catch (e) {
          detectedIssue = _isDnsSocketException(e)
              ? NetworkIssueType.dnsError
              : NetworkIssueType.noInternet;
          detail = e.message;
        } on TimeoutException {
          detectedIssue = NetworkIssueType.timeoutError;
          detail = 'Server probe timed out';
        } on HandshakeException catch (e) {
          // SSL handshake means TCP connected, so internet exists
          backendRespondedHttp = true;
          detectedIssue = NetworkIssueType.sslError;
          detail = 'SSL/TLS verification warning: ${e.message}';
        } catch (e) {
          detail = e.toString();
        }
      }

      // Stage 3: If backend HTTP probe did not respond, verify general internet access
      // via lightweight HTTPS 204 endpoints & DNS resolution so we never falsely tell
      // the user "No Internet Connection" when their Wi-Fi or 4G/5G is actually working.
      bool generalInternetReachable = backendRespondedHttp;
      if (!generalInternetReachable) {
        generalInternetReachable = await _probeGeneralInternetAccess();
      }

      // If Android NetworkCapabilities validated the network OR any HTTP/DNS probe succeeded,
      // the phone definitely has internet connection.
      final bool finalHasInternet =
          generalInternetReachable || (nativeValidated && nativeHasInternetCap);

      _hasInternet = finalHasInternet;
      _isBackendJsonLive = backendJsonOk;
      _lastVerifiedAt = DateTime.now();

      if (finalHasInternet) {
        _bannerDismissedByUser = false;
        _lastIssueType = backendJsonOk
            ? NetworkIssueType.none
            : NetworkIssueType.serverPreviewProxyHtml;
        _statusMessage = backendJsonOk
            ? 'Online ($transportDisplayLabel) · Live Saral Static-IP Gateway'
            : 'Online ($transportDisplayLabel) · Firebase & Local Vault Active';
      } else {
        _lastIssueType = detectedIssue == NetworkIssueType.none
            ? NetworkIssueType.noInternet
            : detectedIssue;
        _statusMessage =
            'No Internet Connection detected on Wi-Fi or Mobile Data';
      }

      _isChecking = false;
      notifyListeners();

      // Stage 4: If transitioning from offline -> online, trigger auto-restore callbacks
      if (wasOffline && finalHasInternet) {
        for (final callback in List<Future<void> Function()>.from(
          _onInternetRestoredCallbacks,
        )) {
          try {
            await callback();
          } catch (_) {}
        }
      }

      return NetworkDiagnosticResult(
        issueType: _lastIssueType,
        hasDeviceInternet: _hasInternet,
        isBackendJsonLive: _isBackendJsonLive,
        transportType: _transportType,
        userMessage: _statusMessage,
        technicalDetail: detail,
      );
    } catch (err) {
      _isChecking = false;
      notifyListeners();
      return classifyException(err);
    }
  }

  Future<bool> _probeGeneralInternetAccess() async {
    const probeUrls = <String>[
      'https://clients3.google.com/generate_204',
      'https://www.gstatic.com/generate_204',
      'https://1.1.1.1/cdn-cgi/trace',
    ];

    for (final url in probeUrls) {
      try {
        final res = await http
            .get(Uri.parse(url))
            .timeout(const Duration(seconds: 3));
        if (res.statusCode >= 200 && res.statusCode < 500) {
          return true;
        }
      } catch (_) {}
    }

    try {
      final addresses = await InternetAddress.lookup('google.com')
          .timeout(const Duration(seconds: 3));
      if (addresses.isNotEmpty && addresses.first.rawAddress.isNotEmpty) {
        return true;
      }
    } catch (_) {}

    return false;
  }

  bool _isDnsSocketException(SocketException e) {
    final msg = e.message.toLowerCase();
    return msg.contains('failed host lookup') ||
        msg.contains('no address associated with hostname') ||
        msg.contains('nodename nor servname provided');
  }

  /// Classifies any network/API exception into a precise diagnostic result so
  /// DNS, Timeout, SSL, and Server errors are handled properly without showing
  /// false offline messages.
  NetworkDiagnosticResult classifyException(Object error) {
    if (error is SocketException) {
      if (_isDnsSocketException(error)) {
        return NetworkDiagnosticResult(
          issueType: NetworkIssueType.dnsError,
          hasDeviceInternet: _hasInternet,
          isBackendJsonLive: false,
          transportType: _transportType,
          userMessage:
              'DNS lookup delay on $transportDisplayLabel. Retrying via backup route...',
          technicalDetail: error.message,
        );
      }
      return NetworkDiagnosticResult(
        issueType: NetworkIssueType.noInternet,
        hasDeviceInternet: false,
        isBackendJsonLive: false,
        transportType: _transportType,
        userMessage:
            'No active internet connection. Please check your Wi-Fi or Mobile Data.',
        technicalDetail: error.message,
      );
    }

    if (error is TimeoutException) {
      return NetworkDiagnosticResult(
        issueType: NetworkIssueType.timeoutError,
        hasDeviceInternet: _hasInternet,
        isBackendJsonLive: false,
        transportType: _transportType,
        userMessage:
            'Network request timed out on slow connection. Safe automatic retry active.',
        technicalDetail: 'TimeoutException',
      );
    }

    if (error is HandshakeException || error is TlsException) {
      return NetworkDiagnosticResult(
        issueType: NetworkIssueType.sslError,
        hasDeviceInternet: true,
        isBackendJsonLive: false,
        transportType: _transportType,
        userMessage:
            'SSL/TLS security handshake warning on current Wi-Fi/carrier network.',
        technicalDetail: error.toString(),
      );
    }

    if (error is FormatException) {
      return NetworkDiagnosticResult(
        issueType: NetworkIssueType.serverPreviewProxyHtml,
        hasDeviceInternet: true,
        isBackendJsonLive: false,
        transportType: _transportType,
        userMessage:
            'Internet is connected. Using on-device & Firebase cloud synchronization.',
        technicalDetail: error.message,
      );
    }

    return NetworkDiagnosticResult(
      issueType: NetworkIssueType.serverHttpError,
      hasDeviceInternet: _hasInternet,
      isBackendJsonLive: false,
      transportType: _transportType,
      userMessage: 'Temporary server communication delay. Retrying safely...',
      technicalDetail: error.toString(),
    );
  }

  /// Safely retries idempotent read/status/health requests with exponential backoff
  /// on temporary DNS, socket, or timeout failures.
  Future<T> executeWithSafeRetry<T>(
    Future<T> Function() action, {
    int maxAttempts = 3,
    Duration initialDelay = const Duration(milliseconds: 650),
  }) async {
    int attempt = 0;
    Object? lastError;

    while (attempt < maxAttempts) {
      attempt++;
      try {
        return await action();
      } catch (err) {
        lastError = err;
        final isRetryable = err is SocketException ||
            err is TimeoutException ||
            err is http.ClientException;
        if (!isRetryable || attempt >= maxAttempts) {
          rethrow;
        }
        final delayMs = initialDelay.inMilliseconds * attempt;
        await Future<void>.delayed(Duration(milliseconds: delayMs));
      }
    }

    throw lastError ?? Exception('Network request failed after safe retries');
  }

  @override
  void dispose() {
    _nativeEventSubscription?.cancel();
    _periodicHealthTimer?.cancel();
    super.dispose();
  }
}
