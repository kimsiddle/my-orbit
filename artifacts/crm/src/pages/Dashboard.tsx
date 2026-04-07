import { useState } from "react";
import { Link } from "wouter";
import { Users, MessageSquare, Bell, UserPlus, TrendingUp, AlertCircle } from "lucide-react";
import { useGetDashboardSummary, useGetRecentActivity, useGetContactsByCategory } from "@workspace/api-client-react";
import { cn, formatRelativeTime, getCategoryColor } from "@/lib/utils";

function StatCard({ label, value, icon: Icon, sub, href, color }: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  sub?: string;
  href?: string;
  color?: string;
}) {
  const card = (
    <div
      className={cn(
        "bg-card border border-card-border rounded-xl p-5 flex flex-col gap-2 transition-shadow duration-200 hover:shadow-md",
        href && "cursor-pointer"
      )}
      data-testid={`stat-card-${label.toLowerCase().replace(/\s/g, "-")}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", color || "bg-primary/10")}>
          <Icon className={cn("h-4 w-4", color ? "text-white" : "text-primary")} />
        </div>
      </div>
      <p className="text-3xl font-semibold text-foreground">{value}</p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  );

  if (href) return <Link href={href}>{card}</Link>;
  return card;
}

export default function Dashboard() {
  const { data: summary, isLoading: summaryLoading } = useGetDashboardSummary();
  const { data: activity, isLoading: activityLoading } = useGetRecentActivity({ limit: 10 });
  const { data: byCategory } = useGetContactsByCategory();

  const totalForChart = byCategory?.reduce((sum, c) => sum + c.count, 0) || 0;

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-serif font-semibold text-foreground">Overview</h1>
        <p className="text-sm text-muted-foreground mt-1">Your network at a glance</p>
      </div>

      {/* Stats grid */}
      {summaryLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-card border border-card-border rounded-xl p-5 h-28 animate-pulse" />
          ))}
        </div>
      ) : summary ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <StatCard label="People" value={summary.totalContacts} icon={Users} sub="in your network" href="/contacts" />
          <StatCard label="Notes" value={summary.totalInteractions} icon={MessageSquare} sub="total interactions" href="/interactions" />
          <StatCard label="Upcoming" value={summary.upcomingReminders} icon={Bell} sub="follow-ups due" href="/reminders" />
          <StatCard label="New this month" value={summary.contactsAddedThisMonth} icon={UserPlus} sub="people added" />
          <StatCard label="Interactions" value={summary.interactionsThisMonth} icon={TrendingUp} sub="logged this month" />
          {summary.overdueReminders > 0 && (
            <StatCard
              label="Overdue"
              value={summary.overdueReminders}
              icon={AlertCircle}
              sub="reminders past due"
              href="/reminders"
              color="bg-destructive"
            />
          )}
        </div>
      ) : null}

      <div className="grid md:grid-cols-5 gap-6">
        {/* Recent activity */}
        <div className="md:col-span-3 space-y-3">
          <h2 className="text-base font-semibold text-foreground">Recent notes</h2>
          {activityLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="bg-card border border-card-border rounded-lg p-4 h-16 animate-pulse" />
              ))}
            </div>
          ) : !activity?.length ? (
            <div className="bg-card border border-card-border rounded-xl p-8 text-center">
              <MessageSquare className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No interactions yet.</p>
              <Link href="/interactions" className="text-sm text-primary hover:underline mt-1 inline-block">Log your first note</Link>
            </div>
          ) : (
            <div className="space-y-2">
              {activity.map((item) => (
                <Link
                  key={item.id}
                  href={`/contacts/${item.contactId}`}
                  data-testid={`activity-item-${item.id}`}
                  className="block bg-card border border-card-border rounded-lg p-4 hover:shadow-sm transition-shadow duration-150"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{item.title}</p>
                      {item.subtitle && (
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{item.subtitle}</p>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground whitespace-nowrap flex-shrink-0">
                      {formatRelativeTime(item.occurredAt)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Category breakdown */}
        <div className="md:col-span-2 space-y-3">
          <h2 className="text-base font-semibold text-foreground">By category</h2>
          {!byCategory?.length ? (
            <div className="bg-card border border-card-border rounded-xl p-6 text-center">
              <p className="text-sm text-muted-foreground">No data yet</p>
            </div>
          ) : (
            <div className="bg-card border border-card-border rounded-xl p-4 space-y-3">
              {byCategory.map((row) => (
                <div key={row.category} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className={cn("px-2 py-0.5 rounded text-xs font-medium capitalize", getCategoryColor(row.category))}>
                        {row.category}
                      </span>
                    </div>
                    <span className="text-muted-foreground font-medium">{row.count}</span>
                  </div>
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all duration-500"
                      style={{ width: `${totalForChart > 0 ? (row.count / totalForChart) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
