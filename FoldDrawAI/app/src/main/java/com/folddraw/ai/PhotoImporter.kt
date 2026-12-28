package com.folddraw.ai

import android.content.Context
import android.graphics.Bitmap
import android.graphics.ImageDecoder
import android.net.Uri
import android.os.Build
import android.util.Log
import androidx.core.content.FileProvider
import java.io.File
import kotlin.math.max
import kotlin.math.roundToInt

/**
 * Turns whatever the phone can open into a picture the page can show. WebView has no HEIC support,
 * and a full 200-megapixel photo would exhaust its memory.
 */
class PhotoImporter(private val context: Context) {

    /** Slow: call it off the main thread. Falls back to the original photo if it cannot be converted. */
    fun prepare(photo: Uri): Uri {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) return photo
        return try {
            val source = ImageDecoder.createSource(context.contentResolver, photo)
            val bitmap = ImageDecoder.decodeBitmap(source) { decoder, info, _ ->
                decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
                val scale = MAX_SIDE / max(info.size.width, info.size.height)
                if (scale < 1f) {
                    decoder.setTargetSize(
                        (info.size.width * scale).roundToInt().coerceAtLeast(1),
                        (info.size.height * scale).roundToInt().coerceAtLeast(1)
                    )
                }
            }
            val transparent = bitmap.hasAlpha()
            val folder = File(context.cacheDir, "photos").apply { mkdirs() }
            val file = File(folder, if (transparent) "reference.png" else "reference.jpg")
            file.outputStream().use {
                bitmap.compress(if (transparent) Bitmap.CompressFormat.PNG else Bitmap.CompressFormat.JPEG, 92, it)
            }
            bitmap.recycle()
            FileProvider.getUriForFile(context, context.packageName + ".files", file)
        } catch (e: Exception) {
            Log.w("FoldDraw", "Using the photo as it is", e)
            photo
        }
    }

    private companion object {
        const val MAX_SIDE = 2048f
    }
}
