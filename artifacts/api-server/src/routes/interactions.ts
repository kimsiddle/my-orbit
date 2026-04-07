import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, interactionsTable, contactsTable } from "@workspace/db";
import {
  CreateInteractionBody,
  UpdateInteractionBody,
  GetInteractionParams,
  UpdateInteractionParams,
  DeleteInteractionParams,
  ListInteractionsQueryParams,
  ListInteractionsResponse,
  GetInteractionResponse,
  UpdateInteractionResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function getInteractionWithContactName(id: number) {
  const interaction = await db.select().from(interactionsTable).where(eq(interactionsTable.id, id)).limit(1);
  if (!interaction[0]) return null;
  const contact = await db.select({ name: contactsTable.name }).from(contactsTable).where(eq(contactsTable.id, interaction[0].contactId)).limit(1);
  return { ...interaction[0], contactName: contact[0]?.name ?? "Unknown" };
}

router.get("/interactions", async (req, res): Promise<void> => {
  const params = ListInteractionsQueryParams.safeParse(req.query);
  const limit = params.success && params.data.limit ? params.data.limit : 50;

  const interactions = await db
    .select()
    .from(interactionsTable)
    .orderBy(desc(interactionsTable.occurredAt))
    .limit(limit);

  const withNames = await Promise.all(
    interactions.map(async (i) => {
      const contact = await db.select({ name: contactsTable.name }).from(contactsTable).where(eq(contactsTable.id, i.contactId)).limit(1);
      return { ...i, contactName: contact[0]?.name ?? "Unknown" };
    })
  );

  res.json(ListInteractionsResponse.parse(withNames));
});

router.post("/interactions", async (req, res): Promise<void> => {
  const parsed = CreateInteractionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const contact = await db.select({ name: contactsTable.name }).from(contactsTable).where(eq(contactsTable.id, parsed.data.contactId)).limit(1);
  if (!contact[0]) {
    res.status(404).json({ error: "Contact not found" });
    return;
  }

  const [interaction] = await db.insert(interactionsTable).values(parsed.data).returning();

  await db.update(contactsTable)
    .set({ lastInteractionAt: parsed.data.occurredAt })
    .where(eq(contactsTable.id, parsed.data.contactId));

  res.status(201).json(GetInteractionResponse.parse({ ...interaction, contactName: contact[0].name }));
});

router.get("/interactions/:id", async (req, res): Promise<void> => {
  const params = GetInteractionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const interaction = await getInteractionWithContactName(params.data.id);
  if (!interaction) {
    res.status(404).json({ error: "Interaction not found" });
    return;
  }

  res.json(GetInteractionResponse.parse(interaction));
});

router.patch("/interactions/:id", async (req, res): Promise<void> => {
  const params = UpdateInteractionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateInteractionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [updated] = await db
    .update(interactionsTable)
    .set(parsed.data)
    .where(eq(interactionsTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Interaction not found" });
    return;
  }

  const contact = await db.select({ name: contactsTable.name }).from(contactsTable).where(eq(contactsTable.id, updated.contactId)).limit(1);
  res.json(UpdateInteractionResponse.parse({ ...updated, contactName: contact[0]?.name ?? "Unknown" }));
});

router.delete("/interactions/:id", async (req, res): Promise<void> => {
  const params = DeleteInteractionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db.delete(interactionsTable).where(eq(interactionsTable.id, params.data.id)).returning();
  if (!deleted) {
    res.status(404).json({ error: "Interaction not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
