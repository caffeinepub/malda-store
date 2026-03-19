import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "@tanstack/react-router";
import {
  CheckCircle,
  ChevronDown,
  ChevronUp,
  Clock,
  Package,
  Truck,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import { useMyOrders } from "../hooks/useQueries";

const STATUS_CONFIG: Record<
  string,
  { label: string; color: string; icon: React.ReactNode }
> = {
  pending: {
    label: "Pending",
    color: "bg-yellow-100 text-yellow-800 border-yellow-200",
    icon: <Clock className="h-3 w-3" />,
  },
  confirmed: {
    label: "Confirmed",
    color: "bg-blue-100 text-blue-800 border-blue-200",
    icon: <Package className="h-3 w-3" />,
  },
  delivering: {
    label: "Delivering",
    color: "bg-orange-100 text-orange-800 border-orange-200",
    icon: <Truck className="h-3 w-3" />,
  },
  delivered: {
    label: "Delivered",
    color: "bg-green-100 text-green-800 border-green-200",
    icon: <CheckCircle className="h-3 w-3" />,
  },
  cancelled: {
    label: "Cancelled",
    color: "bg-red-100 text-red-800 border-red-200",
    icon: <XCircle className="h-3 w-3" />,
  },
};

function formatRupees(paise: number) {
  return `₹${(paise / 100).toFixed(2)}`;
}

function OrderRow({ order, index }: { order: any; index: number }) {
  const [expanded, setExpanded] = useState(false);
  const status = STATUS_CONFIG[order.status] ?? STATUS_CONFIG.pending;
  const date = new Date(Number(order.createdAt / 1_000_000n));

  return (
    <div
      data-ocid={`orders.item.${index}`}
      className="bg-card border border-border rounded-xl overflow-hidden"
    >
      <button
        type="button"
        className="w-full flex items-center justify-between p-4 cursor-pointer hover:bg-muted/30 transition-colors"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
      >
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
            <Package className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="font-semibold text-sm">
              Order #{order.id.slice(0, 8).toUpperCase()}
            </p>
            <p className="text-xs text-muted-foreground">
              {date.toLocaleDateString("en-IN", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-bold">
            {formatRupees(Number(order.totalAmount))}
          </span>
          <span
            className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full border font-medium ${status.color}`}
          >
            {status.icon}
            {status.label}
          </span>
          {expanded ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          )}
        </div>
      </button>
      {expanded && (
        <div className="border-t border-border px-4 pb-4 pt-3">
          <p className="text-sm text-muted-foreground mb-3">
            📍 {order.deliveryAddress}
          </p>
          <div className="space-y-2">
            {order.items.map((item: any, i: number) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: order items have no stable id
              <div key={i} className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  {item.productId.slice(0, 8)}... × {Number(item.quantity)}
                </span>
                <span className="font-medium">
                  {formatRupees(Number(item.priceAtOrder))} each
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function OrdersPage() {
  const { identity, login } = useInternetIdentity();
  const navigate = useNavigate();
  const principal = identity?.getPrincipal().toString() ?? null;
  const { data: orders, isLoading } = useMyOrders(principal);

  if (!identity) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Package className="h-16 w-16 text-muted-foreground mx-auto mb-4 opacity-40" />
        <h2 className="text-2xl font-bold mb-2">View Your Orders</h2>
        <p className="text-muted-foreground mb-6">
          Please log in to see your order history.
        </p>
        <Button data-ocid="orders.login.button" onClick={login}>
          Login to Continue
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-2">My Orders</h1>
      <p className="text-muted-foreground mb-8">
        Track and manage your grocery deliveries.
      </p>

      {isLoading ? (
        <div data-ocid="orders.loading_state" className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-xl border border-border p-4">
              <div className="flex items-center gap-4">
                <Skeleton className="w-10 h-10 rounded-lg" />
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-3 w-1/4" />
                </div>
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ) : !orders || orders.length === 0 ? (
        <div data-ocid="orders.empty_state" className="text-center py-16">
          <Package className="h-16 w-16 text-muted-foreground mx-auto mb-4 opacity-30" />
          <h3 className="font-semibold text-lg">No orders yet</h3>
          <p className="text-muted-foreground text-sm mt-1 mb-6">
            Your order history will appear here after your first purchase.
          </p>
          <Button
            data-ocid="orders.primary_button"
            onClick={() =>
              navigate({ to: "/shop", search: { q: "", category: "" } })
            }
          >
            Start Shopping
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order, i) => (
            <OrderRow key={order.id} order={order} index={i + 1} />
          ))}
        </div>
      )}
    </div>
  );
}
