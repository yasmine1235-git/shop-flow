
import { Express } from "express";
import { randomUUID } from "crypto";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { customers, expenses } from "@shared/schema";

export function registerCustomersRoutes(app: Express) {

  app.get("/api/customers", async (_req, res) => {
    try {
      const rows = await db.select().from(customers);
      res.json(rows);
    } catch (err) {
      console.error("Failed to fetch customers:", err);
      res.status(500).json({ message: "Failed to fetch customers" });
    }
  });

  app.post("/api/customers", async (req, res) => {
    try {
      const id = randomUUID();
      const body = req.body as { 
        name: string; 
        phone?: string | null;
        email: string; 
        notes?: string | null 
      };


      
      
      const [row] = await db.insert(customers).values({
        id,
        name: body.name,
        phone: body.phone ?? null,
        email: body.email,
        notes: body.notes ?? null,
      }).returning();
      
      res.status(201).json(row);
    } catch (err) {
      console.error("Failed to create customer:", err);
      res.status(500).json({ message: "Failed to create customer" });
    }
app.put("/api/customers/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const body = req.body as {
      name?: string;
      phone?: string | null;
      email?: string;
      notes?: string | null;
    };

    const [existing] = await db
      .select()
      .from(customers)
      .where(eq(customers.id, id));

    if (!existing) {
      return res.status(404).json({ message: "Customer not found" });
    }

    const updates: any = {};

    if (body.name !== undefined) updates.name = body.name;
    if (body.phone !== undefined) updates.phone = body.phone;
    if (body.email !== undefined) updates.email = body.email;
    if (body.notes !== undefined) updates.notes = body.notes;

    const [updated] = await db
      .update(customers)
      .set(updates)
      .where(eq(customers.id, id))
      .returning();

    res.json(updated);
  } catch (err) {
    console.error("Failed to update customer:", err);
    res.status(500).json({ message: "Failed to update customer" });
  }
});

  app.delete("/api/customers/:id", async (req, res) => {
    try {
      const result = await db.delete(customers).where(eq(customers.id, req.params.id));
      res.status(204).send();
    } catch (err) {
      console.error("Failed to delete customer:", err);
      res.status(500).json({ message: "Failed to delete customer" });
    }
  });
});

}