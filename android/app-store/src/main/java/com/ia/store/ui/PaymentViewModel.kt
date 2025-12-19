package com.ia.store.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.ia.store.data.CheckoutRequest
import com.ia.store.data.PaymentStatusResponse
import com.ia.store.network.RetrofitClient
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

sealed class PaymentState {
    object Idle : PaymentState()
    object Loading : PaymentState()
    data class CheckoutReady(val checkoutUrl: String) : PaymentState()
    data class Status(val status: PaymentStatusResponse) : PaymentState()
    data class Error(val message: String) : PaymentState()
}

class PaymentViewModel : ViewModel() {
    private val _paymentState = MutableStateFlow<PaymentState>(PaymentState.Idle)
    val paymentState: StateFlow<PaymentState> = _paymentState.asStateFlow()

    fun createCheckout(resourceId: Int) {
        viewModelScope.launch {
            _paymentState.value = PaymentState.Loading
            try {
                val response = RetrofitClient.apiService.createCheckout(
                    CheckoutRequest(resourceId)
                )
                if (response.isSuccessful && response.body() != null) {
                    val checkout = response.body()!!
                    _paymentState.value = PaymentState.CheckoutReady(checkout.checkoutUrl)
                } else {
                    _paymentState.value = PaymentState.Error("Failed to create checkout")
                }
            } catch (e: Exception) {
                _paymentState.value = PaymentState.Error(e.message ?: "Unknown error")
            }
        }
    }

    fun checkPaymentStatus(resourceId: Int) {
        viewModelScope.launch {
            _paymentState.value = PaymentState.Loading
            try {
                val response = RetrofitClient.apiService.getPaymentStatus(resourceId)
                if (response.isSuccessful && response.body() != null) {
                    _paymentState.value = PaymentState.Status(response.body()!!)
                } else {
                    _paymentState.value = PaymentState.Error("Failed to get payment status")
                }
            } catch (e: Exception) {
                _paymentState.value = PaymentState.Error(e.message ?: "Unknown error")
            }
        }
    }

    fun reset() {
        _paymentState.value = PaymentState.Idle
    }
}
