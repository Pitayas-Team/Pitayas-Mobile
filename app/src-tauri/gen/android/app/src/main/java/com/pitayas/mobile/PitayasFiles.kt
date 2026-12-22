package com.pitayas.mobile

import android.app.Activity
import android.content.ContentValues
import android.content.Intent
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.webkit.JavascriptInterface
import android.webkit.MimeTypeMap
import androidx.annotation.RequiresApi
import androidx.core.content.FileProvider
import org.json.JSONObject
import java.io.File

// ═══════ PITAYAS — PLIKI NA ANDROIDZIE ═══════
// Pobrane i odebrane pliki leżą w folderze aplikacji, którego nie widać w Plikach. Stąd moduły mogą je:
//  • zapisać w Pobrane/Pitayas (MediaStore, bez dodatkowych uprawnień; Android 10+),
//  • udostępnić innej aplikacji (arkusz systemowy, FileProvider).
// Wynik wraca do strony zdarzeniem „pitayas-native” { id, folder | error }. Dostępne są tylko pliki tej aplikacji.
class PitayasFiles(private val activity: Activity, private val run: (String) -> Unit) {

  private fun answer(id: String, build: JSONObject.() -> Unit) {
    val o = JSONObject().put("id", id).apply(build)
    run("window.dispatchEvent(new CustomEvent('pitayas-native',{detail:$o}))")
  }

  private fun own(path: String): File {
    val f = File(path.removePrefix("file://")).canonicalFile
    val roots = listOfNotNull(activity.getExternalFilesDir(null)?.parentFile, activity.externalCacheDir, activity.cacheDir).map { it.canonicalPath + File.separator }
    require(f.isFile && roots.any { f.path.startsWith(it) }) { "Nie ma takiego pliku" }
    return f
  }

  private fun mimeOf(name: String): String =
    MimeTypeMap.getSingleton().getMimeTypeFromExtension(name.substringAfterLast('.', "").lowercase()) ?: "application/octet-stream"

  @JavascriptInterface
  fun canSave(): Boolean = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q

  @JavascriptInterface
  fun save(id: String, path: String, name: String) {
    Thread {
      try {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) throw IllegalStateException("Zapis w Pobranych działa od Androida 10")
        toDownloads(own(path), name)
        answer(id) { put("folder", "Pobrane/Pitayas") }
      } catch (e: Exception) {
        answer(id) { put("error", e.message ?: "Nie udało się zapisać") }
      }
    }.start()
  }

  @RequiresApi(Build.VERSION_CODES.Q)
  private fun toDownloads(file: File, name: String) {
    val resolver = activity.contentResolver
    val values = ContentValues().apply {
      put(MediaStore.MediaColumns.DISPLAY_NAME, name)
      put(MediaStore.MediaColumns.MIME_TYPE, mimeOf(name))
      put(MediaStore.MediaColumns.RELATIVE_PATH, "${Environment.DIRECTORY_DOWNLOADS}/Pitayas")
      put(MediaStore.MediaColumns.IS_PENDING, 1)
    }
    val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values) ?: throw IllegalStateException("System nie pozwolił zapisać pliku")
    try {
      resolver.openOutputStream(uri)!!.use { out -> file.inputStream().use { it.copyTo(out, 1 shl 20) } }
      resolver.update(uri, ContentValues().apply { put(MediaStore.MediaColumns.IS_PENDING, 0) }, null, null)
    } catch (e: Exception) {
      resolver.delete(uri, null, null)
      throw e
    }
  }

  @JavascriptInterface
  fun share(id: String, path: String, title: String) {
    activity.runOnUiThread {
      try {
        val file = own(path)
        val uri = FileProvider.getUriForFile(activity, "${activity.packageName}.fileprovider", file)
        val send = Intent(Intent.ACTION_SEND).setType(mimeOf(file.name)).putExtra(Intent.EXTRA_STREAM, uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        send.clipData = android.content.ClipData.newRawUri(title, uri)
        activity.startActivity(Intent.createChooser(send, title))
        answer(id) { put("ok", true) }
      } catch (e: Exception) {
        answer(id) { put("error", e.message ?: "Nie udało się udostępnić") }
      }
    }
  }

  // Przycisk „wstecz” na ekranie Start: aplikacja schodzi w tło zamiast nic nie robić
  @JavascriptInterface
  fun minimize() {
    activity.runOnUiThread { activity.moveTaskToBack(true) }
  }
}
