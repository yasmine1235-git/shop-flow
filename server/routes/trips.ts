import { Express } from "express";
import { randomUUID } from "crypto";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { trips, suppliers } from "@shared/schema";
import { recalculateTripStockValue, recalculateAllTripProducts } from "./products";

export function registerTripsRoutes(app: Express) {
  
  app.get("/api/trips", async (_req, res) => {
    try {
      const rows = await db.query.trips.findMany({
        with: { supplier: true },
        orderBy: (t, { desc }) => [desc(t.createdAt)],
      });
      res.json(rows);
    } catch (err) {
      console.error("Failed to fetch trips:", err);
      res.status(500).json({ message: "Failed to fetch trips" });
    }
  });

  app.get("/api/trips/:id", async (req, res) => {
    try {
      const trip = await db.query.trips.findFirst({
        where: eq(trips.id, req.params.id),
        with: { supplier: true },
      });
      if (!trip) return res.status(404).json({ message: "Trip not found" });
      res.json(trip);
    } catch (err) {
      console.error("Failed to fetch trip:", err);
      res.status(500).json({ message: "Failed to fetch trip" });
    }
  });

  app.post("/api/trips", async (req, res) => {
    try {
      const {
        name,
        supplierId,
        hotelCost = 0,
        flightCost = 0,
        transportCost = 0,
        customsCost = 0,
        otherCost = 0,
        tripDate,
      } = req.body;

      const totalTripCost =
        Number(hotelCost) +
        Number(flightCost) +
        Number(transportCost) +
        Number(customsCost) +
        Number(otherCost);

      const id = randomUUID();
      const [row] = await db
        .insert(trips)
        .values({
          id,
          name,
          supplierId: supplierId || null,
          hotelCost: Number(hotelCost),
          flightCost: Number(flightCost),
          transportCost: Number(transportCost),
          customsCost: Number(customsCost),
          otherCost: Number(otherCost),
          totalTripCost,
          totalStockPurchased: 0,
          tripDate: tripDate || null,
        })
        .returning();

      res.status(201).json(row);
    } catch (err) {
      console.error("Failed to create trip:", err);
      res.status(500).json({ message: "Failed to create trip" });
    }
  });

  app.put("/api/trips/:id", async (req, res) => {
    try {
      const [current] = await db
        .select()
        .from(trips)
        .where(eq(trips.id, req.params.id));

      if (!current) return res.status(404).json({ message: "Trip not found" });

      const h = req.body.hotelCost !== undefined ? Number(req.body.hotelCost) : Number(current.hotelCost ?? 0);
      const f = req.body.flightCost !== undefined ? Number(req.body.flightCost) : Number(current.flightCost ?? 0);
      const t = req.body.transportCost !== undefined ? Number(req.body.transportCost) : Number(current.transportCost ?? 0);
      const c = req.body.customsCost !== undefined ? Number(req.body.customsCost) : Number(current.customsCost ?? 0);
      const o = req.body.otherCost !== undefined ? Number(req.body.otherCost) : Number(current.otherCost ?? 0);
      const totalTripCost = h + f + t + c + o;

      const [row] = await db
        .update(trips)
        .set({
          name: req.body.name ?? current.name,
          supplierId: req.body.supplierId ?? current.supplierId,
          hotelCost: h,
          flightCost: f,
          transportCost: t,
          customsCost: c,
          otherCost: o,
          totalTripCost,
          tripDate: req.body.tripDate ?? current.tripDate,
        })
        .where(eq(trips.id, req.params.id))
        .returning();

      // Trip cost changed → recalculate all product costs
      await recalculateAllTripProducts(req.params.id);

      res.json(row);
    } catch (err) {
      console.error("Failed to update trip:", err);
      res.status(500).json({ message: "Failed to update trip" });
    }
  });

  app.delete("/api/trips/:id", async (req, res) => {
    try {
      await db.delete(trips).where(eq(trips.id, req.params.id));
      res.status(204).send();
    } catch (err) {
      console.error("Failed to delete trip:", err);
      res.status(500).json({ message: "Failed to delete trip" });
    }
  });
}