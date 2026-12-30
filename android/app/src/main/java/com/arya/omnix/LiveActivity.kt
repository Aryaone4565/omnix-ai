package com.arya.omnix

import android.app.Activity
import android.content.Intent
import android.media.projection.MediaProjectionManager
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.speech.RecognizerIntent
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import android.os.Handler
import android.os.Looper
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import java.io.File
import java.util.Locale
import java.util.concurrent.Executors

class LiveActivity : ComponentActivity() {
    private lateinit var status: TextView
    private lateinit var answer: TextView
    private lateinit var question: EditText
    private lateinit var draft: EditText
    private lateinit var phoneNumber: EditText
    private val io = Executors.newSingleThreadExecutor()
    private val captureLauncher = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        if (result.resultCode == Activity.RESULT_OK && result.data != null) {
            val intent = Intent(this, ScreenCaptureService::class.java).apply {
                action = ScreenCaptureService.ACTION_START
                putExtra(ScreenCaptureService.EXTRA_RESULT_CODE, result.resultCode)
                putExtra(ScreenCaptureService.EXTRA_RESULT_DATA, result.data)
            }
            ContextCompat.startForegroundService(this, intent)
            status.text = "● Sharing started. Enable the orb, resume capture, then switch to the app you want OMNIX to inspect."
        } else {
            status.text = "Screen sharing was not started."
        }
    }
    private val speechLauncher = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        if (result.resultCode == Activity.RESULT_OK) {
            val spoken = result.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull()
            if (!spoken.isNullOrBlank()) question.setText(spoken)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = android.graphics.Color.WHITE
        window.navigationBarColor = android.graphics.Color.WHITE
        window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(18), dp(20), dp(18))
            setBackgroundColor(0xFFFFFFFF.toInt())
        }
        val top = LinearLayout(this).apply { gravity = Gravity.CENTER_VERTICAL }
        val title = TextView(this).apply {
            text = "✳  OMNIX LIVE"
            textSize = 22f
            setTextColor(0xFF111111.toInt())
        }
        val close = Button(this).apply {
            text = "Close"
            isAllCaps = false
            setOnClickListener { finish() }
        }
        top.addView(title, LinearLayout.LayoutParams(0, -2, 1f))
        top.addView(close)
        root.addView(top)

        status = TextView(this).apply {
            text = "Screen sharing is off"
            textSize = 13f
            setTextColor(0xFF555555.toInt())
            setPadding(0, dp(12), 0, dp(12))
        }
        root.addView(status)
        val share = Button(this).apply {
            text = "Start screen sharing"
            isAllCaps = false
            setOnClickListener {
                val manager = getSystemService(MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
                captureLauncher.launch(manager.createScreenCaptureIntent())
            }
        }
        root.addView(share, match())
        root.addView(Button(this).apply {
            text = "Resume screen capture"
            isAllCaps = false
            setOnClickListener {
                startService(Intent(this@LiveActivity, ScreenCaptureService::class.java).setAction(ScreenCaptureService.ACTION_RESUME))
                status.text = "Capturing screen. Switch to another app; tap the OMNIX orb to freeze its screen for analysis."
            }
        }, match())

        root.addView(Button(this).apply {
            text = "Pause screen capture"
            isAllCaps = false
            setOnClickListener {
                startService(Intent(this@LiveActivity, ScreenCaptureService::class.java).setAction(ScreenCaptureService.ACTION_FREEZE))
                status.text = "Screen capture paused. Resume it when you want OMNIX to see updated content."
            }
        }, match())

        question = EditText(this).apply {
            hint = "Ask OMNIX about your screen…"
            textSize = 15f
            minLines = 2
            setTextColor(0xFF111111.toInt())
        }
        root.addView(question, LinearLayout.LayoutParams(-1, dp(92)).apply { topMargin = dp(14) })

        val controls = LinearLayout(this).apply { gravity = Gravity.CENTER_VERTICAL }
        controls.addView(Button(this).apply {
            text = "🎙 Speak"
            isAllCaps = false
            setOnClickListener {
                val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                    putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                    putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale.getDefault())
                    putExtra(RecognizerIntent.EXTRA_PROMPT, "Ask OMNIX about your screen")
                }
                runCatching { speechLauncher.launch(intent) }.onFailure { status.text = "Speech recognition is unavailable." }
            }
        }, LinearLayout.LayoutParams(0, dp(48), 1f))
        controls.addView(Button(this).apply {
            text = "Analyse screen"
            isAllCaps = false
            setOnClickListener { analyseScreen() }
        }, LinearLayout.LayoutParams(0, dp(48), 1f).apply { leftMargin = dp(8) })
        root.addView(controls)

        answer = TextView(this).apply {
            text = "OMNIX's screen analysis will appear here."
            textSize = 15f
            setTextColor(0xFF202020.toInt())
            setPadding(dp(12), dp(12), dp(12), dp(12))
            setBackgroundColor(0xFFF5F5F7.toInt())
        }
        val scroll = ScrollView(this)
        scroll.addView(answer)
        root.addView(scroll, LinearLayout.LayoutParams(-1, 0, 1f).apply { topMargin = dp(14) })
        root.addView(Button(this).apply {
            text = "Use OMNIX answer as draft"
            isAllCaps = false
            setOnClickListener { draft.setText(answer.text.toString()) }
        }, match())

        val draftTitle = TextView(this).apply {
            text = "Text to enter into the currently focused field"
            textSize = 13f
            setTextColor(0xFF555555.toInt())
        }
        root.addView(draftTitle)
        draft = EditText(this).apply {
            hint = "Review and edit text before typing"
            textSize = 14f
            minLines = 2
            setTextColor(0xFF111111.toInt())
        }
        root.addView(draft, LinearLayout.LayoutParams(-1, dp(82)))
        val actions = LinearLayout(this).apply { gravity = Gravity.CENTER_VERTICAL }
        actions.addView(Button(this).apply {
            text = "Enable typing"
            isAllCaps = false
            setOnClickListener {
                startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
                status.text = "Enable OMNIX Live in Android Accessibility settings, then return here."
            }
        }, LinearLayout.LayoutParams(0, dp(48), 1f))
        actions.addView(Button(this).apply {
            text = "Type text"
            isAllCaps = false
            setOnClickListener {
                val value = draft.text.toString()
                if (value.isBlank()) {
                    status.text = "Enter and review text first."
                } else {
                    status.text = "Returning to the previous app and entering your reviewed text…"
                    finish()
                    Handler(Looper.getMainLooper()).postDelayed({
                        val typed = LiveAccessibilityService.typeIntoFocusedField(value)
                        Toast.makeText(
                            applicationContext,
                            if (typed) "Text entered. Review it before sending." else "Could not find an editable field. Focus a text box and try again.",
                            Toast.LENGTH_LONG
                        ).show()
                    }, 650)
                }
            }
        }, LinearLayout.LayoutParams(0, dp(48), 1f).apply { leftMargin = dp(8) })
        root.addView(actions)

        phoneNumber = EditText(this).apply {
            hint = "Phone number (optional)"
            textSize = 14f
            inputType = android.text.InputType.TYPE_CLASS_PHONE
            setTextColor(0xFF111111.toInt())
        }
        root.addView(phoneNumber, LinearLayout.LayoutParams(-1, dp(52)).apply { topMargin = dp(6) })
        root.addView(Button(this).apply {
            text = "Open dialler"
            isAllCaps = false
            setOnClickListener {
                val number = phoneNumber.text.toString().trim()
                if (number.isBlank()) status.text = "Enter a phone number first."
                else runCatching {
                    startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + Uri.encode(number))))
                }.onFailure { status.text = "The phone dialler is unavailable." }
            }
        }, match())

        val bottom = LinearLayout(this).apply { gravity = Gravity.CENTER_VERTICAL }
        bottom.addView(Button(this).apply {
            text = "Show floating orb"
            isAllCaps = false
            setOnClickListener { enableOverlay() }
        }, LinearLayout.LayoutParams(0, dp(48), 1f))
        bottom.addView(Button(this).apply {
            text = "Stop sharing"
            isAllCaps = false
            setOnClickListener {
                stopService(Intent(this@LiveActivity, ScreenCaptureService::class.java).setAction(ScreenCaptureService.ACTION_STOP))
                status.text = "Screen sharing stopped."
            }
        }, LinearLayout.LayoutParams(0, dp(48), 1f).apply { leftMargin = dp(8) })
        root.addView(bottom)
        setContentView(root)
    }

    private fun analyseScreen() {
        val frame = File(cacheDir, ScreenCaptureService.FRAME_FILE)
        if (!frame.exists() || frame.length() < 100) {
            status.text = "Start screen sharing and wait for a frame first."
            return
        }
        val prompt = question.text.toString().trim().ifBlank { "Describe the visible screen and identify useful next steps." }
        status.text = "Analysing the current screen…"
        answer.text = "Working…"
        io.execute {
            val result = LiveRepository.analyse(this, frame, prompt)
            runOnUiThread {
                answer.text = result
                status.text = if (result.startsWith("OMNIX could not")) "Analysis failed." else "Analysis complete. Screen sharing remains under your control."
                if (draft.text.isNullOrBlank()) draft.setText("")
            }
        }
    }

    private fun enableOverlay() {
        if (!Settings.canDrawOverlays(this)) {
            startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName")))
            status.text = "Allow display over other apps, then tap Show floating orb again."
        } else {
            startService(Intent(this, LiveOverlayService::class.java))
            status.text = "Floating OMNIX orb enabled. Tap it to return to Live."
        }
    }

    override fun onDestroy() {
        io.shutdown()
        super.onDestroy()
    }

    private fun match() = LinearLayout.LayoutParams(-1, dp(48))
    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()
}
