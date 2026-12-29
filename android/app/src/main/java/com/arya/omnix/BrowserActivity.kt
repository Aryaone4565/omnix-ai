package com.arya.omnix
import android.annotation.SuppressLint
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.view.inputmethod.EditorInfo
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.*
import androidx.activity.ComponentActivity
class BrowserActivity:ComponentActivity(){
 private lateinit var web:WebView; private lateinit var address:EditText; private lateinit var bar:ProgressBar
 @SuppressLint("SetJavaScriptEnabled")
 override fun onCreate(savedInstanceState:Bundle?){super.onCreate(savedInstanceState)
 window.statusBarColor=Color.rgb(9,11,18);window.navigationBarColor=Color.rgb(9,11,18)
 val root=LinearLayout(this).apply{orientation=LinearLayout.VERTICAL;setBackgroundColor(Color.rgb(9,11,18))}
 val top=LinearLayout(this).apply{orientation=LinearLayout.VERTICAL;setPadding(10,8,10,8);setBackgroundColor(Color.rgb(17,23,38))}
 val brand=TextView(this).apply{text="✳ OMNIX HUB";textSize=16f;setTextColor(-1);setPadding(5,5,5,8)}
 val row=LinearLayout(this).apply{gravity=Gravity.CENTER_VERTICAL}
 fun btn(t:String,fn:()->Unit)=Button(this).apply{text=t;textSize=12f;isAllCaps=false;setTextColor(-1);setBackgroundColor(Color.rgb(42,48,69));setOnClickListener{fn()}}
 address=EditText(this).apply{singleLine=true;textSize=13f;setTextColor(-1);setHintTextColor(Color.LTGRAY);hint="Search or enter website";setPadding(10,0,10,0);setBackgroundColor(Color.rgb(34,42,61));imeOptions=EditorInfo.IME_ACTION_GO;setOnEditorActionListener{_,a,_->if(a==EditorInfo.IME_ACTION_GO){go(text.toString());true}else false}}
 row.addView(btn("‹"){if(::web.isInitialized&&web.canGoBack())web.goBack()},LinearLayout.LayoutParams(dp(38),dp(42)))
 row.addView(btn("›"){if(::web.isInitialized&&web.canGoForward())web.goForward()},LinearLayout.LayoutParams(dp(38),dp(42)))
 row.addView(address,LinearLayout.LayoutParams(0,dp(42),1f));row.addView(btn("↻"){web.reload()},LinearLayout.LayoutParams(dp(42),dp(42)))
 top.addView(brand);top.addView(row);root.addView(top)
 bar=ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal).apply{max=100;progressTintList=android.content.res.ColorStateList.valueOf(Color.rgb(155,131,255));visibility=View.GONE}
 root.addView(bar,LinearLayout.LayoutParams(-1,dp(3)))
 web=WebView(this).apply{setBackgroundColor(-1);settings.javaScriptEnabled=true;settings.domStorageEnabled=true;settings.javaScriptCanOpenWindowsAutomatically=false;settings.setSupportMultipleWindows(false);settings.mediaPlaybackRequiresUserGesture=true;settings.allowFileAccess=false;settings.allowContentAccess=false;settings.safeBrowsingEnabled=true}
 CookieManager.getInstance().setAcceptCookie(true);CookieManager.getInstance().setAcceptThirdPartyCookies(web,true)
 web.webViewClient=object:WebViewClient(){override fun shouldOverrideUrlLoading(v:WebView,r:WebResourceRequest):Boolean{val u=r.url;if(u.scheme=="https")return false;if(u.scheme=="http"||u.scheme=="mailto"||u.scheme=="tel"||u.scheme=="intent"){runCatching{startActivity(Intent(Intent.ACTION_VIEW,u))};return true};return true}}
 web.webChromeClient=object:WebChromeClient(){override fun onProgressChanged(v:WebView,p:Int){bar.progress=p;bar.visibility=if(p in 1..99)View.VISIBLE else View.GONE};override fun onReceivedTitle(v:WebView,t:String){if(address.text.isNullOrBlank())address.hint=t}}
 root.addView(web,LinearLayout.LayoutParams(-1,0,1f))
 val bottom=LinearLayout(this).apply{setPadding(10,5,10,7);setBackgroundColor(Color.rgb(17,23,38))}
 bottom.addView(btn("⌂ OMNIX Home"){web.loadUrl("https://aryaone4565.github.io/omnix-ai/browser.html")},LinearLayout.LayoutParams(0,dp(44),1f))
 bottom.addView(btn("Share"){val i=Intent(Intent.ACTION_SEND).apply{type="text/plain";putExtra(Intent.EXTRA_TEXT,web.url?:"")};startActivity(Intent.createChooser(i,"Share page"))},LinearLayout.LayoutParams(dp(90),dp(44)))
 root.addView(bottom);setContentView(root);go(intent.getStringExtra(EXTRA_URL)?:"https://www.google.com/")
 }
 private fun go(raw:String){var v=raw.trim();if(v.isEmpty())return;if(!v.matches(Regex("^[a-zA-Z][a-zA-Z0-9+.-]*:.*")))v=if(v.contains(".")&&!v.contains(" "))"https://$v" else "https://www.google.com/search?q="+Uri.encode(v);val u=runCatching{Uri.parse(v)}.getOrNull()?:return;if(u.scheme!="https"){address.setText("HTTPS websites only");return};web.loadUrl(u.toString())}
 private fun dp(v:Int)=(v*resources.displayMetrics.density).toInt()
 override fun onBackPressed(){if(::web.isInitialized&&web.canGoBack())web.goBack()else super.onBackPressed()}
 override fun onDestroy(){if(::web.isInitialized)web.destroy();super.onDestroy()}
 companion object{const val EXTRA_URL="com.arya.omnix.browser.URL"}
}