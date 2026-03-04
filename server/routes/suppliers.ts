import { Express } from "express";
import { randomUUID } from "crypto";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { suppliers } from "@shared/schema";

export function registerSuppliersRoutes(app: Express) {

  // GET
  app.get("/api/suppliers", async (_req, res) => {
    try {
      const rows = await db.select().from(suppliers);
      res.json(rows);
    } catch (err) {
      console.error("Failed to fetch suppliers:", err);
      res.status(500).json({ message: "Failed to fetch suppliers" });
    }
  });

  // POST
  app.post("/api/suppliers", async (req, res) => {
    try {
      const id = randomUUID();

      const body = req.body as {
        name: string;
        location?: string | null;
        contact?: string | null;
        qualityRating?: number | null;
        notes?: string | null;
      };

      const [row] = await db.insert(suppliers).values({
        id,
        name: body.name,
        location: body.location ?? null,
        contact: body.contact ?? null,
        qualityRating: body.qualityRating ?? null,
        notes: body.notes ?? null,
      }).returning();

      res.status(201).json(row);
    } catch (err) {
      console.error("Failed to create supplier:", err);
      res.status(500).json({ message: "Failed to create supplier" });
    }
  });

  // PUT
  app.put("/api/suppliers/:id", async (req, res) => {
    try {
      const { id } = req.params;

      const body = req.body as {
        name?: string;
        location?: string | null;
        contact?: string | null;
        qualityRating?: number | null;
        notes?: string | null;
      };

      const [existing] = await db
        .select()
        .from(suppliers)
        .where(eq(suppliers.id, id));

      if (!existing) {
        return res.status(404).json({ message: "Supplier not found" });
      }

      const updates: any = {};

      if (body.name !== undefined) updates.name = body.name;
      if (body.location !== undefined) updates.location = body.location;
      if (body.contact !== undefined) updates.contact = body.contact;
      if (body.qualityRating !== undefined) updates.qualityRating = body.qualityRating;
      if (body.notes !== undefined) updates.notes = body.notes;

      const [updated] = await db
        .update(suppliers)
        .set(updates)
        .where(eq(suppliers.id, id))
        .returning();

      res.json(updated);
    } catch (err) {
      console.error("Failed to update supplier:", err);
      res.status(500).json({ message: "Failed to update supplier" });
    }
  });

  // DELETE
  app.delete("/api/suppliers/:id", async (req, res) => {
    try {
      await db.delete(suppliers).where(eq(suppliers.id, req.params.id));
      res.status(204).send();
    } catch (err) {
      console.error("Failed to delete supplier:", err);
      res.status(500).json({ message: "Failed to delete supplier" });
    }
  });
}
