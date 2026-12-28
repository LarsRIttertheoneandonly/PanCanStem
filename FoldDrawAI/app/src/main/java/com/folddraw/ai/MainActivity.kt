package com.folddraw.ai

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.Rect
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.util.Log
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts.StartActivityForResult
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewAssetLoader.AssetsPathHandler
import kotlin.concurrent.thread
import kotlin.math.roundToInt

class MainActivity : ComponentActivity() {

    private lateinit var root: FrameLayout
    private lateinit var webView: WebView
    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private var lastBackAt = 0L

    private val assetLoader by lazy {
        WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", AssetsPathHandler(this))
            .build()
    }

    private val photoPicker = registerForActivityResult(StartActivityForResult()) { result ->
        val callback = fileCallback ?: return@registerForActivityResult
        fileCallback = null
        val photo = WebChromeClient.FileChooserParams.parseResult(result.resultCode, result.data)?.firstOrNull()
        if (photo == null) {
            callback.onReceiveValue(null) // cancelled; the page still has to be told
        } else {
            thread {
                val ready = PhotoImporter(applicationContext).prepare(photo)
                runOnUiThread { callback.onReceiveValue(arrayOf(ready)) }
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge(
            SystemBarStyle.dark(Color.TRANSPARENT),
            SystemBarStyle.dark(Color.TRANSPARENT)
        )
        super.onCreate(savedInstanceState)

        root = FrameLayout(this).apply { setBackgroundColor(getColor(R.color.ink)) }
        setContentView(root)
        keepClearOfSystemBars()
        openWebView()
        guardBackButton()
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) goFullScreen()
    }

    /** Folding, rotating and theme or font changes arrive here: the page only resizes, it never reloads. */
    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        followFontSize(newConfig)
    }

    override fun onDestroy() {
        root.removeView(webView)
        webView.destroy()
        super.onDestroy()
    }

    /** Hides the system bars; a swipe from the top or bottom edge shows them for a moment. */
    private fun goFullScreen() {
        WindowCompat.getInsetsController(window, root).apply {
            systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            hide(WindowInsetsCompat.Type.systemBars())
        }
    }

    /** Pads for the camera cut-out, the on-screen keyboard and any system bar that is showing. */
    private fun keepClearOfSystemBars() {
        ViewCompat.setOnApplyWindowInsetsListener(root) { view, insets ->
            val edges = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or
                    WindowInsetsCompat.Type.displayCutout() or
                    WindowInsetsCompat.Type.ime()
            )
            view.setPadding(edges.left, edges.top, edges.right, edges.bottom)
            WindowInsetsCompat.CONSUMED
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun openWebView() {
        webView = WebView(this).apply {
            setBackgroundColor(getColor(R.color.ink))
            overScrollMode = View.OVER_SCROLL_NEVER
            isVerticalScrollBarEnabled = false
            isHorizontalScrollBarEnabled = false
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = false
            settings.setSupportZoom(false)
            webViewClient = PageClient()
            webChromeClient = PageChrome()
            // Only the bundled page is ever loaded here; every other link opens in the browser.
            addJavascriptInterface(Bridge(), "AndroidApp")
        }
        followFontSize(resources.configuration)
        root.addView(webView, FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT))
        webView.loadUrl(HOME)
    }

    /** Uses the phone's font size, up to the largest that the layout has room for. */
    private fun followFontSize(config: Configuration) {
        webView.settings.textZoom = (config.fontScale * 100).roundToInt().coerceAtMost(130)
    }

    private fun guardBackButton() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                // The page closes an open panel first and answers true if it did.
                webView.evaluateJavascript("!!(window.foldDrawBack && window.foldDrawBack())") { handled ->
                    if (handled != "true") leaveOnSecondPress()
                }
            }
        })
    }

    private fun leaveOnSecondPress() {
        val now = SystemClock.elapsedRealtime()
        if (now - lastBackAt < 2000) {
            finish()
        } else {
            lastBackAt = now
            Toast.makeText(this, R.string.back_again, Toast.LENGTH_SHORT).show()
        }
    }

    private inner class PageClient : WebViewClient() {
        override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
            assetLoader.shouldInterceptRequest(request.url)

        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            if (request.url.host == WebViewAssetLoader.DEFAULT_DOMAIN) return false
            try {
                startActivity(Intent(Intent.ACTION_VIEW, request.url))
            } catch (e: ActivityNotFoundException) {
                Toast.makeText(this@MainActivity, R.string.no_browser, Toast.LENGTH_LONG).show()
            }
            return true
        }

        /** Android may kill the page's process to free memory. The page restores its autosave. */
        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            Log.w("FoldDraw", "Page process ended, crashed=${detail.didCrash()}; reopening")
            fileCallback = null
            root.removeView(view)
            view.destroy()
            openWebView()
            return true
        }
    }

    private inner class PageChrome : WebChromeClient() {
        override fun onShowFileChooser(
            view: WebView,
            callback: ValueCallback<Array<Uri>>,
            params: FileChooserParams
        ): Boolean {
            fileCallback?.onReceiveValue(null)
            fileCallback = callback
            try {
                photoPicker.launch(params.createIntent())
            } catch (e: ActivityNotFoundException) {
                fileCallback = null
                callback.onReceiveValue(null)
                Toast.makeText(this@MainActivity, R.string.no_picker, Toast.LENGTH_LONG).show()
            }
            return true
        }
    }

    /** Available to the page as window.AndroidApp. */
    private inner class Bridge {
        private val saver = ImageSaver(applicationContext)

        /** Returns "ok", or "error: " and the reason. */
        @JavascriptInterface
        fun saveImage(dataUrl: String, filename: String): String = try {
            saver.save(dataUrl, filename)
            "ok"
        } catch (e: Exception) {
            Log.e("FoldDraw", "Could not save $filename", e)
            "error: " + (e.message ?: "unknown problem")
        }

        /** Lets strokes start at the screen edge beside the canvas, where a swipe would mean Back. */
        @JavascriptInterface
        fun setCanvasArea(left: Int, top: Int, right: Int, bottom: Int) {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return
            val area = Rect(left, top, right, bottom)
            runOnUiThread { webView.systemGestureExclusionRects = if (area.isEmpty) emptyList() else listOf(area) }
        }
    }

    private companion object {
        const val HOME = "https://${WebViewAssetLoader.DEFAULT_DOMAIN}/assets/index.html"
    }
}
