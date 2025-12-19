package com.ia.dashboard.data

import com.squareup.moshi.Json

// Re-use same models as store app
data class Resource(
    val id: Int? = null,
    val title: String,
    val description: String?,
    val price: Double,
    val currency: String = "USD",
    @Json(name = "download_url") val downloadUrl: String?,
    @Json(name = "video_url") val videoUrl: String?,
    @Json(name = "image_url") val imageUrl: String?,
    @Json(name = "avg_rating") val avgRating: Double = 0.0,
    @Json(name = "review_count") val reviewCount: Int = 0,
    @Json(name = "created_at") val createdAt: String? = null,
    @Json(name = "updated_at") val updatedAt: String? = null
)

data class User(
    val id: Int,
    val email: String,
    val role: String,
    @Json(name = "created_at") val createdAt: String?
)

data class AuthRequest(
    val email: String,
    val password: String,
    val role: String = "admin"
)

data class AuthResponse(
    val token: String,
    val user: User
)
