package com.ia.store.data

import com.squareup.moshi.Json

data class Resource(
    val id: Int,
    val title: String,
    val description: String?,
    val price: Double,
    val currency: String,
    @Json(name = "download_url") val downloadUrl: String?,
    @Json(name = "video_url") val videoUrl: String?,
    @Json(name = "image_url") val imageUrl: String?,
    @Json(name = "avg_rating") val avgRating: Double = 0.0,
    @Json(name = "review_count") val reviewCount: Int = 0,
    @Json(name = "created_at") val createdAt: String?,
    @Json(name = "updated_at") val updatedAt: String?
)

data class Review(
    val id: Int,
    @Json(name = "resource_id") val resourceId: Int,
    @Json(name = "user_id") val userId: Int?,
    val rating: Int,
    val comment: String?,
    @Json(name = "user_email") val userEmail: String?,
    @Json(name = "created_at") val createdAt: String?,
    @Json(name = "updated_at") val updatedAt: String?
)

data class ReviewRequest(
    @Json(name = "resource_id") val resourceId: Int,
    val rating: Int,
    val comment: String?
)

data class Payment(
    val id: Int,
    @Json(name = "user_id") val userId: Int,
    @Json(name = "resource_id") val resourceId: Int,
    @Json(name = "provider_invoice_id") val providerInvoiceId: String?,
    val amount: Double,
    val currency: String,
    val status: String,
    @Json(name = "checkout_url") val checkoutUrl: String?,
    @Json(name = "created_at") val createdAt: String?,
    @Json(name = "updated_at") val updatedAt: String?
)

data class User(
    val id: Int,
    val email: String,
    val role: String,
    @Json(name = "created_at") val createdAt: String?
)

data class AuthRequest(
    val email: String,
    val password: String
)

data class AuthResponse(
    val token: String,
    val user: User
)

data class CheckoutRequest(
    @Json(name = "resource_id") val resourceId: Int
)

data class CheckoutResponse(
    @Json(name = "payment_id") val paymentId: Int,
    @Json(name = "checkout_url") val checkoutUrl: String,
    @Json(name = "provider_invoice_id") val providerInvoiceId: String
)

data class PaymentStatusResponse(
    @Json(name = "has_payment") val hasPayment: Boolean,
    @Json(name = "payment_id") val paymentId: Int? = null,
    val status: String? = null,
    @Json(name = "is_confirmed") val isConfirmed: Boolean = false,
    val amount: Double? = null,
    val currency: String? = null,
    @Json(name = "created_at") val createdAt: String? = null,
    @Json(name = "updated_at") val updatedAt: String? = null
)

data class DownloadUrlResponse(
    @Json(name = "download_url") val downloadUrl: String,
    @Json(name = "expires_in") val expiresIn: Int? = null
)

data class ErrorResponse(
    val error: String
)
