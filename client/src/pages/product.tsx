import { useRoute } from "wouter";
import { Button } from "@/components/ui/button";
import { ShopProduct, ShopVariant, useCart } from "@/lib/cart-context";
import { ArrowLeft, Check, Truck, Shield } from "lucide-react";
import NotFound from "@/pages/not-found";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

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

async function fetchProduct(id: string): Promise<DbProduct> {
  const res = await fetch(`/api/products/${id}`);
  if (!res.ok) throw new Error("Failed to fetch product");
  return res.json();
}

function getPrimaryImage(product?: DbProduct): DbProductImage | undefined {
  if (!product?.images || product.images.length === 0) return undefined;
  return (
    product.images.find((img) => img.isDefault === 1) || product.images[0]
  );
}

export default function ProductPage() {
  const [match, params] = useRoute("/product/:id");
  const { addToCart } = useCart();

  if (!match) return <NotFound />;

  const productId = params.id;

  const { data: product, isLoading, error } = useQuery({
    queryKey: ["shop", "product", productId],
    queryFn: () => fetchProduct(productId),
  });

  const variants: DbVariant[] = useMemo(
    () => product?.variants ?? [],
    [product],
  );

  const [activeVariantId, setActiveVariantId] = useState<string | undefined>(
    variants[0]?.id,
  );

  const activeVariant =
    variants.find((v) => v.id === activeVariantId) || variants[0];

  const primaryImage = getPrimaryImage(product);
  const mainImage = primaryImage?.url;

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-16">
        <p className="text-sm text-muted-foreground">Loading product...</p>
      </div>
    );
  }

  if (error || !product) return <NotFound />;

  return (
    <div className="container mx-auto px-4 py-8 md:py-16 animate-in fade-in duration-500">
      <div className="mb-8">
        <Button
          variant="ghost"
          className="pl-0 hover:bg-transparent hover:text-muted-foreground"
          onClick={() => history.back()}
        >
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Shop
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-20">
        {/* Product Images */}
        <div className="space-y-4">
          <div className="aspect-[3/4] bg-muted w-full overflow-hidden">
            {mainImage ? (
              <img
                src={mainImage}
                alt={product.name}
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">
                No image
              </div>
            )}
          </div>
          {variants.length > 0 && (
            <div className="grid grid-cols-4 gap-4">
              {variants.map((variant) => (
                <button
                  key={variant.id}
                  type="button"
                  className={`aspect-square bg-muted cursor-pointer overflow-hidden border-2 transition-all ${
                    activeVariant?.id === variant.id
                      ? "border-primary"
                      : "border-transparent"
                  }`}
                  onClick={() => setActiveVariantId(variant.id)}
                >
                  {primaryImage ? (
                    <img
                      src={primaryImage.url}
                      alt={`${product.name} - ${variant.colorName}`}
                      className="w-full h-full object-cover opacity-80 hover:opacity-100"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[10px] text-muted-foreground">
                      {variant.colorName}
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="flex flex-col h-full pt-4">
          <div className="mb-2 flex items-center gap-3">
            <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              {product.category?.name ?? "—"}
            </span>
            {activeVariant && (
              <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                <span
                  className="inline-block h-4 w-4 rounded-full border"
                  style={{ backgroundColor: activeVariant.color }}
                />
                {activeVariant.colorName}
              </span>
            )}
          </div>
          <h1 className="font-serif text-4xl md:text-5xl mb-4 text-foreground">
            {product.name}
          </h1>
          <div className="text-2xl font-serif text-foreground/90 mb-8">
            {product.sellingPrice.toFixed(2)} DT
          </div>

          <div className="prose prose-stone text-muted-foreground mb-10 leading-relaxed">
            <p>
              Handcrafted in small batches. Variations in color and texture are
              to be expected and celebrated. Dishwasher and microwave safe.
            </p>
          </div>

          <div className="mt-auto space-y-8">
            <Button
              size="lg"
              className="w-full md:w-auto min-w-[250px] rounded-none h-14 text-base"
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

                addToCart(productForCart, variantForCart);
              }}
            >
              Add to Cart — {product.sellingPrice.toFixed(2)} DT
            </Button>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-8 border-t border-border">
              <div className="flex flex-col items-center text-center gap-2">
                <Truck className="h-5 w-5 text-muted-foreground" />
                <span className="text-xs font-medium uppercase tracking-wide">
                  Free Shipping
                </span>
              </div>
              <div className="flex flex-col items-center text-center gap-2">
                <Shield className="h-5 w-5 text-muted-foreground" />
                <span className="text-xs font-medium uppercase tracking-wide">
                  2 Year Warranty
                </span>
              </div>
              <div className="flex flex-col items-center text-center gap-2">
                <Check className="h-5 w-5 text-muted-foreground" />
                <span className="text-xs font-medium uppercase tracking-wide">
                  Handmade
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
