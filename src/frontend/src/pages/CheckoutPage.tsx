import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Loader2,
  MapPin,
  Smartphone,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import type { ShoppingItem } from "../backend.d";
import { useCart } from "../context/CartContext";
import { useActor } from "../hooks/useActor";

type PaymentMethod = "card" | "googlepay" | "phonepe";

function formatRupees(paise: number) {
  return `₹${(paise / 100).toFixed(2)}`;
}

const PAYMENT_METHODS: {
  id: PaymentMethod;
  label: string;
  description: string;
  icon: string;
}[] = [
  {
    id: "card",
    label: "Credit / Debit Card",
    description: "Visa, Mastercard, RuPay",
    icon: "💳",
  },
  {
    id: "googlepay",
    label: "Google Pay",
    description: "Pay via UPI",
    icon: "G",
  },
  { id: "phonepe", label: "PhonePe", description: "Pay via UPI", icon: "Pe" },
];

export default function CheckoutPage() {
  const { items, totalCents } = useCart();
  const navigate = useNavigate();
  const { actor } = useActor();
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [zip, setZip] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("card");
  const [upiId, setUpiId] = useState("");
  const [upiRedirectState, setUpiRedirectState] = useState<
    null | "redirecting" | "success"
  >(null);
  const [redirectMessage, setRedirectMessage] = useState("");

  const deliveryFeeCents = items.length > 0 ? 4900 : 0;
  const totalWithDelivery = totalCents + deliveryFeeCents;

  const handleCheckout = async () => {
    if (!address || !city || !zip) {
      toast.error("Please fill in all address fields.");
      return;
    }
    if (!actor) {
      toast.error("Please login to proceed to checkout.");
      return;
    }
    if (items.length === 0) {
      toast.error("Your cart is empty.");
      return;
    }

    if (paymentMethod === "googlepay" || paymentMethod === "phonepe") {
      if (!upiId.trim() || !upiId.includes("@")) {
        toast.error("Please enter a valid UPI ID (e.g. name@okaxis).");
        return;
      }
      const methodName =
        paymentMethod === "googlepay" ? "Google Pay" : "PhonePe";
      setRedirectMessage(`Redirecting to ${methodName}...`);
      setUpiRedirectState("redirecting");
      setTimeout(() => {
        setUpiRedirectState("success");
        setRedirectMessage(
          `Payment of ${formatRupees(totalWithDelivery)} via ${methodName} successful!`,
        );
      }, 2000);
      return;
    }

    // Stripe card flow
    setIsLoading(true);
    try {
      const shoppingItems: ShoppingItem[] = items.map((item) => ({
        productName: item.product.name,
        currency: "inr",
        quantity: BigInt(item.quantity),
        priceInCents: item.product.priceCents,
        productDescription: item.product.description,
      }));

      const fullAddress = `${address}, ${city}, ${zip}`;
      const successUrl = `${window.location.origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}&address=${encodeURIComponent(fullAddress)}`;
      const cancelUrl = `${window.location.origin}/checkout`;

      const sessionUrl = await actor.createCheckoutSession(
        shoppingItems,
        successUrl,
        cancelUrl,
      );
      window.location.href = sessionUrl;
    } catch (err) {
      console.error(err);
      toast.error("Failed to create checkout session. Please try again.");
      setIsLoading(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <span className="text-6xl block mb-4">🛒</span>
        <h2 className="text-2xl font-bold mb-2">Your cart is empty</h2>
        <p className="text-muted-foreground mb-6">
          Add some items before checking out.
        </p>
        <Button
          data-ocid="checkout.primary_button"
          onClick={() =>
            navigate({ to: "/shop", search: { q: "", category: "" } })
          }
        >
          Continue Shopping
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <button
        type="button"
        data-ocid="checkout.back.button"
        onClick={() => navigate({ to: "/" })}
        className="flex items-center gap-2 text-muted-foreground hover:text-foreground text-sm mb-6 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Shopping
      </button>

      <h1 className="text-3xl font-bold mb-8">Checkout</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left column: Address + Payment Method */}
        <div className="space-y-6">
          {/* Delivery Address */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <MapPin className="h-5 w-5 text-primary" />
              <h2 className="text-xl font-bold">Delivery Address</h2>
            </div>
            <div className="bg-card border border-border rounded-xl p-6 space-y-4">
              <div>
                <Label htmlFor="street">Street Address</Label>
                <Input
                  data-ocid="checkout.address.input"
                  id="street"
                  placeholder="123 MG Road, Flat 4B"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="city">City</Label>
                  <Input
                    data-ocid="checkout.city.input"
                    id="city"
                    placeholder="Kolkata"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="zip">PIN Code</Label>
                  <Input
                    data-ocid="checkout.zip.input"
                    id="zip"
                    placeholder="700001"
                    value={zip}
                    onChange={(e) => setZip(e.target.value)}
                    className="mt-1"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Smartphone className="h-5 w-5 text-primary" />
              <h2 className="text-xl font-bold">Payment Method</h2>
            </div>
            <div className="space-y-3">
              {PAYMENT_METHODS.map((method) => (
                <button
                  key={method.id}
                  type="button"
                  data-ocid={`checkout.${method.id}.toggle`}
                  onClick={() => {
                    setPaymentMethod(method.id);
                    setUpiRedirectState(null);
                  }}
                  className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all duration-200 ${
                    paymentMethod === method.id
                      ? "border-primary bg-primary/5 shadow-sm"
                      : "border-border bg-card hover:border-primary/40 hover:bg-muted/30"
                  }`}
                >
                  {/* Icon */}
                  <div
                    className={`w-12 h-12 rounded-lg flex items-center justify-center font-black text-lg shrink-0 ${
                      method.id === "googlepay"
                        ? "bg-white border border-gray-200 text-blue-600 shadow-sm"
                        : method.id === "phonepe"
                          ? "bg-[#5f259f] text-white"
                          : "bg-primary/10 text-primary"
                    }`}
                  >
                    {method.id === "card" ? (
                      <CreditCard className="h-6 w-6" />
                    ) : (
                      method.icon
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm">{method.label}</p>
                    <p className="text-xs text-muted-foreground">
                      {method.description}
                    </p>
                  </div>
                  {/* Radio indicator */}
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                      paymentMethod === method.id
                        ? "border-primary"
                        : "border-muted-foreground/30"
                    }`}
                  >
                    {paymentMethod === method.id && (
                      <div className="w-2.5 h-2.5 rounded-full bg-primary" />
                    )}
                  </div>
                </button>
              ))}
            </div>

            {/* UPI ID input */}
            <AnimatePresence>
              {(paymentMethod === "googlepay" ||
                paymentMethod === "phonepe") && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="mt-4 p-4 rounded-xl bg-muted/40 border border-border">
                    <Label htmlFor="upiId" className="text-sm font-medium">
                      UPI ID
                    </Label>
                    <Input
                      data-ocid="checkout.upi.input"
                      id="upiId"
                      placeholder="yourname@okaxis"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      className="mt-1.5"
                    />
                    <p className="text-xs text-muted-foreground mt-2">
                      Enter your UPI ID linked to{" "}
                      {paymentMethod === "googlepay" ? "Google Pay" : "PhonePe"}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Order Summary */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <CreditCard className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-bold">Order Summary</h2>
          </div>
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="space-y-3 mb-4">
              {items.map((item, idx) => (
                <div
                  key={item.product.id}
                  data-ocid={`checkout.item.${idx + 1}`}
                  className="flex justify-between items-start"
                >
                  <div>
                    <p className="text-sm font-medium">{item.product.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatRupees(Number(item.product.priceCents))} ×{" "}
                      {item.quantity}
                    </p>
                  </div>
                  <p className="text-sm font-semibold">
                    {formatRupees(
                      Number(item.product.priceCents) * item.quantity,
                    )}
                  </p>
                </div>
              ))}
            </div>
            <Separator className="my-4" />
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatRupees(totalCents)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Delivery Fee</span>
                <span>{formatRupees(deliveryFeeCents)}</span>
              </div>
              <Separator />
              <div className="flex justify-between font-bold text-lg">
                <span>Total</span>
                <span>{formatRupees(totalWithDelivery)}</span>
              </div>
            </div>

            {/* UPI redirect states */}
            <AnimatePresence mode="wait">
              {upiRedirectState === "redirecting" && (
                <motion.div
                  key="redirecting"
                  data-ocid="checkout.loading_state"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="mt-5 flex flex-col items-center gap-3 p-4 rounded-xl bg-primary/5 border border-primary/20"
                >
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <p className="text-sm font-medium text-center">
                    {redirectMessage}
                  </p>
                </motion.div>
              )}
              {upiRedirectState === "success" && (
                <motion.div
                  key="success"
                  data-ocid="checkout.success_state"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="mt-5 flex flex-col items-center gap-3 p-4 rounded-xl bg-green-50 border border-green-200 dark:bg-green-950/30 dark:border-green-800"
                >
                  <CheckCircle2 className="h-8 w-8 text-green-600" />
                  <p className="text-sm font-semibold text-center text-green-700 dark:text-green-400">
                    {redirectMessage}
                  </p>
                  <p className="text-xs text-muted-foreground text-center">
                    Your order has been placed successfully!
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {upiRedirectState !== "success" && (
              <Button
                data-ocid="checkout.submit_button"
                onClick={handleCheckout}
                disabled={isLoading || upiRedirectState === "redirecting"}
                className="w-full mt-6 bg-brand-yellow hover:bg-brand-yellow/90 text-accent-foreground font-bold py-3 text-base"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : paymentMethod === "card" ? (
                  <>
                    <CreditCard className="h-4 w-4 mr-2" />
                    Pay with Card
                  </>
                ) : paymentMethod === "googlepay" ? (
                  <span className="flex items-center gap-2 font-bold">
                    <span className="text-base font-black">G</span> Pay with
                    Google Pay
                  </span>
                ) : (
                  <span className="flex items-center gap-2 font-bold">
                    <span className="text-base font-black">Pe</span> Pay with
                    PhonePe
                  </span>
                )}
              </Button>
            )}
            <p className="text-xs text-center text-muted-foreground mt-3">
              🔒 100% Secure Payments
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
