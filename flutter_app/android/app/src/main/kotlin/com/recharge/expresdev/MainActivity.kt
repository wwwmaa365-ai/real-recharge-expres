package com.recharge.expresdev

import android.content.Context
import android.media.AudioManager
import android.media.ToneGenerator
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.tts.TextToSpeech
import android.view.Display
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.EventChannel
import io.flutter.plugin.common.MethodChannel
import java.util.Locale

class MainActivity : FlutterActivity(), TextToSpeech.OnInitListener {
    private val audioChannelName = "com.recharge.expresdev/audio_voice"
    private val networkMethodChannelName = "com.recharge.expresdev/network_info"
    private val networkEventChannelName = "com.recharge.expresdev/network_events"

    private var textToSpeech: TextToSpeech? = null
    private var ttsReady = false
    private val mainHandler = Handler(Looper.getMainLooper())

    private var connectivityManager: ConnectivityManager? = null
    private var networkCallback: ConnectivityManager.NetworkCallback? = null
    private var networkEventSink: EventChannel.EventSink? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableHighestRefreshRateSafely()
        initTextToSpeechSafely()
        registerNativeNetworkCallbackSafely()
    }

    /**
     * Inspects real Android ConnectivityManager + NetworkCapabilities across Wi-Fi,
     * Mobile Data (4G/5G/VoLTE), Ethernet, and VPN without false offline reports.
     */
    private fun queryAndroidNetworkStatus(): Map<String, Any> {
        try {
            val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
                ?: return mapOf(
                    "hasTransport" to true,
                    "hasInternetCapability" to true,
                    "isValidated" to true,
                    "transport" to "unknown"
                )

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                val activeNetwork = cm.activeNetwork
                val caps = if (activeNetwork != null) cm.getNetworkCapabilities(activeNetwork) else null

                if (caps != null) {
                    val hasWifi = caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
                    val hasCellular = caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)
                    val hasEthernet = caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)
                    val hasVpn = caps.hasTransport(NetworkCapabilities.TRANSPORT_VPN)
                    val hasInternetCap = caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                    val isValidated = caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)
                    val hasAnyTransport = hasWifi || hasCellular || hasEthernet || hasVpn || hasInternetCap

                    val transportName = when {
                        hasWifi -> "wifi"
                        hasCellular -> "mobile"
                        hasEthernet -> "ethernet"
                        hasVpn -> "vpn"
                        hasInternetCap -> "online"
                        else -> "none"
                    }

                    return mapOf(
                        "hasTransport" to hasAnyTransport,
                        "hasInternetCapability" to hasInternetCap,
                        "isValidated" to isValidated,
                        "transport" to transportName
                    )
                }

                // Fallback: check all networks in case activeNetwork is briefly switching (e.g. Wi-Fi <-> 5G handover)
                @Suppress("DEPRECATION")
                for (net in cm.allNetworks) {
                    val c = cm.getNetworkCapabilities(net) ?: continue
                    if (c.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)) {
                        val t = when {
                            c.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> "wifi"
                            c.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> "mobile"
                            else -> "online"
                        }
                        return mapOf(
                            "hasTransport" to true,
                            "hasInternetCapability" to true,
                            "isValidated" to c.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED),
                            "transport" to t
                        )
                    }
                }

                return mapOf(
                    "hasTransport" to false,
                    "hasInternetCapability" to false,
                    "isValidated" to false,
                    "transport" to "none"
                )
            } else {
                @Suppress("DEPRECATION")
                val info = cm.activeNetworkInfo
                @Suppress("DEPRECATION")
                val connected = info != null && info.isConnectedOrConnecting
                return mapOf(
                    "hasTransport" to connected,
                    "hasInternetCapability" to connected,
                    "isValidated" to connected,
                    "transport" to if (connected) "online" else "none"
                )
            }
        } catch (_: Throwable) {
            // Never falsely block the user if OEM restricts ConnectivityManager
            return mapOf(
                "hasTransport" to true,
                "hasInternetCapability" to true,
                "isValidated" to true,
                "transport" to "unknown"
            )
        }
    }

    private fun emitNetworkStatusToFlutter() {
        mainHandler.post {
            try {
                networkEventSink?.success(queryAndroidNetworkStatus())
            } catch (_: Throwable) {
            }
        }
    }

    private fun registerNativeNetworkCallbackSafely() {
        try {
            val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager ?: return
            connectivityManager = cm
            val callback = object : ConnectivityManager.NetworkCallback() {
                override fun onAvailable(network: Network) {
                    emitNetworkStatusToFlutter()
                }

                override fun onCapabilitiesChanged(
                    network: Network,
                    networkCapabilities: NetworkCapabilities
                ) {
                    emitNetworkStatusToFlutter()
                }

                override fun onLost(network: Network) {
                    // Delay 350ms to allow seamless Wi-Fi <-> Mobile Data handover
                    mainHandler.postDelayed({ emitNetworkStatusToFlutter() }, 350L)
                }
            }
            networkCallback = callback
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                cm.registerDefaultNetworkCallback(callback)
            } else {
                val req = NetworkRequest.Builder()
                    .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                    .build()
                cm.registerNetworkCallback(req, callback)
            }
        } catch (_: Throwable) {
            // Safe fallback if callback registration fails
        }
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

        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, audioChannelName)
            .setMethodCallHandler { call, result ->
                when (call.method) {
                    "playSuccessSound" -> {
                        playExpressTrainSuccessAudio()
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

        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, networkMethodChannelName)
            .setMethodCallHandler { call, result ->
                when (call.method) {
                    "getNetworkStatus" -> result.success(queryAndroidNetworkStatus())
                    else -> result.notImplemented()
                }
            }

        EventChannel(flutterEngine.dartExecutor.binaryMessenger, networkEventChannelName)
            .setStreamHandler(object : EventChannel.StreamHandler {
                override fun onListen(arguments: Any?, events: EventChannel.EventSink?) {
                    networkEventSink = events
                    emitNetworkStatusToFlutter()
                }

                override fun onCancel(arguments: Any?) {
                    networkEventSink = null
                }
            })
    }

    /**
     * Synthesizes the signature "RECHARGE EXPRES" Train Horn (dual-tone F#4+A4+C#5 chord),
     * rhythmic track chug ("chuk-chuk-chuk"), and station-arrival celebration chime using
     * Android AudioTrack PCM synthesis (with ToneGenerator fallback).
     */
    private fun playExpressTrainSuccessAudio() {
        Thread {
            try {
                val sampleRate = 22050
                val durationSec = 1.45
                val totalSamples = (sampleRate * durationSec).toInt()
                val pcm = ShortArray(totalSamples)

                for (i in 0 until totalSamples) {
                    val t = i.toDouble() / sampleRate
                    var sample = 0.0

                    // 1. Express Train Dual-Tone Horn Blasts (0.02..0.24s and 0.29..0.68s)
                    val inBlast1 = t in 0.02..0.24
                    val inBlast2 = t in 0.29..0.68
                    if (inBlast1 || inBlast2) {
                        val env = if (inBlast1) {
                            Math.min(1.0, (t - 0.02) / 0.025) * Math.min(1.0, (0.24 - t) / 0.03)
                        } else {
                            Math.min(1.0, (t - 0.29) / 0.025) * Math.min(1.0, (0.68 - t) / 0.04)
                        }
                        val h1 = Math.sin(2.0 * Math.PI * 370.0 * t)
                        val h2 = Math.sin(2.0 * Math.PI * 440.0 * t)
                        val h3 = Math.sin(2.0 * Math.PI * 554.37 * t)
                        val overtone = 0.35 * Math.sin(2.0 * Math.PI * 740.0 * t)
                        sample += env * 0.24 * (h1 + 0.85 * h2 + 0.7 * h3 + overtone)
                    }

                    // 2. Track Chug Rhythm ("chuk-chuk-chuk-chuk" bursts every 0.11s)
                    if (t in 0.04..1.18) {
                        val chugPhase = (t - 0.04) % 0.105
                        if (chugPhase < 0.055) {
                            val chugEnv = Math.exp(-chugPhase * 42.0)
                            val pseudoNoise = Math.sin(i * 12.9898) * 43758.5453
                            val white = (pseudoNoise - Math.floor(pseudoNoise)) * 2.0 - 1.0
                            sample += white * chugEnv * 0.22
                        }
                    }

                    // 3. Station Arrival Success Chime Arpeggio (0.70..1.40s)
                    val notes = doubleArrayOf(523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98)
                    for (nIdx in notes.indices) {
                        val nStart = 0.70 + nIdx * 0.075
                        if (t >= nStart && t < nStart + 0.38) {
                            val dt = t - nStart
                            val env = Math.min(1.0, dt / 0.012) * Math.exp(-dt * 6.5)
                            sample += env * 0.26 * Math.sin(2.0 * Math.PI * notes[nIdx] * t)
                        }
                    }

                    val clamped = sample.coerceIn(-0.95, 0.95)
                    pcm[i] = (clamped * Short.MAX_VALUE).toInt().toShort()
                }

                val track = android.media.AudioTrack(
                    AudioManager.STREAM_MUSIC,
                    sampleRate,
                    android.media.AudioFormat.CHANNEL_OUT_MONO,
                    android.media.AudioFormat.ENCODING_PCM_16BIT,
                    pcm.size * 2,
                    android.media.AudioTrack.MODE_STATIC
                )
                track.write(pcm, 0, pcm.size)
                track.play()
                mainHandler.postDelayed({
                    try {
                        track.stop()
                        track.release()
                    } catch (_: Throwable) {
                    }
                }, 1650L)
            } catch (_: Throwable) {
                playToneSequence(
                    listOf(
                        Pair(ToneGenerator.TONE_PROP_BEEP, 130),
                        Pair(ToneGenerator.TONE_PROP_ACK, 220)
                    )
                )
            }
        }.start()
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
            val cb = networkCallback
            if (cb != null) {
                connectivityManager?.unregisterNetworkCallback(cb)
            }
        } catch (_: Throwable) {
        }
        try {
            textToSpeech?.stop()
            textToSpeech?.shutdown()
        } catch (_: Throwable) {
        }
        super.onDestroy()
    }
}
