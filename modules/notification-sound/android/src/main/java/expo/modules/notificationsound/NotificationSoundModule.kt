package expo.modules.notificationsound

import android.app.NotificationManager
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.Ringtone
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.lang.ref.WeakReference

class NotificationSoundModule : Module() {
  init { activeModule = WeakReference(this) }

  private var pendingSoundPicker: Promise? = null
  private val soundPickerRequestCode = 7201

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

    Function("ensureCompletionSoundChannel") {
      val context = appContext.reactContext ?: return@Function null
      if (CompletionSound.isNone(context)) null else CompletionSound.ensureChannel(context)
    }

    AsyncFunction("getChannelSound") { channelId: String ->
      val context = appContext.reactContext ?: return@AsyncFunction null
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return@AsyncFunction null
      CompletionSound.description(context)
    }

    AsyncFunction("pickCompletionSound") { muted: Boolean, promise: Promise ->
      val context = appContext.reactContext
      if (context == null || pendingSoundPicker != null) {
        promise.resolve(mapOf("opened" to false))
        return@AsyncFunction
      }
      val intent = Intent(RingtoneManager.ACTION_RINGTONE_PICKER).apply {
        putExtra(RingtoneManager.EXTRA_RINGTONE_TYPE, RingtoneManager.TYPE_NOTIFICATION)
        putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_DEFAULT, true)
        putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_SILENT, true)
        putExtra(RingtoneManager.EXTRA_RINGTONE_DEFAULT_URI,
          android.provider.Settings.System.DEFAULT_NOTIFICATION_URI)
        putExtra(RingtoneManager.EXTRA_RINGTONE_EXISTING_URI,
          if (muted) null else CompletionSound.currentUri(context))
        putExtra(RingtoneManager.EXTRA_RINGTONE_TITLE, "Timer notification sound")
      }
      try {
        appContext.throwingActivity.startActivityForResult(intent, soundPickerRequestCode)
        pendingSoundPicker = promise
      } catch (_: Exception) {
        promise.resolve(mapOf("opened" to false))
      }
    }

    AsyncFunction("playForegroundAlarm") { channelId: String ->
      val context = appContext.reactContext ?: return@AsyncFunction null
      playSelectedSound(context, CompletionSound.channelId(context))
      null
    }

    OnActivityResult { _, result ->
      if (result.requestCode != soundPickerRequestCode) return@OnActivityResult
      val promise = pendingSoundPicker ?: return@OnActivityResult
      pendingSoundPicker = null
      if (result.resultCode != Activity.RESULT_OK) {
        promise.resolve(mapOf("opened" to true))
        return@OnActivityResult
      }
      val context = appContext.reactContext
      if (context == null || result.data?.hasExtra(RingtoneManager.EXTRA_RINGTONE_PICKED_URI) != true) {
        promise.resolve(mapOf("opened" to false))
        return@OnActivityResult
      }
      try {
        @Suppress("DEPRECATION")
        val uri = result.data?.getParcelableExtra<Uri>(RingtoneManager.EXTRA_RINGTONE_PICKED_URI)
        CompletionSound.select(context, uri)
        promise.resolve(mapOf("opened" to true, "sound" to CompletionSound.description(context)))
      } catch (_: Exception) {
        promise.resolve(mapOf("opened" to false))
      }
    }
  }

  companion object {
    private var activeModule: WeakReference<NotificationSoundModule>? = null
    private var activeRingtone: Ringtone? = null

    internal fun playSelectedSound(context: Context, channelId: String) {
      try {
        if (CompletionSound.isNone(context)) return
        val channel = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
          manager.getNotificationChannel(channelId)
        } else null
        // A user can select None in Android's channel settings independently of
        // the app's own sound preference.
        if (channel != null && (channel.sound == null || channel.importance == NotificationManager.IMPORTANCE_NONE)) return
        val soundUri = channel?.sound ?: CompletionSound.currentUri(context) ?: return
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
