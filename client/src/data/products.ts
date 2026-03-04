import heroImage from "@/assets/hero-ceramics.png";
import mugImage from "@/assets/product-mug.png";
import vaseImage from "@/assets/product-vase.png";
import bowlImage from "@/assets/product-bowl.png";

export interface ProductVariant {
  id: number;
  color: string;
  colorName: string;
  image: string;
}

export interface Product {
  id: number;
  name: string;
  price: number;
  description: string;
  image: string;
  category: string;
  variants?: ProductVariant[];
}

export const products: Product[] = [
  {
    id: 1,
    name: "Artisan Speckled Mug",
    price: 42,
    description:
      "Hand-thrown ceramic mug with a unique speckled glaze. Perfect for your morning ritual. Each piece is unique and features subtle variations in texture and tone.",
    image: mugImage,
    category: "Tableware",
    variants: [
      { id: 11, color: "#F5F5F5", colorName: "Ivory", image: mugImage },
      { id: 12, color: "#C4A484", colorName: "Sand", image: mugImage },
      { id: 13, color: "#1F2933", colorName: "Charcoal", image: mugImage },
    ],
  },
  {
    id: 2,
    name: "Sculptural Terracotta Vase",
    price: 125,
    description:
      "A statement piece for the modern home. This matte terracotta vase features organic curves and a raw, earthy finish. Ideal for dried arrangements or standing alone as sculpture.",
    image: vaseImage,
    category: "Decor",
    variants: [
      { id: 21, color: "#E07A5F", colorName: "Terracotta", image: vaseImage },
      { id: 22, color: "#3D405B", colorName: "Midnight", image: vaseImage },
    ],
  },
  {
    id: 3,
    name: "Stoneware Serving Bowl",
    price: 85,
    description:
      "Wide, shallow serving bowl finished in a textured white glaze. Durable enough for daily use, elegant enough for dinner parties.",
    image: bowlImage,
    category: "Tableware",
    variants: [
      { id: 31, color: "#F9FAFB", colorName: "Cloud", image: bowlImage },
      { id: 32, color: "#6B7280", colorName: "Smoke", image: bowlImage },
    ],
  },
  {
    id: 4,
    name: "Midnight Carafe",
    price: 95,
    description:
      "Dark, moody stoneware carafe for water or wine. The deep charcoal glaze offers a striking contrast to minimal interiors.",
    image: vaseImage,
    category: "Tableware",
    variants: [
      { id: 41, color: "#111827", colorName: "Midnight", image: vaseImage },
      { id: 42, color: "#4B5563", colorName: "Graphite", image: vaseImage },
    ],
  },
];

export const heroAsset = heroImage;
