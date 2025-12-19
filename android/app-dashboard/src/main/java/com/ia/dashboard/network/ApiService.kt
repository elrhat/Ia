package com.ia.dashboard.network

import com.ia.dashboard.data.*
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

    // Resources endpoints (Admin CRUD)
    @GET("resources")
    suspend fun getResources(): Response<List<Resource>>

    @GET("resources/{id}")
    suspend fun getResource(@Path("id") id: Int): Response<Resource>

    @POST("resources")
    suspend fun createResource(@Body resource: Resource): Response<Resource>

    @PATCH("resources/{id}")
    suspend fun updateResource(
        @Path("id") id: Int,
        @Body resource: Resource
    ): Response<Resource>

    @DELETE("resources/{id}")
    suspend fun deleteResource(@Path("id") id: Int): Response<Unit>
}
