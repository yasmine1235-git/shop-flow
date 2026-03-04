import { heroAsset } from "@/data/products";
import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ShopProduct, ShopVariant, useCart } from "@/lib/cart-context";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import heroMissM from "../assets/hero-missm.jpg";

interface DbVariant {
  id: string;
  productId: string;
  color: string;
  colorName: string;
  sizes: string;
}

interface DbProductImage {
  id: string;
  productId: string;
  variantId: string | null;
  url: string;
  sortOrder: number;
  isDefault: number;
}

interface DbCategory {
  id: string;
  name: string;
}

interface DbProduct {
  id: string;
  name: string;
  sellingPrice: number;
  totalQuantity: number;
  categoryId: string | null;
  createdAt: string;
  variants?: DbVariant[];
  category?: DbCategory;
  images?: DbProductImage[];
}

async function fetchShopProducts(): Promise<DbProduct[]> {
  const res = await fetch("/api/products");
  if (!res.ok) throw new Error("Failed to fetch products");
  return res.json();
}

function getPrimaryImage(product: DbProduct): DbProductImage | undefined {
  if (!product.images || product.images.length === 0) return undefined;
  return (
    product.images.find((img) => img.isDefault === 1) || product.images[0]
  );
}

interface ProductCardProps {
  product: DbProduct;
  onQuickAdd: (product: ShopProduct, variant?: ShopVariant) => void;
}

function ProductCard({ product, onQuickAdd }: ProductCardProps) {
  const [activeVariantId, setActiveVariantId] = useState<string | undefined>(
    product.variants?.[0]?.id,
  );

  const activeVariant = product.variants?.find(
    (v) => v.id === activeVariantId,
  );

  const primaryImage = getPrimaryImage(product);

  const mainImage = primaryImage?.url;

  return (
    <div className="group flex flex-col gap-4">
      <div className="relative aspect-[3/4] bg-muted overflow-hidden">
        <Link href={`/product/${product.id}`} className="block h-full w-full">
          {mainImage ? (
            <img
              src={mainImage}
              alt={product.name}
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-xs text-muted-foreground">
              No image
            </div>
          )}
        </Link>
        {product.variants && product.variants.length > 1 && (
          <div className="absolute left-3 bottom-3 flex gap-2 bg-black/30 backdrop-blur-sm px-2 py-1 rounded-full">
            {product.variants.map((variant) => (
              <button
                key={variant.id}
                type="button"
                className={`h-4 w-4 rounded-full border border-white/70 transition-transform ${
                  activeVariant?.id === variant.id
                    ? "ring-2 ring-white scale-110"
                    : "opacity-80 hover:opacity-100"
                }`}
                style={{ backgroundColor: variant.color }}
                onMouseEnter={() => setActiveVariantId(variant.id)}
                onClick={() => setActiveVariantId(variant.id)}
                aria-label={variant.colorName}
              />
            ))}
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 p-4 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out">
          <Button
            className="w-full rounded-none shadow-lg bg-white/90 hover:bg-white text-black backdrop-blur-sm"
            onClick={() => {
              const productForCart: ShopProduct = {
                id: product.id,
                name: product.name,
                price: product.sellingPrice,
                image: primaryImage?.url ?? "",
              };

              const variantForCart: ShopVariant | undefined = activeVariant
                ? {
                    id: activeVariant.id,
                    color: activeVariant.color,
                    colorName: activeVariant.colorName,
                    image: primaryImage?.url ?? "",
                  }
                : undefined;

              onQuickAdd(productForCart, variantForCart);
            }}
          >
            Quick Add
          </Button>
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <div className="flex justify-between items-start">
          <Link
            href={`/product/${product.id}`}
            className="font-medium text-lg hover:text-primary/70 transition-colors"
          >
            {product.name}
          </Link>
          <span className="font-serif text-lg">
            {product.sellingPrice.toFixed(2)} DT
          </span>
        </div>
        <span className="text-sm text-muted-foreground">
          {product.category?.name ?? "—"}
        </span>
      </div>
    </div>
  );
}

export default function Home() {
  const { addToCart } = useCart();

  const { data: products = [], isLoading } = useQuery({
    queryKey: ["shop", "products"],
    queryFn: fetchShopProducts,
  });

  return (
    <div className="flex flex-col gap-16 md:gap-24">
      {/* Hero Section */}
      <section className="relative h-[85vh] w-full overflow-hidden">
        <div className="absolute inset-0 bg-black/10 z-10" />
        <img 
          src={heroMissM}
          alt="Miss M Collection"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="relative z-20 h-full container mx-auto px-4 flex flex-col justify-center items-start text-white max-w-4xl">
          <span className="text-sm md:text-base font-medium tracking-widest uppercase mb-4 opacity-90 animate-in slide-in-from-bottom-4 duration-700 delay-200 fill-mode-forwards">
            New Collection
          </span>
          <h1 className="font-serif text-5xl md:text-7xl lg:text-8xl leading-[0.9] mb-8 animate-in slide-in-from-bottom-8 duration-700 delay-300 fill-mode-forwards">
            The Art of <br/> 
            <span className="italic">Slow Living</span>
          </h1>
          <p className="text-lg md:text-xl max-w-lg opacity-90 mb-10 leading-relaxed font-light animate-in slide-in-from-bottom-8 duration-700 delay-500 fill-mode-forwards">
            Handcrafted ceramics and essentials designed to bring warmth and intention to your daily rituals.
          </p>
          <div className="animate-in slide-in-from-bottom-8 duration-700 delay-700 fill-mode-forwards">
            <Button 
              size="lg" 
              className="rounded-none bg-white text-black hover:bg-white/90 border-none h-14 px-8 text-base tracking-wide"
              onClick={() => document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' })}
            >
              Explore Collection
            </Button>
          </div>
        </div>
      </section>

      {/* Intro Text */}
      <section className="container mx-auto px-4 py-12 text-center max-w-2xl">
        <p className="font-serif text-2xl md:text-3xl leading-relaxed text-foreground/80">
          "We believe in objects that tell a story. Each piece in our collection is crafted by hand, celebrating the beauty of imperfection."
        </p>
      </section>

      {/* Collection Grid */}
      <section id="collection" className="container mx-auto px-4">
        <div className="flex justify-between items-end mb-12">
          <div>
            <span className="text-xs font-bold tracking-widest uppercase text-muted-foreground">Shop</span>
            <h2 className="font-serif text-4xl mt-2">Latest Arrivals</h2>
          </div>
          <Link href="/shop" className="hidden md:flex items-center text-sm hover:text-primary transition-colors border-b border-transparent hover:border-primary pb-0.5">
            View All <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-16">
          {isLoading ? (
            <p className="text-sm text-muted-foreground col-span-full">
              Loading products...
            </p>
          ) : products.length === 0 ? (
            <p className="text-sm text-muted-foreground col-span-full">
              No products available yet.
            </p>
          ) : (
            products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onQuickAdd={addToCart}
              />
            ))
          )}
        </div>
      </section>

      {/* Feature Section */}
      <section className="container mx-auto px-4 mb-16">
        <div className="bg-secondary/30 grid grid-cols-1 md:grid-cols-2">
          <div className="p-12 md:p-24 flex flex-col justify-center">
            <span className="text-xs font-bold tracking-widest uppercase text-muted-foreground mb-4">Our Process</span>
            <h2 className="font-serif text-4xl md:text-5xl mb-6">Designed to Last</h2>
            <p className="text-muted-foreground leading-relaxed mb-8 max-w-md">
              Every item in our store is selected for its durability, timeless aesthetic, and sustainable production methods. We work directly with artisans who value quality over quantity.
            </p>
            <div>
              <Button asChild variant="outline" className="rounded-none border-foreground text-foreground hover:bg-foreground hover:text-background h-12 px-8">
                <Link href="/about">
                  Read Our Story
                </Link>
              </Button>
            </div>
          </div>
          <div className="relative aspect-square md:aspect-auto h-full min-h-[400px]">
            <img
              src={heroAsset}
              alt="Design Process"
              className="absolute inset-0 w-full h-full object-cover"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
