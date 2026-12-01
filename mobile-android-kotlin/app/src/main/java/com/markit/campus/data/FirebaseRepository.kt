package com.markit.campus.data

import android.content.Context
import com.google.firebase.FirebaseApp
import com.google.firebase.FirebaseOptions
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.FirebaseFirestoreSettings
import com.google.firebase.firestore.ListenerRegistration
import com.google.firebase.firestore.PersistentCacheSettings
import com.google.firebase.firestore.SetOptions
import com.markit.campus.BuildConfig
import com.markit.campus.model.ClassSection
import kotlinx.coroutines.tasks.await

/**
 * Direct Cloud Firestore integration connected to project `gen-lang-client-0260195252`
 * and database `ai-studio-fe740588-d941-4f8a-8dcf-9b685892b1c9`.
 * Mirrors the web app's per-day schema: /attendance_days/{dateKey}/records/{classId}/students/{studentId}
 * Includes persistent offline disk cache so writes queue offline and sync automatically when online.
 */
class FirebaseRepository(private val context: Context) {

    private var cachedDb: FirebaseFirestore? = null

    private fun ensureFirebaseApp(): FirebaseApp? {
        return runCatching {
            val existing = FirebaseApp.getApps(context)
            if (existing.isNotEmpty()) {
                existing.first()
            } else {
                val options = FirebaseOptions.Builder()
                    .setProjectId("gen-lang-client-0260195252")
                    .setApplicationId("1:1073182585806:web:322279ba9491e74677b19f")
                    .setApiKey("AIzaSyDRyVKNyKmz1mNOQrGp0MUrqN3n7bzs5MI")
                    .setGcmSenderId("1073182585806")
                    .build()
                FirebaseApp.initializeApp(context, options)
            }
        }.getOrNull()
    }

    private fun firestoreOrNull(): FirebaseFirestore? {
        cachedDb?.let { return it }
        val app = ensureFirebaseApp() ?: return null
        return runCatching {
            val instance = FirebaseFirestore.getInstance(app, BuildConfig.FIRESTORE_DB_ID)
            runCatching {
                val settings = FirebaseFirestoreSettings.Builder()
                    .setLocalCacheSettings(PersistentCacheSettings.newBuilder().build())
                    .build()
                instance.firestoreSettings = settings
            }
            cachedDb = instance
            instance
        }.getOrNull()
    }

    suspend fun syncClassAttendance(dateKey: String, cls: ClassSection) {
        val db = firestoreOrNull() ?: return
        runCatching {
            val batch = db.batch()
            val dayRef = db.collection("attendance_days").document(dateKey)
            batch.set(
                dayRef,
                mapOf("dateKey" to dateKey, "updatedAt" to System.currentTimeMillis()),
                SetOptions.merge()
            )
            val recRef = dayRef.collection("records").document(cls.id)
            batch.set(
                recRef,
                mapOf(
                    "classId" to cls.id,
                    "code" to cls.code,
                    "gradeLabel" to cls.gradeLabel,
                    "sectionLabel" to cls.sectionLabel,
                    "subject" to cls.subject,
                    "teacherId" to cls.teacherId,
                    "teacherName" to cls.teacherName,
                    "status" to cls.status,
                    "submittedTime" to (cls.submittedTime ?: ""),
                    "totalStudents" to cls.totalStudents
                ),
                SetOptions.merge()
            )
            cls.students.forEach { stu ->
                val stuRef = recRef.collection("students").document(stu.id)
                batch.set(
                    stuRef,
                    mapOf(
                        "studentId" to stu.id,
                        "name" to stu.name,
                        "rollCode" to stu.rollCode,
                        "status" to stu.status.name,
                        "remark" to (stu.remark ?: ""),
                        "leaveReason" to (stu.leaveReason ?: "")
                    ),
                    SetOptions.merge()
                )
            }
            batch.commit().await()
        }
    }

    fun listenDailyAttendance(
        dateKey: String,
        onRemoteUpdate: () -> Unit
    ): ListenerRegistration? {
        val db = firestoreOrNull() ?: return null
        return runCatching {
            db.collection("attendance_days")
                .document(dateKey)
                .collection("records")
                .addSnapshotListener { snapshot, error ->
                    if (error == null && snapshot != null && !snapshot.metadata.hasPendingWrites()) {
                        onRemoteUpdate()
                    }
                }
        }.getOrNull()
    }
}
