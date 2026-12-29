package com.arya.omnix
import android.annotation.SuppressLint
import android.app.Dialog
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.inputmethod.EditorInfo
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.*
import android.widget.FrameLayout
import androidx.activity.ComponentActivity
import kotlin.math.abs
class BrowserActivity:ComponentActivity(){
 private lateinit var web:WebView; private lateinit var address:EditText; private lateinit var bar:ProgressBar
 private lateinit var webFrame:FrameLayout
 @SuppressLint("SetJavaScriptEnabled")
 override fun onCreate(savedInstanceState:Bundle?){super.onCreate(savedInstanceState)
 window.statusBarColor=Color.rgb(255,255,255);window.navigationBarColor=Color.rgb(255,255,255)
 window.decorView.systemUiVisibility=View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
 val root=LinearLayout(this).apply{orientation=LinearLayout.VERTICAL;setBackgroundColor(Color.WHITE)}
 val top=LinearLayout(this).apply{orientation=LinearLayout.VERTICAL;setPadding(10,8,10,8);setBackgroundColor(Color.WHITE)}
 val brand=TextView(this).apply{text="✳ OMNIX HUB";textSize=16f;setTextColor(Color.rgb(20,20,20));setPadding(5,5,5,8)}
 val row=LinearLayout(this).apply{gravity=Gravity.CENTER_VERTICAL}
 fun btn(t:String,fn:()->Unit)=Button(this).apply{text=t;textSize=12f;isAllCaps=false;setTextColor(Color.rgb(30,30,30));setBackgroundColor(Color.rgb(242,242,246));setOnClickListener{fn()}}
 address=EditText(this).apply{isSingleLine=true;textSize=13f;setTextColor(Color.BLACK);setHintTextColor(Color.GRAY);hint="Search or enter website";setPadding(10,0,10,0);setBackgroundColor(Color.rgb(246,246,249));imeOptions=EditorInfo.IME_ACTION_GO;setOnEditorActionListener{_,a,_->if(a==EditorInfo.IME_ACTION_GO){go(text.toString());true}else false}}
 row.addView(btn("‹"){if(::web.isInitialized&&web.canGoBack())web.goBack()},LinearLayout.LayoutParams(dp(38),dp(42)))
 row.addView(btn("›"){if(::web.isInitialized&&web.canGoForward())web.goForward()},LinearLayout.LayoutParams(dp(38),dp(42)))
 row.addView(address,LinearLayout.LayoutParams(0,dp(42),1f));row.addView(btn("↻"){web.reload()},LinearLayout.LayoutParams(dp(42),dp(42)))
 top.addView(brand);top.addView(row);root.addView(top)
 bar=ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal).apply{max=100;progressTintList=android.content.res.ColorStateList.valueOf(Color.rgb(124,58,237));visibility=View.GONE}
 root.addView(bar,LinearLayout.LayoutParams(-1,dp(3)))
 webFrame=FrameLayout(this)
 web=WebView(this).apply{setBackgroundColor(Color.WHITE);settings.javaScriptEnabled=true;settings.domStorageEnabled=true;settings.javaScriptCanOpenWindowsAutomatically=false;settings.setSupportMultipleWindows(false);settings.mediaPlaybackRequiresUserGesture=true;settings.allowFileAccess=false;settings.allowContentAccess=false;settings.safeBrowsingEnabled=true}
 CookieManager.getInstance().setAcceptCookie(true);CookieManager.getInstance().setAcceptThirdPartyCookies(web,true)
 web.webViewClient=object:WebViewClient(){override fun shouldOverrideUrlLoading(v:WebView,r:WebResourceRequest):Boolean{val u=r.url;if(u.scheme=="https")return false;if(u.scheme=="http"||u.scheme=="mailto"||u.scheme=="tel"||u.scheme=="intent"){runCatching{startActivity(Intent(Intent.ACTION_VIEW,u))};return true};return true}}
 web.webChromeClient=object:WebChromeClient(){override fun onProgressChanged(v:WebView,p:Int){bar.progress=p;bar.visibility=if(p in 1..99)View.VISIBLE else View.GONE};override fun onReceivedTitle(v:WebView,t:String){if(address.text.isNullOrBlank())address.hint=t}}
 webFrame.addView(web,FrameLayout.LayoutParams(-1,-1))
 addOmnixFloatingButton()
 root.addView(webFrame,LinearLayout.LayoutParams(-1,0,1f))
 val bottom=LinearLayout(this).apply{setPadding(10,5,10,7);setBackgroundColor(Color.WHITE)}
 bottom.addView(btn("⌂ OMNIX Home"){finish()},LinearLayout.LayoutParams(0,dp(44),1f))
 bottom.addView(btn("Share"){val i=Intent(Intent.ACTION_SEND).apply{type="text/plain";putExtra(Intent.EXTRA_TEXT,web.url?:"")};startActivity(Intent.createChooser(i,"Share page"))},LinearLayout.LayoutParams(dp(90),dp(44)))
 root.addView(bottom);setContentView(root);go(intent.getStringExtra(EXTRA_URL)?:"https://www.google.com/")
 }
 @SuppressLint("ClickableViewAccessibility")
 private fun addOmnixFloatingButton(){
  val fab=TextView(this).apply{text="✳";textSize=25f;gravity=Gravity.CENTER;setTextColor(Color.WHITE);setBackgroundColor(Color.rgb(108,72,220));elevation=dp(9).toFloat();contentDescription="Open OMNIX assistant";isClickable=true}
  val size=dp(54);val prefs=getSharedPreferences("omnix_browser_ui",MODE_PRIVATE)
  val lp=FrameLayout.LayoutParams(size,size,Gravity.END or Gravity.CENTER_VERTICAL).apply{rightMargin=dp(14)}
  webFrame.addView(fab,lp)
  fab.post{fab.translationX=prefs.getFloat("fab_x",0f);fab.translationY=prefs.getFloat("fab_y",0f)}
  var downX=0f;var downY=0f;var startX=0f;var startY=0f;var moved=false
  fab.setOnTouchListener{v,event->
   when(event.action){
    MotionEvent.ACTION_DOWN->{downX=event.rawX;downY=event.rawY;startX=v.translationX;startY=v.translationY;moved=false;true}
    MotionEvent.ACTION_MOVE->{val dx=event.rawX-downX;val dy=event.rawY-downY;if(abs(dx)>dp(5)||abs(dy)>dp(5))moved=true
     if(moved){val maxX=(webFrame.width-v.width-lp.rightMargin).coerceAtLeast(0);val maxY=(webFrame.height-v.height).coerceAtLeast(0);v.translationX=(startX-dx).coerceIn(-maxX.toFloat(),0f);v.translationY=(startY+dy).coerceIn(-maxY.toFloat()/2,(maxY.toFloat()/2))}
     true}
    MotionEvent.ACTION_UP->{if(moved){prefs.edit().putFloat("fab_x",v.translationX).putFloat("fab_y",v.translationY).apply()}else openOmnixAssistant();true}
    MotionEvent.ACTION_CANCEL->true
    else->true
   }
  }
 }
 @SuppressLint("SetJavaScriptEnabled")
 private fun openOmnixAssistant(){
  val dialog=Dialog(this)
  val panel=LinearLayout(this).apply{orientation=LinearLayout.VERTICAL;setBackgroundColor(Color.WHITE)}
  val header=LinearLayout(this).apply{gravity=Gravity.CENTER_VERTICAL;setPadding(dp(14),dp(8),dp(8),dp(8));setBackgroundColor(Color.WHITE)}
  val title=TextView(this).apply{text="✳  OMNIX AI";textSize=17f;setTextColor(Color.rgb(25,25,25));layoutParams=LinearLayout.LayoutParams(0,dp(44),1f);gravity=Gravity.CENTER_VERTICAL}
  val close=Button(this).apply{text="✕";isAllCaps=false;setTextColor(Color.DKGRAY);setBackgroundColor(Color.rgb(245,245,248));setOnClickListener{dialog.dismiss()}}
  header.addView(title);header.addView(close,LinearLayout.LayoutParams(dp(44),dp(42)))
  val assistant=WebView(this).apply{setBackgroundColor(Color.WHITE);settings.javaScriptEnabled=true;settings.domStorageEnabled=true;settings.javaScriptCanOpenWindowsAutomatically=false;settings.setSupportMultipleWindows(false);settings.allowFileAccess=false;settings.allowContentAccess=false;settings.safeBrowsingEnabled=true}
  assistant.webViewClient=object:WebViewClient(){override fun shouldOverrideUrlLoading(v:WebView,r:WebResourceRequest):Boolean{if(r.url.scheme=="https")return false;return true}}
  assistant.webChromeClient=WebChromeClient()
  panel.addView(header);panel.addView(assistant,LinearLayout.LayoutParams(-1,0,1f))
  dialog.setContentView(panel);dialog.window?.setBackgroundDrawableResource(android.R.color.white);dialog.show()
  dialog.window?.setLayout(-1,(resources.displayMetrics.heightPixels*0.82f).toInt())
  assistant.loadUrl("https://aryaone4565.github.io/omnix-ai/index.html")
 }
 private fun go(raw:String){var v=raw.trim();if(v.isEmpty())return;if(!v.matches(Regex("^[a-zA-Z][a-zA-Z0-9+.-]*:.*")))v=if(v.contains(".")&&!v.contains(" "))"https://$v" else "https://www.google.com/search?q="+Uri.encode(v);val u=runCatching{Uri.parse(v)}.getOrNull()?:return;if(u.scheme!="https"){address.setText("HTTPS websites only");return};web.loadUrl(u.toString())}
 private fun dp(v:Int)=(v*resources.displayMetrics.density).toInt()
 override fun onBackPressed(){if(::web.isInitialized&&web.canGoBack())web.goBack()else super.onBackPressed()}
 override fun onDestroy(){if(::web.isInitialized)web.destroy();super.onDestroy()}
 companion object{const val EXTRA_URL="com.arya.omnix.browser.URL"}
}