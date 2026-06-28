package com.example.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.*
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.*

data class UserProfile(
    val name: String,
    val email: String,
    val address: String,
    val isLoggedIn: Boolean = false,
    val isOtpSent: Boolean = false,
    val id: Int = 1
)

enum class Currency(val symbol: String, val rateToInr: Double) {
    INR("₹", 1.0),
    USD("$", 0.012),
    EUR("€", 0.011),
    AED("AED ", 0.044)
}

enum class Language(val displayName: String) {
    ENGLISH("ENGLISH"),
    HINDI("हिन्दी (HINDI)"),
    BENGALI("বাংলা (BENGALI)")
}

class ShopViewModel(application: Application) : AndroidViewModel(application) {
    private val repository = ShopRepository.getInstance(application)
    private val prefs = application.getSharedPreferences("woven_app_preferences", android.content.Context.MODE_PRIVATE)

    // UI state states
    val products = repository.allProducts
    val cartItems = repository.cartItems
    val wishlistItems = repository.wishlistItems
    val orders = repository.allOrders

    val categories = repository.categories
    val banners = repository.banners

    private val _isLoading = MutableStateFlow(false)
    val isLoading = _isLoading.asStateFlow()

    private val _error = MutableStateFlow<String?>(null)
    val error = _error.asStateFlow()

    // UI View Settings
    private val _themeDark = MutableStateFlow(true) // Zara inspired black style default is dark, toggleable
    val themeDark = _themeDark.asStateFlow()

    private val _currency = MutableStateFlow(Currency.INR)
    val currency = _currency.asStateFlow()

    private val _language = MutableStateFlow(Language.ENGLISH)
    val language = _language.asStateFlow()

    // Search query & interaction
    private val _searchQuery = MutableStateFlow("")
    val searchQuery = _searchQuery.asStateFlow()

    private val _isVoiceSearching = MutableStateFlow(false)
    val isVoiceSearching = _isVoiceSearching.asStateFlow()

    private val _searchHistory = MutableStateFlow(listOf("Silk Sarees", "Bridal Katan", "Handloom Collection"))
    val searchHistory = _searchHistory.asStateFlow()

    // Active Selected Product Details
    private val _selectedProduct = MutableStateFlow<ProductEntity?>(null)
    val selectedProduct = _selectedProduct.asStateFlow()

    // Recently Viewed Products
    private val _recentlyViewed = MutableStateFlow<List<ProductEntity>>(emptyList())
    val recentlyViewed = _recentlyViewed.asStateFlow()

    // User Session
    private val _userProfile = MutableStateFlow(
        UserProfile("Ananya Sharma", "ananya@example.com", "42, Shivala Road, Benares, UP", isLoggedIn = false)
    )
    val userProfile = _userProfile.asStateFlow()

    // AI Advice State
    private val _aiState = MutableStateFlow<StyleAIState>(StyleAIState.Idle)
    val aiState = _aiState.asStateFlow()

    // Promotional Coupon
    private val _activeCoupons = MutableStateFlow(mutableMapOf("FESTIVE10" to 0.10, "BANARAS20" to 0.20))
    val activeCoupons = _activeCoupons.asStateFlow()

    private val _appliedCoupon = MutableStateFlow<String?>(null)
    val appliedCoupon = _appliedCoupon.asStateFlow()

    // Admin Panel Actions & Stats triggers
    private val _adminNotificationTopic = MutableStateFlow("Save 15% on Organza Sarees this weekend!")
    val adminNotificationTopic = _adminNotificationTopic.asStateFlow()

    private val _mockAdminStats = MutableStateFlow(
        mapOf(
            "sales" to 425000.0,
            "orders" to 12.0,
            "visitors" to 1420.0,
            "conversion" to 3.2
        )
    )
    val mockAdminStats = _mockAdminStats.asStateFlow()

    // Payment Gateway states
    private val _paymentMethodsList = MutableStateFlow<List<PaymentMethodDto>>(emptyList())
    val paymentMethodsList = _paymentMethodsList.asStateFlow()

    private val _isCheckingOutState = MutableStateFlow(false)
    val isCheckingOutState = _isCheckingOutState.asStateFlow()

    private val _checkoutSuccessOrderId = MutableStateFlow<String?>(null)
    val checkoutSuccessOrderId = _checkoutSuccessOrderId.asStateFlow()

    private val _razorpayOrderId = MutableStateFlow<String?>(null)
    val razorpayOrderId = _razorpayOrderId.asStateFlow()

    private val _checkoutError = MutableStateFlow<String?>(null)
    val checkoutError = _checkoutError.asStateFlow()

    fun resetCheckoutState() {
        _checkoutSuccessOrderId.value = null
        _razorpayOrderId.value = null
        _checkoutError.value = null
        _isCheckingOutState.value = false
    }

    fun loadPaymentMethods() {
        viewModelScope.launch {
            _paymentMethodsList.value = repository.fetchPaymentMethods()
        }
    }

    init {
        // Load preferences from SharedPreferences
        _themeDark.value = prefs.getBoolean("theme_dark", true)
        val curName = prefs.getString("currency", "INR") ?: "INR"
        _currency.value = try { Currency.valueOf(curName) } catch (e: Exception) { Currency.INR }
        val langName = prefs.getString("language", "ENGLISH") ?: "ENGLISH"
        _language.value = try { Language.valueOf(langName) } catch (e: Exception) { Language.ENGLISH }

        refreshData()
    }

    fun refreshData() {
        viewModelScope.launch {
            _isLoading.value = true
            _error.value = null
            try {
                repository.fetchCategories()
                repository.fetchBanners()
                repository.fetchProducts()
                repository.fetchOrders()
                loadPaymentMethods()
            } catch (e: Exception) {
                _error.value = "Failed to synchronize: ${e.message}"
            } finally {
                _isLoading.value = false
            }
        }
    }

    fun toggleTheme() {
        val newVal = !_themeDark.value
        _themeDark.value = newVal
        prefs.edit().putBoolean("theme_dark", newVal).apply()
    }

    fun setCurrency(cur: Currency) {
        _currency.value = cur
        prefs.edit().putString("currency", cur.name).apply()
    }

    fun setLanguage(lang: Language) {
        _language.value = lang
        prefs.edit().putString("language", lang.name).apply()
    }

    fun updateSearchQuery(q: String) {
        _searchQuery.value = q
    }

    fun triggerVoiceSearch(emulatedResult: String) {
        viewModelScope.launch {
            _isVoiceSearching.value = true
            kotlinx.coroutines.delay(2000) // Emulate listening
            _isVoiceSearching.value = false
            _searchQuery.value = emulatedResult
            addToSearchHistory(emulatedResult)
        }
    }

    fun addToSearchHistory(item: String) {
        if (item.isNotBlank() && !_searchHistory.value.contains(item)) {
            _searchHistory.value = (listOf(item) + _searchHistory.value).take(5)
        }
    }

    fun clearSearchHistory() {
        _searchHistory.value = emptyList()
    }

    fun clearAllFiltersAndSearch() {
        _searchQuery.value = ""
        _selectedProduct.value = null
    }

    fun selectProduct(product: ProductEntity) {
        _selectedProduct.value = product
        // Add to recently viewed without duplicates, keeping max 5
        val updated = listOf(product) + _recentlyViewed.value.filter { it.id != product.id }
        _recentlyViewed.value = updated.take(5)
    }

    // Cart actions
    fun addToCart(product: ProductEntity) {
        viewModelScope.launch {
            val existing = cartItems.value.find { it.productId == product.id }
            if (existing != null) {
                repository.updateCartItem(product.id, existing.quantity + 1, false)
            } else {
                repository.addToCart(product.id, 1)
            }
        }
    }

    fun updateCartQuantity(productId: Int, newQty: Int) {
        viewModelScope.launch {
            if (newQty <= 0) {
                repository.removeFromCart(productId)
            } else {
                val existing = cartItems.value.find { it.productId == productId }
                repository.updateCartItem(productId, newQty, existing?.saveForLater ?: false)
            }
        }
    }

    fun toggleSaveForLater(productId: Int) {
        viewModelScope.launch {
            val existing = cartItems.value.find { it.productId == productId }
            if (existing != null) {
                repository.updateCartItem(productId, existing.quantity, !existing.saveForLater)
            }
        }
    }

    fun removeFromCart(productId: Int) {
        viewModelScope.launch {
            repository.removeFromCart(productId)
        }
    }

    // Wishlist actions
    fun toggleWishlist(productId: Int) {
        viewModelScope.launch {
            val isNowFav = !wishlistItems.value.any { it.productId == productId }
            repository.toggleWishlist(productId, isNowFav)
        }
    }

    // Coupon applying
    fun applyCoupon(code: String): Boolean {
        val uppercaseCode = code.uppercase()
        return if (_activeCoupons.value.containsKey(uppercaseCode)) {
            _appliedCoupon.value = uppercaseCode
            true
        } else {
            false
        }
    }

    fun removeCoupon() {
        _appliedCoupon.value = null
    }

    // Order Placing (Database Connected with Payment Router)
    fun createOnlinePaymentOrder(amount: Double) {
        viewModelScope.launch {
            _isCheckingOutState.value = true
            _checkoutError.value = null
            _razorpayOrderId.value = null
            try {
                // Always process payments in INR
                val res = repository.createPaymentOrder(amount)
                if (res != null && res.success) {
                    _razorpayOrderId.value = res.order_id
                } else {
                    _checkoutError.value = "Failed to initialize secure online transaction."
                }
            } catch (e: Exception) {
                _checkoutError.value = "Network connection failed: ${e.message}"
            } finally {
                _isCheckingOutState.value = false
            }
        }
    }

    fun verifyOnlinePaymentSignature(
        rzpOrderId: String, 
        rzpPaymentId: String, 
        totalPrice: Double, 
        paymentMethod: String
    ) {
        viewModelScope.launch {
            _isCheckingOutState.value = true
            _checkoutError.value = null
            try {
                val itemsPayload = cartItems.value.map { item ->
                    val prod = products.value.find { it.id == item.productId }
                    CartItemPayload(
                        id = item.productId,
                        quantity = item.quantity,
                        price = prod?.priceINR ?: 0.0
                    )
                }

                val req = VerifyPaymentRequest(
                    razorpay_order_id = rzpOrderId,
                    razorpay_payment_id = rzpPaymentId,
                    customer_id = 1, // default customer ID in sandbox profiling
                    total_amount = totalPrice,
                    payment_method = paymentMethod,
                    cart_items = itemsPayload
                )

                val res = repository.verifyPayment(req)
                if (res != null && res.success) {
                    _checkoutSuccessOrderId.value = "WVN-${res.order.orderId}"
                    repository.clearCart()
                    _appliedCoupon.value = null
                } else {
                    _checkoutError.value = "Payment confirmation validation refused by server."
                }
            } catch (e: Exception) {
                _checkoutError.value = "Failed to synchronize payment: ${e.message}"
            } finally {
                _isCheckingOutState.value = false
            }
        }
    }

    fun checkoutCodDirect(totalPrice: Double) {
        viewModelScope.launch {
            _isCheckingOutState.value = true
            _checkoutError.value = null
            try {
                val itemsPayload = cartItems.value.map { item ->
                    val prod = products.value.find { it.id == item.productId }
                    CartItemPayload(
                        id = item.productId,
                        quantity = item.quantity,
                        price = prod?.priceINR ?: 0.0
                    )
                }

                val req = CodOrderRequest(
                    customer_id = 1,
                    total_amount = totalPrice,
                    cart_items = itemsPayload
                )

                val res = repository.placeCodOrder(req)
                if (res != null && res.success) {
                    _checkoutSuccessOrderId.value = "WVN-${res.order.orderId}"
                    repository.clearCart()
                    _appliedCoupon.value = null
                } else {
                    _checkoutError.value = "Failed to register cash-on-delivery order."
                }
            } catch (e: Exception) {
                _checkoutError.value = "Loom transaction pipeline failed: ${e.message}"
            } finally {
                _isCheckingOutState.value = false
            }
        }
    }

    // Deprecated backward-compatible method for existing screens
    fun checkout(paymentMethod: String, fullAddress: String, totalPrice: Double) {
        if (paymentMethod.lowercase() == "cod") {
            checkoutCodDirect(totalPrice)
        } else {
            createOnlinePaymentOrder(totalPrice)
        }
    }

    // Order administrative tracking modifications
    fun updateOrderStatus(orderId: String, newStatus: String) {
        viewModelScope.launch {
            val all = orders.value
            val match = all.find { it.orderId == orderId }
            if (match != null) {
                // Update milestone boolean strings based on new status
                val milestones = match.trackingMilestones.split(";").map {
                    val split = it.split(",")
                    val name = split[0]
                    var flag = split[1]
                    when (newStatus) {
                        "Processing" -> if (name == "Ordered") flag = "1"
                        "Shipped" -> if (name == "Ordered" || name == "Packed" || name == "Shipped") flag = "1"
                        "Delivered" -> if (name == "Ordered" || name == "Packed" || name == "Shipped" || name == "Delivered") flag = "1"
                    }
                    "$name,$flag"
                }.joinToString(";")

                repository.updateOrder(match.copy(status = newStatus, trackingMilestones = milestones))
            }
        }
    }

    fun requestOrderReturn(orderId: String) {
        viewModelScope.launch {
            val match = orders.value.find { it.orderId == orderId }
            if (match != null) {
                repository.updateOrder(match.copy(status = "Returned"))
            }
        }
    }

    fun requestOrderCancel(orderId: String) {
        viewModelScope.launch {
            val match = orders.value.find { it.orderId == orderId }
            if (match != null) {
                repository.updateOrder(match.copy(status = "Cancelled"))
            }
        }
    }

    // Customer login / signup flows with Backend Sync and Simulation Fallback
    fun mockSendOtp(phone: String) {
        _userProfile.value = _userProfile.value.copy(isOtpSent = true)
    }

    fun mockVerifyOtp(code: String) {
        if (code == "1234" || code == "123456" || code.length >= 4) {
            _userProfile.value = _userProfile.value.copy(isLoggedIn = true, isOtpSent = false)
        }
    }

    fun mockGoogleLogin() {
        _userProfile.value = UserProfile("Baktiyar S.", "baktiyar@woven.com", "Luxury Estates, Suite 100, Delhi, In", isLoggedIn = true, id = 1)
    }

    fun mockLogOut() {
        _userProfile.value = _userProfile.value.copy(isLoggedIn = false)
    }

    fun registerCustomer(name: String, email: String, phone: String, password: String, address: String, onSuccess: () -> Unit, onError: (String) -> Unit) {
        viewModelScope.launch {
            _isLoading.value = true
            try {
                val res = repository.register(RegisterRequest(name, email, phone, password, address))
                if (res != null && res.success) {
                    _userProfile.value = UserProfile(
                        name = res.customer.name,
                        email = res.customer.email,
                        address = res.customer.address,
                        isLoggedIn = true,
                        isOtpSent = false,
                        id = res.customer.id
                    )
                    onSuccess()
                } else {
                    onError("Failed to register. Email may already be in use.")
                }
            } catch (e: Exception) {
                onError(e.message ?: "Network error during register")
            } finally {
                _isLoading.value = false
            }
        }
    }

    fun loginCustomer(email: String, password: String, onSuccess: () -> Unit, onError: (String) -> Unit) {
        viewModelScope.launch {
            _isLoading.value = true
            try {
                val res = repository.login(LoginRequest(email, password))
                if (res != null && res.success) {
                    _userProfile.value = UserProfile(
                        name = res.customer.name,
                        email = res.customer.email,
                        address = res.customer.address,
                        isLoggedIn = true,
                        isOtpSent = false,
                        id = res.customer.id
                    )
                    onSuccess()
                } else {
                    onError("Invalid email or password.")
                }
            } catch (e: Exception) {
                onError(e.message ?: "Network error during login")
            } finally {
                _isLoading.value = false
            }
        }
    }

    fun updateCustomerProfile(name: String, phone: String, address: String) {
        viewModelScope.launch {
            try {
                val res = repository.updateCustomer(userProfile.value.id, name, phone, address)
                if (res != null && res.success) {
                    _userProfile.value = _userProfile.value.copy(
                        name = res.customer.name,
                        address = res.customer.address
                    )
                }
            } catch (e: Exception) {
                e.printStackTrace()
            }
        }
    }

    fun updateAddress(newAddr: String, newName: String) {
        _userProfile.value = _userProfile.value.copy(name = newName, address = newAddr)
    }

    // AI Styling Generator
    fun triggerAIStylingAdvice(sareeTitle: String, occasion: String, drape: String) {
        viewModelScope.launch {
            GeminiStylist.getStylingAdvice(sareeTitle, occasion, drape).collect { state ->
                _aiState.value = state
            }
        }
    }

    fun clearAIAdvice() {
        _aiState.value = StyleAIState.Idle
    }

    // Admin Saree Product Add/Edit/Delete
    fun adminAddProduct(
        title: String,
        category: String,
        priceINR: Double,
        fabric: String,
        warpWeft: String,
        craftsmanship: String,
        variantName: String,
        desc: String,
        stock: Int,
        imgUrl: String
    ) {
        viewModelScope.launch {
            val finalImgUrl = if (imgUrl.isNotBlank()) imgUrl else "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=800"
            val newProd = ProductEntity(
                title = title,
                category = category,
                priceINR = priceINR,
                fabric = fabric,
                warpWeft = warpWeft,
                craftsmanship = craftsmanship,
                description = desc,
                variantName = variantName,
                stockCount = stock,
                imageUrl = finalImgUrl
            )
            repository.addProduct(newProd)

            // Adjust mock stats as notification of expansion
            _mockAdminStats.value = _mockAdminStats.value.toMutableMap().apply {
                this["sales"] = this["sales"]!! + (priceINR * 0.1) // simulate margin lift
            }
        }
    }

    fun adminEditProduct(product: ProductEntity) {
        viewModelScope.launch {
            repository.updateProduct(product)
        }
    }

    fun adminDeleteProduct(product: ProductEntity) {
        viewModelScope.launch {
            repository.deleteProduct(product)
        }
    }

    fun adminCreateCoupon(code: String, discountPercent: Double) {
        _activeCoupons.value = _activeCoupons.value.toMutableMap().apply {
            this[code.uppercase()] = discountPercent
        }
    }

    fun adminBroadcastNotification(msg: String) {
        _adminNotificationTopic.value = msg
    }
}
