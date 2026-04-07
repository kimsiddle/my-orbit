import { Router, type IRouter } from "express";
import { eq, and, gte, lt, count, desc } from "drizzle-orm";
import { db, contactsTable, interactionsTable, remindersTable } from "@workspace/db";
import {
  GetDashboardSummaryResponse,
  GetRecentActivityQueryParams,
  GetRecentActivityResponse,
  GetContactsByCategoryResponse,
} from "@workspace/api-zod";
import { sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [totalContacts] = await db.select({ count: count() }).from(contactsTable);
  const [totalInteractions] = await db.select({ count: count() }).from(interactionsTable);

  const [upcomingReminders] = await db
    .select({ count: count() })
    .from(remindersTable)
    .where(and(gte(remindersTable.dueAt, now), eq(remindersTable.isCompleted, false)));

  const [overdueReminders] = await db
    .select({ count: count() })
    .from(remindersTable)
    .where(and(lt(remindersTable.dueAt, now), eq(remindersTable.isCompleted, false)));

  const [contactsThisMonth] = await db
    .select({ count: count() })
    .from(contactsTable)
    .where(gte(contactsTable.createdAt, startOfMonth));

  const [interactionsThisMonth] = await db
    .select({ count: count() })
    .from(interactionsTable)
    .where(gte(interactionsTable.occurredAt, startOfMonth));

  res.json(GetDashboardSummaryResponse.parse({
    totalContacts: totalContacts.count,
    totalInteractions: totalInteractions.count,
    upcomingReminders: upcomingReminders.count,
    contactsAddedThisMonth: contactsThisMonth.count,
    interactionsThisMonth: interactionsThisMonth.count,
    overdueReminders: overdueReminders.count,
  }));
});

router.get("/dashboard/recent-activity", async (req, res): Promise<void> => {
  const params = GetRecentActivityQueryParams.safeParse(req.query);
  const limit = params.success && params.data.limit ? params.data.limit : 20;

  const interactions = await db
    .select()
    .from(interactionsTable)
    .orderBy(desc(interactionsTable.occurredAt))
    .limit(limit);

  const items = await Promise.all(
    interactions.map(async (i) => {
      const contact = await db.select({ name: contactsTable.name }).from(contactsTable).where(eq(contactsTable.id, i.contactId)).limit(1);
      return {
        id: i.id,
        type: "interaction" as const,
        title: `${i.type.charAt(0).toUpperCase() + i.type.slice(1)} with ${contact[0]?.name ?? "Unknown"}`,
        subtitle: i.notes.length > 80 ? i.notes.substring(0, 80) + "..." : i.notes,
        contactId: i.contactId,
        contactName: contact[0]?.name ?? "Unknown",
        occurredAt: i.occurredAt.toISOString(),
      };
    })
  );

  res.json(GetRecentActivityResponse.parse(items));
});

router.get("/dashboard/contacts-by-category", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      category: sql<string>`coalesce(${contactsTable.category}, 'uncategorized')`,
      count: count(),
    })
    .from(contactsTable)
    .groupBy(contactsTable.category);

  res.json(GetContactsByCategoryResponse.parse(rows));
});

export default router;
