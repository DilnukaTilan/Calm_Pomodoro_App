package expo.modules.notificationsound

import android.Manifest
import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import kotlin.math.max

internal object OngoingTimerNotification {
  private const val CHANNEL_ID = "calm-pomodoro-active-timer-v1"
  private const val COMPLETION_SILENT_CHANNEL_ID = "calm-pomodoro-completion-silent-v1"
  private const val NOTIFICATION_ID = 2401
  private const val COMPLETION_NOTIFICATION_ID = 2402
  private const val PREFS = "calm-pomodoro-active-timer"
  private const val ACTION_PAUSE = "expo.modules.notificationsound.PAUSE"
  private const val ACTION_RESUME = "expo.modules.notificationsound.RESUME"
  private const val ACTION_CANCEL = "expo.modules.notificationsound.CANCEL"
  private const val ACTION_EXPIRE = "expo.modules.notificationsound.EXPIRE"

  fun snapshot(context: Context): Map<String, Any>? {
    val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    val sessionId = prefs.getString("sessionId", null) ?: return null
    return mapOf(
      "sessionId" to sessionId,
      "phase" to (prefs.getString("phase", "focus") ?: "focus"),
      "status" to (prefs.getString("status", "canceled") ?: "canceled"),
      "durationSeconds" to prefs.getInt("durationSeconds", 0),
      "timeMs" to prefs.getLong("timeMs", 0L).toDouble(),
      "currentRound" to prefs.getInt("currentRound", 1),
      "roundsBeforeLongBreak" to prefs.getInt("roundsBeforeLongBreak", 4),
      "playSound" to prefs.getBoolean("playSound", false),
      "vibrate" to prefs.getBoolean("vibrate", false),
    )
  }

  fun show(context: Context, sessionId: String, phase: String, status: String,
           durationSeconds: Int, timeMs: Long, currentRound: Int,
           roundsBeforeLongBreak: Int, playSound: Boolean, vibrate: Boolean) {
    if (sessionId.isBlank() || phase !in setOf("focus", "shortBreak", "longBreak")
      || status !in setOf("running", "paused") || durationSeconds < 1 || timeMs < 1) return
    val current = snapshot(context)
    // A native action may have arrived while JS was suspended. Its result wins until JS catches up.
    if (current?.get("sessionId") == sessionId && pendingAction(context)
      && (current["status"] != status || current["timeMs"] != timeMs.toDouble())) return
    save(context, sessionId, phase, status, durationSeconds, timeMs, false,
      currentRound, roundsBeforeLongBreak, playSound, vibrate)
    if (status == "running") scheduleExpiry(context, sessionId, timeMs) else cancelExpiry(context)
    render(context)
  }

  fun clear(context: Context) {
    cancelExpiry(context)
    manager(context).cancel(NOTIFICATION_ID)
  }

  fun handleAction(context: Context, action: String?, sessionId: String?) {
    val current = snapshot(context) ?: return
    if (current["sessionId"] != sessionId) return
    val status = current["status"] as String
    val timeMs = (current["timeMs"] as Double).toLong()
    val nowMs = System.currentTimeMillis()
    val nextStatus: String
    val nextTimeMs: Long
    when (action) {
      ACTION_PAUSE -> {
        if (status != "running") return
        if (timeMs <= nowMs) {
          expire(context, sessionId)
          return
        }
        nextStatus = "paused"
        nextTimeMs = max(1, timeMs - nowMs)
      }
      ACTION_RESUME -> {
        if (status != "paused") return
        nextStatus = "running"
        nextTimeMs = nowMs + timeMs
      }
      ACTION_CANCEL -> {
        if (status != "running" && status != "paused") return
        nextStatus = "canceled"
        nextTimeMs = 0
      }
      ACTION_EXPIRE -> {
        if (status == "running" && timeMs <= nowMs) expire(context, sessionId)
        return
      }
      else -> return
    }
    save(context, sessionId!!, current["phase"] as String, nextStatus,
      current["durationSeconds"] as Int, nextTimeMs, true,
      current["currentRound"] as Int, current["roundsBeforeLongBreak"] as Int,
      current["playSound"] as Boolean, current["vibrate"] as Boolean)
    if (nextStatus == "running") scheduleExpiry(context, sessionId, nextTimeMs)
    else cancelExpiry(context)
    if (nextStatus == "canceled") clear(context) else render(context)
    NotificationSoundModule.emitTimerAction(snapshot(context))
  }

  private fun expire(context: Context, sessionId: String?) {
    val current = snapshot(context) ?: return
    if (current["sessionId"] != sessionId) return
    save(context, sessionId!!, current["phase"] as String, "expired",
      current["durationSeconds"] as Int, current["timeMs"] as Double,
      true, current["currentRound"] as Int, current["roundsBeforeLongBreak"] as Int,
      current["playSound"] as Boolean, current["vibrate"] as Boolean)
    clear(context)
    postCompletion(context, current)
    NotificationSoundModule.emitTimerAction(snapshot(context))
  }

  private fun save(context: Context, sessionId: String, phase: String, status: String,
                   durationSeconds: Int, timeMs: Number, pending: Boolean,
                   currentRound: Int, roundsBeforeLongBreak: Int, playSound: Boolean,
                   vibrate: Boolean) {
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
      .putString("sessionId", sessionId).putString("phase", phase)
      .putString("status", status).putInt("durationSeconds", durationSeconds)
      .putLong("timeMs", timeMs.toLong()).putBoolean("pendingAction", pending)
      .putInt("currentRound", currentRound)
      .putInt("roundsBeforeLongBreak", roundsBeforeLongBreak)
      .putBoolean("playSound", playSound).putBoolean("vibrate", vibrate).commit()
  }

  private fun pendingAction(context: Context): Boolean =
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean("pendingAction", false)

  private fun manager(context: Context): NotificationManager =
    context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

  private fun ensureChannel(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val channel = NotificationChannel(CHANNEL_ID, "Active timer", NotificationManager.IMPORTANCE_LOW)
    channel.description = "Silent countdown and timer controls"
    channel.setSound(null, null)
    channel.enableVibration(false)
    manager(context).createNotificationChannel(channel)
  }

  private fun postCompletion(context: Context, current: Map<String, Any>) {
    if (Build.VERSION.SDK_INT >= 33 && context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
      != PackageManager.PERMISSION_GRANTED) return
    val process = android.app.ActivityManager.RunningAppProcessInfo()
    android.app.ActivityManager.getMyMemoryState(process)
    if (process.importance <= android.app.ActivityManager.RunningAppProcessInfo.IMPORTANCE_FOREGROUND) return
    if (!NotificationManagerCompat.from(context).areNotificationsEnabled()) return
    val phase = current["phase"] as String
    val title = if (phase == "focus") "Focus session complete" else "Break complete"
    val body = when (phase) {
      "focus" -> if ((current["currentRound"] as Int) >= (current["roundsBeforeLongBreak"] as Int))
        "Time for a long break." else "Time for a short break."
      else -> "Ready for another focus session?"
    }
    val playSound = (current["playSound"] as Boolean) && !CompletionSound.isNone(context)
    val vibrate = current["vibrate"] as Boolean
    val channelId = if (playSound) CompletionSound.ensureChannel(context) else COMPLETION_SILENT_CHANNEL_ID
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      if (!playSound) {
        val channel = NotificationChannel(channelId, "Silent timer completions",
          NotificationManager.IMPORTANCE_DEFAULT)
        channel.setSound(null, null)
        channel.enableVibration(false)
        manager(context).createNotificationChannel(channel)
      }
    }
    val channelVibrates = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val channel = manager(context).getNotificationChannel(channelId) ?: return
      if (channel.importance == NotificationManager.IMPORTANCE_NONE) return
      channel.shouldVibrate()
    } else false
    // Let the channel alert only when both feedback switches are on. Otherwise post a
    // silent notification and deliver each enabled effect separately. A user can enable
    // channel vibration in system settings, so avoid a second pulse in that case.
    val channelAlerts = playSound && vibrate
    val builder = NotificationCompat.Builder(context, channelId).setSilent(!channelAlerts)
    builder.setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
      .setContentTitle(title).setContentText(body).setAutoCancel(true)
      .setDefaults(if (playSound && Build.VERSION.SDK_INT < Build.VERSION_CODES.O)
        Notification.DEFAULT_SOUND else 0)
    context.packageManager.getLaunchIntentForPackage(context.packageName)?.let { launch ->
      builder.setContentIntent(PendingIntent.getActivity(context, 0, launch,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
    }
    manager(context).notify(COMPLETION_NOTIFICATION_ID, builder.build())
    if (vibrate && (!channelAlerts || !channelVibrates)) CompletionVibration.pulse(context)
    // setSilent also suppresses channel sound, so play the selected notification tone
    // separately when sound is enabled but the channel notification is silent.
    if (playSound && !channelAlerts) NotificationSoundModule.playSelectedSound(context, channelId)
  }

  private fun render(context: Context) {
    val current = snapshot(context) ?: return
    val status = current["status"] as String
    if (status != "running" && status != "paused") return
    if (Build.VERSION.SDK_INT >= 33 && context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
      != PackageManager.PERMISSION_GRANTED) return
    val phase = when (current["phase"]) {
      "shortBreak" -> "SHORT BREAK"
      "longBreak" -> "LONG BREAK"
      else -> "FOCUS SESSION"
    }
    val sessionId = current["sessionId"] as String
    val duration = formatTime((current["durationSeconds"] as Int).toLong() * 1000)
    val timeMs = (current["timeMs"] as Double).toLong()
    ensureChannel(context)
    @Suppress("DEPRECATION")
    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)
      Notification.Builder(context, CHANNEL_ID) else Notification.Builder(context)
    builder.setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
      .setContentTitle("$phase - $status")
      .setContentText(if (status == "running") "$duration session"
        else "${formatTime(timeMs)} remaining · $duration session")
      .setOngoing(true).setOnlyAlertOnce(true).setAutoCancel(false)
      .setCategory(Notification.CATEGORY_PROGRESS).setPriority(Notification.PRIORITY_LOW)
      .setDefaults(0)
    context.packageManager.getLaunchIntentForPackage(context.packageName)?.let { launch ->
      launch.flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
      builder.setContentIntent(PendingIntent.getActivity(context, 0, launch,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
    }
    if (status == "running") {
      builder.setWhen(timeMs).setUsesChronometer(true)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) builder.setChronometerCountDown(true)
      builder.addAction(android.R.drawable.ic_media_pause, "Pause",
        actionIntent(context, ACTION_PAUSE, sessionId, 1))
    } else {
      builder.setShowWhen(false)
      builder.addAction(android.R.drawable.ic_media_play, "Resume",
        actionIntent(context, ACTION_RESUME, sessionId, 2))
    }
    builder.addAction(android.R.drawable.ic_menu_close_clear_cancel, "Cancel",
      actionIntent(context, ACTION_CANCEL, sessionId, 3))
    manager(context).notify(NOTIFICATION_ID, builder.build())
  }

  private fun formatTime(ms: Long): String {
    val seconds = (ms + 999) / 1000
    return "%02d:%02d".format(seconds / 60, seconds % 60)
  }

  private fun actionIntent(context: Context, action: String, sessionId: String, code: Int): PendingIntent {
    val intent = Intent(context, TimerNotificationReceiver::class.java)
      .setAction(action).putExtra("sessionId", sessionId)
    return PendingIntent.getBroadcast(context, code, intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
  }

  private fun expiryIntent(context: Context, sessionId: String): PendingIntent =
    actionIntent(context, ACTION_EXPIRE, sessionId, 4)

  private fun scheduleExpiry(context: Context, sessionId: String, endAtMs: Long) {
    val alarm = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val intent = expiryIntent(context, sessionId)
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M)
        alarm.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, endAtMs, intent)
      else alarm.setExact(AlarmManager.RTC_WAKEUP, endAtMs, intent)
    } catch (_: SecurityException) {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M)
        alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, endAtMs, intent)
      else alarm.set(AlarmManager.RTC_WAKEUP, endAtMs, intent)
    }
  }

  private fun cancelExpiry(context: Context) {
    val alarm = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    alarm.cancel(expiryIntent(context, ""))
  }
}

class TimerNotificationReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    OngoingTimerNotification.handleAction(context, intent.action, intent.getStringExtra("sessionId"))
  }
}
