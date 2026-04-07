import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, labelsTable, contactLabelsTable } from "@workspace/db";
import {
  CreateLabelBody,
  UpdateLabelBody,
  UpdateLabelParams,
  DeleteLabelParams,
  ListLabelsResponse,
  UpdateLabelResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/labels", async (_req, res): Promise<void> => {
  const labels = await db.select().from(labelsTable).orderBy(labelsTable.name);
  res.json(ListLabelsResponse.parse(labels));
});

router.post("/labels", async (req, res): Promise<void> => {
  const parsed = CreateLabelBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [label] = await db.insert(labelsTable).values(parsed.data).returning();
  res.status(201).json(label);
});

router.patch("/labels/:id", async (req, res): Promise<void> => {
  const params = UpdateLabelParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateLabelBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [updated] = await db.update(labelsTable).set(parsed.data).where(eq(labelsTable.id, params.data.id)).returning();
  if (!updated) {
    res.status(404).json({ error: "Label not found" });
    return;
  }

  res.json(UpdateLabelResponse.parse(updated));
});

router.delete("/labels/:id", async (req, res): Promise<void> => {
  const params = DeleteLabelParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(contactLabelsTable).where(eq(contactLabelsTable.labelId, params.data.id));
  const [deleted] = await db.delete(labelsTable).where(eq(labelsTable.id, params.data.id)).returning();
  if (!deleted) {
    res.status(404).json({ error: "Label not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
