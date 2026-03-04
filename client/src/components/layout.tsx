import { Link, useLocation } from "wouter";
import { useCart } from "@/lib/cart-context";
import { ShoppingBag, Menu, X, ArrowRight, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetFooter, SheetClose } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function Navbar() {
  const { cartCount, setIsCartOpen } = useCart();
  const [location] = useLocation();

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        {/* Mobile Menu Trigger (Hidden for now, could expand) */}
        <div className="md:hidden">
          <Button variant="ghost" size="icon" className="-ml-2">
            <Menu className="h-5 w-5" />
          </Button>
        </div>

        {/* Logo */}
        <div className="flex-1 md:flex-none text-center md:text-left">
          <Link href="/" className="font-serif text-2xl tracking-tighter hover:opacity-80 transition-opacity">
            LUMIÈRE
          </Link>
        </div>

        {/* Desktop Links */}
        <div className="hidden md:flex items-center gap-8 mx-auto">
          <Link href="/" className={cn("text-sm font-medium hover:text-primary transition-colors", location === "/" ? "text-primary" : "text-muted-foreground")}>Shop</Link>
          <Link href="/about" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">About</Link>
          <Link href="/journal" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">Journal</Link>
        </div>

        {/* Actions */}
        <div className="flex-1 md:flex-none flex justify-end items-center gap-2">
          <Button 
            variant="ghost" 
            size="icon" 
            className="relative"
            onClick={() => setIsCartOpen(true)}
          >
            <ShoppingBag className="h-5 w-5" />
            {cartCount > 0 && (
              <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-primary animate-in zoom-in" />
            )}
          </Button>
        </div>
      </div>
    </nav>
  );
}

export function CartDrawer() {
  const { cart, removeFromCart, updateQuantity, cartTotal, isCartOpen, setIsCartOpen } = useCart();
  const [, setLocation] = useLocation();

  const handleCheckout = () => {
    setIsCartOpen(false);
    setLocation("/checkout");
  };

  return (
    <Sheet open={isCartOpen} onOpenChange={setIsCartOpen}>
      <SheetContent className="w-full sm:max-w-md flex flex-col p-0 gap-0">
        <SheetHeader className="px-6 py-4 border-b">
          <SheetTitle className="font-serif text-xl">Your Cart</SheetTitle>
        </SheetHeader>
        
        <ScrollArea className="flex-1 px-6">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[50vh] text-center space-y-4">
              <ShoppingBag className="h-12 w-12 text-muted-foreground/20" />
              <p className="text-muted-foreground">Your cart is empty.</p>
              <Button variant="outline" onClick={() => setIsCartOpen(false)}>
                Continue Shopping
              </Button>
            </div>
          ) : (
            <div className="py-6 space-y-6">
              {cart.map((item) => (
                <div key={item.id} className="flex gap-4">
                  <div className="h-24 w-24 rounded-none overflow-hidden bg-muted flex-shrink-0">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start">
                        <h4 className="font-medium text-sm line-clamp-2">
                          {item.name}
                        </h4>
                        <button 
                          onClick={() => removeFromCart(item.id)}
                          className="text-muted-foreground hover:text-destructive transition-colors"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      {item.variantColorName && (
                        <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                          <span
                            className="inline-block h-3 w-3 rounded-full border"
                            style={{ backgroundColor: item.variantColorHex }}
                          />
                          {item.variantColorName}
                        </p>
                      )}
                      <p className="text-sm text-muted-foreground mt-1">
                        ${item.price}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center border border-border">
                        <button 
                          className="p-1 hover:bg-muted transition-colors"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="text-xs w-6 text-center">{item.quantity}</span>
                        <button 
                          className="p-1 hover:bg-muted transition-colors"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>

        {cart.length > 0 && (
          <div className="p-6 border-t bg-background space-y-4">
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-medium">${cartTotal}</span>
            </div>
            <p className="text-xs text-muted-foreground text-center">
              Shipping & taxes calculated at checkout.
            </p>
            <Button className="w-full rounded-none h-12 text-base" onClick={handleCheckout}>
              Checkout <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

export function Footer() {
  return (
    <footer className="bg-secondary/30 py-16 mt-20">
      <div className="container mx-auto px-4 grid grid-cols-1 md:grid-cols-4 gap-12">
        <div className="space-y-4">
          <h3 className="font-serif text-xl">LUMIÈRE</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Curated artisan home goods for the modern minimalist.
            Designed to last, crafted with care.
          </p>
        </div>
        
        <div>
          <h4 className="font-medium mb-4 text-sm uppercase tracking-wider">Shop</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><a href="#" className="hover:text-primary transition-colors">All Products</a></li>
            <li><a href="#" className="hover:text-primary transition-colors">New Arrivals</a></li>
            <li><a href="#" className="hover:text-primary transition-colors">Ceramics</a></li>
            <li><a href="#" className="hover:text-primary transition-colors">Linens</a></li>
          </ul>
        </div>

        <div>
          <h4 className="font-medium mb-4 text-sm uppercase tracking-wider">Support</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><a href="#" className="hover:text-primary transition-colors">FAQ</a></li>
            <li><a href="#" className="hover:text-primary transition-colors">Shipping & Returns</a></li>
            <li><a href="#" className="hover:text-primary transition-colors">Care Instructions</a></li>
            <li><a href="#" className="hover:text-primary transition-colors">Contact Us</a></li>
          </ul>
        </div>

        <div>
          <h4 className="font-medium mb-4 text-sm uppercase tracking-wider">Newsletter</h4>
          <div className="flex gap-2">
            <input 
              type="email" 
              placeholder="email@example.com" 
              className="bg-transparent border-b border-border focus:border-primary outline-none px-0 py-2 text-sm w-full transition-colors placeholder:text-muted-foreground/50"
            />
            <Button variant="ghost" size="sm" className="px-0 hover:bg-transparent hover:text-primary/70">
              Join
            </Button>
          </div>
        </div>
      </div>
      <div className="container mx-auto px-4 mt-16 pt-8 border-t border-border/10 text-center text-xs text-muted-foreground">
        © 2024 Lumière Home. All rights reserved.
      </div>
    </footer>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-background font-sans text-foreground selection:bg-primary/10">
      <Navbar />
      <CartDrawer />
      <main className="flex-1 w-full">
        {children}
      </main>
      <Footer />
    </div>
  );
}
