import React, { createContext, useContext, useState, ReactNode } from "react";
import { useToast } from "@/hooks/use-toast";

export interface ShopProduct {
  id: string; // DB id (uuid)
  name: string;
  price: number; // sellingPrice
  image: string; // primary image url
}

export interface ShopVariant {
  id: string; // DB variant id (uuid)
  color: string;
  colorName: string;
  image: string;
}

export interface CartItem {
  id: number;
  productId: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  variantId?: string;
  variantColorName?: string;
  variantColorHex?: string;
}

interface CartContextType {
  cart: CartItem[];
  addToCart: (product: ShopProduct, variant?: ShopVariant) => void;
  removeFromCart: (cartItemId: number) => void;
  updateQuantity: (cartItemId: number, quantity: number) => void;
  clearCart: () => void;
  cartTotal: number;
  cartCount: number;
  isCartOpen: boolean;
  setIsCartOpen: (isOpen: boolean) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

let cartItemIdCounter = 1;

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const { toast } = useToast();

  const addToCart = (product: ShopProduct, variant?: ShopVariant) => {
    setCart((prev) => {
      const existing = prev.find(
        (item) =>
          item.productId === product.id &&
          item.variantId === (variant ? variant.id : undefined),
      );

      if (existing) {
        return prev.map((item) =>
          item === existing
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }

      const newItem: CartItem = {
        id: cartItemIdCounter++,
        productId: product.id,
        name: product.name,
        price: product.price,
        image: variant?.image || product.image,
        quantity: 1,
        variantId: variant?.id,
        variantColorName: variant?.colorName,
        variantColorHex: variant?.color,
      };

      return [...prev, newItem];
    });

    setIsCartOpen(true);
    toast({
      title: "Added to cart",
      description: `${product.name}${
        variant ? ` (${variant.colorName})` : ""
      } has been added to your cart.`,
    });
  };

  const removeFromCart = (cartItemId: number) => {
    setCart((prev) => prev.filter((item) => item.id !== cartItemId));
  };

  const updateQuantity = (cartItemId: number, quantity: number) => {
    if (quantity < 1) {
      removeFromCart(cartItemId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.id === cartItemId ? { ...item, quantity } : item,
      ),
    );
  };

  const clearCart = () => setCart([]);

  const cartTotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );
  const cartCount = cart.reduce(
    (count, item) => count + item.quantity,
    0,
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartTotal,
        cartCount,
        isCartOpen,
        setIsCartOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
