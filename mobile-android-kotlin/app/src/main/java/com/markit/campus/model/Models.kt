package com.markit.campus.model

import java.time.LocalDate
import java.time.format.DateTimeFormatter

enum class UserRole {
    student,
    teacher,
    admin
}

enum class AttendanceStatus {
    P,
    A,
    L
}

data class GradeCatalogEntry(
    val index: Int,
    val name: String,
    val code: String,
    val rangeStart: Int,
    val rangeEnd: Int,
    val nextGrade: String?
)

val GRADE_CATALOG = listOf(
    GradeCatalogEntry(0, "Nursery", "NUR", 1, 100, "Class 1"),
    GradeCatalogEntry(1, "Class 1", "C1", 101, 200, "Class 2"),
    GradeCatalogEntry(2, "Class 2", "C2", 201, 300, "Class 3"),
    GradeCatalogEntry(3, "Class 3", "C3", 301, 400, "Class 4"),
    GradeCatalogEntry(4, "Class 4", "C4", 401, 500, "Class 5"),
    GradeCatalogEntry(5, "Class 5", "C5", 501, 600, "Class 6"),
    GradeCatalogEntry(6, "Class 6", "C6", 601, 700, "Class 7"),
    GradeCatalogEntry(7, "Class 7", "C7", 701, 800, "Class 8"),
    GradeCatalogEntry(8, "Class 8", "C8", 801, 900, "Class 9"),
    GradeCatalogEntry(9, "Class 9", "C9", 901, 1000, "Class 10"),
    GradeCatalogEntry(10, "Class 10", "C10", 1001, 1100, "Class 11"),
    GradeCatalogEntry(11, "Class 11", "C11", 1101, 1200, "Class 12"),
    GradeCatalogEntry(12, "Class 12", "C12", 1201, 1300, null)
)

val LEAVE_ISSUE_REASONS = listOf(
    "Major Issue",
    "Sick Leave",
    "Urgent Leave",
    "Family Emergency",
    "Medical Appointment",
    "Bereavement",
    "Official School Duty",
    "Transport / Weather Issue",
    "Religious Observance",
    "Other"
)

data class UserProfile(
    val id: String = "",
    val role: UserRole = UserRole.student,
    val name: String = "",
    val title: String = "",
    val subtitle: String = "",
    val initials: String = "MK",
    val className: String? = null,
    val sectionCode: String? = null,
    val campusCode: String = "MK-01",
    val campusName: String = "MarkIt Campus"
)

data class ProvisionedUser(
    val id: String,
    val role: UserRole,
    val name: String,
    val className: String,
    val sectionCode: String,
    val subject: String? = null,
    val guardianName: String? = null,
    val guardianContact: String? = null,
    val hasPassword: Boolean = false,
    val previousIds: List<String> = emptyList(),
    val promotedAt: String? = null
)

data class IssuedCredential(
    val id: String,
    val name: String,
    val className: String,
    val password: String,
    val role: UserRole = UserRole.student
)

data class UserNotification(
    val id: String,
    val targetUserId: String,
    val title: String,
    val message: String,
    val type: String,
    val createdAt: String,
    val read: Boolean
)

data class StudentRosterItem(
    val id: String,
    val roll: String,
    val rollCode: String,
    val name: String,
    val guardianName: String,
    val initials: String,
    val status: AttendanceStatus = AttendanceStatus.P,
    val remark: String? = null,
    val leaveReason: String? = null
)

data class ClassSection(
    val id: String,
    val code: String,
    val dateKey: String? = null,
    val gradeGroup: String = "g8",
    val gradeLabel: String,
    val sectionLabel: String,
    val subject: String,
    val room: String,
    val period: String,
    val timeRange: String,
    val submittedTime: String? = null,
    val submittedAtMs: Long? = null,
    val lastSyncedAt: String? = null,
    val teacherId: String,
    val teacherName: String,
    val teacherCode: String,
    val totalStudents: Int,
    val status: String, // "marked" | "pending" | "upcoming"
    val overdueMinutes: Int? = null,
    val newlyAssigned: Boolean = false,
    val lateCount: Int = 0,
    val students: List<StudentRosterItem> = emptyList()
)

data class DailyTrendPoint(
    val dateKey: String,
    val day: String,
    val rate: Double,
    val markedClasses: Int,
    val totalClasses: Int
)

data class StudentRecentDay(
    val id: String,
    val dateKey: String,
    val dayNumber: String,
    val subject: String,
    val dateLabel: String,
    val teacher: String,
    val period: String,
    val status: String, // "Present" | "Absent" | "Late"
    val note: String? = null
)

data class StudentSubjectStat(
    val subject: String,
    val teacher: String,
    val attended: Int,
    val total: Int,
    val percentage: Double,
    val room: String,
    val schedule: String
)

data class StudentLeaveRequest(
    val id: String,
    val studentId: String,
    val studentName: String,
    val gradeSection: String,
    val type: String, // "Sick" | "Family" | "Other"
    val fromDate: String,
    val toDate: String,
    val days: Int,
    val reason: String,
    val attachmentName: String? = null,
    val submittedAt: String,
    val status: String // "Pending" | "Approved" | "Acknowledged"
)

data class TeacherAllocation(
    val teacherId: String,
    val name: String,
    val initials: String,
    val subject: String,
    val wing: String,
    val assignedSectionCodes: List<String> = emptyList()
)

data class AuditLogEvent(
    val id: String,
    val category: String, // "leave" | "edit" | "roster" | "promotion"
    val badgeLabel: String,
    val secondaryBadge: String? = null,
    val timestamp: String,
    val dateLabel: String,
    val title: String,
    val target: String,
    val actor: String,
    val changeSummary: String,
    val fromValue: String? = null,
    val toValue: String? = null,
    val reason: String,
    val acknowledged: Boolean
)

data class WatchlistStudent(
    val id: String,
    val name: String,
    val gradeSection: String,
    val consecutiveDays: Int,
    val lastPresent: String,
    val guardianContact: String,
    val notified: Boolean
)

data class PushAlertPayload(
    val id: String? = null,
    val title: String,
    val body: String,
    val tag: String? = null,
    val targetRole: String? = null,
    val targetUserIds: List<String>? = null
)

data class WorkspacePayload(
    val user: UserProfile,
    val selectedDate: String,
    val availableDates: List<String> = emptyList(),
    val dailyTrend: List<DailyTrendPoint> = emptyList(),
    val classes: List<ClassSection> = emptyList(),
    val leaveRequests: List<StudentLeaveRequest> = emptyList(),
    val teacherAllocations: List<TeacherAllocation> = emptyList(),
    val auditEvents: List<AuditLogEvent> = emptyList(),
    val watchlist: List<WatchlistStudent> = emptyList(),
    val directory: List<ProvisionedUser> = emptyList(),
    val notifications: List<UserNotification> = emptyList(),
    val studentRecentDays: List<StudentRecentDay> = emptyList(),
    val studentSubjects: List<StudentSubjectStat> = emptyList(),
    val broadcastSentAt: String? = null
)

fun todayDateKey(): String = LocalDate.now().format(DateTimeFormatter.ISO_LOCAL_DATE)
