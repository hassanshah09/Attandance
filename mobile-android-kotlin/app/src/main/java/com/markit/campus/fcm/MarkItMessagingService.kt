package com.markit.campus.fcm

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.ActivityCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage
import com.markit.campus.MainActivity
import kotlin.math.abs

object MarkItNotificationHelper {
    const val CHANNEL_ATTENDANCE_DONE = "markit_attendance_done"
    const val CHANNEL_TEACHER_REMINDER = "markit_teacher_reminder"
    const val CHANNEL_ANNOUNCEMENTS = "markit_school_announcements"

    fun ensureChannels(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val adminChannel = NotificationChannel(
                CHANNEL_ATTENDANCE_DONE,
                "Admin Attendance Alerts",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Instant push alerts when teachers submit class attendance."
                enableVibration(true)
            }
            val reminderChannel = NotificationChannel(
                CHANNEL_TEACHER_REMINDER,
                "Teacher Attendance Reminders",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Real-time reminders sent by Admin/Principal to mark attendance."
                enableVibration(true)
            }
            val announcementChannel = NotificationChannel(
                CHANNEL_ANNOUNCEMENTS,
                "Important School Announcements",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "School-wide urgent announcements and circulars from Admin/Principal."
                enableVibration(true)
            }
            manager.createNotificationChannel(adminChannel)
            manager.createNotificationChannel(reminderChannel)
            manager.createNotificationChannel(announcementChannel)
        }
    }

    fun showPushNotification(
        context: Context,
        title: String,
        body: String,
        isReminder: Boolean = false,
        tag: String = "markit_alert",
        isAnnouncement: Boolean = false
    ) {
        ensureChannels(context)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val granted = ActivityCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
            if (!granted) return
        }

        val intent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val pendingIntent = PendingIntent.getActivity(
            context,
            abs(tag.hashCode()),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val channelId = when {
            isAnnouncement || title.contains("📢") -> CHANNEL_ANNOUNCEMENTS
            isReminder -> CHANNEL_TEACHER_REMINDER
            else -> CHANNEL_ATTENDANCE_DONE
        }
        val notification = NotificationCompat.Builder(context, channelId)
            .setSmallIcon(android.R.drawable.ic_popup_reminder)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(pendingIntent)
            .build()

        NotificationManagerCompat.from(context).notify(abs(tag.hashCode()), notification)
    }
}

class MarkItMessagingService : FirebaseMessagingService() {

    override fun onNewToken(token: String) {
        super.onNewToken(token)
        // Token can be registered with Firestore /users/{uid}/fcmToken when signed in
    }

    override fun onMessageReceived(message: RemoteMessage) {
        super.onMessageReceived(message)
        val title = message.notification?.title ?: message.data["title"] ?: "MarkIt Campus Alert"
        val body = message.notification?.body ?: message.data["body"] ?: "New attendance update"
        val isReminder = message.data["type"] == "reminder" || title.contains("Reminder", ignoreCase = true)
        val tag = message.data["tag"] ?: "fcm_${System.currentTimeMillis()}"
        MarkItNotificationHelper.showPushNotification(
            context = applicationContext,
            title = title,
            body = body,
            isReminder = isReminder,
            tag = tag
        )
    }
}
