package com.example.ui.screens

import android.content.Intent
import android.net.Uri
import android.util.Log
import android.widget.Toast
import java.util.Random
import com.example.ui.theme.*
import androidx.compose.animation.*
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.drawscope.Fill
import kotlinx.coroutines.launch
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.*
import androidx.compose.material.icons.outlined.FavoriteBorder
import androidx.compose.material.icons.outlined.ShoppingCart
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.rememberAsyncImagePainter
import com.example.data.ProductEntity
import com.example.data.StyleAIState
import com.example.viewmodel.Currency
import com.example.viewmodel.Language
import com.example.viewmodel.ShopViewModel
import kotlinx.coroutines.delay
import java.text.DecimalFormat

// Simple visual enum for Screen state
enum class AppScreen {
    SPLASH,
    HOME,
    SHOP,
    PRODUCT_DETAIL,
    SEARCH,
    WISHLIST,
    CART,
    ACCOUNT,
    ORDERS,
    LOOKBOOK_STYLING
}

// Removed WovenBrandLogo as requested

@Composable
fun DrawerItem(
    label: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    selected: Boolean,
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable { onClick() }
            .background(if (selected) MaterialTheme.colorScheme.primary.copy(alpha = 0.05f) else Color.Transparent)
            .padding(horizontal = 24.dp, vertical = 14.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(
            imageVector = icon,
            contentDescription = label,
            tint = if (selected) BanarasGold else MaterialTheme.colorScheme.primary.copy(alpha = 0.5f),
            modifier = Modifier.size(20.dp)
        )
        Spacer(modifier = Modifier.width(16.dp))
        Text(
            text = label,
            style = MaterialTheme.typography.labelLarge.copy(
                letterSpacing = 1.sp,
                fontSize = 12.sp,
                fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal
            ),
            color = if (selected) BanarasGold else MaterialTheme.colorScheme.primary
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun WovenAppShell(viewModel: ShopViewModel) {
    val context = LocalContext.current
    var currentScreen by remember { mutableStateOf(AppScreen.SPLASH) }
    val isDarkTheme by viewModel.themeDark.collectAsState()
    val activeLang by viewModel.language.collectAsState()
    val activeCur by viewModel.currency.collectAsState()
    val cartItems by viewModel.cartItems.collectAsState()
    val activeCartCount = cartItems.filter { !it.saveForLater }.sumOf { it.quantity }

    val drawerState = rememberDrawerState(initialValue = DrawerValue.Closed)
    val scope = rememberCoroutineScope()

    // Screen back-navigation trace list (Zara-style preserving history)
    val backStack = remember { mutableStateListOf<AppScreen>() }

    fun navigateTo(screen: AppScreen) {
        if (screen == AppScreen.HOME) {
            backStack.clear()
            viewModel.clearAllFiltersAndSearch()
            currentScreen = AppScreen.HOME
        } else if (currentScreen != screen) {
            // Remove previous instances of the screen from backstack to avoid duplication cycles
            backStack.removeAll { it == screen }
            if (currentScreen != AppScreen.HOME && !backStack.contains(AppScreen.HOME)) {
                backStack.add(0, AppScreen.HOME)
            }
            backStack.add(currentScreen)
            currentScreen = screen
        }
    }

    fun navigateBack() {
        if (backStack.isNotEmpty()) {
            currentScreen = backStack.removeAt(backStack.lastIndex)
        } else if (currentScreen != AppScreen.HOME) {
            currentScreen = AppScreen.HOME
        }
    }

    // Android back click handler
    androidx.activity.compose.BackHandler(enabled = currentScreen != AppScreen.SPLASH) {
        if (drawerState.isOpen) {
            scope.launch { drawerState.close() }
        } else if (backStack.isNotEmpty()) {
            navigateBack()
        } else if (currentScreen != AppScreen.HOME) {
            currentScreen = AppScreen.HOME
        } else {
            Toast.makeText(context, "Press home to exit", Toast.LENGTH_SHORT).show()
        }
    }

    // Handle splash timeout
    if (currentScreen == AppScreen.SPLASH) {
        SplashScreenView {
            currentScreen = AppScreen.HOME
        }
    } else {
        ModalNavigationDrawer(
            drawerState = drawerState,
            drawerContent = {
                ModalDrawerSheet(
                    drawerContainerColor = MaterialTheme.colorScheme.background,
                    modifier = Modifier.width(310.dp)
                ) {
                    Spacer(modifier = Modifier.height(24.dp))
                    Text(
                        text = "WOVEN",
                        style = MaterialTheme.typography.titleLarge.copy(
                            fontWeight = FontWeight.SemiBold,
                            letterSpacing = 5.sp,
                            fontSize = 16.sp,
                            fontFamily = FontFamily.Serif
                        ),
                        color = MaterialTheme.colorScheme.primary,
                        modifier = Modifier.padding(horizontal = 24.dp).padding(bottom = 16.dp)
                    )
                    Divider(color = MaterialTheme.colorScheme.primary.copy(alpha = 0.08f))

                    LazyColumn(
                        modifier = Modifier
                            .fillMaxWidth()
                            .weight(1f),
                        contentPadding = PaddingValues(top = 12.dp, bottom = 24.dp)
                    ) {
                        item {
                            Text(
                                text = "MEMBERSHIP & SHOP",
                                style = MaterialTheme.typography.labelSmall.copy(letterSpacing = 2.sp, fontWeight = FontWeight.Bold),
                                color = MaterialTheme.colorScheme.tertiary,
                                modifier = Modifier.padding(horizontal = 24.dp, vertical = 8.dp)
                            )
                        }
                        item {
                            DrawerItem(
                                label = "COUTURE HOME",
                                icon = Icons.Default.Home,
                                selected = currentScreen == AppScreen.HOME,
                                onClick = {
                                    scope.launch { drawerState.close() }
                                    navigateTo(AppScreen.HOME)
                                }
                            )
                            DrawerItem(
                                label = "EXPLORE VAULT COLLECTION",
                                icon = Icons.Default.GridView,
                                selected = currentScreen == AppScreen.SHOP,
                                onClick = {
                                    scope.launch { drawerState.close() }
                                    navigateTo(AppScreen.SHOP)
                                }
                            )
                            DrawerItem(
                                label = "SAVED HEIRLOOMS",
                                icon = Icons.Default.Favorite,
                                selected = currentScreen == AppScreen.WISHLIST,
                                onClick = {
                                    scope.launch { drawerState.close() }
                                    navigateTo(AppScreen.WISHLIST)
                                }
                            )
                            DrawerItem(
                                label = "SHOPPING BAG",
                                icon = Icons.Default.ShoppingBag,
                                selected = currentScreen == AppScreen.CART,
                                onClick = {
                                    scope.launch { drawerState.close() }
                                    navigateTo(AppScreen.CART)
                                }
                            )
                            DrawerItem(
                                label = "ACTIVE TRACKING",
                                icon = Icons.Default.LocalShipping,
                                selected = currentScreen == AppScreen.ORDERS,
                                onClick = {
                                    scope.launch { drawerState.close() }
                                    navigateTo(AppScreen.ORDERS)
                                }
                            )
                            DrawerItem(
                                label = "COUTURIER PROFILE",
                                icon = Icons.Default.Person,
                                selected = currentScreen == AppScreen.ACCOUNT,
                                onClick = {
                                    scope.launch { drawerState.close() }
                                    navigateTo(AppScreen.ACCOUNT)
                                }
                            )
                        }

                        item {
                            Spacer(modifier = Modifier.height(16.dp))
                            Divider(color = MaterialTheme.colorScheme.primary.copy(alpha = 0.05f))
                            Spacer(modifier = Modifier.height(16.dp))
                            Text(
                                text = "PREFERENCES & UTILITIES",
                                style = MaterialTheme.typography.labelSmall.copy(letterSpacing = 2.sp, fontWeight = FontWeight.Bold),
                                color = MaterialTheme.colorScheme.tertiary,
                                modifier = Modifier.padding(horizontal = 24.dp, vertical = 8.dp)
                            )
                        }

                        item {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable { viewModel.toggleTheme() }
                                    .padding(horizontal = 24.dp, vertical = 12.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(
                                        imageVector = if (isDarkTheme) Icons.Default.LightMode else Icons.Default.DarkMode,
                                        contentDescription = "Theme",
                                        tint = MaterialTheme.colorScheme.primary.copy(alpha = 0.7f),
                                        modifier = Modifier.size(18.dp)
                                    )
                                    Spacer(modifier = Modifier.width(12.dp))
                                    Text(
                                        text = "DARK MODE",
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = MaterialTheme.colorScheme.primary
                                    )
                                }
                                Switch(
                                    checked = isDarkTheme,
                                    onCheckedChange = { viewModel.toggleTheme() },
                                    colors = SwitchDefaults.colors(
                                        checkedThumbColor = BanarasGold,
                                        checkedTrackColor = BanarasGold.copy(alpha = 0.3f),
                                        uncheckedThumbColor = Color.Gray,
                                        uncheckedTrackColor = Color.LightGray
                                    )
                                )
                            }
                        }

                        item {
                            Column(modifier = Modifier.padding(horizontal = 24.dp, vertical = 10.dp)) {
                                Text(
                                    text = "REGIONAL LANGUAGE",
                                    style = MaterialTheme.typography.labelSmall.copy(letterSpacing = 1.sp),
                                    color = MaterialTheme.colorScheme.primary.copy(alpha = 0.5f)
                                )
                                Spacer(modifier = Modifier.height(8.dp))
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    Language.values().forEach { lang ->
                                        val isSelected = lang == activeLang
                                        Box(
                                            modifier = Modifier
                                                .weight(1f)
                                                .clickable { viewModel.setLanguage(lang) }
                                                .background(
                                                    if (isSelected) BanarasGold else Color.Transparent,
                                                    shape = RoundedCornerShape(2.dp)
                                                )
                                                .border(
                                                    0.5.dp,
                                                    if (isSelected) BanarasGold else MaterialTheme.colorScheme.primary.copy(alpha = 0.2f),
                                                    shape = RoundedCornerShape(2.dp)
                                                )
                                                .padding(vertical = 4.dp),
                                            contentAlignment = Alignment.Center
                                        ) {
                                            Text(
                                                text = lang.displayName.split(" ")[0].uppercase(),
                                                style = MaterialTheme.typography.labelLarge.copy(fontSize = 9.sp),
                                                color = if (isSelected) Color.White else MaterialTheme.colorScheme.primary,
                                                fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal
                                            )
                                        }
                                    }
                                }
							}
                        }

                        item {
                            Column(modifier = Modifier.padding(horizontal = 24.dp, vertical = 10.dp)) {
                                Text(
                                    text = "BILLING CURRENCY",
                                    style = MaterialTheme.typography.labelSmall.copy(letterSpacing = 1.sp),
                                    color = MaterialTheme.colorScheme.primary.copy(alpha = 0.5f)
                                )
                                Spacer(modifier = Modifier.height(8.dp))
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    Currency.values().forEach { cur ->
                                        val isSelected = cur == activeCur
                                        Box(
                                            modifier = Modifier
                                                .weight(1f)
                                                .clickable { viewModel.setCurrency(cur) }
                                                .background(
                                                    if (isSelected) BanarasGold else Color.Transparent,
                                                    shape = RoundedCornerShape(2.dp)
                                                )
                                                .border(
                                                    0.5.dp,
                                                    if (isSelected) BanarasGold else MaterialTheme.colorScheme.primary.copy(alpha = 0.2f),
                                                    shape = RoundedCornerShape(2.dp)
                                                )
                                                .padding(vertical = 4.dp),
                                            contentAlignment = Alignment.Center
                                        ) {
                                            Text(
                                                text = cur.name,
                                                style = MaterialTheme.typography.labelLarge.copy(fontSize = 9.sp),
                                                color = if (isSelected) Color.White else MaterialTheme.colorScheme.primary,
                                                fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal
                                            )
                                        }
                                    }
                                }
                            }
                        }

                        item {
                            Spacer(modifier = Modifier.height(16.dp))
                            Card(
                                modifier = Modifier
                                    .padding(horizontal = 24.dp)
                                    .fillMaxWidth(),
                                border = BorderStroke(0.5.dp, BanarasGold),
                                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primary.copy(alpha = 0.02f)),
                                shape = RoundedCornerShape(0.dp)
                            ) {
                                Column(modifier = Modifier.padding(12.dp)) {
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        Icon(
                                            imageVector = Icons.Default.Verified,
                                            contentDescription = "Verified Seal",
                                            tint = BanarasGold,
                                            modifier = Modifier.size(16.dp)
                                        )
                                        Spacer(modifier = Modifier.width(6.dp))
                                        Text(
                                            text = "SILK MARK CERTIFIED",
                                            style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold, letterSpacing = 1.sp),
                                            color = BanarasGold
                                        )
                                    }
                                    Spacer(modifier = Modifier.height(4.dp))
                                    Text(
                                        text = "Each garment receives genuine woven tags direct from verified handloom master weavers in Banaras.",
                                        style = MaterialTheme.typography.bodySmall.copy(fontSize = 10.sp, lineHeight = 13.sp),
                                        color = MaterialTheme.colorScheme.primary.copy(alpha = 0.6f)
                                    )
                                }
                            }
                        }
                    }

                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(24.dp),
                        contentAlignment = Alignment.BottomStart
                    ) {
                        Text(
                            text = "VAULT SECURED • AUTHENTIC GUILD",
                            style = MaterialTheme.typography.labelSmall.copy(fontSize = 8.sp, letterSpacing = 2.sp),
                            color = MaterialTheme.colorScheme.primary.copy(alpha = 0.35f)
                        )
                    }
                }
            }
        ) {
            Scaffold(
                topBar = {
                    CenterAlignedTopAppBar(
                        title = {
                            Text(
                                text = "WOVEN",
                                style = MaterialTheme.typography.titleLarge.copy(
                                    fontWeight = FontWeight.SemiBold,
                                    letterSpacing = 5.sp,
                                    fontSize = 16.sp,
                                    fontFamily = FontFamily.Serif
                                ),
                                color = MaterialTheme.colorScheme.primary,
                                modifier = Modifier
                                    .clickable { navigateTo(AppScreen.HOME) }
                                    .testTag("app_logo")
                            )
                        },
                        navigationIcon = {
                            if (backStack.isNotEmpty()) {
                                IconButton(
                                    onClick = { navigateBack() },
                                    modifier = Modifier.testTag("back_button")
                                ) {
                                    Icon(
                                        imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                                        contentDescription = "Back",
                                        tint = MaterialTheme.colorScheme.primary
                                    )
                                }
                            } else {
                                IconButton(
                                    onClick = { scope.launch { drawerState.open() } },
                                    modifier = Modifier.testTag("menu_button")
                                ) {
                                    Icon(
                                        imageVector = Icons.Default.Menu,
                                        contentDescription = "Open Menu",
                                        tint = MaterialTheme.colorScheme.primary
                                    )
                                }
                            }
                        },
                        actions = {
                            IconButton(onClick = { navigateTo(AppScreen.SEARCH) }) {
                                Icon(
                                    imageVector = Icons.Default.Search,
                                    contentDescription = "Instant Search",
                                    tint = MaterialTheme.colorScheme.primary
                                )
                            }
                        },
                        colors = TopAppBarDefaults.centerAlignedTopAppBarColors(
                            containerColor = MaterialTheme.colorScheme.background
                        )
                    )
                },
                bottomBar = {
                    NavigationBar(
                        containerColor = MaterialTheme.colorScheme.background,
                        tonalElevation = 0.dp,
                        modifier = Modifier.windowInsetsPadding(WindowInsets.navigationBars)
                    ) {
                        val items = listOf(
                            Triple(AppScreen.HOME, Icons.Default.Home, "HOME"),
                            Triple(AppScreen.SHOP, Icons.Default.GridView, "SHOP"),
                            Triple(AppScreen.WISHLIST, Icons.Default.Favorite, "WISHLIST"),
                            Triple(AppScreen.CART, Icons.Default.ShoppingBag, "BAG"),
                            Triple(AppScreen.ACCOUNT, Icons.Default.Person, "PROFILE")
                        )

                        items.forEach { (screen, icon, label) ->
                            val isSelected = currentScreen == screen
                            NavigationBarItem(
                                selected = isSelected,
                                onClick = { navigateTo(screen) },
                                icon = {
                                    if (screen == AppScreen.CART && activeCartCount > 0) {
                                        androidx.compose.material3.BadgedBox(
                                            badge = {
                                                androidx.compose.material3.Badge(
                                                    containerColor = MaterialTheme.colorScheme.tertiary,
                                                    contentColor = MaterialTheme.colorScheme.onTertiary
                                                ) {
                                                    Text(activeCartCount.toString(), style = MaterialTheme.typography.labelSmall)
                                                }
                                            }
                                        ) {
                                            Icon(
                                                imageVector = icon,
                                                contentDescription = label,
                                                modifier = Modifier.size(22.dp)
                                            )
                                        }
                                    } else {
                                        Icon(
                                            imageVector = icon,
                                            contentDescription = label,
                                            modifier = Modifier.size(22.dp)
                                        )
                                    }
                                },
                                label = {
                                    Text(
                                        text = label,
                                        style = MaterialTheme.typography.labelMedium,
                                        fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal
                                    )
                                },
                                colors = NavigationBarItemDefaults.colors(
                                    selectedIconColor = MaterialTheme.colorScheme.primary,
                                    unselectedIconColor = MaterialTheme.colorScheme.primary.copy(alpha = 0.4f),
                                    selectedTextColor = MaterialTheme.colorScheme.primary,
                                    unselectedTextColor = MaterialTheme.colorScheme.primary.copy(alpha = 0.4f),
                                    indicatorColor = MaterialTheme.colorScheme.primary.copy(alpha = 0.08f)
                                )
                            )
                        }
                    }
                }
            ) { innerPadding ->
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(innerPadding)
                        .background(MaterialTheme.colorScheme.background)
                ) {
                    AnimatedContent(
                        targetState = currentScreen,
                        transitionSpec = {
                            fadeIn() togetherWith fadeOut()
                        },
                        label = "ScreenTransition"
                    ) { targetScreen ->
                        when (targetScreen) {
                        AppScreen.SPLASH -> { /* already handled above */ }
                        AppScreen.HOME -> HomeScreen(viewModel, onNavigateShop = { navigateTo(AppScreen.SHOP) }, onNavigateSaree = { prod ->
                            viewModel.selectProduct(prod)
                            navigateTo(AppScreen.PRODUCT_DETAIL)
                        })
                        AppScreen.SHOP -> ProductGridScreen(viewModel, onSareeSelected = { prod ->
                            viewModel.selectProduct(prod)
                            navigateTo(AppScreen.PRODUCT_DETAIL)
                        })
                        AppScreen.PRODUCT_DETAIL -> ProductDetailScreen(
                            viewModel = viewModel,
                            onBack = { navigateBack() },
                            onDrapeStyleSheetPressed = {
                                navigateTo(AppScreen.LOOKBOOK_STYLING)
                            },
                            onBuyNowPressed = {
                                viewModel.selectedProduct.value?.let { prod ->
                                    viewModel.addToCart(prod)
                                }
                                navigateTo(AppScreen.CART)
                            }
                        )
                        AppScreen.SEARCH -> SearchScreen(viewModel, onSareeSelected = { prod ->
                            viewModel.selectProduct(prod)
                            navigateTo(AppScreen.PRODUCT_DETAIL)
                        })
                        AppScreen.WISHLIST -> WishlistScreen(viewModel, onSareeSelected = { prod ->
                            viewModel.selectProduct(prod)
                            navigateTo(AppScreen.PRODUCT_DETAIL)
                        })
                        AppScreen.CART -> CartCheckoutScreen(viewModel, onBackToShopping = { navigateTo(AppScreen.SHOP) }, onOrdersNav = { navigateTo(AppScreen.ORDERS) } )
                        AppScreen.ACCOUNT -> CustomerProgressAddressScreen(viewModel, onOrdersNav = { navigateTo(AppScreen.ORDERS) })
                        AppScreen.ORDERS -> OrdersTrackingHistoryScreen(viewModel)
                        AppScreen.LOOKBOOK_STYLING -> SareeStyleGuideScreen(viewModel, onSareeSelected = { prod ->
                            viewModel.selectProduct(prod)
                            navigateTo(AppScreen.PRODUCT_DETAIL)
                        })
                    }
                }
            }
        }
    }
}
}

// ---------------- SPLASH SCREEN ----------------
@Composable
fun SplashScreenView(onComplete: () -> Unit) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color.Black),
        contentAlignment = Alignment.Center
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            Text(
                text = "WOVEN BANARAS",
                fontSize = 32.sp,
                fontFamily = FontFamily.Serif,
                fontWeight = FontWeight.Light,
                letterSpacing = 6.sp,
                color = Color.White,
                textAlign = TextAlign.Center
            )
            Spacer(modifier = Modifier.height(18.dp))
            Text(
                text = "HEIRLOOM SILKS • ARCHIVAL WEAVES",
                fontSize = 11.sp,
                fontFamily = FontFamily.SansSerif,
                letterSpacing = 3.sp,
                color = Color.White.copy(alpha = 0.5f)
            )
            Spacer(modifier = Modifier.height(60.dp))
            CircularProgressIndicator(
                color = Color(0xFFD4AF37),
                strokeWidth = 2.dp,
                modifier = Modifier.size(24.dp)
            )
            Spacer(modifier = Modifier.height(50.dp))
            Text(
                text = "Created by Woven Banaras",
                fontSize = 11.sp,
                fontFamily = FontFamily.Monospace,
                fontStyle = FontStyle.Italic,
                color = Color.White.copy(alpha = 0.3f)
            )
        }
    }

    LaunchedEffect(Unit) {
        delay(2200)
        onComplete()
    }
}

// ---------------- MULTI-CURRENCY CONVERTER HELPERS ----------------
@Composable
fun formatPrice(amountINR: Double, currency: Currency): String {
    val df = DecimalFormat("#,##,###.##")
    val converted = amountINR * currency.rateToInr
    return "${currency.symbol}${df.format(converted)}"
}

// ---------------- HOME SCREEN ----------------
@Composable
fun HomeScreen(viewModel: ShopViewModel, onNavigateShop: () -> Unit, onNavigateSaree: (ProductEntity) -> Unit) {
    val products by viewModel.products.collectAsState()
    val currency by viewModel.currency.collectAsState()
    val liveBanners by viewModel.banners.collectAsState()

    // Banner Slider simulation variables
    val slideshowBanners = if (liveBanners.isNotEmpty()) {
        liveBanners.map { it.imageUrl to it.title }
    } else {
        listOf(
            "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=1200" to "MUGHAL MINIATURE HERITAGE",
            "https://images.unsplash.com/photo-1583391265517-35bbadd01209?auto=format&fit=crop&q=80&w=1200" to "THE IMPERIAL BRIDAL VAULT",
            "https://images.unsplash.com/photo-1610030470216-2fd74feec2c7?auto=format&fit=crop&q=80&w=1200" to "KADWA HANDLOOM COLLECTION"
        )
    }
    var bannerIndex by remember { mutableStateOf(0) }

    LaunchedEffect(Unit) {
        while (true) {
            delay(5000)
            bannerIndex = (bannerIndex + 1) % slideshowBanners.size
        }
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .testTag("home_screen_container")
    ) {
        // Hero Section & Autoplay sliding banners
        item {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(440.dp)
                    .padding(horizontal = 16.dp, vertical = 8.dp)
                    .clip(RoundedCornerShape(24.dp))
                    .background(Color.Black)
            ) {
                val banner = slideshowBanners[bannerIndex]
                Image(
                    painter = rememberAsyncImagePainter(model = banner.first),
                    contentDescription = "Sliding Fashion Banner",
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize()
                )

                // Premium overlay
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(
                            Brush.verticalGradient(
                                colors = listOf(Color.Transparent, Color.Black.copy(alpha = 0.75f)),
                                startY = 250f
                            )
                        )
                )

                Row(
                    modifier = Modifier
                        .align(Alignment.BottomCenter)
                        .fillMaxWidth()
                        .padding(bottom = 32.dp, start = 24.dp, end = 24.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.Bottom
                ) {
                    Column(
                        modifier = Modifier.weight(1f),
                        horizontalAlignment = Alignment.Start
                    ) {
                        Text(
                            text = "LIMITED EDITION",
                            fontSize = 10.sp,
                            fontFamily = FontFamily.SansSerif,
                            fontWeight = FontWeight.SemiBold,
                            letterSpacing = 3.sp,
                            color = Color.White.copy(alpha = 0.75f)
                        )
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = banner.second,
                            fontSize = 26.sp,
                            fontFamily = FontFamily.Serif,
                            fontStyle = FontStyle.Italic,
                            fontWeight = FontWeight.Light,
                            lineHeight = 30.sp,
                            color = Color.White,
                            textAlign = TextAlign.Start
                        )
                    }

                    Spacer(modifier = Modifier.width(16.dp))

                    IconButton(
                        onClick = onNavigateShop,
                        modifier = Modifier
                            .size(52.dp)
                            .background(Color.White, CircleShape)
                            .testTag("explore_collection_button")
                    ) {
                        Icon(
                            imageVector = Icons.Default.ArrowForward,
                            contentDescription = "Explore Collection",
                            tint = Color.Black,
                            modifier = Modifier.size(20.dp)
                        )
                    }
                }

                Row(
                    modifier = Modifier
                        .align(Alignment.BottomEnd)
                        .padding(bottom = 12.dp, end = 24.dp),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    slideshowBanners.indices.forEach { index ->
                        Box(
                            modifier = Modifier
                                .size(if (bannerIndex == index) 16.dp else 6.dp, 6.dp)
                                .clip(RoundedCornerShape(3.dp))
                                .background(if (bannerIndex == index) Color(0xFFD4AF37) else Color.White.copy(alpha = 0.4f))
                        )
                    }
                }
            }
        }

        // Horizontal Heritage Category strip - Editorial Zara Vibe!
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 24.dp)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 8.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.Bottom
                ) {
                    Text(
                        text = "FEATURED CATEGORIES",
                        style = MaterialTheme.typography.labelLarge.copy(
                            fontWeight = FontWeight.Bold,
                            letterSpacing = 2.sp
                        ),
                        color = MaterialTheme.colorScheme.primary
                    )
                    Text(
                        text = "VIEW ALL",
                        style = MaterialTheme.typography.labelMedium.copy(
                            fontWeight = FontWeight.SemiBold,
                            letterSpacing = 1.sp
                        ),
                        color = MaterialTheme.colorScheme.primary,
                        modifier = Modifier
                            .clickable { onNavigateShop() }
                            .padding(bottom = 2.dp)
                    )
                }
                
                val categories = listOf(
                    "Katan Silk" to "01",
                    "Organza Sarees" to "02",
                    "Wedding Collection" to "03",
                    "Bridal Collection" to "04",
                    "Handloom Archive" to "05"
                )

                LazyRow(
                    modifier = Modifier.fillMaxWidth(),
                    contentPadding = PaddingValues(horizontal = 16.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    items(categories) { (cat, num) ->
                        Box(
                            modifier = Modifier
                                .width(140.dp)
                                .height(120.dp)
                                .background(MaterialTheme.colorScheme.surface, RoundedCornerShape(16.dp))
                                .border(1.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.5f), RoundedCornerShape(16.dp))
                                .clickable { onNavigateShop() }
                                .padding(16.dp)
                        ) {
                            Text(
                                text = num,
                                style = MaterialTheme.typography.displayMedium.copy(
                                    fontStyle = FontStyle.Italic,
                                    fontWeight = FontWeight.ExtraLight,
                                    fontSize = 24.sp
                                ),
                                color = MaterialTheme.colorScheme.primary.copy(alpha = 0.15f),
                                modifier = Modifier.align(Alignment.TopStart)
                            )
                            Text(
                                text = cat.uppercase(),
                                style = MaterialTheme.typography.labelLarge.copy(
                                    fontWeight = FontWeight.SemiBold,
                                    fontSize = 11.sp,
                                    letterSpacing = 1.sp
                                ),
                                color = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.align(Alignment.BottomStart)
                            )
                        }
                    }
                }
            }
        }

        // Collection Stories (Editorial Style Sections)
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp)
            ) {
                Divider(color = MaterialTheme.colorScheme.primary.copy(alpha = 0.1f))
                Spacer(modifier = Modifier.height(24.dp))
                
                Text(
                    text = "EDITORIAL ARCHIVE",
                    style = MaterialTheme.typography.displayMedium,
                    color = MaterialTheme.colorScheme.primary,
                    fontWeight = FontWeight.ExtraLight
                )
                Spacer(modifier = Modifier.height(10.dp))
                Text(
                    text = "Every threads in our Banarasi Saree is pre-spun and woven strictly on classic handlooms in Varanasi. Preserving over 400 years of hand-weaving guild cultures.",
                    style = MaterialTheme.typography.bodyLarge,
                    color = MaterialTheme.colorScheme.primary.copy(alpha = 0.6f)
                )
                Spacer(modifier = Modifier.height(20.dp))

                // Large Editorial Showcase Card
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(300.dp)
                        .clickable(onClick = onNavigateShop),
                    shape = RoundedCornerShape(0.dp)
                ) {
                    Box(modifier = Modifier.fillMaxSize()) {
                        Image(
                            painter = rememberAsyncImagePainter(model = "https://images.unsplash.com/photo-1594235048972-4f7e123ff8c5?auto=format&fit=crop&q=80&w=1200"),
                            contentDescription = "Tissue Silk Saree",
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.fillMaxSize()
                        )
                        Box(
                            modifier = Modifier
                                .fillMaxSize()
                                .background(Brush.verticalGradient(colors = listOf(Color.Transparent, Color.Black.copy(0.7f))))
                        )
                        Column(
                            modifier = Modifier
                                .align(Alignment.BottomStart)
                                .padding(16.dp)
                        ) {
                            Text(
                                text = "THE SHEER TISSUE COUTURE",
                                color = Color.White,
                                style = MaterialTheme.typography.titleMedium,
                                letterSpacing = 2.sp
                            )
                            Text(
                                text = "Gossamer metallic wefts crafted for timeless wear.",
                                color = Color.White.copy(alpha = 0.8f),
                                style = MaterialTheme.typography.bodySmall
                            )
                        }
                    }
                }
                Spacer(modifier = Modifier.height(32.dp))
            }
        }

        // Zara-style Editorial Grid of Products
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp)
            ) {
                Text(
                    text = "THE HERITAGE HIGHLIGHTS",
                    style = MaterialTheme.typography.labelLarge,
                    letterSpacing = 2.sp,
                    color = MaterialTheme.colorScheme.primary
                )
                Spacer(modifier = Modifier.height(12.dp))
            }
        }

        // Pull top 4 from products
        val highlights = products.take(4)
        items(highlights) { prod ->
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 12.dp)
                    .clickable { onNavigateSaree(prod) },
                horizontalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                Image(
                    painter = rememberAsyncImagePainter(model = prod.imageUrl),
                    contentDescription = prod.title,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier
                        .size(120.dp, 160.dp)
                        .background(MaterialTheme.colorScheme.primary.copy(alpha = 0.05f))
                )

                Column(
                    modifier = Modifier
                        .weight(1f)
                        .height(160.dp),
                    verticalArrangement = Arrangement.SpaceBetween
                ) {
                    Column {
                        Text(
                            text = prod.category.uppercase(),
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.tertiary,
                            fontWeight = FontWeight.Bold
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = prod.title,
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.primary,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = prod.fabric,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.primary.copy(alpha = 0.6f),
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis
                        )
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = formatPrice(prod.priceINR, currency),
                            style = MaterialTheme.typography.titleSmall,
                            color = MaterialTheme.colorScheme.primary,
                            fontWeight = FontWeight.Bold
                        )

                        Text(
                            text = "BUY NOW →",
                            style = MaterialTheme.typography.labelLarge,
                            color = MaterialTheme.colorScheme.primary,
                            textDecoration = TextDecoration.Underline
                        )
                    }
                }
            }
            Divider(modifier = Modifier.padding(horizontal = 16.dp), color = MaterialTheme.colorScheme.primary.copy(alpha = 0.05f))
        }

        // Aesthetic Professional Global Footer
        item {
            GlobalFooter(viewModel = viewModel)
        }
    }
}

// ---------------- GLOBAL PRODUCTS LIST GRID (ZARA-STYLE) ----------------
@Composable
fun ProductGridScreen(viewModel: ShopViewModel, onSareeSelected: (ProductEntity) -> Unit) {
    val products by viewModel.products.collectAsState()
    val wishlist by viewModel.wishlistItems.collectAsState()
    val currency by viewModel.currency.collectAsState()
    val categoriesState by viewModel.categories.collectAsState()
    val isLoading by viewModel.isLoading.collectAsState()
    val error by viewModel.error.collectAsState()

    var selectedCategoryFilter by remember { mutableStateOf("All") }
    var sortByParam by remember { mutableStateOf("Popular") }

    var showFilterPanel by remember { mutableStateOf(false) }
    var selectedPriceRange by remember { mutableStateOf("All") } // "All", "Under 30K", "30K - 60K", "Above 60K"
    var selectedFabricType by remember { mutableStateOf("All") } // "All", "Silk", "Organza", "Brocade"
    var selectedCraftsmanshipType by remember { mutableStateOf("All") } // "All", "Handloom", "Kadwa", "Fekua"
    var selectedZariTone by remember { mutableStateOf("All") } // "All", "Gold", "Silver", "Copper"
    var selectedStockOnly by remember { mutableStateOf(false) }

    val categories = listOf("All") + categoriesState.map { it.name }

    Column(modifier = Modifier.fillMaxSize()) {
        // Filter Scroll Strip
        LazyRow(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 12.dp),
            contentPadding = PaddingValues(horizontal = 16.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            items(categories) { cat ->
                val isSelected = selectedCategoryFilter == cat
                Button(
                    onClick = { selectedCategoryFilter = cat },
                    shape = RoundedCornerShape(0.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = if (isSelected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surface,
                        contentColor = if (isSelected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.primary
                    ),
                    border = if (isSelected) null else BorderStroke(1.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.12f)),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                ) {
                    Text(cat.uppercase(), fontSize = 10.sp, letterSpacing = 0.5.sp)
                }
            }
        }

        // Sorting Option and Stats bar
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(start = 16.dp, end = 16.dp, bottom = 12.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            val filteredProducts = products.filter { prod ->
                val matchesCategory = selectedCategoryFilter == "All" || prod.category.equals(selectedCategoryFilter, ignoreCase = true)
                val matchesPrice = when (selectedPriceRange) {
                    "Under 30K" -> prod.priceINR < 30000.0
                    "30K - 60K" -> prod.priceINR >= 30000.0 && prod.priceINR <= 60000.0
                    "Above 60K" -> prod.priceINR > 60000.0
                    else -> true
                }
                val matchesFabric = when (selectedFabricType) {
                    "Silk" -> prod.fabric.contains("Silk", ignoreCase = true) || prod.title.contains("Silk", ignoreCase = true)
                    "Organza" -> prod.fabric.contains("Organza", ignoreCase = true) || prod.title.contains("Organza", ignoreCase = true)
                    "Brocade" -> prod.fabric.contains("Brocade", ignoreCase = true) || prod.title.contains("Brocade", ignoreCase = true)
                    else -> true
                }
                val matchesCraft = when (selectedCraftsmanshipType) {
                    "Handloom" -> prod.craftsmanship.contains("Handloom", ignoreCase = true) || prod.description.contains("Handloom", ignoreCase = true)
                    "Kadwa" -> prod.craftsmanship.contains("Kadwa", ignoreCase = true) || prod.description.contains("Kadwa", ignoreCase = true)
                    "Fekua" -> prod.craftsmanship.contains("Fekua", ignoreCase = true) || prod.description.contains("Fekua", ignoreCase = true)
                    else -> true
                }
                val matchesZari = when (selectedZariTone) {
                    "Gold" -> prod.variantName.contains("Gold", ignoreCase = true) || prod.title.contains("Gold", ignoreCase = true) || prod.description.contains("Gold", ignoreCase = true)
                    "Silver" -> prod.variantName.contains("Silver", ignoreCase = true) || prod.title.contains("Silver", ignoreCase = true) || prod.description.contains("Silver", ignoreCase = true)
                    "Copper" -> prod.variantName.contains("Copper", ignoreCase = true) || prod.title.contains("Copper", ignoreCase = true) || prod.description.contains("Copper", ignoreCase = true)
                    else -> true
                }
                val matchesStock = !selectedStockOnly || prod.stockCount > 0

                matchesCategory && matchesPrice && matchesFabric && matchesCraft && matchesZari && matchesStock
            }.sortedWith(
                when (sortByParam) {
                    "Price Low" -> compareBy<ProductEntity> { it.priceINR }
                    "Price High" -> compareByDescending<ProductEntity> { it.priceINR }
                    else -> compareByDescending<ProductEntity> { it.rating }
                }
            )

            Text(
                text = "${filteredProducts.size} SPECIMENS",
                style = MaterialTheme.typography.labelLarge,
                color = MaterialTheme.colorScheme.primary.copy(alpha = 0.6f)
            )

            Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                // Sorting Selector Row
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.clickable {
                        sortByParam = when (sortByParam) {
                            "Popular" -> "Price Low"
                            "Price Low" -> "Price High"
                            else -> "Popular"
                        }
                    }
                ) {
                    Icon(imageVector = Icons.Default.SwapVert, contentDescription = "Sort", modifier = Modifier.size(16.dp), tint = MaterialTheme.colorScheme.tertiary)
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(
                        text = sortByParam.uppercase(),
                        style = MaterialTheme.typography.labelLarge,
                        color = MaterialTheme.colorScheme.primary,
                        fontWeight = FontWeight.Bold
                    )
                }

                // Filter Selector Row
                val hasAnyFilter = selectedPriceRange != "All" || selectedFabricType != "All" || selectedCraftsmanshipType != "All" || selectedZariTone != "All" || selectedStockOnly
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.clickable { showFilterPanel = !showFilterPanel }
                ) {
                    Icon(
                        imageVector = Icons.Default.FilterList,
                        contentDescription = "Filter",
                        modifier = Modifier.size(16.dp),
                        tint = if (hasAnyFilter) BanarasGold else MaterialTheme.colorScheme.tertiary
                    )
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(
                        text = if (hasAnyFilter) "FILTER (*)" else "FILTER",
                        style = MaterialTheme.typography.labelLarge,
                        color = if (hasAnyFilter) BanarasGold else MaterialTheme.colorScheme.primary,
                        fontWeight = FontWeight.Bold
                    )
                }
            }
        }

        // Expandable Filter panel
        AnimatedVisibility(
            visible = showFilterPanel,
            enter = expandVertically() + fadeIn(),
            exit = shrinkVertically() + fadeOut()
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(MaterialTheme.colorScheme.primary.copy(alpha = 0.02f))
                    .border(BorderStroke(0.5.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.05f)))
                    .padding(16.dp)
            ) {
                // Price Filter
                Text("PRICE CLASSIFICATION", style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold, letterSpacing = 1.sp), color = MaterialTheme.colorScheme.tertiary)
                Spacer(modifier = Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("All", "Under 30K", "30K - 60K", "Above 60K").forEach { pr ->
                        val isSel = selectedPriceRange == pr
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .clickable { selectedPriceRange = pr }
                                .background(if (isSel) BanarasGold else Color.Transparent, shape = RoundedCornerShape(2.dp))
                                .border(0.5.dp, if (isSel) BanarasGold else MaterialTheme.colorScheme.primary.copy(alpha = 0.15f), shape = RoundedCornerShape(2.dp))
                                .padding(vertical = 6.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(pr, fontSize = 9.sp, color = if (isSel) Color.White else MaterialTheme.colorScheme.primary, fontWeight = if (isSel) FontWeight.Bold else FontWeight.Normal)
                        }
                    }
                }

                Spacer(modifier = Modifier.height(16.dp))

                // Fabric type
                Text("FABRICS & TEXTURES", style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold, letterSpacing = 1.sp), color = MaterialTheme.colorScheme.tertiary)
                Spacer(modifier = Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("All", "Silk", "Organza", "Brocade").forEach { fb ->
                        val isSel = selectedFabricType == fb
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .clickable { selectedFabricType = fb }
                                .background(if (isSel) BanarasGold else Color.Transparent, shape = RoundedCornerShape(2.dp))
                                .border(0.5.dp, if (isSel) BanarasGold else MaterialTheme.colorScheme.primary.copy(alpha = 0.15f), shape = RoundedCornerShape(2.dp))
                                .padding(vertical = 6.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(fb.uppercase(), fontSize = 9.sp, color = if (isSel) Color.White else MaterialTheme.colorScheme.primary, fontWeight = if (isSel) FontWeight.Bold else FontWeight.Normal)
                        }
                    }
                }

                Spacer(modifier = Modifier.height(16.dp))

                // Craftsmanship Style
                Text("WEAVING STYLE / CRAFTSMANSHIP", style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold, letterSpacing = 1.sp), color = MaterialTheme.colorScheme.tertiary)
                Spacer(modifier = Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("All", "Handloom", "Kadwa", "Fekua").forEach { cf ->
                        val isSel = selectedCraftsmanshipType == cf
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .clickable { selectedCraftsmanshipType = cf }
                                .background(if (isSel) BanarasGold else Color.Transparent, shape = RoundedCornerShape(2.dp))
                                .border(0.5.dp, if (isSel) BanarasGold else MaterialTheme.colorScheme.primary.copy(alpha = 0.15f), shape = RoundedCornerShape(2.dp))
                                .padding(vertical = 6.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(cf.uppercase(), fontSize = 9.sp, color = if (isSel) Color.White else MaterialTheme.colorScheme.primary, fontWeight = if (isSel) FontWeight.Bold else FontWeight.Normal)
                        }
                    }
                }

                Spacer(modifier = Modifier.height(16.dp))

                // Zari Shading metallic threads
                Text("ZARI / THREAD METALLIC", style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold, letterSpacing = 1.sp), color = MaterialTheme.colorScheme.tertiary)
                Spacer(modifier = Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("All", "Gold", "Silver", "Copper").forEach { zr ->
                        val isSel = selectedZariTone == zr
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .clickable { selectedZariTone = zr }
                                .background(if (isSel) BanarasGold else Color.Transparent, shape = RoundedCornerShape(2.dp))
                                .border(0.5.dp, if (isSel) BanarasGold else MaterialTheme.colorScheme.primary.copy(alpha = 0.15f), shape = RoundedCornerShape(2.dp))
                                .padding(vertical = 6.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(zr.uppercase(), fontSize = 9.sp, color = if (isSel) Color.White else MaterialTheme.colorScheme.primary, fontWeight = if (isSel) FontWeight.Bold else FontWeight.Normal)
                        }
                    }
                }

                Spacer(modifier = Modifier.height(16.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        modifier = Modifier.clickable { selectedStockOnly = !selectedStockOnly },
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Checkbox(
                            checked = selectedStockOnly,
                            onCheckedChange = { selectedStockOnly = it },
                            colors = CheckboxDefaults.colors(checkedColor = BanarasGold)
                        )
                        Text("SHOW ONLY IN-STOCK ITEMS", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary)
                    }

                    Text(
                        text = "CLEAR ALL FILTERS",
                        modifier = Modifier
                            .clickable {
                                selectedPriceRange = "All"
                                selectedFabricType = "All"
                                selectedCraftsmanshipType = "All"
                                selectedZariTone = "All"
                                selectedStockOnly = false
                            }
                            .padding(8.dp),
                        style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Bold, textDecoration = TextDecoration.Underline),
                        color = MaterialTheme.colorScheme.tertiary
                    )
                }
            }
        }

        // Zara Clean Double Grid
        val filteredAndSorted = products.filter { prod ->
            val matchesCategory = selectedCategoryFilter == "All" || prod.category.equals(selectedCategoryFilter, ignoreCase = true)
            val matchesPrice = when (selectedPriceRange) {
                "Under 30K" -> prod.priceINR < 30000.0
                "30K - 60K" -> prod.priceINR >= 30000.0 && prod.priceINR <= 60000.0
                "Above 60K" -> prod.priceINR > 60000.0
                else -> true
            }
            val matchesFabric = when (selectedFabricType) {
                "Silk" -> prod.fabric.contains("Silk", ignoreCase = true) || prod.title.contains("Silk", ignoreCase = true)
                "Organza" -> prod.fabric.contains("Organza", ignoreCase = true) || prod.title.contains("Organza", ignoreCase = true)
                "Brocade" -> prod.fabric.contains("Brocade", ignoreCase = true) || prod.title.contains("Brocade", ignoreCase = true)
                else -> true
            }
            val matchesCraft = when (selectedCraftsmanshipType) {
                "Handloom" -> prod.craftsmanship.contains("Handloom", ignoreCase = true) || prod.description.contains("Handloom", ignoreCase = true)
                "Kadwa" -> prod.craftsmanship.contains("Kadwa", ignoreCase = true) || prod.description.contains("Kadwa", ignoreCase = true)
                "Fekua" -> prod.craftsmanship.contains("Fekua", ignoreCase = true) || prod.description.contains("Fekua", ignoreCase = true)
                else -> true
            }
            val matchesZari = when (selectedZariTone) {
                "Gold" -> prod.variantName.contains("Gold", ignoreCase = true) || prod.title.contains("Gold", ignoreCase = true) || prod.description.contains("Gold", ignoreCase = true)
                "Silver" -> prod.variantName.contains("Silver", ignoreCase = true) || prod.title.contains("Silver", ignoreCase = true) || prod.description.contains("Silver", ignoreCase = true)
                "Copper" -> prod.variantName.contains("Copper", ignoreCase = true) || prod.title.contains("Copper", ignoreCase = true) || prod.description.contains("Copper", ignoreCase = true)
                else -> true
            }
            val matchesStock = !selectedStockOnly || prod.stockCount > 0

            matchesCategory && matchesPrice && matchesFabric && matchesCraft && matchesZari && matchesStock
        }.sortedWith(
            when (sortByParam) {
                "Price Low" -> compareBy<ProductEntity> { it.priceINR }
                "Price High" -> compareByDescending<ProductEntity> { it.priceINR }
                else -> compareByDescending<ProductEntity> { it.rating }
            }
        )

        if (error != null) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp)
                    .clip(RoundedCornerShape(8.dp))
                    .background(MaterialTheme.colorScheme.errorContainer),
                contentAlignment = Alignment.Center
            ) {
                Text(text = error ?: "", color = MaterialTheme.colorScheme.onErrorContainer, modifier = Modifier.padding(16.dp))
            }
        } else if (isLoading && products.isEmpty()) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f),
                contentAlignment = Alignment.Center
            ) {
                CircularProgressIndicator(color = MaterialTheme.colorScheme.primary)
            }
        } else if (filteredAndSorted.isEmpty()) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = "No custom items in this vault section yet.",
                    fontStyle = FontStyle.Italic,
                    color = MaterialTheme.colorScheme.primary.copy(alpha = 0.4f)
                )
            }
        } else {
            LazyVerticalGrid(
                columns = GridCells.Fixed(2),
                modifier = Modifier
                    .fillMaxSize()
                    .weight(1f)
                    .padding(horizontal = 8.dp)
                    .testTag("products_grid"),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
                contentPadding = PaddingValues(top = 4.dp, bottom = 20.dp)
            ) {
                items(filteredAndSorted) { prod ->
                    val isFav = wishlist.any { it.productId == prod.id }
                    SareeProductCard(
                        product = prod,
                        currency = currency,
                        isWishlisted = isFav,
                        onWishlistToggle = { viewModel.toggleWishlist(prod.id) },
                        onClick = { onSareeSelected(prod) }
                    )
                }
            }
        }
    }
}

@Composable
fun SareeProductCard(
    product: ProductEntity,
    currency: Currency,
    isWishlisted: Boolean,
    onWishlistToggle: () -> Unit,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Card(
        modifier = modifier
            .fillMaxWidth()
            .clickable { onClick() }
            .border(
                border = BorderStroke(0.5.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.2f)),
                shape = RoundedCornerShape(0.dp)
            )
            .testTag("product_item_${product.id}"),
        shape = RoundedCornerShape(0.dp),
        colors = CardDefaults.cardColors(
            containerColor = MaterialTheme.colorScheme.surface
        ),
        elevation = CardDefaults.cardElevation(defaultElevation = 0.dp)
    ) {
        Column {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .aspectRatio(0.72f) // Slim elegant vertical fashion catalog look
                    .background(MaterialTheme.colorScheme.primary.copy(alpha = 0.03f))
            ) {
                Image(
                    painter = rememberAsyncImagePainter(model = product.imageUrl),
                    contentDescription = product.title,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize()
                )

                if (product.stockCount <= 0) {
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .background(Color.Black.copy(alpha = 0.6f)),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = "ARCHIVE EXHAUSTED",
                            color = Color.White,
                            style = MaterialTheme.typography.labelSmall.copy(
                                fontWeight = FontWeight.Bold,
                                letterSpacing = 1.5.sp
                            ),
                            textAlign = TextAlign.Center,
                            modifier = Modifier.padding(horizontal = 8.dp)
                        )
                    }
                } else if (product.stockCount < 3) {
                    Box(
                        modifier = Modifier
                            .align(Alignment.TopStart)
                            .padding(8.dp)
                            .background(AccentCrimson, RoundedCornerShape(0.dp))
                            .padding(horizontal = 6.dp, vertical = 2.dp)
                    ) {
                        Text(
                            text = "ONLY ${product.stockCount} LEFT",
                            color = Color.White,
                            style = MaterialTheme.typography.labelSmall.copy(
                                fontSize = 8.sp,
                                fontWeight = FontWeight.Bold,
                                letterSpacing = 0.5.sp
                            )
                        )
                    }
                }

                Box(
                    modifier = Modifier
                        .align(Alignment.TopEnd)
                        .padding(4.dp)
                ) {
                    IconButton(
                        onClick = onWishlistToggle,
                        modifier = Modifier
                            .size(36.dp)
                            .testTag("wish_toggle_${product.id}")
                    ) {
                        Box(
                            modifier = Modifier
                                .size(28.dp)
                                .background(Color.Black.copy(alpha = 0.35f), CircleShape),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                imageVector = if (isWishlisted) Icons.Default.Favorite else Icons.Default.FavoriteBorder,
                                contentDescription = "Toggle Wishlist",
                                tint = if (isWishlisted) AccentCrimson else Color.White,
                                modifier = Modifier.size(16.dp)
                            )
                        }
                    }
                }
            }

            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(10.dp)
            ) {
                Text(
                    text = product.category.uppercase(),
                    style = MaterialTheme.typography.labelSmall.copy(
                        color = MaterialTheme.colorScheme.tertiary,
                        fontWeight = FontWeight.Bold,
                        letterSpacing = 1.sp,
                        fontSize = 9.sp
                    )
                )

                Spacer(modifier = Modifier.height(2.dp))

                Text(
                    text = product.title,
                    style = MaterialTheme.typography.titleSmall.copy(
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 13.sp,
                        lineHeight = 16.sp
                    ),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    color = MaterialTheme.colorScheme.primary
                )

                Spacer(modifier = Modifier.height(3.dp))

                Text(
                    text = product.description,
                    style = MaterialTheme.typography.bodySmall.copy(
                        color = MaterialTheme.colorScheme.primary.copy(alpha = 0.55f),
                        lineHeight = 13.sp,
                        fontSize = 11.sp
                    ),
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )

                Spacer(modifier = Modifier.height(8.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = formatPrice(product.priceINR, currency),
                        style = MaterialTheme.typography.titleSmall.copy(
                            fontWeight = FontWeight.Bold,
                            color = MaterialTheme.colorScheme.primary
                        )
                    )

                    Icon(
                        imageVector = Icons.Default.ArrowForward,
                        contentDescription = "Details",
                        tint = MaterialTheme.colorScheme.primary.copy(alpha = 0.35f),
                        modifier = Modifier.size(14.dp)
                    )
                }
            }
        }
    }
}

// ---------------- PRODUCT DETAILS SCREEN ----------------
@Composable
fun ProductDetailScreen(viewModel: ShopViewModel, onBack: () -> Unit, onDrapeStyleSheetPressed: () -> Unit, onBuyNowPressed: () -> Unit) {
    val context = LocalContext.current
    val currentSelectedSaree by viewModel.selectedProduct.collectAsState()
    val wishlist by viewModel.wishlistItems.collectAsState()
    val currency by viewModel.currency.collectAsState()
    val recentlyViewed by viewModel.recentlyViewed.collectAsState()

    // Interactive drape advice variables
    var showDrapeDialog by remember { mutableStateOf(false) }
    var selectOccasionState by remember { mutableStateOf("Royal Wedding Reception") }
    var selectDrapeState by remember { mutableStateOf("Sensational Bengali Style") }

    val adviceState by viewModel.aiState.collectAsState()

    val saree = currentSelectedSaree ?: return

    val isFav = wishlist.any { it.productId == saree.id }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .testTag("product_details_container")
    ) {
        // Detailed Image Slider representation
        item {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(520.dp)
            ) {
                Image(
                    painter = rememberAsyncImagePainter(model = saree.imageUrl),
                    contentDescription = saree.title,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize()
                )

                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(
                            Brush.verticalGradient(
                                colors = listOf(Color.Transparent, Color.Black.copy(0.6f)),
                                startY = 350f
                            )
                        )
                )

                // Top Floating back button
                IconButton(
                    onClick = onBack,
                    modifier = Modifier
                        .align(Alignment.TopStart)
                        .padding(16.dp)
                        .background(Color.Black.copy(alpha = 0.5f), shape = CircleShape)
                ) {
                    Icon(imageVector = Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = Color.White)
                }
            }
        }

        // Title and Pricing Card details
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(24.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.Top
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = saree.category.uppercase(),
                            style = MaterialTheme.typography.labelLarge,
                            color = MaterialTheme.colorScheme.tertiary,
                            fontWeight = FontWeight.Bold
                        )
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = saree.title,
                            style = MaterialTheme.typography.displayMedium,
                            color = MaterialTheme.colorScheme.primary
                        )
                    }

                    // Large Heart clicker
                    IconButton(onClick = { viewModel.toggleWishlist(saree.id) }) {
                        Icon(
                            imageVector = if (isFav) Icons.Default.Favorite else Icons.Default.FavoriteBorder,
                            contentDescription = "Save wishlist",
                            tint = if (isFav) AccentCrimson else MaterialTheme.colorScheme.primary,
                            modifier = Modifier.size(28.dp)
                        )
                    }
                }

                Spacer(modifier = Modifier.height(12.dp))
                Text(
                    text = formatPrice(saree.priceINR, currency),
                    style = MaterialTheme.typography.displayMedium,
                    color = MaterialTheme.colorScheme.primary,
                    fontWeight = FontWeight.Normal
                )

                Spacer(modifier = Modifier.height(16.dp))
                Text(
                    text = saree.description,
                    style = MaterialTheme.typography.bodyLarge,
                    color = MaterialTheme.colorScheme.primary.copy(alpha = 0.7f),
                    lineHeight = 22.sp
                )
            }
        }

        // Video animation module representing silk highlights
        item {
            Card(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 24.dp, vertical = 8.dp)
                    .border(1.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.1f)),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                shape = RoundedCornerShape(0.dp)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Box(
                        modifier = Modifier
                            .size(72.dp)
                            .background(Color.Black),
                        contentAlignment = Alignment.Center
                    ) {
                        Canvas(modifier = Modifier.size(36.dp)) {
                            drawCircle(color = BanarasGold, radius = size.minDimension / 2, style = Stroke(2f))
                            drawPath(
                                path = Path().apply {
                                    moveTo(size.width * 0.4f, size.height * 0.3f)
                                    lineTo(size.width * 0.7f, size.height * 0.5f)
                                    lineTo(size.width * 0.4f, size.height * 0.7f)
                                    close()
                                },
                                color = BanarasGold
                            )
                        }
                    }

                    Spacer(modifier = Modifier.width(16.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "WEAVING IN MOTION",
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.Bold,
                            color = MaterialTheme.colorScheme.primary
                        )
                        Text(
                            text = "Exquisite close-up look of zari and thread count.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.primary.copy(alpha = 0.5f)
                        )
                    }
                }
            }
        }

        // Fabrics specifications metadata grid
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(24.dp)
            ) {
                Text(
                    text = "SPECIFICATIONS",
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.primary,
                    letterSpacing = 2.sp
                )
                Spacer(modifier = Modifier.height(12.dp))

                val specs = listOf(
                    "Fabric" to saree.fabric,
                    "Warp & Weft" to saree.warpWeft,
                    "Craftsmanship" to saree.craftsmanship,
                    "Length & Blouse" to saree.size,
                    "Motif Variant" to saree.variantName,
                    "Artisan Center" to "Varanasi Woodlooms"
                )

                specs.forEachIndexed { index, (label, valStr) ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 10.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.Top
                    ) {
                        Text(
                            text = label,
                            style = MaterialTheme.typography.bodyMedium,
                            fontWeight = FontWeight.Bold,
                            color = MaterialTheme.colorScheme.primary.copy(alpha = 0.5f),
                            modifier = Modifier.weight(1f)
                        )
                        Text(
                            text = valStr,
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.primary,
                            textAlign = TextAlign.End,
                            modifier = Modifier.weight(1.5f)
                        )
                    }
                    if (index < specs.size - 1) {
                        Divider(color = MaterialTheme.colorScheme.primary.copy(alpha = 0.08f))
                    }
                }
            }
        }

        // Add to Cart Button Block
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 24.dp, vertical = 8.dp)
            ) {
                if (saree.stockCount > 0) {
                    Button(
                        onClick = onBuyNowPressed,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(54.dp)
                            .testTag("buy_now_btn"),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = BanarasGold,
                            contentColor = Color.White
                        ),
                        shape = RoundedCornerShape(0.dp)
                    ) {
                        Text(
                            text = "BUY NOW",
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.Bold,
                            letterSpacing = 1.sp
                        )
                    }

                    Spacer(modifier = Modifier.height(10.dp))

                    OutlinedButton(
                        onClick = {
                            viewModel.addToCart(saree)
                            Toast.makeText(context, "Added to shopping bag", Toast.LENGTH_SHORT).show()
                        },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(50.dp)
                            .testTag("add_to_cart_btn"),
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.primary),
                        shape = RoundedCornerShape(0.dp)
                    ) {
                        Text(
                            text = "ADD TO SHOPPING BAG",
                            color = MaterialTheme.colorScheme.primary,
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.Bold,
                            letterSpacing = 1.sp
                        )
                    }
                } else {
                    Button(
                        onClick = { },
                        enabled = false,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(54.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = Color.Gray,
                            contentColor = Color.White
                        ),
                        shape = RoundedCornerShape(0.dp)
                    ) {
                        Text(
                            text = "TEMPORARILY OUT OF STOCK",
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }

                Spacer(modifier = Modifier.height(12.dp))

                // AI Draping styling trigger
                OutlinedButton(
                    onClick = { showDrapeDialog = true },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(0.dp),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.tertiary)
                ) {
                    Icon(imageVector = Icons.Default.AutoAwesome, contentDescription = "Consult AI Stylist", tint = MaterialTheme.colorScheme.tertiary)
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = "SAREE AI DRAPING STYLIST",
                        color = MaterialTheme.colorScheme.primary,
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.Bold
                    )
                }
            }
        }

        // WhatsApp direct customer support link
        item {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(24.dp),
                contentAlignment = Alignment.Center
            ) {
                Row(
                    modifier = Modifier
                        .clickable {
                            val intent = Intent(Intent.ACTION_VIEW).apply {
                                data = Uri.parse("https://wa.me/919999999999?text=Hello%20Woven%20Banaras,%20I'm%20inquiring%20about%20the%20${saree.title}")
                            }
                            context.startActivity(intent)
                        },
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(
                        imageVector = Icons.Default.Chat,
                        contentDescription = "WhatsApp",
                        tint = Color(0xFF25D366),
                        modifier = Modifier.size(20.dp)
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = "WhatsApp Customer Support",
                        style = MaterialTheme.typography.labelLarge,
                        color = MaterialTheme.colorScheme.primary,
                        textDecoration = TextDecoration.Underline,
                        fontWeight = FontWeight.Bold
                    )
                }
            }
        }

        // Recently Viewed items
        if (recentlyViewed.size > 1) {
            item {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 12.dp)
                ) {
                    Text(
                        text = "RECENTLY VIEWED",
                        style = MaterialTheme.typography.labelLarge,
                        modifier = Modifier.padding(horizontal = 24.dp, vertical = 6.dp),
                        color = MaterialTheme.colorScheme.primary,
                        letterSpacing = 2.sp
                    )

                    LazyRow(
                        contentPadding = PaddingValues(horizontal = 20.dp),
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        items(recentlyViewed.filter { it.id != saree.id }) { item ->
                            Card(
                                modifier = Modifier
                                    .width(130.dp)
                                    .clickable { viewModel.selectProduct(item) },
                                shape = RoundedCornerShape(0.dp)
                            ) {
                                Column(modifier = Modifier.background(MaterialTheme.colorScheme.surface)) {
                                    Image(
                                        painter = rememberAsyncImagePainter(model = item.imageUrl),
                                        contentDescription = item.title,
                                        contentScale = ContentScale.Crop,
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .height(150.dp)
                                    )
                                    Text(
                                        text = item.title,
                                        style = MaterialTheme.typography.bodySmall,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                        modifier = Modifier.padding(6.dp),
                                        color = MaterialTheme.colorScheme.primary
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    // AI Consultant advice sheet dialog
    if (showDrapeDialog) {
        AlertDialog(
            onDismissRequest = {
                showDrapeDialog = false
                viewModel.clearAIAdvice()
            },
            title = {
                Text(
                    text = "SAREE AI DRAPING ADVISOR",
                    style = MaterialTheme.typography.titleLarge,
                    color = MaterialTheme.colorScheme.tertiary
                )
            },
            text = {
                Column {
                    Text(
                        text = "Let our AI styling engine curate drapes and jewelries specifically designed for the elegance of ${saree.title}:",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.primary.copy(alpha = 0.6f)
                    )
                    Spacer(modifier = Modifier.height(16.dp))

                    Text("SELECT OCCASION", style = MaterialTheme.typography.labelSmall)
                    val occasions = listOf("Grand Royal Wedding", "Festive Celebrations", "Corporate Gala Banquet")
                    var oExpanded by remember { mutableStateOf(false) }
                    Box(modifier = Modifier.fillMaxWidth().clickable { oExpanded = true }.background(MaterialTheme.colorScheme.surface).padding(8.dp)) {
                        Text(selectOccasionState, style = MaterialTheme.typography.bodyMedium)
                        DropdownMenu(expanded = oExpanded, onDismissRequest = { oExpanded = false }) {
                            occasions.forEach { o ->
                                DropdownMenuItem(text = { Text(o) }, onClick = { selectOccasionState = o; oExpanded = false })
                            }
                        }
                    }

                    Spacer(modifier = Modifier.height(12.dp))

                    Text("SELECT DRAPING STYLE", style = MaterialTheme.typography.labelSmall)
                    val styles = listOf("Nivi Draping Style", "Bengali Royalty Style", "Gujarati Seedha Pallu")
                    var sExpanded by remember { mutableStateOf(false) }
                    Box(modifier = Modifier.fillMaxWidth().clickable { sExpanded = true }.background(MaterialTheme.colorScheme.surface).padding(8.dp)) {
                        Text(selectDrapeState, style = MaterialTheme.typography.bodyMedium)
                        DropdownMenu(expanded = sExpanded, onDismissRequest = { sExpanded = false }) {
                            styles.forEach { s ->
                                DropdownMenuItem(text = { Text(s) }, onClick = { selectDrapeState = s; sExpanded = false })
                            }
                        }
                    }

                    Spacer(modifier = Modifier.height(20.dp))

                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(MaterialTheme.colorScheme.background)
                            .border(1.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.08f))
                            .padding(12.dp)
                    ) {
                        when (val activeAdvice = adviceState) {
                            is StyleAIState.Idle -> {
                                Text(
                                    text = "Select criteria and tap generate...",
                                    style = MaterialTheme.typography.bodySmall,
                                    fontStyle = FontStyle.Italic
                                )
                            }
                            is StyleAIState.Loading -> {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    CircularProgressIndicator(modifier = Modifier.size(16.dp), color = BanarasGold, strokeWidth = 1.5.dp)
                                    Spacer(modifier = Modifier.width(8.dp))
                                    Text("Generating artisan recommendation...", style = MaterialTheme.typography.bodySmall)
                                }
                            }
                            is StyleAIState.Success -> {
                                Text(
                                    text = activeAdvice.advice,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.primary
                                )
                            }
                            is StyleAIState.Error -> {
                                Text(text = activeAdvice.message, color = MaterialTheme.colorScheme.error)
                            }
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(
                    onClick = {
                        viewModel.triggerAIStylingAdvice(saree.title, selectOccasionState, selectDrapeState)
                    }
                ) {
                    Text("GENERATE ADVICE", fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.tertiary)
                }
            },
            dismissButton = {
                TextButton(
                    onClick = {
                        showDrapeDialog = false
                        viewModel.clearAIAdvice()
                    }
                ) {
                    Text("CLOSE", color = MaterialTheme.colorScheme.primary)
                }
            },
            shape = RoundedCornerShape(0.dp),
            containerColor = MaterialTheme.colorScheme.background
        )
    }
}

// ---------------- STYLING LOOKBOOK AND SAREE MANUAL ----------------
@Composable
fun SareeStyleGuideScreen(viewModel: ShopViewModel, onSareeSelected: (ProductEntity) -> Unit) {
    val itemsGuide = listOf(
        Triple(
            "THE NIVI STYLE",
            "The classic, versatile drape of modern India. Elegant, flowing pleats starting from the waist with a gorgeous over-the-shoulder gather, letting the silk's intricate borders stand out in balanced symmetry.",
            "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=400"
        ),
        Triple(
            "BENGALI ROYALTY DRAPE",
            "Traditional box pleats featuring a grand double-wrapped pallu with wide, structured folds of zardozi. It beautifully frames the face and allows a decorative heavy heirloom key bundle to drape from the shoulder.",
            "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&q=80&w=400"
        ),
        Triple(
            "GUJARATI SEEDHA PALLU",
            "An outstanding traditional style where the pallu is pulled from the back across the right shoulder, showing the intricate Mughal floral brocade jaal design spread across the entire front chest canvas.",
            "https://images.unsplash.com/photo-1610030470216-2fd74feec2c7?auto=format&fit=crop&q=80&w=400"
        )
    )

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp)
            .testTag("lookbook_container")
    ) {
        item {
            Text(
                text = "FASHION LOOKBOOK",
                style = MaterialTheme.typography.displayMedium,
                color = MaterialTheme.colorScheme.primary
            )
            Text(
                text = "The curated Saree Style Guide to draperies and silk pairing setups.",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.primary.copy(alpha = 0.5f)
            )
            Spacer(modifier = Modifier.height(24.dp))
        }

        items(itemsGuide) { (title, description, img) ->
            Card(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 12.dp)
                    .border(0.5.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.12f)),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                shape = RoundedCornerShape(0.dp)
            ) {
                Column {
                    Image(
                        painter = rememberAsyncImagePainter(model = img),
                        contentDescription = title,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(200.dp)
                    )

                    Column(modifier = Modifier.padding(16.dp)) {
                        Text(
                            text = title,
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.primary,
                            fontWeight = FontWeight.Bold,
                            letterSpacing = 1.sp
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = description,
                            style = MaterialTheme.typography.bodyLarge,
                            color = MaterialTheme.colorScheme.primary.copy(alpha = 0.7f),
                            lineHeight = 20.sp
                        )
                    }
                }
            }
        }
    }
}

// ---------------- WISHLIST SCREEN ----------------
@Composable
fun WishlistScreen(viewModel: ShopViewModel, onSareeSelected: (ProductEntity) -> Unit) {
    val products by viewModel.products.collectAsState()
    val wishlist by viewModel.wishlistItems.collectAsState()
    val currency by viewModel.currency.collectAsState()

    val favProducts = products.filter { p -> wishlist.any { w -> w.productId == p.id } }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp)
            .testTag("wishlist_container")
    ) {
        Text(
            text = "YOUR WISHLIST",
            style = MaterialTheme.typography.displayMedium,
            color = MaterialTheme.colorScheme.primary
        )
        Text(
            text = "Exquisite selections reserved to your personal archive portfolio.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.primary.copy(alpha = 0.5f)
        )
        Spacer(modifier = Modifier.height(20.dp))

        if (favProducts.isEmpty()) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f),
                contentAlignment = Alignment.Center
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Icon(
                        imageVector = Icons.Default.FavoriteBorder,
                        contentDescription = "Empty Wishlist",
                        tint = MaterialTheme.colorScheme.primary.copy(alpha = 0.2f),
                        modifier = Modifier.size(64.dp)
                    )
                    Spacer(modifier = Modifier.height(12.dp))
                    Text(
                        text = "PERSONAL GALLERY IS EMPTY",
                        style = MaterialTheme.typography.labelLarge,
                        color = MaterialTheme.colorScheme.primary.copy(alpha = 0.5f),
                        letterSpacing = 2.sp
                    )
                }
            }
        } else {
            LazyColumn(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                items(favProducts) { prod ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(0.5.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.1f))
                            .clickable { onSareeSelected(prod) }
                            .padding(8.dp),
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Image(
                            painter = rememberAsyncImagePainter(model = prod.imageUrl),
                            contentDescription = prod.title,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier
                                .size(90.dp, 120.dp)
                        )

                        Column(
                            modifier = Modifier
                                .weight(1f)
                                .height(120.dp),
                            verticalArrangement = Arrangement.SpaceBetween
                        ) {
                            Column {
                                Text(
                                    text = prod.title,
                                    style = MaterialTheme.typography.titleMedium,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                    color = MaterialTheme.colorScheme.primary
                                )
                                Text(
                                    text = prod.fabric,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.primary.copy(alpha = 0.5f)
                                )
                            }

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = formatPrice(prod.priceINR, currency),
                                    style = MaterialTheme.typography.titleSmall,
                                    fontWeight = FontWeight.Bold,
                                    color = MaterialTheme.colorScheme.primary
                                )

                                IconButton(onClick = { viewModel.toggleWishlist(prod.id) }) {
                                    Icon(
                                        imageVector = Icons.Default.DeleteOutline,
                                        contentDescription = "Remove",
                                        tint = MaterialTheme.colorScheme.primary.copy(alpha = 0.6f)
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

enum class CheckoutStep {
    IDENTIFICATION,
    SHIPPING_DELIVERY,
    PAYMENT_GATEWAY,
    FINAL_CONFIRMATION
}

@Composable
fun CartCheckoutScreen(viewModel: ShopViewModel, onBackToShopping: () -> Unit, onOrdersNav: () -> Unit) {
    val products by viewModel.products.collectAsState()
    val cartItems by viewModel.cartItems.collectAsState()
    val currency by viewModel.currency.collectAsState()
    val userProfile by viewModel.userProfile.collectAsState()

    val appliedCoupon by viewModel.appliedCoupon.collectAsState()
    val coupons by viewModel.activeCoupons.collectAsState()

    val paymentMethodsList by viewModel.paymentMethodsList.collectAsState()
    val isCheckingOutPayment by viewModel.isCheckingOutState.collectAsState()
    val rzpOrderIdState by viewModel.razorpayOrderId.collectAsState()
    val checkoutSuccessOrderIdState by viewModel.checkoutSuccessOrderId.collectAsState()
    val checkoutErrorState by viewModel.checkoutError.collectAsState()

    LaunchedEffect(Unit) {
        viewModel.loadPaymentMethods()
    }

    var couponInput by remember { mutableStateOf("") }
    
    // Core Checkout Step Tracking
    var isCheckingOut by remember { mutableStateOf(false) }
    var activeStep by remember {
        mutableStateOf(if (userProfile.isLoggedIn) CheckoutStep.SHIPPING_DELIVERY else CheckoutStep.IDENTIFICATION)
    }

    // Auto-sync authentication state mutations
    LaunchedEffect(userProfile.isLoggedIn) {
        if (userProfile.isLoggedIn && activeStep == CheckoutStep.IDENTIFICATION) {
            activeStep = CheckoutStep.SHIPPING_DELIVERY
        } else if (!userProfile.isLoggedIn) {
            activeStep = CheckoutStep.IDENTIFICATION
        }
    }

    // Authentication States (Step 1)
    var authIsLoginTab by remember { mutableStateOf(true) }
    var authEmailPhone by remember { mutableStateOf("") }
    var authPassword by remember { mutableStateOf("") }
    var authRegName by remember { mutableStateOf("") }
    var authRegEmail by remember { mutableStateOf("") }
    var authRegPhone by remember { mutableStateOf("") }
    var authRegPassword by remember { mutableStateOf("") }
    var authError by remember { mutableStateOf("") }

    // Shipping Address States (Step 2)
    var shipFullName by remember { mutableStateOf(userProfile.name) }
    var shipContactNumber by remember { mutableStateOf("") }
    var shipStreetAddress by remember { mutableStateOf(userProfile.address) }
    var shipCity by remember { mutableStateOf("") }
    var shipState by remember { mutableStateOf("") }
    var shipPinCode by remember { mutableStateOf("") }
    var shipError by remember { mutableStateOf("") }

    // Sync default profile details elegantly
    LaunchedEffect(userProfile) {
        if (shipFullName.isBlank() || shipFullName == "Ananya Sharma") {
            shipFullName = userProfile.name
        }
        if (shipStreetAddress.isBlank() || shipStreetAddress.contains("Shivala Road")) {
            shipStreetAddress = userProfile.address
        }
    }

    // Payment Gateway States (Step 3)
    var selectedPaymentMethod by remember { mutableStateOf("CARD") } // CARD, UPI, COD
    
    // Credit Card Fields
    var payCardNumber by remember { mutableStateOf("") }
    var payCardHolder by remember { mutableStateOf(shipFullName) }
    var payCardExpiry by remember { mutableStateOf("") }
    var payCardCvv by remember { mutableStateOf("") }
    
    // UPI Fields
    var payUpiId by remember { mutableStateOf("") }
    var payError by remember { mutableStateOf("") }

    val checkoutCartItems = cartItems.filter { !it.saveForLater }
    val savedLaterItems = cartItems.filter { it.saveForLater }

    val rawSubtotal = checkoutCartItems.sumOf { item ->
        val p = products.find { it.id == item.productId }
        (p?.priceINR ?: 0.0) * item.quantity
    }

    val discountMult = appliedCoupon?.let { coupons[it] } ?: 0.0
    val discountVal = rawSubtotal * discountMult
    val gstAmount = rawSubtotal * 0.12 // 12% Quality Silk Handloom Excise Tax
    val finalTotal = rawSubtotal - discountVal + gstAmount

    val context = LocalContext.current

    // Normal shopping bag viewer (if not pushed to checkout yet)
    if (!isCheckingOut) {
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(16.dp)
                .testTag("checkout_container")
        ) {
            item {
                Text(
                    text = "SHOPPING BAG",
                    style = MaterialTheme.typography.displayMedium,
                    color = MaterialTheme.colorScheme.primary,
                    letterSpacing = 2.sp,
                    fontWeight = FontWeight.Light
                )
                Text(
                    text = "${checkoutCartItems.size} items active for secure checkouts",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.primary.copy(alpha = 0.5f)
                )
                Spacer(modifier = Modifier.height(20.dp))
            }

            if (checkoutCartItems.isEmpty() && savedLaterItems.isEmpty()) {
                item {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(300.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Icon(
                                imageVector = Icons.Outlined.ShoppingCart,
                                contentDescription = "Empty Bag",
                                tint = MaterialTheme.colorScheme.primary.copy(alpha = 0.15f),
                                modifier = Modifier.size(64.dp)
                            )
                            Spacer(modifier = Modifier.height(12.dp))
                            Text(
                                text = "YOUR BAG IS EMPTY",
                                style = MaterialTheme.typography.labelLarge,
                                color = MaterialTheme.colorScheme.primary.copy(alpha = 0.4f),
                                letterSpacing = 3.sp
                            )
                            Spacer(modifier = Modifier.height(16.dp))
                            OutlinedButton(
                                onClick = onBackToShopping,
                                shape = RoundedCornerShape(0.dp),
                                border = BorderStroke(1.dp, MaterialTheme.colorScheme.primary)
                            ) {
                                Text("GO TO STORE", color = MaterialTheme.colorScheme.primary, fontSize = 11.sp, letterSpacing = 1.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
            } else {
                // Active Bag items
                items(checkoutCartItems) { item ->
                    val prod = products.find { it.id == item.productId } ?: return@items
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 8.dp)
                            .border(0.5.dp, MaterialTheme.colorScheme.outline)
                            .padding(12.dp),
                        horizontalArrangement = Arrangement.spacedBy(16.dp)
                    ) {
                        Image(
                            painter = rememberAsyncImagePainter(model = prod.imageUrl),
                            contentDescription = prod.title,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.size(80.dp, 110.dp)
                        )

                        Column(
                            modifier = Modifier
                                .weight(1f)
                                .height(110.dp),
                            verticalArrangement = Arrangement.SpaceBetween
                        ) {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.Top) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = prod.title.uppercase(),
                                        style = MaterialTheme.typography.titleSmall,
                                        fontWeight = FontWeight.Bold,
                                        color = MaterialTheme.colorScheme.primary,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Text(
                                        text = "Category: ${prod.category}",
                                        fontSize = 11.sp,
                                        color = MaterialTheme.colorScheme.primary.copy(alpha = 0.5f)
                                    )
                                }
                                IconButton(
                                    onClick = { viewModel.updateCartQuantity(prod.id, 0) },
                                    modifier = Modifier.size(24.dp)
                                ) {
                                    Icon(imageVector = Icons.Default.Close, contentDescription = "Remove", modifier = Modifier.size(16.dp))
                                }
                            }

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    OutlinedIconToggleButton(
                                        checked = false,
                                        onCheckedChange = { viewModel.updateCartQuantity(prod.id, item.quantity - 1) },
                                        modifier = Modifier.size(30.dp),
                                        shape = RoundedCornerShape(0.dp),
                                        border = BorderStroke(0.5.dp, MaterialTheme.colorScheme.primary)
                                    ) {
                                        Icon(imageVector = Icons.Default.Remove, contentDescription = "Minus", modifier = Modifier.size(12.dp))
                                    }
                                    Text(item.quantity.toString(), fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary, fontSize = 13.sp)
                                    OutlinedIconToggleButton(
                                        checked = false,
                                        onCheckedChange = { viewModel.updateCartQuantity(prod.id, item.quantity + 1) },
                                        modifier = Modifier.size(30.dp),
                                        shape = RoundedCornerShape(0.dp),
                                        border = BorderStroke(0.5.dp, MaterialTheme.colorScheme.primary)
                                    ) {
                                        Icon(imageVector = Icons.Default.Add, contentDescription = "Plus", modifier = Modifier.size(12.dp))
                                    }
                                }

                                Text(
                                    text = formatPrice(prod.priceINR * item.quantity, currency),
                                    style = MaterialTheme.typography.titleSmall,
                                    color = MaterialTheme.colorScheme.primary,
                                    fontWeight = FontWeight.Bold
                                )
                            }

                            Text(
                                text = "SAVE FOR LATER",
                                fontSize = 10.sp,
                                fontWeight = FontWeight.SemiBold,
                                color = MaterialTheme.colorScheme.tertiary,
                                letterSpacing = 0.5.sp,
                                modifier = Modifier
                                    .clickable { viewModel.toggleSaveForLater(prod.id) }
                                    .padding(vertical = 2.dp)
                            )
                        }
                    }
                }

                // Saved for later list
                if (savedLaterItems.isNotEmpty()) {
                    item {
                        Spacer(modifier = Modifier.height(24.dp))
                        Text(
                            text = "SAVED ITEMS (${savedLaterItems.size})",
                            style = MaterialTheme.typography.labelLarge,
                            letterSpacing = 1.sp,
                            fontWeight = FontWeight.Bold
                        )
                        Divider(modifier = Modifier.padding(vertical = 6.dp), color = MaterialTheme.colorScheme.outline)
                    }

                    items(savedLaterItems) { item ->
                        val prod = products.find { it.id == item.productId } ?: return@items
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 6.dp)
                                .background(MaterialTheme.colorScheme.surface)
                                .border(0.5.dp, MaterialTheme.colorScheme.outline)
                                .padding(10.dp)
                        ) {
                            Image(
                                painter = rememberAsyncImagePainter(model = prod.imageUrl),
                                contentDescription = prod.title,
                                contentScale = ContentScale.Crop,
                                modifier = Modifier.size(60.dp, 80.dp)
                            )
                            Spacer(modifier = Modifier.width(12.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text(prod.title.uppercase(), style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.primary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                Text(formatPrice(prod.priceINR, currency), style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.primary.copy(alpha = 0.6f))
                                Spacer(modifier = Modifier.height(8.dp))
                                Text(
                                    text = "MOVE TO BAG",
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = MaterialTheme.colorScheme.tertiary,
                                    letterSpacing = 0.5.sp,
                                    modifier = Modifier.clickable { viewModel.toggleSaveForLater(prod.id) }
                                )
                            }
                        }
                    }
                }

                // Billing coupons promotional entries
                item {
                    Spacer(modifier = Modifier.height(24.dp))
                    Text(text = "PROMOTIONAL DISCOUNTS", style = MaterialTheme.typography.labelLarge, letterSpacing = 1.sp)
                    Spacer(modifier = Modifier.height(8.dp))
                    Row(modifier = Modifier.fillMaxWidth()) {
                        OutlinedTextField(
                            value = couponInput,
                            onValueChange = { couponInput = it },
                            placeholder = { Text("e.g. BANARAS20", fontSize = 12.sp) },
                            singleLine = true,
                            shape = RoundedCornerShape(0.dp),
                            modifier = Modifier.weight(1f),
                            colors = OutlinedTextFieldDefaults.colors(
                                focusedBorderColor = MaterialTheme.colorScheme.primary,
                                unfocusedBorderColor = MaterialTheme.colorScheme.outline
                            )
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Button(
                            onClick = {
                                if (viewModel.applyCoupon(couponInput)) {
                                    Toast.makeText(context, "Exclusive promo applied!", Toast.LENGTH_SHORT).show()
                                } else {
                                    Toast.makeText(context, "Invalid promotional code", Toast.LENGTH_SHORT).show()
                                }
                            },
                            shape = RoundedCornerShape(0.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.primary)
                        ) {
                            Text("SAVE", fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.sp)
                        }
                    }

                    if (appliedCoupon != null) {
                        Row(
                            modifier = Modifier.padding(top = 8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(text = "Applied promo: $appliedCoupon", fontSize = 12.sp, color = MaterialTheme.colorScheme.tertiary, fontWeight = FontWeight.Bold)
                            Spacer(modifier = Modifier.width(12.dp))
                            Text(
                                text = "Remove",
                                fontSize = 11.sp,
                                textDecoration = TextDecoration.Underline,
                                color = Color.Red,
                                modifier = Modifier.clickable { viewModel.removeCoupon() }
                            )
                        }
                    }
                }

                // Billing Overview & Proceed Button
                item {
                    Spacer(modifier = Modifier.height(24.dp))
                    Card(
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(0.dp),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        border = BorderStroke(0.5.dp, MaterialTheme.colorScheme.outline)
                    ) {
                        Column(modifier = Modifier.padding(16.dp)) {
                            Text("ORDER VALUATION", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold, letterSpacing = 1.sp)
                            Spacer(modifier = Modifier.height(12.dp))

                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text("Premium Base Value", fontSize = 13.sp)
                                Text(formatPrice(rawSubtotal, currency), fontSize = 13.sp)
                            }
                            if (discountVal > 0) {
                                Spacer(modifier = Modifier.height(6.dp))
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                    Text("Exclusive Discount", fontSize = 13.sp, color = MaterialTheme.colorScheme.tertiary)
                                    Text("- ${formatPrice(discountVal, currency)}", fontSize = 13.sp, color = MaterialTheme.colorScheme.tertiary)
                                }
                            }
                            Spacer(modifier = Modifier.height(6.dp))
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text("CGST + SGST Tax (12%)", fontSize = 13.sp)
                                Text(formatPrice(gstAmount, currency), fontSize = 13.sp)
                            }
                            Divider(modifier = Modifier.padding(vertical = 12.dp), color = MaterialTheme.colorScheme.outline)
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text("TOTAL DUE", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                                Text(formatPrice(finalTotal, currency), style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                            }
                        }
                    }

                    Spacer(modifier = Modifier.height(24.dp))
                    Button(
                        onClick = {
                            isCheckingOut = true
                            // Sync current state based on login status
                            activeStep = if (userProfile.isLoggedIn) CheckoutStep.SHIPPING_DELIVERY else CheckoutStep.IDENTIFICATION
                        },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(52.dp)
                            .testTag("checkout_continue_btn"),
                        shape = RoundedCornerShape(0.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.primary)
                    ) {
                        Text(
                            text = "PROCEED TO PURCHASE",
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.Bold,
                            color = MaterialTheme.colorScheme.onPrimary,
                            letterSpacing = 2.sp
                        )
                    }
                    Spacer(modifier = Modifier.height(50.dp))
                }
            }
        }
    } else {
        // STEP-BY-STEP SECURE ZARA CHECKOUT WORKFLOW
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(16.dp)
        ) {
            // Elegant Breadcrumb navigation row
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { isCheckingOut = false }
                    .padding(vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Icon(
                    imageVector = Icons.Default.KeyboardArrowLeft,
                    contentDescription = "Back",
                    tint = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.size(20.dp)
                )
                Spacer(modifier = Modifier.width(4.dp))
                Text(
                    text = "RETURN TO BAG",
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    letterSpacing = 1.sp,
                    color = MaterialTheme.colorScheme.primary
                )
            }

            Spacer(modifier = Modifier.height(10.dp))

            // Step Progress horizontal indicators - Zara Minimalist Line representation
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                listOf(
                    CheckoutStep.IDENTIFICATION to "1. REGISTRATION",
                    CheckoutStep.SHIPPING_DELIVERY to "2. DELIVERY Address",
                    CheckoutStep.PAYMENT_GATEWAY to "3. PAYMENT METHOD",
                    CheckoutStep.FINAL_CONFIRMATION to "4. FINAL SUM"
                ).forEach { (step, label) ->
                    val isCurrent = activeStep == step
                    val isPassed = activeStep.ordinal > step.ordinal
                    Column(
                        modifier = Modifier.weight(1.0f)
                    ) {
                        Text(
                            text = label.uppercase(),
                            fontSize = 8.sp,
                            fontWeight = if (isCurrent) FontWeight.Bold else FontWeight.Light,
                            color = if (isCurrent) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.primary.copy(alpha = 0.40f),
                            maxLines = 1,
                            letterSpacing = 0.5.sp,
                            textAlign = TextAlign.Center,
                            modifier = Modifier.fillMaxWidth()
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(2.dp)
                                .background(
                                    color = if (isCurrent) MaterialTheme.colorScheme.tertiary
                                    else if (isPassed) MaterialTheme.colorScheme.primary
                                    else MaterialTheme.colorScheme.outline
                                )
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(24.dp))

            // RENDER ACTIVE CHECKOUT LAYOUT STEP
            when (activeStep) {
                
                // STEP 1: AUTHENTICATION (BEFORE ORDER)
                CheckoutStep.IDENTIFICATION -> {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .verticalScroll(rememberScrollState())
                    ) {
                        Text(
                            text = "IDENTIFICATION",
                            style = MaterialTheme.typography.headlineMedium,
                            fontWeight = FontWeight.Light,
                            letterSpacing = 1.sp,
                            color = MaterialTheme.colorScheme.primary
                        )
                        Text(
                            text = "A customer profile is required to secure your artisan fabrics and delivery logging.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.primary.copy(alpha = 0.5f)
                        )
                        Spacer(modifier = Modifier.height(20.dp))

                        // Modern sliding tab indicators
                        Row(modifier = Modifier.fillMaxWidth()) {
                            Button(
                                onClick = { authIsLoginTab = true; authError = "" },
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(0.dp),
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = if (authIsLoginTab) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surface
                                ),
                                border = if (authIsLoginTab) null else BorderStroke(0.5.dp, MaterialTheme.colorScheme.outline)
                            ) {
                                Text("SIGN IN", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = if (authIsLoginTab) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.primary)
                            }
                            Button(
                                onClick = { authIsLoginTab = false; authError = "" },
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(0.dp),
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = if (!authIsLoginTab) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surface
                                ),
                                border = if (!authIsLoginTab) null else BorderStroke(0.5.dp, MaterialTheme.colorScheme.outline)
                            ) {
                                Text("CREATE ACCOUNT", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = if (!authIsLoginTab) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.primary)
                            }
                        }

                        Spacer(modifier = Modifier.height(20.dp))

                        if (authError.isNotBlank()) {
                            Card(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(bottom = 12.dp),
                                shape = RoundedCornerShape(0.dp),
                                border = BorderStroke(1.dp, Color.Red.copy(alpha = 0.5f)),
                                colors = CardDefaults.cardColors(containerColor = Color.Red.copy(alpha = 0.05f))
                            ) {
                                Text(
                                    text = authError,
                                    color = Color.Red,
                                    fontSize = 12.sp,
                                    modifier = Modifier.padding(12.dp)
                                )
                            }
                        }

                        if (authIsLoginTab) {
                            // SIGN IN LAYOUT
                            OutlinedTextField(
                                value = authEmailPhone,
                                onValueChange = { authEmailPhone = it },
                                label = { Text("EMAIL OR MOBILE NUMBER") },
                                singleLine = true,
                                shape = RoundedCornerShape(0.dp),
                                modifier = Modifier.fillMaxWidth(),
                                colors = OutlinedTextFieldDefaults.colors(focusedBorderColor = MaterialTheme.colorScheme.primary)
                            )

                            Spacer(modifier = Modifier.height(10.dp))

                            OutlinedTextField(
                                value = authPassword,
                                onValueChange = { authPassword = it },
                                label = { Text("PASSWORD") },
                                singleLine = true,
                                shape = RoundedCornerShape(0.dp),
                                modifier = Modifier.fillMaxWidth(),
                                colors = OutlinedTextFieldDefaults.colors(focusedBorderColor = MaterialTheme.colorScheme.primary)
                            )

                            Spacer(modifier = Modifier.height(16.dp))

                            Text(
                                text = "* Try typing any details and pass \"1234\" to immediately continue as simulated guest.",
                                fontSize = 10.sp,
                                fontStyle = FontStyle.Italic,
                                color = MaterialTheme.colorScheme.primary.copy(alpha = 0.5f)
                            )

                            Spacer(modifier = Modifier.height(20.dp))

                            Button(
                                onClick = {
                                    if (authEmailPhone.isBlank() || authPassword.isBlank()) {
                                        authError = "All fields are required."
                                    } else {
                                        authError = ""
                                        // Update dynamic viewmodel profile values
                                        viewModel.updateAddress(userProfile.address, "Ananya Sharma")
                                        viewModel.mockVerifyOtp(authPassword)
                                        Toast.makeText(context, "Logged in securely", Toast.LENGTH_SHORT).show()
                                        activeStep = CheckoutStep.SHIPPING_DELIVERY
                                    }
                                },
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(48.dp),
                                shape = RoundedCornerShape(0.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.primary)
                            ) {
                                Text("SIGN IN & SECURE PROFILE", fontWeight = FontWeight.Bold, letterSpacing = 1.sp)
                            }
                        } else {
                            // SIGNUP CREATE ACCOUNT LAYOUT
                            OutlinedTextField(
                                value = authRegName,
                                onValueChange = { authRegName = it },
                                label = { Text("FULL NAME") },
                                singleLine = true,
                                shape = RoundedCornerShape(0.dp),
                                modifier = Modifier.fillMaxWidth(),
                                colors = OutlinedTextFieldDefaults.colors(focusedBorderColor = MaterialTheme.colorScheme.primary)
                            )

                            Spacer(modifier = Modifier.height(10.dp))

                            OutlinedTextField(
                                value = authRegEmail,
                                onValueChange = { authRegEmail = it },
                                label = { Text("EMAIL ADDRESS") },
                                singleLine = true,
                                shape = RoundedCornerShape(0.dp),
                                modifier = Modifier.fillMaxWidth(),
                                colors = OutlinedTextFieldDefaults.colors(focusedBorderColor = MaterialTheme.colorScheme.primary)
                            )

                            Spacer(modifier = Modifier.height(10.dp))

                            OutlinedTextField(
                                value = authRegPhone,
                                onValueChange = { authRegPhone = it },
                                label = { Text("MOBILE PHONE NUMBER") },
                                singleLine = true,
                                shape = RoundedCornerShape(0.dp),
                                modifier = Modifier.fillMaxWidth(),
                                colors = OutlinedTextFieldDefaults.colors(focusedBorderColor = MaterialTheme.colorScheme.primary)
                            )

                            Spacer(modifier = Modifier.height(10.dp))

                            OutlinedTextField(
                                value = authRegPassword,
                                onValueChange = { authRegPassword = it },
                                label = { Text("CHOOSE PASSWORD") },
                                singleLine = true,
                                shape = RoundedCornerShape(0.dp),
                                modifier = Modifier.fillMaxWidth(),
                                colors = OutlinedTextFieldDefaults.colors(focusedBorderColor = MaterialTheme.colorScheme.primary)
                            )

                            Spacer(modifier = Modifier.height(20.dp))

                            Button(
                                onClick = {
                                    if (authRegName.isBlank() || authRegEmail.isBlank() || authRegPhone.isBlank() || authRegPassword.isBlank()) {
                                        authError = "Please satisfy all account details fields form."
                                    } else if (!authRegEmail.contains("@")) {
                                        authError = "Provide a valid email identity sequence."
                                    } else if (authRegPhone.length < 10) {
                                        authError = "Phone contact must be at least 10 numbers."
                                    } else {
                                        authError = ""
                                        // Seed account and update
                                        viewModel.updateAddress("Delhi, India", authRegName)
                                        viewModel.mockVerifyOtp("1234")
                                        Toast.makeText(context, "Signup and registration completed!", Toast.LENGTH_LONG).show()
                                        activeStep = CheckoutStep.SHIPPING_DELIVERY
                                    }
                                },
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(48.dp),
                                shape = RoundedCornerShape(0.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.primary)
                            ) {
                                Text("ESTABLISH ACCOUNT & CONTINUE", fontWeight = FontWeight.Bold, letterSpacing = 1.sp)
                            }
                        }

                        Spacer(modifier = Modifier.height(16.dp))

                        // Fast Google Authenticate
                        OutlinedButton(
                            onClick = {
                                viewModel.mockGoogleLogin()
                                Toast.makeText(context, "Google identity synchronized", Toast.LENGTH_SHORT).show()
                                activeStep = CheckoutStep.SHIPPING_DELIVERY
                            },
                            shape = RoundedCornerShape(0.dp),
                            modifier = Modifier.fillMaxWidth(),
                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.primary)
                        ) {
                            Icon(imageVector = Icons.Default.Lock, contentDescription = "Security", modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(8.dp))
                            Text("QUICK GUEST SIGN IN", color = MaterialTheme.colorScheme.primary, fontSize = 11.sp, letterSpacing = 1.sp)
                        }
                    }
                }

                // STEP 2: SHIPPING & DELIVERY DETAILS
                CheckoutStep.SHIPPING_DELIVERY -> {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .verticalScroll(rememberScrollState())
                    ) {
                        Text(
                            text = "SHIPPING ARCHIVE",
                            style = MaterialTheme.typography.headlineMedium,
                            fontWeight = FontWeight.Light,
                            letterSpacing = 1.sp,
                            color = MaterialTheme.colorScheme.primary
                        )
                        Text(
                            text = "Fill recipient details and complete postage address metrics.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.primary.copy(alpha = 0.5f)
                        )
                        Spacer(modifier = Modifier.height(20.dp))

                        if (shipError.isNotBlank()) {
                            Card(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(bottom = 12.dp),
                                shape = RoundedCornerShape(0.dp),
                                border = BorderStroke(1.dp, Color.Red),
                                colors = CardDefaults.cardColors(containerColor = Color.Red.copy(alpha = 0.05f))
                            ) {
                                Text(
                                    text = shipError,
                                    color = Color.Red,
                                    fontSize = 12.sp,
                                    modifier = Modifier.padding(12.dp)
                                )
                            }
                        }

                        OutlinedTextField(
                            value = shipFullName,
                            onValueChange = { shipFullName = it },
                            label = { Text("FULL NAME") },
                            singleLine = true,
                            shape = RoundedCornerShape(0.dp),
                            modifier = Modifier.fillMaxWidth().testTag("ship_name_input"),
                            colors = OutlinedTextFieldDefaults.colors(focusedBorderColor = MaterialTheme.colorScheme.primary)
                        )

                        Spacer(modifier = Modifier.height(10.dp))

                        OutlinedTextField(
                            value = shipContactNumber,
                            onValueChange = { shipContactNumber = it },
                            label = { Text("MOBILE CONTACT NUMBER") },
                            singleLine = true,
                            shape = RoundedCornerShape(0.dp),
                            modifier = Modifier.fillMaxWidth().testTag("ship_phone_input"),
                            colors = OutlinedTextFieldDefaults.colors(focusedBorderColor = MaterialTheme.colorScheme.primary)
                        )

                        Spacer(modifier = Modifier.height(10.dp))

                        OutlinedTextField(
                            value = shipStreetAddress,
                            onValueChange = { shipStreetAddress = it },
                            label = { Text("STREET ADDRESS & APARTMENT NO") },
                            shape = RoundedCornerShape(0.dp),
                            modifier = Modifier.fillMaxWidth().testTag("ship_address_input"),
                            colors = OutlinedTextFieldDefaults.colors(focusedBorderColor = MaterialTheme.colorScheme.primary)
                        )

                        Spacer(modifier = Modifier.height(10.dp))

                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedTextField(
                                value = shipCity,
                                onValueChange = { shipCity = it },
                                label = { Text("CITY") },
                                singleLine = true,
                                shape = RoundedCornerShape(0.dp),
                                modifier = Modifier.weight(1f),
                                colors = OutlinedTextFieldDefaults.colors(focusedBorderColor = MaterialTheme.colorScheme.primary)
                            )
                            OutlinedTextField(
                                value = shipState,
                                onValueChange = { shipState = it },
                                label = { Text("STATE") },
                                singleLine = true,
                                shape = RoundedCornerShape(0.dp),
                                modifier = Modifier.weight(1f),
                                colors = OutlinedTextFieldDefaults.colors(focusedBorderColor = MaterialTheme.colorScheme.primary)
                            )
                        }

                        Spacer(modifier = Modifier.height(10.dp))

                        OutlinedTextField(
                            value = shipPinCode,
                            onValueChange = { shipPinCode = it },
                            label = { Text("PINCODE / ZIP") },
                            singleLine = true,
                            shape = RoundedCornerShape(0.dp),
                            modifier = Modifier.fillMaxWidth(),
                            colors = OutlinedTextFieldDefaults.colors(focusedBorderColor = MaterialTheme.colorScheme.primary)
                        )

                        Spacer(modifier = Modifier.height(24.dp))

                        Button(
                            onClick = {
                                if (shipFullName.isBlank() || shipContactNumber.isBlank() || shipStreetAddress.isBlank() || shipCity.isBlank() || shipState.isBlank() || shipPinCode.isBlank()) {
                                    shipError = "Please satisfy all mandatory shipping address lines."
                                } else if (shipContactNumber.length < 10) {
                                    shipError = "Please input a valid 10-digit mobile contact sequence."
                                } else if (shipPinCode.length < 6) {
                                    shipError = "Please supply valid 6-digit pin code routing."
                                } else {
                                    shipError = ""
                                    // Set data
                                    viewModel.updateAddress("$shipStreetAddress, $shipCity, $shipState - $shipPinCode", shipFullName)
                                    // Update visual holder name
                                    payCardHolder = shipFullName
                                    activeStep = CheckoutStep.PAYMENT_GATEWAY
                                }
                            },
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(50.dp)
                                .testTag("validate_address_btn"),
                            shape = RoundedCornerShape(0.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.primary)
                        ) {
                            Text("PROCEED TO SECURE PAYMENT", fontWeight = FontWeight.Bold, letterSpacing = 1.sp)
                        }
                    }
                }

                // STEP 3: PAYMENT GATEWAY
                CheckoutStep.PAYMENT_GATEWAY -> {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .verticalScroll(rememberScrollState())
                    ) {
                        Text(
                            text = "SECURE PAYMENT",
                            style = MaterialTheme.typography.headlineMedium,
                            fontWeight = FontWeight.Light,
                            letterSpacing = 1.sp,
                            color = MaterialTheme.colorScheme.primary
                        )
                        Text(
                            text = "Select preferred exchange mechanism below to process securely.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.primary.copy(alpha = 0.5f)
                        )
                        Spacer(modifier = Modifier.height(20.dp))

                        // Custom Tabs for Payment Options
                        val activeMethodsObj = paymentMethodsList.filter { it.isEnabled }
                        val displayMethods = if (activeMethodsObj.isNotEmpty()) {
                            activeMethodsObj.map { it.code.uppercase() to it.name.uppercase() }
                        } else {
                            listOf("CARD" to "CREDIT CARD", "UPI" to "UPI APP", "COD" to "CASH")
                        }

                        Row(modifier = Modifier.fillMaxWidth()) {
                            displayMethods.forEach { (type, title) ->
                                val active = selectedPaymentMethod == type
                                Button(
                                    onClick = { selectedPaymentMethod = type; payError = "" },
                                    modifier = Modifier.weight(1f),
                                    shape = RoundedCornerShape(0.dp),
                                    colors = ButtonDefaults.buttonColors(
                                        containerColor = if (active) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surface
                                    ),
                                    border = if (active) null else BorderStroke(0.5.dp, MaterialTheme.colorScheme.outline),
                                    contentPadding = PaddingValues(horizontal = 4.dp, vertical = 6.dp)
                                ) {
                                    Text(title, fontSize = 9.sp, fontWeight = FontWeight.Bold, color = if (active) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.primary)
                                }
                            }
                        }

                        Spacer(modifier = Modifier.height(20.dp))

                        if (payError.isNotBlank()) {
                            Card(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(bottom = 12.dp),
                                shape = RoundedCornerShape(0.dp),
                                border = BorderStroke(1.dp, Color.Red),
                                colors = CardDefaults.cardColors(containerColor = Color.Red.copy(alpha = 0.05f))
                            ) {
                                Text(
                                    text = payError,
                                    color = Color.Red,
                                    fontSize = 12.sp,
                                    modifier = Modifier.padding(12.dp)
                                )
                            }
                        }

                        when (selectedPaymentMethod) {
                            "CARD" -> {
                                // Beautiful Visual Credit Card Representation - Ultra Minimal Zara Gold theme
                                Card(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(180.dp)
                                        .padding(bottom = 16.dp),
                                    shape = RoundedCornerShape(12.dp),
                                    colors = CardDefaults.cardColors(containerColor = ZaraDarkGrey),
                                    border = BorderStroke(0.5.dp, BanarasGold)
                                ) {
                                    Box(modifier = Modifier.fillMaxSize().padding(16.dp)) {
                                        Column(modifier = Modifier.fillMaxSize(), verticalArrangement = Arrangement.SpaceBetween) {
                                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                                // Metal Chip mock
                                                Box(
                                                    modifier = Modifier
                                                        .size(36.dp, 26.dp)
                                                        .clip(RoundedCornerShape(4.dp))
                                                        .background(BanarasGold.copy(alpha = 0.3f))
                                                        .border(0.5.dp, BanarasGold, RoundedCornerShape(4.dp))
                                                )
                                                Text(
                                                    text = "MUSE LIMITLESS",
                                                    style = MaterialTheme.typography.labelSmall,
                                                    color = BanarasGold,
                                                    fontWeight = FontWeight.Bold,
                                                    letterSpacing = 1.sp
                                                )
                                            }

                                            Text(
                                                text = if (payCardNumber.isBlank()) "••••  ••••  ••••  ••••" else payCardNumber.chunked(4).joinToString("  "),
                                                color = Color.White,
                                                fontSize = 20.sp,
                                                fontFamily = FontFamily.Monospace,
                                                letterSpacing = 1.sp,
                                                modifier = Modifier.fillMaxWidth(),
                                                textAlign = TextAlign.Center
                                            )

                                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                                Column {
                                                    Text("HOLDER", fontSize = 8.sp, color = Color.White.copy(0.40f))
                                                    Text(payCardHolder.uppercase(), fontSize = 12.sp, color = Color.White, fontWeight = FontWeight.Bold, maxLines = 1)
                                                }
                                                Column(horizontalAlignment = Alignment.End) {
                                                    Text("EXPIRY", fontSize = 8.sp, color = Color.White.copy(0.40f))
                                                    Text(if (payCardExpiry.isBlank()) "MM/YY" else payCardExpiry, fontSize = 12.sp, color = Color.White, fontWeight = FontWeight.Bold)
                                                }
                                            }
                                        }
                                    }
                                }

                                // Card Fields
                                OutlinedTextField(
                                    value = payCardNumber,
                                    onValueChange = { if (it.length <= 16 && it.all { c -> c.isDigit() }) payCardNumber = it },
                                    label = { Text("Secure Card Number (16 Digits)") },
                                    singleLine = true,
                                    shape = RoundedCornerShape(0.dp),
                                    modifier = Modifier.fillMaxWidth(),
                                    colors = OutlinedTextFieldDefaults.colors(focusedBorderColor = MaterialTheme.colorScheme.primary)
                                )

                                Spacer(modifier = Modifier.height(10.dp))

                                OutlinedTextField(
                                    value = payCardHolder,
                                    onValueChange = { payCardHolder = it },
                                    label = { Text("CARDHOLDER FULL NAME") },
                                    singleLine = true,
                                    shape = RoundedCornerShape(0.dp),
                                    modifier = Modifier.fillMaxWidth(),
                                    colors = OutlinedTextFieldDefaults.colors(focusedBorderColor = MaterialTheme.colorScheme.primary)
                                )

                                Spacer(modifier = Modifier.height(10.dp))

                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    OutlinedTextField(
                                        value = payCardExpiry,
                                        onValueChange = { payCardExpiry = it },
                                        placeholder = { Text("MM/YY") },
                                        label = { Text("EXP DATE") },
                                        singleLine = true,
                                        shape = RoundedCornerShape(0.dp),
                                        modifier = Modifier.weight(1f),
                                        colors = OutlinedTextFieldDefaults.colors(focusedBorderColor = MaterialTheme.colorScheme.primary)
                                    )
                                    OutlinedTextField(
                                        value = payCardCvv,
                                        onValueChange = { if (it.length <= 3 && it.all { c -> c.isDigit() }) payCardCvv = it },
                                        placeholder = { Text("e.g. 993") },
                                        label = { Text("SECURITY CODE CVV") },
                                        singleLine = true,
                                        shape = RoundedCornerShape(0.dp),
                                        modifier = Modifier.weight(1f),
                                        colors = OutlinedTextFieldDefaults.colors(focusedBorderColor = MaterialTheme.colorScheme.primary)
                                    )
                                }
                            }

                            "UPI" -> {
                                Text(
                                    text = "FAST UPI SECURED LINKING",
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = MaterialTheme.colorScheme.tertiary
                                )
                                Spacer(modifier = Modifier.height(8.dp))
                                OutlinedTextField(
                                    value = payUpiId,
                                    onValueChange = { payUpiId = it },
                                    placeholder = { Text("e.g. ananya@ybl") },
                                    label = { Text("ENTER UPI ADDRESS ID") },
                                    singleLine = true,
                                    shape = RoundedCornerShape(0.dp),
                                    modifier = Modifier.fillMaxWidth(),
                                    colors = OutlinedTextFieldDefaults.colors(focusedBorderColor = MaterialTheme.colorScheme.primary)
                                )
                                Spacer(modifier = Modifier.height(12.dp))
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .background(MaterialTheme.colorScheme.surface)
                                        .border(0.5.dp, MaterialTheme.colorScheme.outline)
                                        .padding(12.dp)
                                ) {
                                    Icon(imageVector = Icons.Default.Info, contentDescription = "Security", tint = BanarasGold)
                                    Spacer(modifier = Modifier.width(8.dp))
                                    Text(
                                        text = "Google Pay, Paytm, or PhonePe notification request will be queued instantly upon placement.",
                                        fontSize = 11.sp,
                                        color = MaterialTheme.colorScheme.primary.copy(alpha = 0.60f)
                                    )
                                }
                            }

                            "COD" -> {
                                Card(
                                    modifier = Modifier.fillMaxWidth(),
                                    shape = RoundedCornerShape(0.dp),
                                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                                    border = BorderStroke(0.5.dp, MaterialTheme.colorScheme.outline)
                                ) {
                                    Column(modifier = Modifier.padding(16.dp)) {
                                        Text("CASH ON DELIVERY (COD)", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                                        Spacer(modifier = Modifier.height(6.dp))
                                        Text(
                                            text = "Handover physical cash upon courier arrival. A complementary zero fee policy applies for this transaction.",
                                            fontSize = 12.sp,
                                            color = MaterialTheme.colorScheme.primary.copy(alpha = 0.60f)
                                        )
                                    }
                                }
                            }
                        }

                        Spacer(modifier = Modifier.height(30.dp))

                        Button(
                            onClick = {
                                if (selectedPaymentMethod == "CARD") {
                                    if (payCardNumber.length < 16) {
                                        payError = "Credit card must have 16 digit limits."
                                    } else if (payCardHolder.isBlank()) {
                                        payError = "Cardholder Name cannot remain blank."
                                    } else if (!payCardExpiry.contains("/")) {
                                        payError = "Expiry details must fulfill MM/YY sequence."
                                    } else if (payCardCvv.length < 3) {
                                        payError = "Verify 3-digit CVV block."
                                    } else {
                                        payError = ""
                                        activeStep = CheckoutStep.FINAL_CONFIRMATION
                                    }
                                } else if (selectedPaymentMethod == "UPI") {
                                    if (!payUpiId.contains("@")) {
                                        payError = "UPI must carry valid handle locator (e.g. user@bank)."
                                    } else {
                                        payError = ""
                                        activeStep = CheckoutStep.FINAL_CONFIRMATION
                                    }
                                } else {
                                    payError = ""
                                    activeStep = CheckoutStep.FINAL_CONFIRMATION
                                }
                            },
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(50.dp)
                                .testTag("validate_payment_btn"),
                            shape = RoundedCornerShape(0.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.primary)
                        ) {
                            Text("CONTINUE TO SECURE SUMMARY", fontWeight = FontWeight.Bold, letterSpacing = 1.sp)
                        }
                    }
                }

                // STEP 4: SUMMARY & TAX INVOICE
                CheckoutStep.FINAL_CONFIRMATION -> {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .verticalScroll(rememberScrollState())
                    ) {
                        Text(
                            text = "ORDER AUDIT",
                            style = MaterialTheme.typography.headlineMedium,
                            fontWeight = FontWeight.Light,
                            letterSpacing = 1.sp,
                            color = MaterialTheme.colorScheme.primary
                        )
                        Text(
                            text = "Review recipient delivery points and complete transaction execution.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.primary.copy(alpha = 0.5f)
                        )
                        Spacer(modifier = Modifier.height(20.dp))

                        // Audit cards list
                        Card(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(bottom = 12.dp),
                            shape = RoundedCornerShape(0.dp),
                            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                            border = BorderStroke(0.5.dp, MaterialTheme.colorScheme.outline)
                        ) {
                            Column(modifier = Modifier.padding(16.dp)) {
                                Text("RECIPIENT & LOGISTICS", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                Spacer(modifier = Modifier.height(8.dp))
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(imageVector = Icons.Default.Person, contentDescription = "User", modifier = Modifier.size(16.dp), tint = MaterialTheme.colorScheme.tertiary)
                                    Spacer(modifier = Modifier.width(6.dp))
                                    Text(shipFullName, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                                }
                                Spacer(modifier = Modifier.height(4.dp))
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(imageVector = Icons.Default.Phone, contentDescription = "Phone", modifier = Modifier.size(16.dp), tint = MaterialTheme.colorScheme.tertiary)
                                    Spacer(modifier = Modifier.width(6.dp))
                                    Text(shipContactNumber, fontSize = 12.sp)
                                }
                                Spacer(modifier = Modifier.height(4.dp))
                                Row(verticalAlignment = Alignment.Top) {
                                    Icon(imageVector = Icons.Default.Home, contentDescription = "Address", modifier = Modifier.size(16.dp), tint = MaterialTheme.colorScheme.tertiary)
                                    Spacer(modifier = Modifier.width(6.dp))
                                    Text("$shipStreetAddress, $shipCity, $shipState - $shipPinCode", fontSize = 12.sp, modifier = Modifier.weight(1f))
                                }
                            }
                        }

                        Card(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(bottom = 16.dp),
                            shape = RoundedCornerShape(0.dp),
                            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                            border = BorderStroke(0.5.dp, MaterialTheme.colorScheme.outline)
                        ) {
                            Column(modifier = Modifier.padding(16.dp)) {
                                Text("TRANSACTION MECHANISM", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                Spacer(modifier = Modifier.height(8.dp))
                                Text(
                                    text = when (selectedPaymentMethod) {
                                        "CARD" -> "CREDIT/DEBIT CARD (ending in **** ${payCardNumber.takeLast(4)})"
                                        "UPI" -> "CONNECTED UPI ADDRESS ($payUpiId)"
                                        else -> "CASH ON DELIVERED (Handover physical cash)"
                                    },
                                    fontSize = 13.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = MaterialTheme.colorScheme.tertiary
                                )
                            }
                        }

                        Card(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(bottom = 16.dp),
                            shape = RoundedCornerShape(0.dp),
                            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                            border = BorderStroke(0.5.dp, MaterialTheme.colorScheme.outline)
                        ) {
                            Row(
                                modifier = Modifier
                                    .padding(16.dp)
                                    .fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text("TOTAL PAYABLE AMOUNT", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Bold, letterSpacing = 1.sp)
                                Text(formatPrice(finalTotal, currency), style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
                            }
                        }

                        Spacer(modifier = Modifier.height(30.dp))

                        // Loading overlay
                        if (isCheckingOutPayment) {
                            androidx.compose.material3.CircularProgressIndicator(
                                modifier = Modifier.align(Alignment.CenterHorizontally).padding(bottom = 12.dp)
                            )
                        }

                        Button(
                            onClick = {
                                if (selectedPaymentMethod.uppercase() == "COD") {
                                    viewModel.checkoutCodDirect(finalTotal)
                                } else {
                                    viewModel.createOnlinePaymentOrder(finalTotal)
                                }
                            },
                            enabled = !isCheckingOutPayment,
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(54.dp)
                                .testTag("checkout_order_btn"),
                            shape = RoundedCornerShape(0.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.tertiary)
                        ) {
                            Text(
                                if (isCheckingOutPayment) "TRANSMITTING..." else "PLACE SECURE ORDER NOW",
                                style = MaterialTheme.typography.labelLarge,
                                fontWeight = FontWeight.Bold,
                                color = Color.White,
                                letterSpacing = 2.sp
                            )
                        }

                        // Sandbox Simulator dialog overlay
                        if (rzpOrderIdState != null) {
                            androidx.compose.material3.AlertDialog(
                                onDismissRequest = { viewModel.resetCheckoutState() },
                                title = {
                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Box(modifier = Modifier.size(24.dp).background(Color(0xFFB38F00), RoundedCornerShape(4.dp)), contentAlignment = Alignment.Center) {
                                            Text("R", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 11.sp)
                                        }
                                        Text("Razorpay Simulator", fontSize = 14.sp, fontWeight = FontWeight.Bold)
                                    }
                                },
                                text = {
                                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Text("Invoice ID: $rzpOrderIdState", style = MaterialTheme.typography.bodySmall, fontStyle = FontStyle.Italic)
                                        Text("Amount: ${formatPrice(finalTotal, currency)}", fontWeight = FontWeight.Bold)
                                        Spacer(modifier = Modifier.height(6.dp))
                                        Text("Simulates payment verification to Postgres database ledger.")
                                    }
                                },
                                confirmButton = {
                                    Button(
                                        onClick = {
                                            viewModel.verifyOnlinePaymentSignature(
                                                rzpOrderId = rzpOrderIdState!!,
                                                rzpPaymentId = "pay_sim_" + System.currentTimeMillis(),
                                                totalPrice = finalTotal,
                                                paymentMethod = selectedPaymentMethod.lowercase()
                                            )
                                        },
                                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFB38F00))
                                    ) {
                                        Text("Capture Success")
                                    }
                                },
                                dismissButton = {
                                    TextButton(onClick = { viewModel.resetCheckoutState() }) {
                                        Text("Cancel")
                                    }
                                }
                            )
                        }

                        // Success confirmation dialog redirector
                        if (checkoutSuccessOrderIdState != null) {
                            androidx.compose.ui.window.Dialog(onDismissRequest = {
                                viewModel.resetCheckoutState()
                                isCheckingOut = false
                                onOrdersNav()
                            }) {
                                Card(
                                    modifier = Modifier.fillMaxWidth().padding(16.dp),
                                    shape = RoundedCornerShape(8.dp),
                                    colors = CardDefaults.cardColors(containerColor = Color.White),
                                    border = BorderStroke(1.dp, Color(0xFFB38F00))
                                ) {
                                    Column(
                                        modifier = Modifier.padding(24.dp),
                                        horizontalAlignment = Alignment.CenterHorizontally,
                                        verticalArrangement = Arrangement.spacedBy(16.dp)
                                    ) {
                                        Icon(
                                            imageVector = Icons.Default.CheckCircle,
                                            contentDescription = "Success",
                                            tint = Color(0xFF2E7D32),
                                            modifier = Modifier.size(48.dp)
                                        )
                                        Text("WEAVING CONFIRMED", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = Color.Black)
                                        Text("Ref: $checkoutSuccessOrderIdState", fontStyle = FontStyle.Italic, fontSize = 11.sp, color = Color.DarkGray)
                                        Button(
                                            onClick = {
                                                viewModel.resetCheckoutState()
                                                isCheckingOut = false
                                                onOrdersNav()
                                            },
                                            colors = ButtonDefaults.buttonColors(containerColor = Color.Black),
                                            shape = RoundedCornerShape(0.dp)
                                        ) {
                                            Text("GO TO ORDERS")
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

// ---------------- ORDERS TRACKING & HISTORY SCREEN ----------------
@Composable
fun OrdersTrackingHistoryScreen(viewModel: ShopViewModel) {
    val orders by viewModel.orders.collectAsState()
    val currency by viewModel.currency.collectAsState()

    val context = LocalContext.current

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp)
    ) {
        Text(
            text = "ORDER ARCHIVES",
            style = MaterialTheme.typography.displayMedium,
            color = MaterialTheme.colorScheme.primary
        )
        Text(
            text = "Track progression and historic weavings.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.primary.copy(alpha = 0.5f)
        )
        Spacer(modifier = Modifier.height(20.dp))

        if (orders.isEmpty()) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = "No current orders. Handloom weavings are waiting...",
                    fontStyle = FontStyle.Italic,
                    color = MaterialTheme.colorScheme.primary.copy(alpha = 0.4f)
                )
            }
        } else {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                items(orders) { order ->
                    Card(
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(0.5.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.12f)),
                        shape = RoundedCornerShape(0.dp),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
                    ) {
                        Column(modifier = Modifier.padding(16.dp)) {
                            // Header order metadata
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text("ORDER: ${order.orderId}", style = MaterialTheme.typography.bodySmall, fontWeight = FontWeight.Bold)
                                Text(
                                    text = order.status.uppercase(),
                                    style = MaterialTheme.typography.labelMedium,
                                    color = when (order.status) {
                                        "Delivered" -> Color(0xFF2E7D32)
                                        "Shipped" -> Color(0xFF0288D1)
                                        "Cancelled" -> Color.Red
                                        else -> BanarasGold
                                    },
                                    fontWeight = FontWeight.Bold
                                )
                            }
                            Spacer(modifier = Modifier.height(8.dp))
                            Text(order.productsSummary, style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.Bold)
                            Spacer(modifier = Modifier.height(4.dp))
                            Text("Total: ${formatPrice(order.totalAmount, currency)} • Paid via ${order.paymentMethod}", style = MaterialTheme.typography.bodyMedium)
                            Text("Tracking code: ${order.trackingCode}", style = MaterialTheme.typography.bodySmall, fontStyle = FontStyle.Italic)

                            Spacer(modifier = Modifier.height(16.dp))

                            // Professional custom-connected regression tracking node system
                            val milestonesList = order.trackingMilestones.split(";")
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(vertical = 12.dp)
                            ) {
                                // Background connecting row
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(1.8.dp)
                                        .align(Alignment.Center)
                                        .background(MaterialTheme.colorScheme.primary.copy(alpha = 0.1f))
                                )

                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    milestonesList.forEachIndexed { index, m ->
                                        val parts = m.split(",")
                                        val name = parts[0].uppercase()
                                        val enabled = parts[1] == "1"

                                        Column(
                                            horizontalAlignment = Alignment.CenterHorizontally,
                                            modifier = Modifier
                                                .background(MaterialTheme.colorScheme.surface)
                                                .padding(horizontal = 6.dp)
                                        ) {
                                            Box(
                                                modifier = Modifier
                                                    .size(22.dp)
                                                    .border(
                                                        width = if (enabled) 2.dp else 1.dp,
                                                        color = if (enabled) BanarasGold else MaterialTheme.colorScheme.primary.copy(alpha = 0.2f),
                                                        shape = CircleShape
                                                    )
                                                    .background(
                                                        color = if (enabled) BanarasGold else Color.Transparent,
                                                        shape = CircleShape
                                                    ),
                                                contentAlignment = Alignment.Center
                                            ) {
                                                if (enabled) {
                                                    Icon(
                                                        imageVector = Icons.Default.Check,
                                                        contentDescription = "Done",
                                                        tint = Color.White,
                                                        modifier = Modifier.size(12.dp)
                                                    )
                                                }
                                            }
                                            Spacer(modifier = Modifier.height(6.dp))
                                            Text(
                                                text = name,
                                                fontSize = 9.sp,
                                                fontWeight = if (enabled) FontWeight.Bold else FontWeight.Normal,
                                                color = if (enabled) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.primary.copy(alpha = 0.4f),
                                                letterSpacing = 0.5.sp
                                            )
                                        }
                                    }
                                }
                            }

                            Spacer(modifier = Modifier.height(14.dp))

                            // Logistics alert card representation
                            Card(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .border(0.5.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.08f)),
                                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primary.copy(alpha = 0.02f)),
                                shape = RoundedCornerShape(0.dp)
                            ) {
                                Row(
                                    modifier = Modifier.padding(12.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Column {
                                        Text(
                                            text = "COURIER LOGISTICS: DELHIVERY EXPRESS",
                                            fontSize = 9.sp,
                                            fontWeight = FontWeight.Bold,
                                            letterSpacing = 1.sp,
                                            color = MaterialTheme.colorScheme.primary
                                        )
                                        Text(
                                            text = "Status update active: Parcel is on its way to destination hub.",
                                            fontSize = 11.sp,
                                            color = MaterialTheme.colorScheme.primary.copy(alpha = 0.6f),
                                            lineHeight = 15.sp,
                                            modifier = Modifier.padding(top = 2.dp)
                                        )
                                    }
                                    Icon(
                                        imageVector = Icons.Default.LocalShipping,
                                        contentDescription = "Delhivery",
                                        tint = BanarasGold,
                                        modifier = Modifier.size(20.dp)
                                    )
                                }
                            }

                            Spacer(modifier = Modifier.height(16.dp))

                            // Invoice download and Return controls (Erase invoice download completely: only keep CANCEL/RETURN)
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                if (order.status != "Cancelled" && order.status != "Returned" && order.status != "Delivered") {
                                    OutlinedButton(
                                        onClick = {
                                            viewModel.requestOrderCancel(order.orderId)
                                            Toast.makeText(context, "Cancellation request submitted", Toast.LENGTH_SHORT).show()
                                        },
                                        shape = RoundedCornerShape(0.dp),
                                        colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.primary),
                                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.primary),
                                        modifier = Modifier.weight(1f)
                                    ) {
                                        Text("CANCEL ORDER", fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.sp)
                                    }
                                }

                                if (order.status == "Delivered") {
                                    OutlinedButton(
                                        onClick = {
                                            viewModel.requestOrderReturn(order.orderId)
                                            Toast.makeText(context, "Return request submitted", Toast.LENGTH_SHORT).show()
                                        },
                                        shape = RoundedCornerShape(0.dp),
                                        colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.primary),
                                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.primary),
                                        modifier = Modifier.weight(1f)
                                    ) {
                                        Text("REQUEST RETURN", fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.sp)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

// ---------------- SEARCH SCREEN & VOICE SEARCH SIMULATION ----------------
@Composable
fun SearchScreen(viewModel: ShopViewModel, onSareeSelected: (ProductEntity) -> Unit) {
    val products by viewModel.products.collectAsState()
    val searchQuery by viewModel.searchQuery.collectAsState()
    val isListening by viewModel.isVoiceSearching.collectAsState()
    val history by viewModel.searchHistory.collectAsState()
    val currency by viewModel.currency.collectAsState()

    val context = LocalContext.current

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp)
            .testTag("search_container")
    ) {
        // Search Input field and Voice Assistant trigger
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            OutlinedTextField(
                value = searchQuery,
                onValueChange = { viewModel.updateSearchQuery(it) },
                placeholder = { Text("Search Banaras silk drapes...") },
                singleLine = true,
                modifier = Modifier
                    .weight(1f)
                    .testTag("search_field"),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = MaterialTheme.colorScheme.primary,
                    unfocusedBorderColor = MaterialTheme.colorScheme.primary.copy(alpha = 0.2f)
                ),
                leadingIcon = {
                    Icon(imageVector = Icons.Default.Search, contentDescription = "SearchIcon")
                }
            )

            Spacer(modifier = Modifier.width(8.dp))

            // Voice Speech trigger
            IconButton(
                onClick = {
                    val voices = listOf("Bridal Katan Silk", "Katan silk", "Organza", "Handloom blue", "Imperial Bridal")
                    val luckyWord = voices[Random().nextInt(voices.size)]
                    viewModel.triggerVoiceSearch(luckyWord)
                },
                modifier = Modifier
                    .background(
                        if (isListening) BanarasGold else MaterialTheme.colorScheme.primary.copy(alpha = 0.05f),
                        CircleShape
                    )
                    .testTag("voice_search_btn")
            ) {
                Icon(
                    imageVector = if (isListening) Icons.Default.SettingsVoice else Icons.Default.Mic,
                    contentDescription = "Voice assistant",
                    tint = if (isListening) Color.White else MaterialTheme.colorScheme.primary
                )
            }
        }

        Spacer(modifier = Modifier.height(16.dp))

        // History Tags
        if (history.isNotEmpty() && searchQuery.isBlank()) {
            Text(text = "RECENT SEARCHES", style = MaterialTheme.typography.labelMedium)
            Spacer(modifier = Modifier.height(8.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                history.forEach { h ->
                    Box(
                        modifier = Modifier
                            .background(MaterialTheme.colorScheme.surface)
                            .clickable { viewModel.updateSearchQuery(h) }
                            .padding(horizontal = 10.dp, vertical = 6.dp)
                    ) {
                        Text(h, fontSize = 11.sp, color = MaterialTheme.colorScheme.primary)
                    }
                }
            }
            Spacer(modifier = Modifier.height(24.dp))
        }

        // Live filtration search results
        val matches = products.filter { p ->
            p.title.contains(searchQuery, ignoreCase = true) ||
                    p.category.contains(searchQuery, ignoreCase = true) ||
                    p.fabric.contains(searchQuery, ignoreCase = true)
        }

        if (searchQuery.isNotBlank()) {
            Text(text = "SEARCH RESULTS FOR \"$searchQuery\"", style = MaterialTheme.typography.labelSmall)
            Spacer(modifier = Modifier.height(12.dp))

            if (matches.isEmpty()) {
                Text("No exquisite sarees matched this query.", fontStyle = FontStyle.Italic)
            } else {
                LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    items(matches) { item ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable {
                                    viewModel.addToSearchHistory(searchQuery)
                                    onSareeSelected(item)
                                },
                            horizontalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            Image(
                                painter = rememberAsyncImagePainter(model = item.imageUrl),
                                contentDescription = item.title,
                                contentScale = ContentScale.Crop,
                                modifier = Modifier.size(60.dp, 80.dp)
                            )
                            Column(modifier = Modifier.weight(1f).height(80.dp), verticalArrangement = Arrangement.Center) {
                                Text(item.title, style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.primary)
                                Text(item.category, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.tertiary)
                                Text(formatPrice(item.priceINR, currency), style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
                            }
                        }
                        Divider(color = MaterialTheme.colorScheme.primary.copy(alpha = 0.05f))
                    }
                }
            }
        } else {
            // Hot style ideas
            Text(text = "TRENDING NOW", style = MaterialTheme.typography.labelMedium)
            Spacer(modifier = Modifier.height(8.dp))
            val trends = listOf("Kadwa Weaves", "Pure Gold Zari Sarees", "Tissue Silk Bridal Saree")
            trends.forEach { tr ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { viewModel.updateSearchQuery(tr) }
                        .padding(vertical = 12.dp),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text(tr, style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.primary)
                    Icon(imageVector = Icons.Default.TrendingUp, contentDescription = "Trend", modifier = Modifier.size(16.dp))
                }
            }
        }
    }
}

// ---------------- CUSTOMER ACCOUNT PROFILE SCREEN ----------------
@Composable
fun CustomerProgressAddressScreen(viewModel: ShopViewModel, onOrdersNav: () -> Unit) {
    val userProfile by viewModel.userProfile.collectAsState()
    val activeLang by viewModel.language.collectAsState()
    val activeCur by viewModel.currency.collectAsState()

    var mobileInput by remember { mutableStateOf("") }
    var otpInput by remember { mutableStateOf("") }

    val context = LocalContext.current

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp)
            .testTag("account_container")
    ) {
        item {
            Text(
                text = "CUSTOMER PORTFOLIO",
                style = MaterialTheme.typography.displayMedium,
                color = MaterialTheme.colorScheme.primary
            )
            Text(
                text = "Woven Banaras luxury profile and global configurations.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.primary.copy(alpha = 0.5f)
            )
            Spacer(modifier = Modifier.height(24.dp))
        }

        // Login Module if Guest
        if (!userProfile.isLoggedIn) {
            item {
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(0.5.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.12f)),
                    shape = RoundedCornerShape(0.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Text(
                            text = "SECURE VERIFICATION",
                            style = MaterialTheme.typography.labelLarge,
                            color = MaterialTheme.colorScheme.tertiary,
                            fontWeight = FontWeight.Bold
                        )
                        Spacer(modifier = Modifier.height(12.dp))

                        if (!userProfile.isOtpSent) {
                            OutlinedTextField(
                                value = mobileInput,
                                onValueChange = { mobileInput = it },
                                placeholder = { Text("+91 99999 99999") },
                                label = { Text("Mobile Number") },
                                modifier = Modifier.fillMaxWidth()
                            )
                            Spacer(modifier = Modifier.height(12.dp))
                            Button(
                                onClick = {
                                    if (mobileInput.length >= 10) {
                                        viewModel.mockSendOtp(mobileInput)
                                        Toast.makeText(context, "Verification OTP code sent (Use 1234)", Toast.LENGTH_LONG).show()
                                    } else {
                                        Toast.makeText(context, "Configure correct mobile sequence", Toast.LENGTH_SHORT).show()
                                    }
                                },
                                shape = RoundedCornerShape(0.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.primary),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Text("REQUEST VERIFICATION CODE")
                            }
                        } else {
                            OutlinedTextField(
                                value = otpInput,
                                onValueChange = { otpInput = it },
                                placeholder = { Text("Code") },
                                label = { Text("Enter 4 Digit OTP Code") },
                                modifier = Modifier.fillMaxWidth()
                            )
                            Spacer(modifier = Modifier.height(12.dp))
                            Button(
                                onClick = {
                                    viewModel.mockVerifyOtp(otpInput)
                                },
                                shape = RoundedCornerShape(0.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.tertiary),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Text("VERIFY & SIGN IN")
                            }
                        }

                        Spacer(modifier = Modifier.height(16.dp))
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.Center) {
                            Text(text = "OR SIGN IN WITH", fontSize = 11.sp, color = MaterialTheme.colorScheme.primary.copy(alpha = 0.4f))
                        }
                        Spacer(modifier = Modifier.height(12.dp))

                        OutlinedButton(
                            onClick = {
                                viewModel.mockGoogleLogin()
                            },
                            shape = RoundedCornerShape(0.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Icon(imageVector = Icons.Default.Lock, contentDescription = "Google Secure")
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("Secure Login with Google", color = MaterialTheme.colorScheme.primary)
                        }
                    }
                }
            }
        } else {
            // Profile display when LoggedIn
            item {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(0.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Box(
                                modifier = Modifier
                                    .size(48.dp)
                                    .background(BanarasGold, CircleShape),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(userProfile.name.take(1), color = Color.White, fontWeight = FontWeight.Bold)
                            }
                            Spacer(modifier = Modifier.width(16.dp))
                            Column {
                                Text(userProfile.name, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
                                Text(userProfile.email, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary.copy(alpha = 0.5f))
                            }
                        }
                        Spacer(modifier = Modifier.height(16.dp))
                        Text("Default Shipping Address:", style = MaterialTheme.typography.labelSmall)
                        Text(userProfile.address, style = MaterialTheme.typography.bodyMedium)

                        Spacer(modifier = Modifier.height(16.dp))
                        OutlinedButton(
                            onClick = onOrdersNav,
                            shape = RoundedCornerShape(0.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text("VIEW WORK HISTORY / ORDERS", color = MaterialTheme.colorScheme.primary)
                        }

                        Spacer(modifier = Modifier.height(8.dp))
                        TextButton(
                            onClick = { viewModel.mockLogOut() },
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text("Log Out Accounts", color = Color.Red)
                        }
                    }
                }
            }
        }

        // Modular Aesthetic Global Footer
        item {
            GlobalFooter(viewModel = viewModel)
        }
    }
}

@Composable
fun GlobalFooter(viewModel: ShopViewModel) {
    val context = LocalContext.current
    val activeLang by viewModel.language.collectAsState()
    val activeCur by viewModel.currency.collectAsState()

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(MaterialTheme.colorScheme.background)
            .padding(top = 40.dp, bottom = 48.dp, start = 24.dp, end = 24.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Divider(color = MaterialTheme.colorScheme.primary.copy(alpha = 0.08f), thickness = 0.5.dp)
        Spacer(modifier = Modifier.height(30.dp))

        // Large aesthetic display title
        Text(
            text = "WOVEN BANARAS",
            style = MaterialTheme.typography.labelLarge.copy(
                fontWeight = FontWeight.SemiBold,
                letterSpacing = 8.sp,
                fontSize = 13.sp
            ),
            color = MaterialTheme.colorScheme.primary
        )

        Text(
            text = "HIGH HANDLOOM LUXURY • COUTURE CO.",
            style = MaterialTheme.typography.labelSmall.copy(
                fontWeight = FontWeight.Light,
                letterSpacing = 4.sp,
                fontSize = 7.5.sp
            ),
            color = MaterialTheme.colorScheme.primary.copy(alpha = 0.5f),
            modifier = Modifier.padding(top = 4.dp)
        )

        Spacer(modifier = Modifier.height(24.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceAround
        ) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text(
                    text = "LANGUAGE",
                    style = MaterialTheme.typography.labelSmall.copy(
                        fontWeight = FontWeight.Bold,
                        letterSpacing = 2.sp,
                        fontSize = 9.sp
                    ),
                    color = MaterialTheme.colorScheme.primary.copy(alpha = 0.6f)
                )
                Spacer(modifier = Modifier.height(8.dp))
                Language.values().forEach { lang ->
                    val isSel = lang == activeLang
                    Text(
                        text = lang.displayName.split(" ")[0].uppercase(), // Simple label
                        style = MaterialTheme.typography.bodySmall.copy(
                            fontSize = 11.sp,
                            fontWeight = if (isSel) FontWeight.Bold else FontWeight.Normal,
                            textDecoration = if (isSel) TextDecoration.Underline else TextDecoration.None
                        ),
                        color = if (isSel) BanarasGold else MaterialTheme.colorScheme.primary.copy(alpha = 0.5f),
                        modifier = Modifier
                            .clickable { viewModel.setLanguage(lang) }
                            .padding(vertical = 4.dp)
                    )
                }
            }

            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text(
                    text = "CURRENCY",
                    style = MaterialTheme.typography.labelSmall.copy(
                        fontWeight = FontWeight.Bold,
                        letterSpacing = 2.sp,
                        fontSize = 9.sp
                    ),
                    color = MaterialTheme.colorScheme.primary.copy(alpha = 0.6f)
                )
                Spacer(modifier = Modifier.height(8.dp))
                Currency.values().forEach { cur ->
                    val isSel = cur == activeCur
                    Text(
                        text = cur.name,
                        style = MaterialTheme.typography.bodySmall.copy(
                            fontSize = 11.sp,
                            fontWeight = if (isSel) FontWeight.Bold else FontWeight.Normal,
                            textDecoration = if (isSel) TextDecoration.Underline else TextDecoration.None
                        ),
                        color = if (isSel) BanarasGold else MaterialTheme.colorScheme.primary.copy(alpha = 0.5f),
                        modifier = Modifier
                            .clickable { viewModel.setCurrency(cur) }
                            .padding(vertical = 4.dp)
                    )
                }
            }

            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text(
                    text = "SERVICE",
                    style = MaterialTheme.typography.labelSmall.copy(
                        fontWeight = FontWeight.Bold,
                        letterSpacing = 2.sp,
                        fontSize = 9.sp
                    ),
                    color = MaterialTheme.colorScheme.primary.copy(alpha = 0.6f)
                )
                Spacer(modifier = Modifier.height(8.dp))
                listOf("ABOUT US", "POLICIES", "STORES").forEach { help ->
                    Text(
                        text = help,
                        style = MaterialTheme.typography.bodySmall.copy(
                            fontSize = 10.sp,
                            fontWeight = FontWeight.Normal
                        ),
                        color = MaterialTheme.colorScheme.primary.copy(alpha = 0.5f),
                        modifier = Modifier
                            .clickable {
                                Toast.makeText(context, "$help Details under verification", Toast.LENGTH_SHORT).show()
                            }
                            .padding(vertical = 4.dp)
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(30.dp))

        Text(
            text = "© 2026 WOVEN BANARAS IND. ALL RIGHTS RESERVED.",
            style = MaterialTheme.typography.labelSmall.copy(
                fontSize = 8.sp,
                fontWeight = FontWeight.Light,
                letterSpacing = 1.sp
            ),
            color = MaterialTheme.colorScheme.primary.copy(alpha = 0.35f)
        )
    }
}

// Admin Panel was migrated to the separate web administration website (admin_dashboard_website.html) at the repository root folder.
