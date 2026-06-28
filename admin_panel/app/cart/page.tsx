"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { 
  Trash2, 
  ShoppingBag, 
  Tag, 
  ChevronRight, 
  CheckCircle,
  Truck,
  Heart
} from "lucide-react";

export default function CustomerCartPage() {
  const router = useRouter();
  const [cart, setCart] = useState<any[]>([]);
  
  // Checkout states
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");

  // Coupon states
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);
  const [couponError, setCouponError] = useState("");
  const [couponSuccess, setCouponSuccess] = useState("");

  const [checkingOut, setCheckingOut] = useState(false);
  const [orderCompleted, setOrderCompleted] = useState(false);
  const [completedOrderRef, setCompletedOrderRef] = useState<string | null>(null);

  // Payment states
  const [paymentMethods, setPaymentMethods] = useState<any[]>([]);
  const [selectedMethod, setSelectedMethod] = useState("cod");
  const [showSimulatedModal, setShowSimulatedModal] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [activeRazorpayOrderId, setActiveRazorpayOrderId] = useState<string | null>(null);

  // Sync state with storage
  useEffect(() => {
    try {
      const items = JSON.parse(localStorage.getItem("woven_cart") || "[]");
      setCart(items);
    } catch (err) {
      setCart([]);
    }

    try {
      const storedCust = localStorage.getItem("woven_customer");
      if (storedCust) {
        const cust = JSON.parse(storedCust);
        setCustomerName(cust.name || "");
        setCustomerEmail(cust.email || "");
        setCustomerPhone(cust.phone || "");
        setShippingAddress(cust.address || "");
      }
    } catch (err) {
      console.error("Failed to load customer profile session", err);
    }
  }, []);

  // Fetch payment methods
  useEffect(() => {
    const fetchMethods = async () => {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
        const res = await fetch(`${apiUrl}/api/payment/methods`);
        if (res.ok) {
          const data = await res.json();
          setPaymentMethods(data || []);
          const firstEnabled = data.find((m: any) => m.is_enabled);
          if (firstEnabled) {
            setSelectedMethod(firstEnabled.code);
          }
        }
      } catch (err) {
        console.error("Failed to load payment methods", err);
      }
    };
    fetchMethods();
  }, []);

  // Dynamically load Razorpay SDK
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    document.body.appendChild(script);
    return () => {
      document.body.removeChild(script);
    };
  }, []);

  const updateCartAndStorage = (newCart: any[]) => {
    setCart(newCart);
    localStorage.setItem("woven_cart", JSON.stringify(newCart));
    // Trigger header update callback
    if ((window as any).refreshCartCount) {
      (window as any).refreshCartCount();
    }
  };

  const handleQtyChange = (id: number, offset: number) => {
    const updated = cart.map(item => {
      if (item.id === id) {
        const nextQty = (item.quantity || 1) + offset;
        return { ...item, quantity: Math.max(1, nextQty) };
      }
      return item;
    });
    updateCartAndStorage(updated);
  };

  const handleRemoveItem = (id: number) => {
    const updated = cart.filter(item => item.id !== id);
    updateCartAndStorage(updated);
  };

  // Validate promotional code coupon against database SQL
  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError("");
    setCouponSuccess("");
    setAppliedCoupon(null);

    if (!couponCode.trim()) return;

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiUrl}/api/coupons`);
      if (res.ok) {
        const coupons = await res.json();
        const matched = coupons.find((c: any) => c.code.toUpperCase() === couponCode.trim().toUpperCase() && c.is_active);
        
        if (matched) {
          setAppliedCoupon(matched);
          setCouponSuccess(`Success! Code ${matched.code} applied: ${parseFloat(matched.discount_percentage)}% discount granted.`);
        } else {
          setCouponError("Invalid or retired promotional code campaign.");
        }
      } else {
        setCouponError("Could not verify campaign. Try again.");
      }
    } catch (err) {
      setCouponError("Network issue testing discount validation.");
    }
  };

  // Subtotal calculations
  const subtotal = cart.reduce((acc, item) => acc + (parseFloat(item.price) || 0) * (item.quantity || 1), 0);
  const discountValue = appliedCoupon ? (subtotal * parseFloat(appliedCoupon.discount_percentage)) / 100 : 0;
  const dispatchShipping = subtotal > 0 ? 350 : 0; // standard saree wooden casket delivery fee
  const orderTotal = subtotal - discountValue + dispatchShipping;

  const handleVerifyAndComplete = async (payload: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature?: string;
    customer_id: number;
    total_amount: number;
    payment_method: string;
    cart_items: any[];
  }) => {
    setIsProcessingPayment(true);
    setCheckingOut(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiUrl}/api/payment/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const verifiedData = await res.json();
        updateCartAndStorage([]);
        setAppliedCoupon(null);
        setCouponCode("");
        setOrderCompleted(true);
        setCompletedOrderRef(`WVN-${verifiedData.order.id}`);
        localStorage.setItem("woven_last_order_id", verifiedData.order.id.toString());
      } else {
        const errMsg = await res.text();
        alert(`Payment verification failed: ${errMsg}`);
      }
    } catch (err) {
      console.error(err);
      alert("Payment verification connection failed.");
    } finally {
      setIsProcessingPayment(false);
      setCheckingOut(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0 || checkingOut || isProcessingPayment) return;

    if (!customerName || !customerEmail || !shippingAddress) {
      alert("Please provide proper customer details.");
      return;
    }

    setCheckingOut(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";

      let customerId;
      const storedCust = localStorage.getItem("woven_customer");
      let loggedInCust = storedCust ? JSON.parse(storedCust) : null;

      if (loggedInCust && loggedInCust.id) {
        customerId = loggedInCust.id;
        // Automatically sync updated address/phone back to the backend DB!
        await fetch(`${apiUrl}/api/customers/${customerId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: customerName,
            phone: customerPhone,
            address: shippingAddress
          })
        });
        
        // Also update stored session info locally
        loggedInCust.name = customerName;
        loggedInCust.phone = customerPhone;
        loggedInCust.address = shippingAddress;
        localStorage.setItem("woven_customer", JSON.stringify(loggedInCust));
        if ((window as any).refreshCustomerSession) {
          (window as any).refreshCustomerSession();
        }
      } else {
        // Submit customer details to PG database for guest checkout
        const custRes = await fetch(`${apiUrl}/api/customers`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: customerName,
            email: customerEmail,
            phone: customerPhone,
            address: shippingAddress
          })
        });

        if (custRes.status === 201 || custRes.status === 200) {
          const custData = await custRes.json();
          customerId = custData.id;
        } else {
          // Fallback email matching lookup
          const listRes = await fetch(`${apiUrl}/api/customers`);
          const listCustomers = await listRes.json();
          const match = listCustomers.find((c: any) => c.email.toLowerCase() === customerEmail.toLowerCase());
          customerId = match ? match.id : 1;
        }
      }

      // 2. COD vs Online Payment Router
      if (selectedMethod === "cod") {
        const codRes = await fetch(`${apiUrl}/api/payment/cod-order`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customer_id: customerId,
            total_amount: orderTotal,
            cart_items: cart
          })
        });

        if (codRes.ok) {
          const codData = await codRes.json();
          updateCartAndStorage([]);
          setAppliedCoupon(null);
          setCouponCode("");
          setOrderCompleted(true);
          setCompletedOrderRef(`WVN-${codData.order.id}`);
          localStorage.setItem("woven_last_order_id", codData.order.id.toString());
        } else {
          alert("COD Order creation failed.");
        }
      } else {
        // Online via Razorpay
        const createOrderRes = await fetch(`${apiUrl}/api/payment/create-order`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amount: orderTotal,
            currency: "INR"
          })
        });

        if (!createOrderRes.ok) {
          throw new Error("Could not initialize Razorpay order.");
        }

        const orderDetails = await createOrderRes.json();
        setActiveRazorpayOrderId(orderDetails.order_id);

        if ((window as any).Razorpay && !orderDetails.is_simulated) {
          const options = {
            key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "rzp_test_dummy",
            amount: orderDetails.amount,
            currency: orderDetails.currency,
            name: "Woven Banaras",
            description: "Direct Saree Order Transaction",
            order_id: orderDetails.order_id,
            handler: function (response: any) {
              handleVerifyAndComplete({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                customer_id: customerId,
                total_amount: orderTotal,
                payment_method: selectedMethod,
                cart_items: cart
              });
            },
            prefill: {
              name: customerName,
              email: customerEmail,
              contact: customerPhone
            },
            theme: {
              color: "#B38F00"
            }
          };
          const rzp = new (window as any).Razorpay(options);
          rzp.open();
        } else {
          // Open Premium mock Razorpay checkout screen modal
          setShowSimulatedModal(true);
        }
      }
    } catch (err) {
      console.error(err);
      alert("Checkout transit error: " + (err as Error).message);
    } finally {
      setCheckingOut(false);
    }
  };

  if (orderCompleted) {
    return (
      <div className="max-w-md mx-auto px-6 py-20 text-center space-y-6 animate-scale-in">
        <div className="w-16 h-16 bg-green-50 text-green-600 rounded-full flex items-center justify-center mx-auto shadow-sm border border-green-200">
          <CheckCircle size={36} />
        </div>
        <div className="space-y-2">
          <h1 className="text-3xl font-serif font-bold text-stone-850">Purchase Placed!</h1>
          <p className="text-xs uppercase tracking-widest text-stone-400 font-mono font-bold">Ref: {completedOrderRef}</p>
        </div>
        <p className="text-xs text-stone-500 font-light leading-relaxed max-w-sm mx-auto">
          We have successfully registered your mastercrafted saree request in the database loom pits. Generations of master weavers thank you. Your dispatch will be updated instantly!
        </p>
        <div className="flex flex-col gap-3 pt-4">
          <button 
            onClick={() => router.push("/orders")}
            className="w-full py-3 bg-stone-900 hover:bg-[#B38F00] text-white font-semibold text-xs uppercase tracking-widest rounded-lg transition"
          >
            Track My Order Status
          </button>
          <button 
            onClick={() => router.push("/products")}
            className="w-full py-3 bg-white border text-stone-600 font-semibold text-xs uppercase tracking-widest rounded-lg hover:bg-stone-50 transition"
          >
            Explore Catalogues
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-10 animate-fade-in">
      <div>
        <h1 className="text-3xl font-serif font-bold text-stone-850">Shopping Bag</h1>
        <p className="text-stone-400 text-xs tracking-wider uppercase mt-1">Review items, apply luxury promo code campaigns, and place secure loom requests</p>
      </div>

      {cart.length === 0 ? (
        <div className="bg-white border text-center p-20 rounded-2xl max-w-lg mx-auto space-y-4">
          <div className="w-12 h-12 bg-stone-50 text-stone-400 flex items-center justify-center rounded-full mx-auto">
            <ShoppingBag size={24} />
          </div>
          <h3 className="font-serif font-bold text-stone-800 text-lg">Your shopping basket is empty.</h3>
          <p className="text-xs text-stone-400 font-light max-w-xs mx-auto">We handweave sarees in limited batches, explore catalogs and block slots before stocks disappear!</p>
          <button 
            onClick={() => router.push("/products")}
            className="px-6 py-2.5 bg-stone-900 text-white rounded-lg text-xs font-bold uppercase tracking-widest hover:bg-[#B38F00] transition inline-block"
          >
            Browse Collections
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Cart items */}
          <div className="lg:col-span-2 space-y-6">
            <h2 className="text-sm font-serif font-bold uppercase tracking-wider text-[#B38F00] pb-2 border-b">Selected Sarees</h2>
            
            <div className="divide-y space-y-4">
              {cart.map((item: any) => (
                <div key={item.id} className="flex gap-4 pt-4 first:pt-0 items-center justify-between">
                  <div className="flex gap-4 items-center">
                    <img 
                      src={item.image_url || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=200"} 
                      alt={item.title} 
                      className="w-16 h-20 object-cover rounded-lg border"
                    />
                    <div>
                      <h4 className="font-serif font-bold text-stone-850 text-sm">{item.title}</h4>
                      <p className="text-[10px] text-stone-450 uppercase tracking-widest font-bold my-0.5">{item.variant_name}</p>
                      <p className="text-[10px] text-stone-400">{item.fabric || "Loom pure silk"}</p>
                      <p className="font-mono text-[#B38F00] font-bold text-xs mt-1">₹{parseFloat(item.price).toLocaleString('en-IN')}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-6">
                    {/* Qty controller */}
                    <div className="flex items-center border rounded bg-stone-50">
                      <button onClick={() => handleQtyChange(item.id, -1)} className="p-1 px-2 border-r text-stone-500 hover:bg-stone-100"><span className="text-xs font-bold">-</span></button>
                      <span className="px-3 font-mono text-xs">{item.quantity}</span>
                      <button onClick={() => handleQtyChange(item.id, 1)} className="p-1 px-2 border-l text-stone-500 hover:bg-stone-100"><span className="text-xs font-bold">+</span></button>
                    </div>

                    <button 
                      onClick={() => handleRemoveItem(item.id)}
                      className="p-1.5 text-stone-400 hover:text-red-650 transition rounded-lg hover:bg-red-50 hover:border hover:border-red-200"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Promo code component */}
            <div className="bg-stone-50 border p-5 rounded-xl space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500 flex items-center gap-1">
                <Tag size={14} className="text-[#B38F00]" />
                Apply Bridal / Seasonal Promo Codes
              </h3>
              
              <form onSubmit={handleApplyCoupon} className="flex gap-3">
                <input
                  type="text"
                  placeholder="e.g. FESTIVE30"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  className="w-full px-3 py-2 text-xs border rounded-lg focus:outline-none focus:border-amber-500 font-mono uppercase"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-stone-900 text-white font-bold text-xs uppercase tracking-widest rounded-lg hover:bg-[#B38F00] transition"
                >
                  Verify
                </button>
              </form>
              
              {couponSuccess && <p className="text-xs text-green-700 font-medium">{couponSuccess}</p>}
              {couponError && <p className="text-xs text-red-600 font-medium">{couponError}</p>}
            </div>
          </div>

          {/* Checkout column */}
          <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-6 shadow-sm h-fit">
            <h3 className="text-sm font-serif font-bold uppercase tracking-wider text-[#B38F00] pb-2 border-b">Checkout Summary</h3>
            
            <div className="space-y-2 text-xs text-stone-600">
              <div className="flex justify-between">
                <span>Total Sarees Sum</span>
                <span className="font-mono">₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              {appliedCoupon && (
                <div className="flex justify-between text-green-700 font-semibold">
                  <span>Code Applied ({appliedCoupon.code})</span>
                  <span className="font-mono">- ₹{discountValue.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Heritage Wooden Box Packing</span>
                <span className="font-mono">₹{dispatchShipping.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-stone-900 font-bold border-t pt-2 text-sm">
                <span>Final Saree Request Value</span>
                <span className="font-mono text-[#B38F00]">₹{orderTotal.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <form onSubmit={handlePlaceOrder} className="space-y-4 pt-4 border-t">
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">Customer Shipping Target</h4>
              
              <div>
                <label className="block text-[10px] font-semibold text-stone-500 uppercase tracking-wider mb-1">Your Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Priya Sharma"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg focus:outline-none text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-stone-500 uppercase tracking-wider mb-1">Your Email</label>
                <input
                  type="email"
                  required
                  placeholder="priya@example.com"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg focus:outline-none text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-stone-500 uppercase tracking-wider mb-1">Phone Number</label>
                <input
                  type="text"
                  placeholder="+91 99887 76655"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg focus:outline-none text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-stone-500 uppercase tracking-wider mb-1">Secure Shipping Address</label>
                <textarea
                  required
                  rows={2}
                  placeholder="Street, Landmark, City, State, ZIP..."
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg focus:outline-none text-xs resize-none"
                />
              </div>

              {/* Dynamic Payment Method Selector */}
              <div className="pt-2 border-t space-y-2">
                <label className="block text-[10px] font-semibold text-[#B38F00] uppercase tracking-wider mb-1">Select Payment Scheme</label>
                <div className="space-y-2">
                  {paymentMethods.filter((m: any) => m.is_enabled).map((m: any) => (
                    <label key={m.code} className="flex items-center gap-3 p-2.5 border rounded-lg hover:bg-stone-50 cursor-pointer transition">
                      <input
                        type="radio"
                        name="payment_method"
                        value={m.code}
                        checked={selectedMethod === m.code}
                        onChange={() => setSelectedMethod(m.code)}
                        className="text-amber-600 accent-[#B38F00] cursor-pointer"
                      />
                      <div className="flex-1">
                        <span className="text-xs font-bold text-stone-850">{m.name}</span>
                        <p className="text-[9px] text-stone-400 font-light">
                          {m.code === 'cod' ? "Direct placement. Pay with cash upon package courier arrival." : "Process now securely via Razorpay gateway."}
                        </p>
                      </div>
                    </label>
                  ))}
                  {paymentMethods.filter((m: any) => m.is_enabled).length === 0 && (
                    <p className="text-[10px] text-red-500 font-medium">No payment systems connected. Connect inside admin panel.</p>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={checkingOut || isProcessingPayment}
                className="w-full py-3.5 bg-stone-900 border border-stone-800 hover:bg-[#B38F00] hover:border-[#B38F00] text-white text-xs uppercase tracking-widest font-bold rounded-lg transition shadow-md"
              >
                {checkingOut || isProcessingPayment ? "Verifying exchange..." : "Place & Confirm Saree Order"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Premium Simulated Razorpay Modal */}
      {showSimulatedModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#1C1C1E] text-white border border-[#B38F00]/40 rounded-xl p-6 w-full max-w-sm space-y-5 animate-scale-in">
            <div className="flex justify-between items-center border-b border-stone-850 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full bg-[#B38F00] flex items-center justify-center text-white font-black text-[10px]">R</div>
                <span className="font-bold text-xs uppercase tracking-widest text-[#B38F00]">Razorpay Checkout</span>
              </div>
              <span className="text-[9px] bg-[#B38F00]/10 text-amber-400 font-mono px-2 py-0.5 rounded border border-amber-400/20">SANDBOX SIMULATOR</span>
            </div>

            <div className="space-y-1">
              <p className="text-stone-450 text-[10px] uppercase tracking-wider font-semibold">Total Saree Value</p>
              <p className="text-2xl font-mono font-bold text-[#B38F00]">₹{orderTotal.toLocaleString('en-IN')}</p>
              <p className="text-[9px] text-stone-500 font-mono tracking-wider">ORDER: {activeRazorpayOrderId}</p>
            </div>

            <div className="bg-stone-900 border border-stone-800 p-3.5 rounded-lg space-y-1.5 text-[11px] text-stone-400 leading-relaxed font-light">
              <p className="font-serif font-bold text-amber-500 uppercase tracking-widest text-[9px]">Saree Loom Allocation Sandbox</p>
              <p>Woven Banaras integrates directly with Razorpay SDK endpoints. Complete the secure sandbox test below:</p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                onClick={async () => {
                  setShowSimulatedModal(false);
                  const dummyPaymentId = `pay_mock_${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
                  
                  // Get customer profile
                  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
                  const listRes = await fetch(`${apiUrl}/api/customers`);
                  const listCustomers = await listRes.json();
                  const match = listCustomers.find((c: any) => c.email.toLowerCase() === customerEmail.toLowerCase());
                  const customerId = match ? match.id : 1;

                  handleVerifyAndComplete({
                    razorpay_order_id: activeRazorpayOrderId || "order_sim_dummy",
                    razorpay_payment_id: dummyPaymentId,
                    customer_id: customerId,
                    total_amount: orderTotal,
                    payment_method: selectedMethod,
                    cart_items: cart
                  });
                }}
                className="py-2.5 bg-[#B38F00] hover:bg-[#8F7200] text-white font-bold text-[10px] uppercase tracking-widest rounded-lg transition"
              >
                Complete Payment
              </button>

              <button
                onClick={() => {
                  setShowSimulatedModal(false);
                  alert("Secured transaction declined by simulated client.");
                }}
                className="py-2.5 bg-stone-800 hover:bg-stone-700 text-stone-300 font-bold text-[10px] uppercase tracking-widest rounded-lg transition"
              >
                Cancel / Reject
              </button>
            </div>

            <p className="text-[8px] text-stone-600 text-center uppercase tracking-widest font-mono">Woven Banaras Handloom Pits • SSL 256-Bit</p>
          </div>
        </div>
      )}
    </div>
  );
}
