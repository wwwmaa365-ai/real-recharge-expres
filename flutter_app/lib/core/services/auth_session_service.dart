import 'dart:async';
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

class AppUserSession {
  final String userId;
  final String fullName;
  final String mobile;
  final String email;
  final String role;
  final String authToken;

  const AppUserSession({
    required this.userId,
    required this.fullName,
    required this.mobile,
    required this.email,
    required this.role,
    this.authToken = '',
  });

  Map<String, String> authHeaders({bool jsonContentType = false}) {
    final headers = <String, String>{
      'Accept': 'application/json',
      if (jsonContentType) 'Content-Type': 'application/json',
      if (authToken.isNotEmpty) 'Authorization': 'Bearer $authToken',
    };
    return headers;
  }

  Map<String, dynamic> toJson() => {
        'userId': userId,
        'fullName': fullName,
        'mobile': mobile,
        'email': email,
        'role': role,
        'authToken': authToken,
      };

  factory AppUserSession.fromJson(
    Map<String, dynamic> json, {
    String? overrideToken,
  }) {
    return AppUserSession(
      userId: (json['userId'] ?? 'usr-sanjit-01').toString(),
      fullName: (json['fullName'] ?? 'Recharge Expres User').toString(),
      mobile: (json['mobile'] ?? '').toString(),
      email: (json['email'] ?? '').toString(),
      role: (json['role'] ?? 'customer').toString(),
      authToken: (overrideToken ?? json['authToken'] ?? '').toString(),
    );
  }
}

class AuthResult {
  final bool success;
  final String message;
  final AppUserSession? session;
  final double? walletBalance;

  const AuthResult({
    required this.success,
    required this.message,
    this.session,
    this.walletBalance,
  });
}

class AuthSessionService {
  /// Always routes through the Recharge Expres Backend Server (never directly to Saral API).
  /// Override at build time with --dart-define=BACKEND_BASE_URL=https://your-static-ip-backend
  static const String backendBaseUrl = String.fromEnvironment(
    'BACKEND_BASE_URL',
    defaultValue:
        'https://ais-pre-izl5juzittrueykhqnofao-662502369012.asia-east1.run.app',
  );

  static const String _sessionKey = 'rex_user_session_v1';
  static const String _darkModeKey = 'rex_dark_mode_v1';

  static Future<AppUserSession?> loadSavedSession() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getString(_sessionKey);
      if (raw == null || raw.isEmpty) return null;
      final decoded = jsonDecode(raw);
      if (decoded is Map<String, dynamic>) {
        return AppUserSession.fromJson(decoded);
      }
    } catch (_) {}
    return null;
  }

  static Future<void> saveSession(AppUserSession session) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_sessionKey, jsonEncode(session.toJson()));
    } catch (_) {}
  }

  static Future<void> clearSession() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove(_sessionKey);
    } catch (_) {}
  }

  static Future<bool> loadDarkMode() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      return prefs.getBool(_darkModeKey) ?? false;
    } catch (_) {
      return false;
    }
  }

  static Future<void> saveDarkMode(bool isDark) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setBool(_darkModeKey, isDark);
    } catch (_) {}
  }

  static Future<AuthResult> login({
    required String mobile,
    required String password,
  }) async {
    const retryDelays = [Duration(milliseconds: 600), Duration(milliseconds: 1400)];
    final uri = Uri.parse('$backendBaseUrl/api/mobile-auth/login');

    for (int attempt = 0; attempt <= retryDelays.length; attempt++) {
      try {
        final response = await http
            .post(
              uri,
              headers: {'Content-Type': 'application/json', 'Accept': 'application/json'},
              body: jsonEncode({
                'mobile': mobile.trim(),
                'password': password.trim(),
              }),
            )
            .timeout(const Duration(seconds: 12));

        if (response.statusCode >= 500 && attempt < retryDelays.length) {
          await Future.delayed(retryDelays[attempt]);
          continue;
        }

        final data = jsonDecode(response.body) as Map<String, dynamic>;
        if (response.statusCode == 200 &&
            data['success'] == true &&
            data['user'] is Map) {
          final userMap = Map<String, dynamic>.from(data['user'] as Map);
          final token = (data['authToken'] ?? '').toString();
          final session = AppUserSession.fromJson(userMap, overrideToken: token);
          await saveSession(session);
          final dynamic bal = userMap['walletBalance'];
          return AuthResult(
            success: true,
            message: data['message']?.toString() ?? 'Signed in successfully.',
            session: session,
            walletBalance: bal is num ? bal.toDouble() : null,
          );
        }
        return AuthResult(
          success: false,
          message: data['message']?.toString() ??
              'Sign in failed. Please check your mobile number and PIN.',
        );
      } on TimeoutException {
        if (attempt < retryDelays.length) {
          await Future.delayed(retryDelays[attempt]);
          continue;
        }
        return const AuthResult(
          success: false,
          message:
              'Connection timed out on slow internet. Please check your signal and try again.',
        );
      } catch (_) {
        if (attempt < retryDelays.length) {
          await Future.delayed(retryDelays[attempt]);
          continue;
        }
        return const AuthResult(
          success: false,
          message:
              'Unable to reach Recharge Expres server. Check your internet connection and retry.',
        );
      }
    }

    return const AuthResult(
      success: false,
      message: 'Unable to sign in right now. Please try again.',
    );
  }

  static Future<AuthResult> register({
    required String fullName,
    required String mobile,
    required String email,
    required String password,
  }) async {
    try {
      final uri = Uri.parse('$backendBaseUrl/api/mobile-auth/register');
      final response = await http
          .post(
            uri,
            headers: {'Content-Type': 'application/json', 'Accept': 'application/json'},
            body: jsonEncode({
              'fullName': fullName.trim(),
              'mobile': mobile.trim(),
              'email': email.trim(),
              'password': password.trim(),
            }),
          )
          .timeout(const Duration(seconds: 12));

      final data = jsonDecode(response.body) as Map<String, dynamic>;
      if (response.statusCode == 200 &&
          data['success'] == true &&
          data['user'] is Map) {
        final userMap = Map<String, dynamic>.from(data['user'] as Map);
        final token = (data['authToken'] ?? '').toString();
        final session = AppUserSession.fromJson(userMap, overrideToken: token);
        await saveSession(session);
        final dynamic bal = userMap['walletBalance'];
        return AuthResult(
          success: true,
          message: data['message']?.toString() ?? 'Account created successfully.',
          session: session,
          walletBalance: bal is num ? bal.toDouble() : 0.0,
        );
      }
      return AuthResult(
        success: false,
        message: data['message']?.toString() ??
            'Could not register account. Please verify your details.',
      );
    } on TimeoutException {
      return const AuthResult(
        success: false,
        message:
            'Slow network detected — registration request timed out. Please retry.',
      );
    } catch (_) {
      return const AuthResult(
        success: false,
        message:
            'No internet connection. Please connect to Wi-Fi or mobile data and try again.',
      );
    }
  }
}
