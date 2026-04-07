import { Router, type IRouter } from "express";
import { eq, ilike, and, desc, inArray, sql } from "drizzle-orm";
import { db, contactsTable, labelsTable, contactLabelsTable, interactionsTable } from "@workspace/db";
import {
  CreateContactBody,
  UpdateContactBody,
  GetContactParams,
  UpdateContactParams,
  DeleteContactParams,
  ListContactsQueryParams,
  ListContactsResponse,
  GetContactResponse,
  UpdateContactResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function getContactWithLabels(id: number) {
  const contact = await db.select().from(contactsTable).where(eq(contactsTable.id, id)).limit(1);
  if (!contact[0]) return null;

  const labelRows = await db
    .select({ id: labelsTable.id, name: labelsTable.name, color: labelsTable.color, createdAt: labelsTable.createdAt })
    .from(labelsTable)
    .innerJoin(contactLabelsTable, eq(contactLabelsTable.labelId, labelsTable.id))
    .where(eq(contactLabelsTable.contactId, id));

  return { ...contact[0], labels: labelRows };
}

router.get("/contacts", async (req, res): Promise<void> => {
  const params = ListContactsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const { search, label, category } = params.data;

  let contactIds: number[] | null = null;
  if (label) {
    const matchingLabel = await db.select({ id: labelsTable.id }).from(labelsTable).where(ilike(labelsTable.name, label)).limit(1);
    if (matchingLabel[0]) {
      const rows = await db.select({ contactId: contactLabelsTable.contactId }).from(contactLabelsTable).where(eq(contactLabelsTable.labelId, matchingLabel[0].id));
      contactIds = rows.map(r => r.contactId);
    } else {
      contactIds = [];
    }
  }

  const conditions = [];
  if (search) conditions.push(ilike(contactsTable.name, `%${search}%`));
  if (category) conditions.push(eq(contactsTable.category, category));
  if (contactIds !== null) conditions.push(contactIds.length > 0 ? inArray(contactsTable.id, contactIds) : sql`false`);

  const contacts = await db
    .select()
    .from(contactsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(contactsTable.createdAt));

  const contactsWithLabels = await Promise.all(
    contacts.map(async (c) => {
      const labelRows = await db
        .select({ id: labelsTable.id, name: labelsTable.name, color: labelsTable.color, createdAt: labelsTable.createdAt })
        .from(labelsTable)
        .innerJoin(contactLabelsTable, eq(contactLabelsTable.labelId, labelsTable.id))
        .where(eq(contactLabelsTable.contactId, c.id));
      return { ...c, labels: labelRows };
    })
  );

  res.json(ListContactsResponse.parse(contactsWithLabels));
});

router.post("/contacts", async (req, res): Promise<void> => {
  const parsed = CreateContactBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { labelIds, ...contactData } = parsed.data;
  const [contact] = await db.insert(contactsTable).values(contactData).returning();

  if (labelIds && labelIds.length > 0) {
    await db.insert(contactLabelsTable).values(labelIds.map(lid => ({ contactId: contact.id, labelId: lid })));
  }

  const full = await getContactWithLabels(contact.id);
  res.status(201).json(GetContactResponse.parse(full));
});

router.get("/contacts/:id", async (req, res): Promise<void> => {
  const params = GetContactParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const contact = await getContactWithLabels(params.data.id);
  if (!contact) {
    res.status(404).json({ error: "Contact not found" });
    return;
  }

  res.json(GetContactResponse.parse(contact));
});

router.patch("/contacts/:id", async (req, res): Promise<void> => {
  const params = UpdateContactParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateContactBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { labelIds, ...contactData } = parsed.data;

  if (Object.keys(contactData).length > 0) {
    await db.update(contactsTable).set(contactData).where(eq(contactsTable.id, params.data.id));
  }

  if (labelIds !== undefined) {
    await db.delete(contactLabelsTable).where(eq(contactLabelsTable.contactId, params.data.id));
    if (labelIds.length > 0) {
      await db.insert(contactLabelsTable).values(labelIds.map(lid => ({ contactId: params.data.id, labelId: lid })));
    }
  }

  const full = await getContactWithLabels(params.data.id);
  if (!full) {
    res.status(404).json({ error: "Contact not found" });
    return;
  }

  res.json(UpdateContactResponse.parse(full));
});

router.post("/contacts/:id/linkedin-verify", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const { company, jobTitle, linkedinUrl, location } = req.body as {
    company?: string | null;
    jobTitle?: string | null;
    linkedinUrl?: string | null;
    location?: string | null;
  };

  const updateData: Record<string, unknown> = {
    linkedinVerifiedAt: new Date(),
  };
  if (company !== undefined) updateData.company = company;
  if (jobTitle !== undefined) updateData.jobTitle = jobTitle;
  if (linkedinUrl !== undefined) updateData.linkedinUrl = linkedinUrl;
  if (location !== undefined) updateData.location = location;

  const [updated] = await db.update(contactsTable).set(updateData).where(eq(contactsTable.id, id)).returning();
  if (!updated) {
    res.status(404).json({ error: "Contact not found" });
    return;
  }

  const full = await getContactWithLabels(id);
  res.json(full);
});

router.delete("/contacts/:id", async (req, res): Promise<void> => {
  const params = DeleteContactParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(contactLabelsTable).where(eq(contactLabelsTable.contactId, params.data.id));
  const [deleted] = await db.delete(contactsTable).where(eq(contactsTable.id, params.data.id)).returning();
  if (!deleted) {
    res.status(404).json({ error: "Contact not found" });
    return;
  }

  res.sendStatus(204);
});

router.get("/contacts/:id/interactions", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const contact = await db.select({ name: contactsTable.name }).from(contactsTable).where(eq(contactsTable.id, id)).limit(1);
  if (!contact[0]) {
    res.status(404).json({ error: "Contact not found" });
    return;
  }

  const interactions = await db
    .select()
    .from(interactionsTable)
    .where(eq(interactionsTable.contactId, id))
    .orderBy(desc(interactionsTable.occurredAt));

  res.json(interactions.map(i => ({ ...i, contactName: contact[0].name })));
});

export default router;
