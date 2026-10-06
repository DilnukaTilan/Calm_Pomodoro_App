package expo.modules.notificationsound

import android.app.NotificationManager
import android.content.Context
import android.media.AudioAttributes
import android.media.Ringtone
import android.media.RingtoneManager
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.lang.ref.WeakReference

class NotificationSoundModule : Module() {
  init { activeModule = WeakReference(this) }

  override fun definition() = ModuleDefinition {
    Name("CalmNotificationSound")
    Events("onTimerAction")

    Function("getTimerSnapshot") {
      val context = appContext.reactContext ?: return@Function null
      OngoingTimerNotification.snapshot(context)
    }

    Function("showTimerNotification") { sessionId: String, phase: String, status: String,
                                        durationSeconds: Int, timeMs: Double, currentRound: Int,
                                        roundsBeforeLongBreak: Int, feedbackFlags: Int ->
      val context = appContext.reactContext ?: return@Function null
      OngoingTimerNotification.show(context, sessionId, phase, status, durationSeconds,
        timeMs.toLong(), currentRound, roundsBeforeLongBreak,
        feedbackFlags and 1 != 0, feedbackFlags and 2 != 0)
      null
    }

    Function("clearTimerNotification") {
      val context = appContext.reactContext ?: return@Function null
      OngoingTimerNotification.clear(context)
      null
    }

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

    AsyncFunction("playForegroundAlarm") { channelId: String ->
      val context = appContext.reactContext ?: return@AsyncFunction null
      playSelectedSound(context, channelId)
      null
    }
  }

  companion object {
    private var activeModule: WeakReference<NotificationSoundModule>? = null
    private var activeRingtone: Ringtone? = null

    internal fun playSelectedSound(context: Context, channelId: String) {
      try {
        val channel = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
          manager.getNotificationChannel(channelId)
        } else null
        // A user can select None in Android's channel settings independently of
        // the app's own sound preference.
        if (channel != null && (channel.sound == null || channel.importance == NotificationManager.IMPORTANCE_NONE)) return
        val soundUri = channel?.sound ?: Settings.System.DEFAULT_NOTIFICATION_URI
        activeRingtone?.stop()
        activeRingtone = RingtoneManager.getRingtone(context, soundUri)?.apply {
          audioAttributes = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_NOTIFICATION)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()
          play()
        }
      } catch (_: Exception) {
        // An unavailable or inaccessible system tone must not affect the timer.
      }
    }

    fun emitTimerAction(snapshot: Map<String, Any>?) {
      if (snapshot != null) activeModule?.get()?.sendEvent("onTimerAction", snapshot)
    }
  }
}
