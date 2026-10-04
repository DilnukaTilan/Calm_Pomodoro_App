package expo.modules.notificationsound

import android.app.NotificationManager
import android.content.Context
import android.media.RingtoneManager
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class NotificationSoundModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("CalmNotificationSound")

    AsyncFunction("getChannelSound") { channelId: String ->
      val context = appContext.reactContext ?: return@AsyncFunction null
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return@AsyncFunction null

      val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      // A channel is created on first timer start or when opening its settings.
      // Until then, the audible channel uses the device's notification default.
      val channel = manager.getNotificationChannel(channelId)
      val soundUri = if (channel == null) Settings.System.DEFAULT_NOTIFICATION_URI else channel.sound

      if (soundUri == null) {
        return@AsyncFunction mapOf("kind" to "none", "name" to null)
      }

      val isDefault = soundUri == Settings.System.DEFAULT_NOTIFICATION_URI
      val title = try {
        val titleUri = if (isDefault) {
          RingtoneManager.getActualDefaultRingtoneUri(context, RingtoneManager.TYPE_NOTIFICATION)
        } else {
          soundUri
        }
        titleUri?.let { RingtoneManager.getRingtone(context, it)?.getTitle(context) }
          ?.trim()?.takeIf { it.isNotEmpty() }
      } catch (_: Exception) {
        null
      }

      mapOf("kind" to if (isDefault) "default" else "custom", "name" to title)
    }
  }
}
