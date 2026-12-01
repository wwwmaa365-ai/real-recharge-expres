package com.recharge.expresdev

import android.media.AudioManager
import android.media.ToneGenerator
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.tts.TextToSpeech
import android.view.Display
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import java.util.Locale

class MainActivity : FlutterActivity(), TextToSpeech.OnInitListener {
    private val channelName = "com.recharge.expresdev/audio_voice"
    private var textToSpeech: TextToSpeech? = null
    private var ttsReady = false
    private val mainHandler = Handler(Looper.getMainLooper())

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableHighestRefreshRateSafely()
        initTextToSpeechSafely()
    }

    /**
     * Enables 60Hz / 90Hz / 120Hz smooth display refresh rate on compatible Android phones
     * without crashing on devices that restrict display mode switching.
     */
    private fun enableHighestRefreshRateSafely() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                val display: Display? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    this.display
                } else {
                    @Suppress("DEPRECATION")
                    windowManager?.defaultDisplay
                }
                if (display != null) {
                    val currentMode = display.mode
                    val bestMode = display.supportedModes
                        .filter {
                            it.physicalWidth == currentMode.physicalWidth &&
                                it.physicalHeight == currentMode.physicalHeight
                        }
                        .maxByOrNull { it.refreshRate }
                    if (bestMode != null && bestMode.modeId != currentMode.modeId) {
                        val lp = window.attributes
                        lp.preferredDisplayModeId = bestMode.modeId
                        window.attributes = lp
                    }
                }
            }
        } catch (_: Throwable) {
            // Safe fallback to device default refresh rate
        }
    }

    private fun initTextToSpeechSafely() {
        try {
            textToSpeech = TextToSpeech(applicationContext, this)
        } catch (_: Throwable) {
            ttsReady = false
        }
    }

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) {
            try {
                val tts = textToSpeech ?: return
                val indiaLocale = Locale.Builder()
                    .setLanguage("en")
                    .setRegion("IN")
                    .build()
                val inResult = tts.setLanguage(indiaLocale)
                if (inResult == TextToSpeech.LANG_MISSING_DATA ||
                    inResult == TextToSpeech.LANG_NOT_SUPPORTED
                ) {
                    tts.setLanguage(Locale.US)
                }
                tts.setSpeechRate(0.95f)
                tts.setPitch(1.02f)
                ttsReady = true
            } catch (_: Throwable) {
                ttsReady = false
            }
        }
    }

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, channelName)
            .setMethodCallHandler { call, result ->
                when (call.method) {
                    "playSuccessSound" -> {
                        playToneSequence(
                            listOf(
                                Pair(ToneGenerator.TONE_PROP_BEEP, 130),
                                Pair(ToneGenerator.TONE_PROP_ACK, 220)
                            )
                        )
                        result.success(true)
                    }
                    "playFailedSound" -> {
                        playToneSequence(
                            listOf(
                                Pair(ToneGenerator.TONE_PROP_NACK, 260)
                            )
                        )
                        result.success(true)
                    }
                    "playPendingSound" -> {
                        playToneSequence(
                            listOf(
                                Pair(ToneGenerator.TONE_PROP_BEEP2, 160)
                            )
                        )
                        result.success(true)
                    }
                    "speakVoice" -> {
                        val message = call.argument<String>("message") ?: ""
                        speakSafely(message)
                        result.success(true)
                    }
                    else -> result.notImplemented()
                }
            }
    }

    private fun playToneSequence(tones: List<Pair<Int, Int>>) {
        try {
            val toneGen = ToneGenerator(AudioManager.STREAM_NOTIFICATION, 85)
            var delayMs = 0L
            for ((toneType, durationMs) in tones) {
                val startAt = delayMs
                mainHandler.postDelayed({
                    try {
                        toneGen.startTone(toneType, durationMs)
                    } catch (_: Throwable) {
                    }
                }, startAt)
                delayMs += durationMs + 70L
            }
            mainHandler.postDelayed({
                try {
                    toneGen.release()
                } catch (_: Throwable) {
                }
            }, delayMs + 250L)
        } catch (_: Throwable) {
            // Device muted or audio hardware unavailable — never crash
        }
    }

    private fun speakSafely(message: String) {
        if (message.isBlank() || !ttsReady) return
        try {
            val tts = textToSpeech ?: return
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                tts.speak(message, TextToSpeech.QUEUE_FLUSH, null, "rex_voice_${System.currentTimeMillis()}")
            } else {
                @Suppress("DEPRECATION")
                tts.speak(message, TextToSpeech.QUEUE_FLUSH, null)
            }
        } catch (_: Throwable) {
            // Ignore TTS failure gracefully
        }
    }

    override fun onDestroy() {
        try {
            textToSpeech?.stop()
            textToSpeech?.shutdown()
        } catch (_: Throwable) {
        }
        super.onDestroy()
    }
}
