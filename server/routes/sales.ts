import { Express } from "express";
import { randomUUID } from "crypto";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { sales, products, variants } from "@shared/schema";
import { recalculateTripStockValue, recalculateAllTripProducts } from "./products";

export function registerSalesRoutes(app: Express) {

  app.get("/api/sales", async (_req, res) => {
    try {
      const allSales = await db.query.sales.findMany({
        with: {
          product: {
            with: {
              variants: true,
            },
          },
          variant: true,
          channel: true,
          customer: true,
        },
        orderBy: (sales, { desc }) => [desc(sales.saleDate)],
      });

      res.json(allSales);
    } catch (err) {
      console.error("Failed to fetch sales:", err);
      res.status(500).json({ message: "Failed to fetch sales" });
    }
  });

  app.post("/api/sales", async (req, res) => {
    try {
      const {
        productId,
        variantId,
        channelId,
        customerId,
        quantity,
        unitPrice,
        saleDate,
        size,
      } = req.body;

      if (!productId || !variantId || !channelId || !quantity || !unitPrice || !saleDate || !size) {
        return res.status(400).json({ message: "Données manquantes" });
      }

      // Get variant and check stock
      const [variant] = await db
        .select()
        .from(variants)
        .where(eq(variants.id, variantId));

      if (!variant) {
        return res.status(404).json({ message: "Variante non trouvée" });
      }

      const sizes = JSON.parse(variant.sizes);
      const availableQty = sizes[size] || 0;

      if (quantity > availableQty) {
        return res.status(400).json({
          message: `Stock insuffisant (disponible: ${availableQty})`,
        });
      }

      // Get product
      const [product] = await db
        .select()
        .from(products)
        .where(eq(products.id, productId));

      if (!product) {
        return res.status(404).json({ message: "Produit non trouvé" });
      }

      // Update variant stock
      sizes[size] = availableQty - quantity;
      if (sizes[size] === 0) {
        delete sizes[size];
      }

      await db
        .update(variants)
        .set({ sizes: JSON.stringify(sizes) })
        .where(eq(variants.id, variantId));

      // Update product total quantity
      await db
        .update(products)
        .set({ totalQuantity: product.totalQuantity - quantity })
        .where(eq(products.id, productId));

      // ✅ CORRECTION: Recalculer voyage si le produit vient d'un voyage
      if (product.tripId) {
        await recalculateTripStockValue(product.tripId);
        await recalculateAllTripProducts(product.tripId);
      }

      // Create sale
      const saleId = randomUUID();
      const [sale] = await db
        .insert(sales)
        .values({
          id: saleId,
          productId,
          variantId,
          channelId,
          customerId: customerId || null,
          quantity: Number(quantity),
          unitPriceListed: product.sellingPrice,
          unitPriceSold: Number(unitPrice),
          discountAmount: Math.max(0, product.sellingPrice - Number(unitPrice)),
          discountReason: null,
          saleDate,
          isReturned: 0,
          returnedAt: null,
          returnReason: null,
          sizeLabel: size,
        })
        .returning();

      const completeSale = await db.query.sales.findFirst({
        where: eq(sales.id, saleId),
        with: {
          product: true,
          variant: true,
          channel: true,
          customer: true,
        },
      });

      res.status(201).json(completeSale);
    } catch (err) {
      console.error("Failed to create sale:", err);
      res.status(500).json({ message: "Failed to create sale" });
    }
  });

  // 🔁 Mettre à jour une vente (sans toucher au stock)
  app.patch("/api/sales/:id", async (req, res) => {
    try {
      const { unitPrice, discountReason, channelId, customerId, saleDate } = req.body;

      const [existingSale] = await db
        .select()
        .from(sales)
        .where(eq(sales.id, req.params.id));

      if (!existingSale) {
        return res.status(404).json({ message: "Vente non trouvée" });
      }

      const updates: Record<string, any> = {};

      if (unitPrice !== undefined) {
        const newUnitPrice = Number(unitPrice);
        updates.unitPriceSold = newUnitPrice;
        updates.discountAmount = Math.max(
          0,
          Number(existingSale.unitPriceListed) - newUnitPrice,
        );
      }

      if (discountReason !== undefined) {
        updates.discountReason = discountReason || null;
      }

      if (channelId !== undefined) {
        updates.channelId = channelId;
      }

      if (customerId !== undefined) {
        updates.customerId = customerId || null;
      }

      if (saleDate !== undefined) {
        updates.saleDate = saleDate;
      }

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ message: "Aucun champ à mettre à jour" });
      }

      await db.update(sales).set(updates).where(eq(sales.id, req.params.id));

      const updatedSale = await db.query.sales.findFirst({
        where: eq(sales.id, req.params.id),
        with: {
          product: {
            with: {
              variants: true,
            },
          },
          variant: true,
          channel: true,
          customer: true,
        },
      });

      res.json(updatedSale);
    } catch (err) {
      console.error("Failed to update sale:", err);
      res.status(500).json({ message: "Failed to update sale" });
    }
  });

  app.delete("/api/sales/:id", async (req, res) => {
    try {
      // Get sale before deleting to restore stock
      const [sale] = await db
        .select()
        .from(sales)
        .where(eq(sales.id, req.params.id));

      if (!sale) {
        return res.status(404).json({ message: "Vente non trouvée" });
      }

      // Get product
      const [product] = await db
        .select()
        .from(products)
        .where(eq(products.id, sale.productId!));

      // Restore variant stock
      if (sale.variantId && sale.sizeLabel) {
        const [variant] = await db
          .select()
          .from(variants)
          .where(eq(variants.id, sale.variantId));

        if (variant) {
          const sizes = JSON.parse(variant.sizes);
          sizes[sale.sizeLabel] = (sizes[sale.sizeLabel] || 0) + sale.quantity;
          await db
            .update(variants)
            .set({ sizes: JSON.stringify(sizes) })
            .where(eq(variants.id, sale.variantId));
        }
      }

      // Restore product stock
      if (product) {
        await db
          .update(products)
          .set({ totalQuantity: product.totalQuantity + sale.quantity })
          .where(eq(products.id, sale.productId!));

        // ✅ CORRECTION: Recalculer voyage
        if (product.tripId) {
          await recalculateTripStockValue(product.tripId);
          await recalculateAllTripProducts(product.tripId);
        }
      }

      // Delete the sale
      await db.delete(sales).where(eq(sales.id, req.params.id));

      res.status(204).send();
    } catch (err) {
      console.error("Failed to delete sale:", err);
      res.status(500).json({ message: "Failed to delete sale" });
    }
  });
}