import { Router, type IRouter } from "express";
import { eq, and, gte, lt } from "drizzle-orm";
import { db, remindersTable, contactsTable } from "@workspace/db";
import {
  CreateReminderBody,
  UpdateReminderBody,
  UpdateReminderParams,
  DeleteReminderParams,
  ListRemindersQueryParams,
  ListRemindersResponse,
  UpdateReminderResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/reminders", async (req, res): Promise<void> => {
  const params = ListRemindersQueryParams.safeParse(req.query);
  const upcoming = params.success ? params.data.upcoming : undefined;
  const contactId = params.success ? params.data.contactId : undefined;

  const conditions = [];
  if (upcoming === true) {
    conditions.push(gte(remindersTable.dueAt, new Date()));
    conditions.push(eq(remindersTable.isCompleted, false));
  }
  if (contactId) {
    conditions.push(eq(remindersTable.contactId, contactId));
  }

  const reminders = await db
    .select()
    .from(remindersTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(remindersTable.dueAt);

  const withNames = await Promise.all(
    reminders.map(async (r) => {
      const contact = await db.select({ name: contactsTable.name }).from(contactsTable).where(eq(contactsTable.id, r.contactId)).limit(1);
      return { ...r, contactName: contact[0]?.name ?? "Unknown" };
    })
  );

  res.json(ListRemindersResponse.parse(withNames));
});

router.post("/reminders", async (req, res): Promise<void> => {
  const parsed = CreateReminderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const contact = await db.select({ name: contactsTable.name }).from(contactsTable).where(eq(contactsTable.id, parsed.data.contactId)).limit(1);
  if (!contact[0]) {
    res.status(404).json({ error: "Contact not found" });
    return;
  }

  const [reminder] = await db.insert(remindersTable).values(parsed.data).returning();
  res.status(201).json({ ...reminder, contactName: contact[0].name });
});

router.patch("/reminders/:id", async (req, res): Promise<void> => {
  const params = UpdateReminderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateReminderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.isCompleted === true) {
    updateData.completedAt = new Date();
  } else if (parsed.data.isCompleted === false) {
    updateData.completedAt = null;
  }

  const [updated] = await db
    .update(remindersTable)
    .set(updateData)
    .where(eq(remindersTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Reminder not found" });
    return;
  }

  const contact = await db.select({ name: contactsTable.name }).from(contactsTable).where(eq(contactsTable.id, updated.contactId)).limit(1);
  res.json(UpdateReminderResponse.parse({ ...updated, contactName: contact[0]?.name ?? "Unknown" }));
});

router.delete("/reminders/:id", async (req, res): Promise<void> => {
  const params = DeleteReminderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db.delete(remindersTable).where(eq(remindersTable.id, params.data.id)).returning();
  if (!deleted) {
    res.status(404).json({ error: "Reminder not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
