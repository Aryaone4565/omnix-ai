package com.arya.omnix

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat

class MainActivity : ComponentActivity() {
    private lateinit var webView: WebView
    private var pendingAudioRequest: PermissionRequest? = null
    private val handler = Handler(Looper.getMainLooper())

    inner class OmnixNativeBridge {
        @JavascriptInterface
        fun saveFirebaseToken(token: String) {
            if (token.length in 100..5000) {
                getSharedPreferences("omnix_live_auth", MODE_PRIVATE)
                    .edit().putString("firebase_id_token", token).apply()
            }
        }

        @JavascriptInterface
        fun openLive() {
            runOnUiThread {
                startActivity(Intent(this@MainActivity, LiveActivity::class.java))
            }
        }
    }

    private val audioPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            val request = pendingAudioRequest
            pendingAudioRequest = null
            if (request == null) return@registerForActivityResult
            if (granted && request.resources.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) {
                request.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))
            } else request.deny()
        }

    @SuppressLint("SetJavaScriptEnabled", "JavascriptInterface")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        webView = WebView(this)
        webView.setBackgroundColor(android.graphics.Color.rgb(9, 11, 16))
        webView.settings.javaScriptEnabled = true
        webView.settings.domStorageEnabled = true
        webView.settings.mediaPlaybackRequiresUserGesture = true
        webView.settings.allowFileAccess = false
        webView.settings.allowContentAccess = false
        webView.addJavascriptInterface(OmnixNativeBridge(), "OmnixNative")

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val uri = request.url
                if (uri.scheme == "omnix" && uri.host == "browser") {
                    val target = runCatching { Uri.parse(uri.getQueryParameter("url")) }.getOrNull()
                    if (target?.scheme == "https" && !target.host.isNullOrBlank()) {
                        startActivity(Intent(this@MainActivity, BrowserActivity::class.java).putExtra(BrowserActivity.EXTRA_URL, target.toString()))
                    }
                    return true
                }
                if (uri.scheme == "https" && uri.host == "aryaone4565.github.io") return false
                if (uri.scheme == "https" || uri.scheme == "http") {
                    runCatching { startActivity(Intent(Intent.ACTION_VIEW, uri)) }
                    return true
                }
                return true
            }

            override fun onPageFinished(view: WebView, url: String) {
                super.onPageFinished(view, url)
                if (Uri.parse(url).host != "aryaone4565.github.io") return
                val script = """
                    (function(){
                      function syncToken(){
                        if(typeof window.omnixGetIdToken==='function'){
                          window.omnixGetIdToken().then(function(t){
                            if(window.OmnixNative) window.OmnixNative.saveFirebaseToken(t);
                          }).catch(function(){});
                        }
                        if(!document.getElementById('omnix-native-live')){
                          var b=document.createElement('button');
                          b.id='omnix-native-live';
                          b.textContent='✳ LIVE';
                          b.setAttribute('aria-label','Open OMNIX Live');
                          b.style.cssText='position:fixed;z-index:2147483000;right:18px;bottom:22px;border:0;border-radius:24px;padding:13px 18px;background:#7254df;color:white;font:600 14px system-ui;box-shadow:0 5px 20px #0003;';
                          b.onclick=function(){if(window.OmnixNative)window.OmnixNative.openLive();};
                          document.body.appendChild(b);
                        }
                      }
                      syncToken();
                      setTimeout(syncToken,1200);
                      setTimeout(syncToken,3500);\n                      setInterval(syncToken,30000);
                    })();
                """.trimIndent()
                view.evaluateJavascript(script, null)
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest) {
                runOnUiThread {
                    val allowedOrigin = request.origin.host == "aryaone4565.github.io"
                    val audioOnly = request.resources.all { it == PermissionRequest.RESOURCE_AUDIO_CAPTURE }
                    if (!allowedOrigin || !audioOnly) {
                        request.deny()
                        return@runOnUiThread
                    }
                    if (ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                        request.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))
                    } else {
                        pendingAudioRequest?.deny()
                        pendingAudioRequest = request
                        audioPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
                    }
                }
            }
        }

        setContentView(webView)
        if (savedInstanceState == null) webView.loadUrl("https://aryaone4565.github.io/omnix-ai/")
        else webView.restoreState(savedInstanceState)
    }

    override fun onSaveInstanceState(outState: Bundle) {
        webView.saveState(outState)
        super.onSaveInstanceState(outState)
    }

    @Deprecated("Deprecated in Android API; retained for WebView back navigation")
    override fun onBackPressed() {
        if (::webView.isInitialized && webView.canGoBack()) webView.goBack() else super.onBackPressed()
    }

    override fun onDestroy() {
        handler.removeCallbacksAndMessages(null)
        if (::webView.isInitialized) webView.destroy()
        super.onDestroy()
    }
}
