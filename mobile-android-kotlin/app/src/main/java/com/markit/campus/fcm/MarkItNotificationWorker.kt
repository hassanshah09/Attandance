package com.markit.campus.fcm

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.google.gson.Gson
import com.google.gson.JsonObject
import com.google.gson.reflect.TypeToken
import com.markit.campus.BuildConfig
import com.markit.campus.model.UserNotification
import okhttp3.OkHttpClient
import okhttp3.Request
import java.net.URLEncoder
import java.util.concurrent.TimeUnit

class MarkItNotificationWorker(
    appContext: Context,
    workerParams: WorkerParameters
) : CoroutineWorker(appContext, workerParams) {

    private val client = OkHttpClient.Builder()
        .connectTimeout(10, TimeUnit.SECONDS)
        .readTimeout(15, TimeUnit.SECONDS)
        .build()
    private val gson = Gson()

    override suspend fun doWork(): Result {
        val prefs = applicationContext.getSharedPreferences("markit_prefs", Context.MODE_PRIVATE)
        val deviceId = prefs.getString("device_id", null) ?: return Result.success()
        val activeUserId = prefs.getString("active_user_id", null) ?: return Result.success()
        val baseUrl = (prefs.getString("server_url", BuildConfig.MARKIT_BASE_URL)
            ?: BuildConfig.MARKIT_BASE_URL).trimEnd('/')

        return runCatching {
            val encDev = URLEncoder.encode(deviceId, "UTF-8")
            val encUser = URLEncoder.encode(activeUserId, "UTF-8")
            val req = Request.Builder()
                .url("$baseUrl/api/device/notifications?deviceId=$encDev&userId=$encUser")
                .get()
                .build()

            client.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return@use
                val body = resp.body?.string() ?: return@use
                val obj = gson.fromJson(body, JsonObject::class.java)
                val authorized = obj.get("authorized")?.asBoolean ?: false
                val serverActiveUser = obj.get("activeUserId")?.asString
                if (!authorized || !serverActiveUser.equals(activeUserId, ignoreCase = true)) {
                    return@use
                }
                val listType = object : TypeToken<List<UserNotification>>() {}.type
                val items: List<UserNotification> =
                    gson.fromJson(obj.get("notifications"), listType) ?: emptyList()

                val shownIds = prefs.getStringSet("shown_bg_notif_ids", emptySet())?.toMutableSet()
                    ?: mutableSetOf()
                var changed = false
                items.filter { !it.read }.take(8).forEach { notif ->
                    if (!shownIds.contains(notif.id)) {
                        val isReminder = notif.title.contains("Reminder", ignoreCase = true) ||
                            notif.type.equals("reminder", ignoreCase = true)
                        val isAnnouncement = notif.type.equals("announcement", ignoreCase = true) ||
                            notif.title.contains("📢")
                        MarkItNotificationHelper.showPushNotification(
                            context = applicationContext,
                            title = notif.title,
                            body = notif.message,
                            isReminder = isReminder,
                            tag = "bg_${notif.id}",
                            isAnnouncement = isAnnouncement
                        )
                        shownIds.add(notif.id)
                        changed = true
                    }
                }
                if (changed) {
                    val trimmed = if (shownIds.size > 100) shownIds.toList().takeLast(100).toSet() else shownIds
                    prefs.edit().putStringSet("shown_bg_notif_ids", trimmed).apply()
                }
            }
            Result.success()
        }.getOrElse { Result.retry() }
    }
}
