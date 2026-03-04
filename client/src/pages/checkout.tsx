import { useCart } from "@/lib/cart-context";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Link, useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";

interface DbVariant {
  id: string;
  productId: string;
  color: string;
  colorName: string;
  sizes: string;
}

interface DbProduct {
  id: string;
  name: string;
  sellingPrice: number;
  variants?: DbVariant[];
}

async function fetchProducts(): Promise<DbProduct[]> {
  const res = await fetch("/api/products");
  if (!res.ok) throw new Error("Failed to fetch products");
  return res.json();
}

function parseSizes(sizesJson: string): Record<string, number> {
  try {
    const parsed = JSON.parse(sizesJson);
    if (!parsed || typeof parsed !== "object") return {};
    return parsed as Record<string, number>;
  } catch {
    return {};
  }
}

export default function Checkout() {
  const { cart, cartTotal, clearCart } = useCart();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const [submitting, setSubmitting] = useState(false);

  // 🆕 CUSTOMER FORM STATE
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    notes: "",
  });

  const [sizeByCartItemId, setSizeByCartItemId] = useState<
    Record<number, string>
  >({});

  const { data: products = [], isLoading: productsLoading } = useQuery({
    queryKey: ["shop", "products"],
    queryFn: fetchProducts,
  });

  const productsById = useMemo(() => {
    const map = new Map<string, DbProduct>();
    for (const p of products) map.set(p.id, p);
    return map;
  }, [products]);

  useEffect(() => {
    if (products.length === 0) return;

    setSizeByCartItemId((prev) => {
      const next = { ...prev };

      for (const item of cart) {
        if (next[item.id]) continue;

        const product = productsById.get(item.productId);
        const variant =
          product?.variants?.find((v) => v.id === item.variantId) ||
          product?.variants?.[0];

        if (!variant) continue;

        const sizes = parseSizes(variant.sizes);
        const firstAvailable = Object.entries(sizes).find(
          ([, qty]) => Number(qty) > 0,
        )?.[0];

        if (firstAvailable) next[item.id] = firstAvailable;
      }

      return next;
    });
  }, [cart, products, productsById]);

  const handleConfirm = async () => {
    try {
      setSubmitting(true);

      if (cart.length === 0) return;

      // 🛑 VALIDATION
      if (!form.name || !form.phone || !form.email) {
        throw new Error("Veuillez remplir toutes les informations client");
      }

      // 🆕 CREATE CUSTOMER
      const customerRes = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (!customerRes.ok) {
        throw new Error("Impossible de créer le client");
      }

      const createdCustomer = await customerRes.json();
      const customerId = createdCustomer.id;

      const saleDate = format(new Date(), "yyyy-MM-dd");
      const channelId = "eef6db7d-e4a3-4219-afb1-ed51115a1a44"; ///hatit el id mtaa channelID : siteweb

      for (const item of cart) {
        const product = productsById.get(item.productId);
        if (!product) continue;

        const variant =
          product.variants?.find((v) => v.id === item.variantId) ||
          product.variants?.[0];

        if (!variant) continue;

        const size = sizeByCartItemId[item.id];
        if (!size) {
          throw new Error(`Choisissez une taille pour ${product.name}`);
        }

      const res = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          variantId: variant.id,
          channelId, // 👈 ADD THIS
          customerId,
          quantity: item.quantity,
          unitPrice: item.price,
          saleDate,
          size,
        }),
      }); 

        if (!res.ok) {
          throw new Error("Failed to create sale");
        }
      }

      toast({
        title: "Commande confirmée ✓",
        description: "Votre commande a été enregistrée.",
      });

      clearCart();
      setLocation("/");
    } catch (e: any) {
      toast({
        title: "Erreur",
        description: e.message || "Impossible de confirmer la commande",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <h1 className="font-serif text-3xl mb-4">Votre panier est vide</h1>
        <Button asChild>
          <Link href="/">Retour à la boutique</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 md:py-12">
      <Link
        href="/"
        className="inline-flex items-center text-sm text-muted-foreground mb-8"
      >
        <ArrowLeft className="mr-2 h-4 w-4" /> Retour à la boutique
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-7 space-y-6">

          <h1 className="font-serif text-3xl">Checkout</h1>

          {/* 🆕 CUSTOMER FORM */}
          <div className="rounded-md border p-6 space-y-4">
            <p className="font-medium">Informations client</p>

            <input
              placeholder="Nom complet"
              className="w-full border p-2 rounded-md"
              value={form.name}
              onChange={(e) =>
                setForm({ ...form, name: e.target.value })
              }
            />

            <input
              placeholder="Téléphone"
              className="w-full border p-2 rounded-md"
              value={form.phone}
              onChange={(e) =>
                setForm({ ...form, phone: e.target.value })
              }
            />

            <input
              placeholder="Email"
              className="w-full border p-2 rounded-md"
              value={form.email}
              onChange={(e) =>
                setForm({ ...form, email: e.target.value })
              }
            />

            <textarea
              placeholder="Notes (optionnel)"
              className="w-full border p-2 rounded-md"
              value={form.notes}
              onChange={(e) =>
                setForm({ ...form, notes: e.target.value })
              }
            />
          </div>

          <Button
            size="lg"
            className="w-full rounded-none h-14 text-base"
            disabled={submitting || productsLoading}
            onClick={handleConfirm}
          >
            {submitting ? "Enregistrement..." : "Confirmer la commande"}
          </Button>
        </div>

        {/* SUMMARY */}
        <div className="lg:col-span-5">
          <div className="bg-muted/30 p-6 sticky top-24">
            <h3 className="font-serif text-xl mb-6">Résumé</h3>

            {cart.map((item) => (
              <div key={item.id} className="flex justify-between text-sm mb-2">
                <span>
                  {item.name} × {item.quantity}
                </span>
                <span>
                  {(item.price * item.quantity).toFixed(2)} DT
                </span>
              </div>
            ))}

            <Separator className="my-4" />

            <div className="flex justify-between font-serif text-xl">
              <span>Total</span>
              <span>{cartTotal.toFixed(2)} DT</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}