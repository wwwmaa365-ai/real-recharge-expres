import 'package:flutter/services.dart';
import 'package:shared_preferences/shared_preferences.dart';

class NativeSoundVoiceService {
  static const MethodChannel _channel = MethodChannel(
    'com.recharge.expresdev/audio_voice',
  );
  static const String _soundEnabledKey = 'rex_sound_enabled';
  static const String _voiceEnabledKey = 'rex_voice_enabled';

  static bool soundEnabled = true;
  static bool voiceEnabled = true;

  static Future<void> loadPreferences() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      soundEnabled = prefs.getBool(_soundEnabledKey) ?? true;
      voiceEnabled = prefs.getBool(_voiceEnabledKey) ?? true;
    } catch (_) {
      soundEnabled = true;
      voiceEnabled = true;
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

  static Future<void> playRechargeSuccess({
    required double amount,
    required String operatorName,
  }) async {
    try {
      HapticFeedback.mediumImpact();
      if (soundEnabled) {
        await _channel.invokeMethod('playSuccessSound');
      }
      if (voiceEnabled) {
        final String cleanAmt = amount == amount.roundToDouble()
            ? amount.toInt().toString()
            : amount.toStringAsFixed(2);
        await _channel.invokeMethod('speakVoice', {
          'message':
              'Recharge of rupees $cleanAmt for $operatorName is successful.',
        });
      }
    } catch (_) {
      // Never crash on devices without audio/TTS hardware
    }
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
        final String cleanBal =
            updatedBalance == updatedBalance.roundToDouble()
                ? updatedBalance.toInt().toString()
                : updatedBalance.toStringAsFixed(2);
        await _channel.invokeMethod('speakVoice', {
          'message':
              'Rupees $cleanCredit received in your Recharge Expres wallet. Updated balance is rupees $cleanBal.',
        });
      }
    } catch (_) {}
  }
}
