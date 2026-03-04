import { Express } from "express";
import { randomUUID } from "crypto";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { channels } from "@shared/schema";

export function registerChannelsRoutes(app: Express) {
    app.get("/api/channels", async (_req, res) => {
  try {
    const rows = await db.select().from(channels);
    res.json(rows);
  } catch (err) {
    console.error("Failed to fetch channels:", err);
    res.status(500).json({ message: "Failed to fetch channels" });
  }
});

app.post("/api/channels", async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) {
      return res.status(400).json({ message: "Name required" });
    }

    const id = randomUUID();
    const [row] = await db
      .insert(channels)
      .values({ id, name })
      .returning();

    res.status(201).json(row);
  } catch (err) {
    console.error("Failed to create channel:", err);
    res.status(500).json({ message: "Failed to create channel" });
  }
});

}