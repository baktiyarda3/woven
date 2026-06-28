package com.example.data

import com.squareup.moshi.Json
import com.squareup.moshi.JsonClass
import retrofit2.http.*
import retrofit2.Response

@JsonClass(generateAdapter = true)
data class ProductEntity(
    val id: Int = 0,
    val title: String,
    val category: String = "Saree",
    val description: String = "",
    @Json(name = "price") val priceINR: Double,
    @Json(name = "image_url") val imageUrl: String = "https://images.unsplash.com/photo-1610030469983-98e550d6193c",
    val fabric: String = "",
    @Json(name = "warp_weft") val warpWeft: String = "",
    val craftsmanship: String = "",
    val size: String = "Saree: 5.5 Mtr, Blouse: 0.8 Mtr",
    val rating: Float = 4.8f,
    @Json(name = "stock") var stockCount: Int = 10,
    @Json(name = "variant_name") val variantName: String = "Classic Gold",
    val videoResUrl: String = ""
)

@JsonClass(generateAdapter = true)
data class CategoryDto(
    val id: Int,
    val name: String,
    val description: String
)

@JsonClass(generateAdapter = true)
data class OrderDto(
    @Json(name = "id") val orderId: String,
    @Json(name = "created_at") val dateLong: Long = System.currentTimeMillis(),
    val status: String,
    @Json(name = "total_amount") val totalAmount: Double,
    val productsSummary: String = "",
    val paymentMethod: String = "",
    val address: String = "",
    val trackingCode: String = "",
    val trackingMilestones: String = ""
)

// The API interfaces
interface WovenApi {
    @GET("api/products")
    suspend fun getProducts(): Response<List<ProductEntity>>

    @POST("api/products")
    suspend fun createProduct(@Body product: ProductEntity): Response<ProductEntity>

    @PUT("api/products/{id}")
    suspend fun updateProduct(@Path("id") id: Int, @Body product: ProductEntity): Response<ProductEntity>

    @DELETE("api/products/{id}")
    suspend fun deleteProduct(@Path("id") id: Int): Response<Unit>

    @GET("api/categories")
    suspend fun getCategories(): Response<List<CategoryDto>>

    @GET("api/banners")
    suspend fun getBanners(): Response<List<BannerDto>>

    @GET("api/orders")
    suspend fun getOrders(): Response<List<OrderDto>>
    
    @POST("api/orders")
    suspend fun createOrder(@Body order: OrderDto): Response<OrderDto>

    @GET("api/payment/methods")
    suspend fun getPaymentMethods(): Response<List<PaymentMethodDto>>

    @POST("api/payment/create-order")
    suspend fun createPaymentOrder(@Body req: Map<String, Double>): Response<CreateOrderResponse>

    @POST("api/payment/verify")
    suspend fun verifyPayment(@Body req: VerifyPaymentRequest): Response<PaymentVerifyResponse>

    @POST("api/payment/cod-order")
    suspend fun placeCodOrder(@Body req: CodOrderRequest): Response<PaymentVerifyResponse>

    @POST("api/auth/register")
    suspend fun register(@Body req: RegisterRequest): Response<AuthResponse>

    @POST("api/auth/login")
    suspend fun login(@Body req: LoginRequest): Response<AuthResponse>

    @PUT("api/customers/{id}")
    suspend fun updateCustomer(@Path("id") id: Int, @Body req: Map<String, String>): Response<AuthResponse>
}

@JsonClass(generateAdapter = true)
data class BannerDto(
    val id: Int,
    val title: String,
    @Json(name = "image_url") val imageUrl: String,
    @Json(name = "link_url") val linkUrl: String? = null,
    @Json(name = "is_active") val isActive: Boolean = true
)

@JsonClass(generateAdapter = true)
data class RegisterRequest(
    val name: String,
    val email: String,
    val phone: String,
    val password: String,
    val address: String
)

@JsonClass(generateAdapter = true)
data class LoginRequest(
    val email: String,
    val password: String
)

@JsonClass(generateAdapter = true)
data class CustomerDto(
    val id: Int,
    val name: String,
    val email: String,
    val phone: String,
    val address: String
)

@JsonClass(generateAdapter = true)
data class AuthResponse(
    val success: Boolean,
    val customer: CustomerDto
)

@JsonClass(generateAdapter = true)
data class PaymentMethodDto(
    val id: Int,
    val code: String,
    val name: String,
    @Json(name = "is_enabled") val isEnabled: Boolean
)

@JsonClass(generateAdapter = true)
data class CreateOrderResponse(
    val success: Boolean,
    val order_id: String,
    val amount: Double,
    val currency: String
)

@JsonClass(generateAdapter = true)
data class CartItemPayload(
    val id: Int,
    val quantity: Int,
    val price: Double
)

@JsonClass(generateAdapter = true)
data class VerifyPaymentRequest(
    val razorpay_order_id: String,
    val razorpay_payment_id: String,
    val razorpay_signature: String = "sim_sig",
    val customer_id: Int,
    val total_amount: Double,
    val payment_method: String,
    val cart_items: List<CartItemPayload>
)

@JsonClass(generateAdapter = true)
data class CodOrderRequest(
    val customer_id: Int,
    val total_amount: Double,
    val cart_items: List<CartItemPayload>
)

@JsonClass(generateAdapter = true)
data class PaymentVerifyResponse(
    val success: Boolean,
    val order: OrderDto
)

// Local Cart & Wishlist states since Backend only tracks Orders 
// (For full sync, backend user entity would be required)
data class CartItemEntity(
    val productId: Int,
    val quantity: Int,
    val saveForLater: Boolean = false
)

data class WishlistItemEntity(
    val productId: Int,
    val timestamp: Long = System.currentTimeMillis()
)

