package expo.modules.notificationsound

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.provider.Settings

/** The picker creates a new channel because Android does not let apps edit an existing channel's sound. */
internal object CompletionSound {
  private const val PREFS = "calm-pomodoro-completion-sound"
  private const val KEY_URI = "uri"
  private const val KEY_REVISION = "revision"
  private const val LEGACY_CHANNEL_ID = "calm-pomodoro-completion-sound-v2"
  private const val CHANNEL_PREFIX = "calm-pomodoro-completion-sound-v3-"
  private const val NONE = "none"

  private fun preferences(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  fun isNone(context: Context): Boolean = preferences(context).getString(KEY_URI, null) == NONE

  fun channelId(context: Context): String {
    val revision = preferences(context).getInt(KEY_REVISION, 0)
    return if (revision == 0) LEGACY_CHANNEL_ID else "$CHANNEL_PREFIX$revision"
  }

  fun currentUri(context: Context): Uri? {
    if (isNone(context)) return null
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      manager.getNotificationChannel(channelId(context))?.let { return it.sound }
    }
    val stored = preferences(context).getString(KEY_URI, null)
    return if (stored == null) Settings.System.DEFAULT_NOTIFICATION_URI else Uri.parse(stored)
  }

  fun ensureChannel(context: Context): String {
    val id = channelId(context)
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || isNone(context)) return id
    val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    if (manager.getNotificationChannel(id) == null) {
      val channel = NotificationChannel(id, "Timer completions", NotificationManager.IMPORTANCE_DEFAULT)
      val attributes = AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_NOTIFICATION)
        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
        .build()
      channel.setSound(currentUri(context), attributes)
      channel.enableVibration(false)
      manager.createNotificationChannel(channel)
    }
    return id
  }

  fun select(context: Context, uri: Uri?) {
    val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    val previousId = channelId(context)
    val previousUri = currentUri(context)
    if (uri == previousUri && !isNone(context)) return

    if (uri == null) {
      preferences(context).edit().putString(KEY_URI, NONE).apply()
    } else {
      val nextRevision = preferences(context).getInt(KEY_REVISION, 0) + 1
      preferences(context).edit()
        .putString(KEY_URI, uri.toString())
        .putInt(KEY_REVISION, nextRevision)
        .commit()
      ensureChannel(context)
    }
    // Retire the old audible channel so Android Settings shows only the active choice.
    manager.deleteNotificationChannel(previousId)
  }

  fun description(context: Context): Map<String, String?> {
    val uri = currentUri(context) ?: return mapOf("kind" to "none", "name" to null)
    val isDefault = uri == Settings.System.DEFAULT_NOTIFICATION_URI
    val name = try {
      val titleUri = if (isDefault) {
        RingtoneManager.getActualDefaultRingtoneUri(context, RingtoneManager.TYPE_NOTIFICATION)
      } else uri
      titleUri?.let { RingtoneManager.getRingtone(context, it)?.getTitle(context) }
        ?.trim()?.takeIf { it.isNotEmpty() }
    } catch (_: Exception) { null }
    return mapOf("kind" to if (isDefault) "default" else "custom", "name" to name)
  }
}
