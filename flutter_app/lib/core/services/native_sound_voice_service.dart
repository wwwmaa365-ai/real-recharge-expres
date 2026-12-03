import 'package:flutter/services.dart';
import 'package:shared_preferences/shared_preferences.dart';

class NativeSoundVoiceService {
  static const MethodChannel _channel = MethodChannel(
    'com.recharge.expresdev/audio_voice',
  );
  static const String _soundEnabledKey = 'rex_sound_enabled';
  static const String _voiceEnabledKey = 'rex_voice_enabled';
  static const String _voiceLanguageKey = 'rex_voice_lang';

  static bool soundEnabled = true;
  static bool voiceEnabled = true;
  static String voiceLanguage = 'en-IN';

  static Future<void> loadPreferences() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      soundEnabled = prefs.getBool(_soundEnabledKey) ?? true;
      voiceEnabled = prefs.getBool(_voiceEnabledKey) ?? true;
      voiceLanguage = prefs.getString(_voiceLanguageKey) ?? 'en-IN';
    } catch (_) {
      soundEnabled = true;
      voiceEnabled = true;
      voiceLanguage = 'en-IN';
    }
  }

  static Future<void> setSoundEnabled(bool enabled) async {
    soundEnabled = enabled;
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setBool(_soundEnabledKey, enabled);
    } catch (_) {}
  }

  static Future<void> setVoiceEnabled(bool enabled) async {
    voiceEnabled = enabled;
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setBool(_voiceEnabledKey, enabled);
    } catch (_) {}
  }

  static Future<void> setVoiceLanguage(String lang) async {
    voiceLanguage = lang;
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_voiceLanguageKey, lang);
    } catch (_) {}
  }

  static Future<void> playTransactionSuccess({double? amount}) async {
    await playRechargeSuccess(
      amount: amount ?? 0,
      operatorName: 'Zeropoisa',
    );
  }

  static Future<void> playTransactionFailure({String? reason}) async {
    await playRechargeFailed();
  }

  static Future<void> playTransactionPending({double? amount}) async {
    await playRechargePending();
  }

  static Future<void> playWalletCreditAlert({double? amount}) async {
    await announceWalletMoneyReceived(
      creditedAmount: amount ?? 0,
      updatedBalance: amount ?? 0,
    );
  }

  static Future<void> playRechargeSuccess({
    required double amount,
    required String operatorName,
  }) async {
    try {
      HapticFeedback.mediumImpact();
      if (soundEnabled) {
        await _channel.invokeMethod('playSuccessSound');
      }
      if (voiceEnabled && amount > 0) {
        final String cleanAmt = amount == amount.roundToDouble()
            ? amount.toInt().toString()
            : amount.toStringAsFixed(2);
        await _channel.invokeMethod('speakVoice', {
          'message':
              'Zeropoisa Expres! Recharge of rupees $cleanAmt for $operatorName is successful.',
        });
      }
    } catch (_) {}
  }

  static Future<void> playRechargeFailed() async {
    try {
      HapticFeedback.heavyImpact();
      if (soundEnabled) {
        await _channel.invokeMethod('playFailedSound');
      }
    } catch (_) {}
  }

  static Future<void> playRechargePending() async {
    try {
      HapticFeedback.selectionClick();
      if (soundEnabled) {
        await _channel.invokeMethod('playPendingSound');
      }
    } catch (_) {}
  }

  static Future<void> announceWalletMoneyReceived({
    required double creditedAmount,
    required double updatedBalance,
  }) async {
    if (creditedAmount <= 0) return;
    try {
      HapticFeedback.mediumImpact();
      if (soundEnabled) {
        await _channel.invokeMethod('playSuccessSound');
      }
      if (voiceEnabled) {
        final String cleanCredit =
            creditedAmount == creditedAmount.roundToDouble()
                ? creditedAmount.toInt().toString()
                : creditedAmount.toStringAsFixed(2);
        await _channel.invokeMethod('speakVoice', {
          'message':
              'Rupees $cleanCredit received in your Zeropoisa wallet.',
        });
      }
    } catch (_) {}
  }
}
