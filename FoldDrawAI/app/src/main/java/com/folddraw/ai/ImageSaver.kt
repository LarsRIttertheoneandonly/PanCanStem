package com.folddraw.ai

import android.content.ContentValues
import android.content.Context
import android.media.MediaScannerConnection
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import androidx.annotation.RequiresApi
import java.io.File
import java.io.IOException
import java.io.OutputStream

/** Writes images into Pictures/AI generations, where Samsung Gallery and Google Photos find them. */
class ImageSaver(private val context: Context) {

    fun save(dataUrl: String, filename: String) {
        val comma = dataUrl.indexOf(',')
        require(comma > 0 && dataUrl.startsWith("data:image/")) { "Not an image" }
        val header = dataUrl.substring(5, comma)
        require(header.endsWith(";base64")) { "Not a base64 image" }

        val mime = header.substringBefore(';')
        val extension = when (mime) {
            "image/png" -> "png"
            "image/jpeg" -> "jpg"
            "image/webp" -> "webp"
            else -> throw IllegalArgumentException("Unsupported image type $mime")
        }
        val baseName = filename.substringBeforeLast('.')
            .replace(Regex("[^A-Za-z0-9 _()-]"), "_")
            .take(100)
            .ifBlank { "FoldDraw_${System.currentTimeMillis()}" }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            saveToMediaStore("$baseName.$extension", mime) { it.writeBase64(dataUrl, comma + 1) }
        } else {
            saveToAppPictures("$baseName.$extension", mime) { it.writeBase64(dataUrl, comma + 1) }
        }
    }

    /** Decodes piece by piece: a full sheet is too large to hold in memory three times over. */
    private fun OutputStream.writeBase64(text: String, start: Int) {
        var from = start
        while (from < text.length) {
            val to = minOf(from + PIECE, text.length)
            write(Base64.decode(text.substring(from, to), Base64.DEFAULT))
            from = to
        }
    }

    @RequiresApi(Build.VERSION_CODES.Q)
    private fun saveToMediaStore(name: String, mime: String, write: (OutputStream) -> Unit) {
        val resolver = context.contentResolver
        val collection = MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
        val values = ContentValues().apply {
            put(MediaStore.Images.Media.DISPLAY_NAME, name)
            put(MediaStore.Images.Media.MIME_TYPE, mime)
            put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/" + ALBUM)
            put(MediaStore.Images.Media.IS_PENDING, 1)
        }
        val uri = resolver.insert(collection, values) ?: throw IOException("The gallery refused the file")
        try {
            val stream = resolver.openOutputStream(uri) ?: throw IOException("Could not open the file")
            stream.use(write)
            val done = ContentValues().apply { put(MediaStore.Images.Media.IS_PENDING, 0) }
            resolver.update(uri, done, null, null)
        } catch (e: Exception) {
            resolver.delete(uri, null, null)
            throw e
        }
    }

    /** Android 8 and 9 have no RELATIVE_PATH. The app's own folder needs no storage permission. */
    private fun saveToAppPictures(name: String, mime: String, write: (OutputStream) -> Unit) {
        val folder = File(context.getExternalFilesDir(Environment.DIRECTORY_PICTURES), ALBUM)
        if (!folder.isDirectory && !folder.mkdirs()) throw IOException("Could not create $folder")
        val file = File(folder, name)
        file.outputStream().use(write)
        MediaScannerConnection.scanFile(context, arrayOf(file.path), arrayOf(mime), null)
    }

    private companion object {
        const val ALBUM = "AI generations"
        const val PIECE = 4 * 256 * 1024 // a multiple of 4, so that every piece is valid base64
    }
}
