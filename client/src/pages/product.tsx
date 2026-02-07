import { useRoute } from "wouter";
import { products } from "@/data/products";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart-context";
import { ArrowLeft, Check, Truck, Shield } from "lucide-react";
import NotFound from "@/pages/not-found";
import { useState } from "react";

export default function ProductPage() {
  const [match, params] = useRoute("/product/:id");
  const { addToCart } = useCart();
  const [activeImage, setActiveImage] = useState(0);

  if (!match) return <NotFound />;

  const product = products.find((p) => p.id === parseInt(params.id));

  if (!product) return <NotFound />;

  return (
    <div className="container mx-auto px-4 py-8 md:py-16 animate-in fade-in duration-500">
      <div className="mb-8">
        <Button variant="ghost" className="pl-0 hover:bg-transparent hover:text-muted-foreground" onClick={() => history.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Shop
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-20">
        {/* Product Images */}
        <div className="space-y-4">
          <div className="aspect-[3/4] bg-muted w-full overflow-hidden">
            <img 
              src={product.image} 
              alt={product.name} 
              className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
            />
          </div>
          <div className="grid grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((idx) => (
              <div 
                key={idx} 
                className={`aspect-square bg-muted cursor-pointer overflow-hidden border-2 transition-all ${activeImage === idx ? 'border-primary' : 'border-transparent'}`}
                onClick={() => setActiveImage(idx)}
              >
                <img 
                  src={product.image} 
                  alt={`${product.name} view ${idx + 1}`} 
                  className="w-full h-full object-cover opacity-80 hover:opacity-100"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Product Info */}
        <div className="flex flex-col h-full pt-4">
          <div className="mb-2">
            <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider">{product.category}</span>
          </div>
          <h1 className="font-serif text-4xl md:text-5xl mb-4 text-foreground">{product.name}</h1>
          <div className="text-2xl font-serif text-foreground/90 mb-8">${product.price}</div>

          <div className="prose prose-stone text-muted-foreground mb-10 leading-relaxed">
            <p>{product.description}</p>
            <p>
              Handcrafted in small batches. Variations in color and texture are to be expected and celebrated. Dishwasher and microwave safe.
            </p>
          </div>

          <div className="mt-auto space-y-8">
            <Button 
              size="lg" 
              className="w-full md:w-auto min-w-[250px] rounded-none h-14 text-base"
              onClick={() => addToCart(product)}
            >
              Add to Cart — ${product.price}
            </Button>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-8 border-t border-border">
              <div className="flex flex-col items-center text-center gap-2">
                <Truck className="h-5 w-5 text-muted-foreground" />
                <span className="text-xs font-medium uppercase tracking-wide">Free Shipping</span>
              </div>
              <div className="flex flex-col items-center text-center gap-2">
                <Shield className="h-5 w-5 text-muted-foreground" />
                <span className="text-xs font-medium uppercase tracking-wide">2 Year Warranty</span>
              </div>
              <div className="flex flex-col items-center text-center gap-2">
                <Check className="h-5 w-5 text-muted-foreground" />
                <span className="text-xs font-medium uppercase tracking-wide">Handmade</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
