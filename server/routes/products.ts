import { Express } from "express";
import { randomUUID } from "crypto";
import { eq, sql } from "drizzle-orm";
import { db } from "../db";
import { products, variants, trips, currencyRates } from "@shared/schema";

// ✅ Fonction 1: Recalculer la valeur totale du stock acheté pour un voyage
export async function recalculateTripStockValue(tripId: string) {
  const productsInTrip = await db
    .select()
    .from(products)
    .where(eq(products.tripId, tripId));

  const totalStockPurchased = productsInTrip.reduce((sum, p) => {
    return sum + Number(p.purchasePriceTnd) * Number(p.totalQuantity);
  }, 0);

  await db
    .update(trips)
    .set({ totalStockPurchased })
    .where(eq(trips.id, tripId));

  return totalStockPurchased;
}

// ✅ Fonction 2: Recalculer les coûts de voyage pour tous les produits d'un voyage
export async function recalculateAllTripProducts(tripId: string) {
  const [trip] = await db.select().from(trips).where(eq(trips.id, tripId));
  if (!trip) return;

  const productsInTrip = await db
    .select()
    .from(products)
    .where(eq(products.tripId, tripId));

  const totalStockPurchased = Number(trip.totalStockPurchased);
  const totalTripCost = Number(trip.totalTripCost);

  if (totalStockPurchased === 0) return;

  for (const product of productsInTrip) {
    const stockValue =
      Number(product.purchasePriceTnd) * Number(product.totalQuantity);
    const share = stockValue / totalStockPurchased;
    const tripCostTotal = share * totalTripCost;
    const tripCostAllocated =
      Number(product.totalQuantity) > 0
        ? tripCostTotal / Number(product.totalQuantity)
        : 0;
    const landedCost = Number(product.purchasePriceTnd) + tripCostAllocated;

    await db
      .update(products)
      .set({
        tripCostAllocated,
        landedCost,
      })
      .where(eq(products.id, product.id));
  }
}

export function registerProductRoutes(app: Express) {
  
  // GET tous les produits
  app.get("/api/products", async (_req, res) => {
    try {
      const allProducts = await db.query.products.findMany({
        with: {
          variants: true,
          trip: true,
          category: true,
          supplier: true,
          currencyRate: true,
          images: true,
        },
        orderBy: (products, { desc }) => [desc(products.createdAt)],
      });
      res.json(allProducts);
    } catch (err) {
      console.error("Failed to fetch products:", err);
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  // GET un produit
  app.get("/api/products/:id", async (req, res) => {
    try {
      const product = await db.query.products.findFirst({
        where: eq(products.id, req.params.id),
        with: {
          variants: true,
          trip: true,
          category: true,
          supplier: true,
          currencyRate: true,
          images: true,
        },
      });
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (err) {
      console.error("Failed to fetch product:", err);
      res.status(500).json({ message: "Failed to fetch product" });
    }
  });

  // POST créer un produit
  app.post("/api/products", async (req, res) => {
    try {
      const {
        name,
        categoryId,
        supplierId,
        source,
        tripId,
        purchaseDate,
        purchaseCurrency,
        purchasePriceRaw,
        currencyRateId,
        sellingPrice,
        totalQuantity, // Envoyé par le client
        variants: variantsData,
      } = req.body;

      // Validation de base
      if (!name || !purchasePriceRaw || !sellingPrice || !purchaseDate) {
        return res.status(400).json({ message: "Champs requis manquants" });
      }

      if (!variantsData || variantsData.length === 0) {
        return res.status(400).json({ message: "Au moins une variante requise" });
      }

      if (source === "voyage" && !tripId) {
        return res.status(400).json({ message: "tripId requis pour source=voyage" });
      }

      // ✅ CORRECTION: Calculer totalQuantity côté serveur (authoritative)
      const serverTotalQuantity = variantsData.reduce((sum: number, v: any) => {
        const sizes = v.sizes; // objet
        return sum + Object.values(sizes).reduce((s: number, qty) => s + (qty as number), 0);
      }, 0);

      // Vérifier cohérence
      if (Math.abs(serverTotalQuantity - Number(totalQuantity)) > 0.01) {
        return res.status(400).json({
          message: `Incohérence quantité: client dit ${totalQuantity}, serveur calcule ${serverTotalQuantity}`,
        });
      }

      // Conversion devise
      let purchasePriceTnd = Number(purchasePriceRaw);
      if (purchaseCurrency !== "TND" && currencyRateId) {
        const [rate] = await db
          .select()
          .from(currencyRates)
          .where(eq(currencyRates.id, currencyRateId));

        if (rate) {
          if (purchaseCurrency === "USD") {
            purchasePriceTnd = Number(purchasePriceRaw) * Number(rate.usdToTnd);
          } else if (purchaseCurrency === "EUR") {
            purchasePriceTnd = Number(purchasePriceRaw) * Number(rate.eurToTnd);
          }
        }
      }

      // Créer le produit
      const productId = randomUUID();
      const [product] = await db
        .insert(products)
        .values({
          id: productId,
          name,
          categoryId: categoryId || null,
          supplierId: supplierId || null,
          source,
          tripId: source === "voyage" ? tripId : null,
          purchaseDate,
          purchaseCurrency,
          purchasePriceRaw: Number(purchasePriceRaw),
          purchasePriceTnd,
          currencyRateId: currencyRateId || null,
          tripCostAllocated: 0,
          landedCost: purchasePriceTnd,
          sellingPrice: Number(sellingPrice),
          totalQuantity: serverTotalQuantity, // ✅ Utiliser valeur serveur
        })
        .returning();

      // Créer les variantes
      for (const v of variantsData) {
        await db.insert(variants).values({
          id: randomUUID(),
          productId,
          color: v.color,
          colorName: v.colorName,
          sizes: JSON.stringify(v.sizes),
        });
      }

      // ✅ Recalculer voyage si applicable
      if (source === "voyage" && tripId) {
        await recalculateTripStockValue(tripId);
        await recalculateAllTripProducts(tripId);
      }

      // Retourner le produit complet
      const createdProduct = await db.query.products.findFirst({
        where: eq(products.id, productId),
        with: {
          variants: true,
          trip: true,
          category: true,
          supplier: true,
          currencyRate: true,
          images: true,
        },
      });

      res.status(201).json(createdProduct);
    } catch (err) {
      console.error("Failed to create product:", err);
      res.status(500).json({ message: "Failed to create product" });
    }
  });

  // DELETE supprimer un produit
  app.delete("/api/products/:id", async (req, res) => {
    try {
      const [product] = await db
        .select()
        .from(products)
        .where(eq(products.id, req.params.id));

      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }

      const productTripId = product.tripId;

      // Supprimer le produit (variants + images cascade automatiquement)
      await db.delete(products).where(eq(products.id, req.params.id));

      // ✅ Recalculer voyage si applicable
      if (productTripId) {
        await recalculateTripStockValue(productTripId);
        await recalculateAllTripProducts(productTripId);
      }

      res.status(204).send();
    } catch (err) {
      console.error("Failed to delete product:", err);
      res.status(500).json({ message: "Failed to delete product" });
    }
  });
}