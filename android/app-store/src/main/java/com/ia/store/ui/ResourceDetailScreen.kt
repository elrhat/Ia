package com.ia.store.ui

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import coil.compose.AsyncImage
import com.ia.store.data.Resource
import com.ia.store.data.Review
import com.ia.store.network.RetrofitClient
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ResourceDetailScreen(
    resourceId: Int,
    onNavigateBack: () -> Unit,
    onOpenCheckout: (String) -> Unit
) {
    var resource by remember { mutableStateOf<Resource?>(null) }
    var reviews by remember { mutableStateOf<List<Review>>(emptyList()) }
    var isLoading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()
    val paymentViewModel: PaymentViewModel = viewModel()
    val paymentState by paymentViewModel.paymentState.collectAsState()

    LaunchedEffect(resourceId) {
        scope.launch {
            try {
                // Load resource
                val resourceResponse = RetrofitClient.apiService.getResource(resourceId)
                if (resourceResponse.isSuccessful && resourceResponse.body() != null) {
                    resource = resourceResponse.body()!!
                } else {
                    error = "Failed to load resource"
                }

                // Load reviews
                val reviewsResponse = RetrofitClient.apiService.getReviews(resourceId)
                if (reviewsResponse.isSuccessful && reviewsResponse.body() != null) {
                    reviews = reviewsResponse.body()!!
                }
            } catch (e: Exception) {
                error = e.message ?: "Unknown error"
            } finally {
                isLoading = false
            }
        }

        // Check payment status
        paymentViewModel.checkPaymentStatus(resourceId)
    }

    // Handle checkout URL
    LaunchedEffect(paymentState) {
        if (paymentState is PaymentState.CheckoutReady) {
            val checkoutUrl = (paymentState as PaymentState.CheckoutReady).checkoutUrl
            onOpenCheckout(checkoutUrl)
            paymentViewModel.reset()
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(resource?.title ?: "Loading...") },
                navigationIcon = {
                    IconButton(onClick = onNavigateBack) {
                        Icon(Icons.Default.ArrowBack, "Back")
                    }
                }
            )
        }
    ) { padding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
        ) {
            when {
                isLoading -> {
                    CircularProgressIndicator(
                        modifier = Modifier.align(Alignment.Center)
                    )
                }
                error != null -> {
                    Text(
                        text = error!!,
                        color = MaterialTheme.colorScheme.error,
                        modifier = Modifier.align(Alignment.Center)
                    )
                }
                resource != null -> {
                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(16.dp),
                        verticalArrangement = Arrangement.spacedBy(16.dp)
                    ) {
                        // Resource image
                        item {
                            resource!!.imageUrl?.let { imageUrl ->
                                AsyncImage(
                                    model = imageUrl,
                                    contentDescription = resource!!.title,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(300.dp),
                                    contentScale = ContentScale.Crop
                                )
                            }
                        }

                        // Resource info
                        item {
                            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text(
                                    text = resource!!.title,
                                    style = MaterialTheme.typography.headlineMedium
                                )

                                resource!!.description?.let {
                                    Text(
                                        text = it,
                                        style = MaterialTheme.typography.bodyLarge
                                    )
                                }

                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text(
                                        text = "${resource!!.currency} ${resource!!.price}",
                                        style = MaterialTheme.typography.headlineSmall,
                                        color = MaterialTheme.colorScheme.primary
                                    )

                                    if (resource!!.reviewCount > 0) {
                                        Text(
                                            text = "⭐ ${String.format("%.1f", resource!!.avgRating)} (${resource!!.reviewCount})",
                                            style = MaterialTheme.typography.bodyLarge
                                        )
                                    }
                                }
                            }
                        }

                        // Payment section
                        item {
                            PaymentSection(
                                paymentState = paymentState,
                                onPurchase = { paymentViewModel.createCheckout(resourceId) },
                                onCheckStatus = { paymentViewModel.checkPaymentStatus(resourceId) }
                            )
                        }

                        // Reviews section
                        item {
                            Text(
                                text = "Reviews (${reviews.size})",
                                style = MaterialTheme.typography.titleLarge
                            )
                        }

                        if (reviews.isEmpty()) {
                            item {
                                Text(
                                    text = "No reviews yet",
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        } else {
                            items(reviews) { review ->
                                ReviewCard(review)
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun PaymentSection(
    paymentState: PaymentState,
    onPurchase: () -> Unit,
    onCheckStatus: () -> Unit
) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(
            containerColor = MaterialTheme.colorScheme.primaryContainer
        )
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            when (paymentState) {
                is PaymentState.Idle -> {
                    Button(
                        onClick = onPurchase,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text("Purchase")
                    }
                }
                is PaymentState.Loading -> {
                    CircularProgressIndicator(modifier = Modifier.align(Alignment.CenterHorizontally))
                }
                is PaymentState.Status -> {
                    val status = paymentState.status
                    if (status.hasPayment) {
                        Text("Status: ${status.status}")
                        if (status.isConfirmed) {
                            Text(
                                "✅ Payment confirmed!",
                                color = MaterialTheme.colorScheme.primary,
                                style = MaterialTheme.typography.titleMedium
                            )
                        } else {
                            Button(
                                onClick = onCheckStatus,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Text("Refresh Status")
                            }
                        }
                    } else {
                        Button(
                            onClick = onPurchase,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text("Purchase")
                        }
                    }
                }
                is PaymentState.CheckoutReady -> {
                    Text("Opening checkout...")
                }
                is PaymentState.Error -> {
                    Text(
                        text = paymentState.message,
                        color = MaterialTheme.colorScheme.error
                    )
                    Button(
                        onClick = onPurchase,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text("Try Again")
                    }
                }
            }
        }
    }
}

@Composable
fun ReviewCard(review: Review) {
    Card(
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(
                    text = review.userEmail ?: "Anonymous",
                    style = MaterialTheme.typography.titleSmall
                )
                Text(
                    text = "⭐ ${review.rating}",
                    style = MaterialTheme.typography.bodyMedium
                )
            }

            review.comment?.let {
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = it,
                    style = MaterialTheme.typography.bodyMedium
                )
            }
        }
    }
}
