import heroImage from "@/assets/hero-ceramics.png";
import mugImage from "@/assets/product-mug.png";
import vaseImage from "@/assets/product-vase.png";
import bowlImage from "@/assets/product-bowl.png";

export interface Product {
  id: number;
  name: string;
  price: number;
  description: string;
  image: string;
  category: string;
}

export const products: Product[] = [
  {
    id: 1,
    name: "Artisan Speckled Mug",
    price: 42,
    description: "Hand-thrown ceramic mug with a unique speckled glaze. Perfect for your morning ritual. Each piece is unique and features subtle variations in texture and tone.",
    image: mugImage,
    category: "Tableware"
  },
  {
    id: 2,
    name: "Sculptural Terracotta Vase",
    price: 125,
    description: "A statement piece for the modern home. This matte terracotta vase features organic curves and a raw, earthy finish. Ideal for dried arrangements or standing alone as sculpture.",
    image: vaseImage,
    category: "Decor"
  },
  {
    id: 3,
    name: "Stoneware Serving Bowl",
    price: 85,
    description: "Wide, shallow serving bowl finished in a textured white glaze. Durable enough for daily use, elegant enough for dinner parties.",
    image: bowlImage,
    category: "Tableware"
  },
  {
    id: 4,
    name: "Midnight Carafe",
    price: 95,
    description: "Dark, moody stoneware carafe for water or wine. The deep charcoal glaze offers a striking contrast to minimal interiors.",
    image: vaseImage, // Reusing vase image for prototype variation
    category: "Tableware"
  }
];

export const heroAsset = heroImage;
