package com.ia.store.network

import com.ia.store.data.*
import retrofit2.Response
import retrofit2.http.*

interface ApiService {
    // Auth endpoints
    @POST("auth/signup")
    suspend fun signup(@Body request: AuthRequest): Response<AuthResponse>

    @POST("auth/login")
    suspend fun login(@Body request: AuthRequest): Response<AuthResponse>

    @GET("auth/me")
    suspend fun getCurrentUser(): Response<User>

    // Resources endpoints
    @GET("resources")
    suspend fun getResources(): Response<List<Resource>>

    @GET("resources/{id}")
    suspend fun getResource(@Path("id") id: Int): Response<Resource>

    // Admin only
    @POST("resources")
    suspend fun createResource(@Body resource: Resource): Response<Resource>

    @PATCH("resources/{id}")
    suspend fun updateResource(
        @Path("id") id: Int,
        @Body resource: Resource
    ): Response<Resource>

    @DELETE("resources/{id}")
    suspend fun deleteResource(@Path("id") id: Int): Response<Unit>

    // Reviews endpoints
    @GET("reviews/resource/{resourceId}")
    suspend fun getReviews(@Path("resourceId") resourceId: Int): Response<List<Review>>

    @POST("reviews")
    suspend fun createReview(@Body review: ReviewRequest): Response<Review>

    @GET("reviews/resource/{resourceId}/my-review")
    suspend fun getMyReview(@Path("resourceId") resourceId: Int): Response<Review>

    @DELETE("reviews/{id}")
    suspend fun deleteReview(@Path("id") id: Int): Response<Unit>

    // Payments endpoints
    @POST("payments/checkout")
    suspend fun createCheckout(@Body request: CheckoutRequest): Response<CheckoutResponse>

    @GET("payments/{id}")
    suspend fun getPayment(@Path("id") id: Int): Response<Payment>

    @GET("payments/status/{resourceId}")
    suspend fun getPaymentStatus(@Path("resourceId") resourceId: Int): Response<PaymentStatusResponse>

    @GET("payments/download/{resourceId}")
    suspend fun getDownloadUrl(@Path("resourceId") resourceId: Int): Response<DownloadUrlResponse>
}
