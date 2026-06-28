package com.example.data

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.withContext
import retrofit2.Retrofit
import retrofit2.converter.moshi.MoshiConverterFactory
import com.squareup.moshi.Moshi
import com.squareup.moshi.kotlin.reflect.KotlinJsonAdapterFactory

class ShopRepository(private val api: WovenApi) {
    
    private val _allProducts = MutableStateFlow<List<ProductEntity>>(emptyList())
    val allProducts: StateFlow<List<ProductEntity>> = _allProducts.asStateFlow()

    private val _cartItems = MutableStateFlow<List<CartItemEntity>>(emptyList())
    val cartItems: StateFlow<List<CartItemEntity>> = _cartItems.asStateFlow()

    private val _wishlistItems = MutableStateFlow<List<WishlistItemEntity>>(emptyList())
    val wishlistItems: StateFlow<List<WishlistItemEntity>> = _wishlistItems.asStateFlow()

    private val _allOrders = MutableStateFlow<List<OrderDto>>(emptyList())
    val allOrders: StateFlow<List<OrderDto>> = _allOrders.asStateFlow()

    private val _categories = MutableStateFlow<List<CategoryDto>>(emptyList())
    val categories: StateFlow<List<CategoryDto>> = _categories.asStateFlow()

    private val _banners = MutableStateFlow<List<BannerDto>>(emptyList())
    val banners: StateFlow<List<BannerDto>> = _banners.asStateFlow()

    suspend fun fetchCategories() {
        try {
            val response = api.getCategories()
            if (response.isSuccessful) {
                _categories.value = response.body() ?: emptyList()
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }

    suspend fun fetchBanners() {
        try {
            val response = api.getBanners()
            if (response.isSuccessful) {
                _banners.value = response.body() ?: emptyList()
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }

    suspend fun fetchProducts() {
        try {
            val response = api.getProducts()
            if (response.isSuccessful) {
                _allProducts.value = response.body() ?: emptyList()
            }
        } catch (e: Exception) {
            e.printStackTrace()
            // Backend not reachable, handles silent failure as standard for offline
        }
    }
    
    suspend fun fetchOrders() {
        try {
            val response = api.getOrders()
            if (response.isSuccessful) {
                _allOrders.value = response.body() ?: emptyList()
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }

    // Product methods
    suspend fun getProductById(id: Int): ProductEntity? {
        return _allProducts.value.find { it.id == id }
    }

    suspend fun addProduct(product: ProductEntity) {
        try {
             api.createProduct(product)
             fetchProducts() // Sync
        } catch (e: Exception) { e.printStackTrace() }
    }

    suspend fun updateProduct(product: ProductEntity) {
        try {
            api.updateProduct(product.id, product)
            fetchProducts()
        } catch (e: Exception) { e.printStackTrace() }
    }

    suspend fun deleteProduct(product: ProductEntity) {
        try {
            api.deleteProduct(product.id)
            fetchProducts()
        } catch (e: Exception) { e.printStackTrace() }
    }

    suspend fun register(req: RegisterRequest): AuthResponse? {
        return try {
            val res = api.register(req)
            if (res.isSuccessful) res.body() else null
        } catch (e: Exception) {
            e.printStackTrace()
            null
        }
    }

    suspend fun login(req: LoginRequest): AuthResponse? {
        return try {
            val res = api.login(req)
            if (res.isSuccessful) res.body() else null
        } catch (e: Exception) {
            e.printStackTrace()
            null
        }
    }

    suspend fun updateCustomer(id: Int, name: String, phone: String, address: String): AuthResponse? {
        return try {
            val res = api.updateCustomer(id, mapOf("name" to name, "phone" to phone, "address" to address))
            if (res.isSuccessful) res.body() else null
        } catch (e: Exception) {
            e.printStackTrace()
            null
        }
    }

    // Local Cart methods
    suspend fun addToCart(productId: Int, qty: Int = 1) {
        val current = _cartItems.value.toMutableList()
        val index = current.indexOfFirst { it.productId == productId }
        if (index != -1) {
            current[index] = current[index].copy(quantity = current[index].quantity + qty)
        } else {
            current.add(CartItemEntity(productId, qty, false))
        }
        _cartItems.value = current
    }

    suspend fun updateCartItem(productId: Int, qty: Int, saveForLater: Boolean = false) {
        val current = _cartItems.value.toMutableList()
        val index = current.indexOfFirst { it.productId == productId }
        if (index != -1) {
            current[index] = current[index].copy(quantity = qty, saveForLater = saveForLater)
            _cartItems.value = current
        }
    }

    suspend fun removeFromCart(productId: Int) {
        _cartItems.value = _cartItems.value.filter { it.productId != productId }
    }

    suspend fun clearCart() {
        _cartItems.value = emptyList()
    }

    // Wishlist methods
    suspend fun toggleWishlist(productId: Int, isFav: Boolean) {
        val current = _wishlistItems.value.toMutableList()
        if (isFav) {
             if (current.none { it.productId == productId }) current.add(WishlistItemEntity(productId))
        } else {
             current.removeAll { it.productId == productId }
        }
        _wishlistItems.value = current
    }

    // Order methods
    suspend fun placeOrder(order: OrderDto) {
        try {
            api.createOrder(order)
            fetchOrders() // Sync
        } catch (e: Exception) { e.printStackTrace() }
    }

    suspend fun updateOrder(order: OrderDto) {
        fetchOrders()
    }

    // Payment methods
    suspend fun fetchPaymentMethods(): List<PaymentMethodDto> {
        return try {
            val res = api.getPaymentMethods()
            if (res.isSuccessful) res.body() ?: emptyList() else emptyList()
        } catch (e: Exception) {
            e.printStackTrace()
            emptyList()
        }
    }

    suspend fun createPaymentOrder(amount: Double): CreateOrderResponse? {
        return try {
            val res = api.createPaymentOrder(mapOf("amount" to amount))
            if (res.isSuccessful) res.body() else null
        } catch (e: Exception) {
            e.printStackTrace()
            null
        }
    }

    suspend fun verifyPayment(req: VerifyPaymentRequest): PaymentVerifyResponse? {
        return try {
            val res = api.verifyPayment(req)
            if (res.isSuccessful) {
                fetchOrders() // update cached list
                res.body()
            } else null
        } catch (e: Exception) {
            e.printStackTrace()
            null
        }
    }

    suspend fun placeCodOrder(req: CodOrderRequest): PaymentVerifyResponse? {
        return try {
            val res = api.placeCodOrder(req)
            if (res.isSuccessful) {
                fetchOrders() // update cached list
                res.body()
            } else null
        } catch (e: Exception) {
            e.printStackTrace()
            null
        }
    }

    companion object {
        @Volatile
        private var INSTANCE: ShopRepository? = null

        fun getInstance(context: Context): ShopRepository {
            return INSTANCE ?: synchronized(this) {
                // Initialize Retrofit
                val moshi = Moshi.Builder().add(KotlinJsonAdapterFactory()).build()
                val retrofit = Retrofit.Builder()
                    .baseUrl("http://10.0.2.2:3000/") // Localhost emulator loopback IP
                    .addConverterFactory(MoshiConverterFactory.create(moshi))
                    .build()
                
                val api = retrofit.create(WovenApi::class.java)
                val repo = ShopRepository(api)
                INSTANCE = repo
                repo
            }
        }
    }
}
