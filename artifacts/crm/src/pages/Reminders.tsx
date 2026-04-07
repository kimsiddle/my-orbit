import { Bell, Plus, Check } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "wouter";
import {
  useListReminders,
  useUpdateReminder,
  useDeleteReminder,
  useListContacts,
  useCreateReminder,
  getListRemindersQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ReminderForm from "@/components/ReminderForm";
import { cn, formatDate } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export default function Reminders() {
  const [open, setOpen] = useState(false);
  const [selectedContactId, setSelectedContactId] = useState<string>("");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: allReminders, isLoading } = useListReminders();
  const { data: contacts } = useListContacts();
  const createReminder = useCreateReminder();
  const updateReminder = useUpdateReminder();
  const deleteReminder = useDeleteReminder();

  const now = new Date();
  const upcoming = allReminders?.filter(r => !r.isCompleted && new Date(r.dueAt) >= now) ?? [];
  const overdue = allReminders?.filter(r => !r.isCompleted && new Date(r.dueAt) < now) ?? [];
  const completed = allReminders?.filter(r => r.isCompleted) ?? [];

  const handleCreate = (data: Parameters<typeof createReminder.mutate>[0]["data"]) => {
    if (!selectedContactId) {
      toast({ title: "Select a person first", variant: "destructive" });
      return;
    }
    createReminder.mutate(
      { data: { ...data, contactId: parseInt(selectedContactId) } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListRemindersQueryKey() });
          setOpen(false);
          setSelectedContactId("");
          toast({ title: "Reminder set" });
        },
      }
    );
  };

  const handleToggle = (id: number, current: boolean) => {
    updateReminder.mutate(
      { id, data: { isCompleted: !current } },
      { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListRemindersQueryKey() }) }
    );
  };

  const handleDelete = (id: number) => {
    deleteReminder.mutate(
      { id },
      { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListRemindersQueryKey() }) }
    );
  };

  const ReminderItem = ({ reminder }: { reminder: NonNullable<typeof allReminders>[0] }) => {
    const isOverdue = !reminder.isCompleted && new Date(reminder.dueAt) < now;
    return (
      <div
        data-testid={`reminder-item-${reminder.id}`}
        className={cn("bg-card border border-card-border rounded-xl p-4 flex items-start gap-3 group", reminder.isCompleted && "opacity-60")}
      >
        <button
          onClick={() => handleToggle(reminder.id, reminder.isCompleted)}
          data-testid={`button-complete-reminder-${reminder.id}`}
          className={cn(
            "w-5 h-5 rounded-full border-2 flex-shrink-0 mt-0.5 flex items-center justify-center transition-all",
            reminder.isCompleted
              ? "bg-primary border-primary"
              : isOverdue
                ? "border-destructive hover:bg-destructive/10"
                : "border-muted-foreground hover:border-primary hover:bg-primary/5"
          )}
        >
          {reminder.isCompleted && <Check className="h-3 w-3 text-white" />}
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className={cn("text-sm font-medium", reminder.isCompleted && "line-through text-muted-foreground")}>
                {reminder.title}
              </p>
              <Link href={`/contacts/${reminder.contactId}`} className="text-xs text-primary hover:underline">
                {reminder.contactName}
              </Link>
            </div>
            <div className="text-right flex-shrink-0">
              <p className={cn("text-xs", isOverdue ? "text-destructive font-medium" : "text-muted-foreground")}>
                {isOverdue ? "Overdue - " : ""}{formatDate(reminder.dueAt)}
              </p>
            </div>
          </div>
          {reminder.notes && (
            <p className="text-xs text-muted-foreground mt-1">{reminder.notes}</p>
          )}
        </div>
        <button
          onClick={() => handleDelete(reminder.id)}
          className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive text-xs"
          data-testid={`button-delete-reminder-${reminder.id}`}
        >
          ×
        </button>
      </div>
    );
  };

  return (
    <div className="p-6 md:p-8 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-serif font-semibold text-foreground">Reminders</h1>
          <p className="text-sm text-muted-foreground mt-1">Stay on top of follow-ups</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2" data-testid="button-add-reminder">
              <Plus className="h-4 w-4" />
              Set reminder
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="font-serif">Set a reminder</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Person</label>
                <Select value={selectedContactId} onValueChange={setSelectedContactId}>
                  <SelectTrigger className="mt-1.5" data-testid="select-contact-for-reminder">
                    <SelectValue placeholder="Who is this reminder for?" />
                  </SelectTrigger>
                  <SelectContent>
                    {contacts?.map(c => (
                      <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <ReminderForm
                onSubmit={handleCreate}
                isPending={createReminder.isPending}
                onCancel={() => setOpen(false)}
              />
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="bg-card border border-card-border rounded-xl h-16 animate-pulse" />
          ))}
        </div>
      ) : !allReminders?.length ? (
        <div className="bg-card border border-card-border rounded-xl p-12 text-center">
          <Bell className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-base font-medium text-foreground mb-1">No reminders yet</p>
          <p className="text-sm text-muted-foreground">Set reminders to follow up with people at the right time.</p>
        </div>
      ) : (
        <Tabs defaultValue="upcoming">
          <TabsList data-testid="tabs-reminders">
            <TabsTrigger value="upcoming" data-testid="tab-upcoming">
              Upcoming {upcoming.length > 0 && `(${upcoming.length})`}
            </TabsTrigger>
            <TabsTrigger value="overdue" data-testid="tab-overdue">
              Overdue {overdue.length > 0 && `(${overdue.length})`}
            </TabsTrigger>
            <TabsTrigger value="completed" data-testid="tab-completed">
              Done {completed.length > 0 && `(${completed.length})`}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming" className="mt-4 space-y-2">
            {!upcoming.length ? (
              <p className="text-sm text-muted-foreground text-center py-8">No upcoming reminders. You're all caught up!</p>
            ) : (
              upcoming.map(r => <ReminderItem key={r.id} reminder={r} />)
            )}
          </TabsContent>

          <TabsContent value="overdue" className="mt-4 space-y-2">
            {!overdue.length ? (
              <p className="text-sm text-muted-foreground text-center py-8">No overdue reminders.</p>
            ) : (
              overdue.map(r => <ReminderItem key={r.id} reminder={r} />)
            )}
          </TabsContent>

          <TabsContent value="completed" className="mt-4 space-y-2">
            {!completed.length ? (
              <p className="text-sm text-muted-foreground text-center py-8">Nothing marked done yet.</p>
            ) : (
              completed.map(r => <ReminderItem key={r.id} reminder={r} />)
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
