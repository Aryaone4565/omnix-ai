package com.arya.omnix

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.PixelFormat
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.media.ImageReader
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.IBinder
import android.os.SystemClock
import android.content.pm.ServiceInfo
import android.util.DisplayMetrics
import android.view.WindowManager
import androidx.core.app.NotificationCompat
import java.io.File
import java.io.FileOutputStream
import java.util.concurrent.atomic.AtomicBoolean

class ScreenCaptureService : Service() {
    private var projection: MediaProjection? = null
    private var display: VirtualDisplay? = null
    private var reader: ImageReader? = null
    private val writing = AtomicBoolean(false)
    private val frozen = AtomicBoolean(false)
    private var frameFile: File? = null
    private var lastFrameAt = 0L

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_FREEZE) { frozen.set(true); return START_NOT_STICKY }
        if (intent?.action == ACTION_RESUME) { frozen.set(false); return START_NOT_STICKY }
        if (intent?.action == ACTION_STOP) {
            stopCapture()
            stopSelf()
            return START_NOT_STICKY
        }
        if (projection != null) return START_NOT_STICKY

        createNotificationChannel()
        if (Build.VERSION.SDK_INT >= 29) {
            startForeground(NOTIFICATION_ID, notification(), ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION)
        } else {
            startForeground(NOTIFICATION_ID, notification())
        }
        val resultCode = intent?.getIntExtra(EXTRA_RESULT_CODE, 0) ?: 0
        val data = if (Build.VERSION.SDK_INT >= 33) {
            intent?.getParcelableExtra(EXTRA_RESULT_DATA, Intent::class.java)
        } else {
            @Suppress("DEPRECATION")
            intent?.getParcelableExtra(EXTRA_RESULT_DATA)
        }
        if (resultCode == 0 || data == null) {
            stopSelf()
            return START_NOT_STICKY
        }

        try {
            val manager = getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
            projection = manager.getMediaProjection(resultCode, data)
            projection?.registerCallback(object : MediaProjection.Callback() {
                override fun onStop() {
                    stopCapture()
                    stopSelf()
                }
            }, null)

            val metrics = DisplayMetrics()
            @Suppress("DEPRECATION")
            (getSystemService(Context.WINDOW_SERVICE) as WindowManager).defaultDisplay.getRealMetrics(metrics)
            val width = (metrics.widthPixels.coerceAtMost(1440)).coerceAtLeast(320)
            val height = (metrics.heightPixels.toLong() * width / metrics.widthPixels).toInt().coerceAtLeast(320)
            val density = metrics.densityDpi
            reader = ImageReader.newInstance(width, height, PixelFormat.RGBA_8888, 2)
            frameFile = File(cacheDir, FRAME_FILE)
            reader?.setOnImageAvailableListener({ source ->
                if (frozen.get()) { runCatching { source.acquireLatestImage()?.close() }; return@setOnImageAvailableListener }
                if (SystemClock.elapsedRealtime() - lastFrameAt < 900L) {
                    runCatching { source.acquireLatestImage()?.close() }
                    return@setOnImageAvailableListener
                }
                if (!writing.compareAndSet(false, true)) {
                    runCatching { source.acquireLatestImage()?.close() }
                    return@setOnImageAvailableListener
                }
                try {
                    val image = source.acquireLatestImage() ?: return@setOnImageAvailableListener
                    image.use {
                        val plane = it.planes[0]
                        val pixelStride = plane.pixelStride
                        val rowPadding = plane.rowStride - pixelStride * it.width
                        val paddedWidth = it.width + rowPadding / pixelStride
                        val padded = Bitmap.createBitmap(paddedWidth, it.height, Bitmap.Config.ARGB_8888)
                        padded.copyPixelsFromBuffer(plane.buffer)
                        val bitmap = Bitmap.createBitmap(padded, 0, 0, it.width, it.height)
                        padded.recycle()
                        val destination = frameFile!!
                        val temporary = File(cacheDir, FRAME_FILE + ".tmp")
                        FileOutputStream(temporary).use { out ->
                            bitmap.compress(Bitmap.CompressFormat.JPEG, 62, out)
                            out.fd.sync()
                        }
                        bitmap.recycle()
                        if (destination.exists()) destination.delete()
                        if (!temporary.renameTo(destination)) {
                            temporary.copyTo(destination, overwrite = true)
                            temporary.delete()
                        }
                        lastFrameAt = SystemClock.elapsedRealtime()
                    }
                } catch (_: Exception) {
                    // A later frame can recover from a transient capture error.
                } finally {
                    writing.set(false)
                }
            }, null)

            display = projection?.createVirtualDisplay(
                "OMNIX-Live-Screen",
                width,
                height,
                density,
                DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR,
                reader?.surface,
                null,
                null
            )
        } catch (_: Exception) {
            stopCapture()
            stopSelf()
        }
        return START_NOT_STICKY
    }

    private fun notification(): Notification =
        NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_menu_view)
            .setContentTitle("OMNIX Live is sharing your screen")
            .setContentText("Tap Stop in OMNIX Live to end screen sharing.")
            .setOngoing(true)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .build()

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(NotificationChannel(CHANNEL_ID, "OMNIX Live screen sharing", NotificationManager.IMPORTANCE_LOW))
        }
    }

    private fun stopCapture() {
        runCatching { display?.release() }
        display = null
        runCatching { reader?.setOnImageAvailableListener(null, null); reader?.close() }
        reader = null
        val activeProjection = projection
        projection = null
        runCatching { activeProjection?.stop() }
        stopForeground(STOP_FOREGROUND_REMOVE)
    }

    override fun onDestroy() {
        stopCapture()
        super.onDestroy()
    }

    companion object {
        const val ACTION_START = "com.arya.omnix.live.START_CAPTURE"
        const val ACTION_STOP = "com.arya.omnix.live.STOP_CAPTURE"
        const val ACTION_FREEZE = "com.arya.omnix.live.FREEZE_CAPTURE"
        const val ACTION_RESUME = "com.arya.omnix.live.RESUME_CAPTURE"
        const val EXTRA_RESULT_CODE = "result_code"
        const val EXTRA_RESULT_DATA = "result_data"
        const val FRAME_FILE = "omnix_live_frame.jpg"
        private const val CHANNEL_ID = "omnix_live_capture"
        private const val NOTIFICATION_ID = 701
    }
}
