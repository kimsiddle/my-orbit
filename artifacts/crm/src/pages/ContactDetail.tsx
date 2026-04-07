import { useState } from "react";
import { useLocation } from "wouter";
import { ArrowLeft, Star, Edit2, Trash2, Plus, MapPin, Briefcase, Mail, Phone, Link as LinkIcon, Bell, MessageSquare, Linkedin, CheckCircle2, ExternalLink, Clock } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetContact,
  useUpdateContact,
  useDeleteContact,
  useListContactInteractions,
  useCreateInteraction,
  useDeleteInteraction,
  useCreateReminder,
  useListReminders,
  useUpdateReminder,
  useListLabels,
  getGetContactQueryKey,
  getListContactInteractionsQueryKey,
  getListContactsQueryKey,
  getListRemindersQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import ContactForm from "@/components/ContactForm";
import InteractionForm from "@/components/InteractionForm";
import ReminderForm from "@/components/ReminderForm";
import { cn, formatDate, formatRelativeTime, getCategoryColor, getInitials } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import type { Contact as ContactType } from "@workspace/api-client-react";

interface Props {
  id: number;
}

function InfoRow({ icon: Icon, label: rowLabel, value, href }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string; href?: string }) {
  return (
    <div className="flex items-start gap-3 py-2">
      <Icon className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{rowLabel}</p>
        {href ? (
          <a href={href} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline truncate block">
            {value}
          </a>
        ) : (
          <p className="text-sm text-foreground">{value}</p>
        )}
      </div>
    </div>
  );
}

export default function ContactDetail({ id }: Props) {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [editOpen, setEditOpen] = useState(false);
  const [interactionOpen, setInteractionOpen] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [linkedinOpen, setLinkedinOpen] = useState(false);
  const [linkedinDraft, setLinkedinDraft] = useState({ company: "", jobTitle: "", linkedinUrl: "", location: "" });
  const [linkedinPending, setLinkedinPending] = useState(false);

  const { data: contact, isLoading } = useGetContact(id, { query: { enabled: !!id, queryKey: getGetContactQueryKey(id) } });
  const { data: interactions } = useListContactInteractions(id, { query: { enabled: !!id, queryKey: getListContactInteractionsQueryKey(id) } });
  const { data: reminders } = useListReminders({ contactId: id }, { query: { enabled: !!id, queryKey: getListRemindersQueryKey({ contactId: id }) } });
  const { data: labels } = useListLabels();
  const updateContact = useUpdateContact();
  const deleteContact = useDeleteContact();
  const createInteraction = useCreateInteraction();
  const deleteInteraction = useDeleteInteraction();
  const createReminder = useCreateReminder();
  const updateReminder = useUpdateReminder();

  const invalidateContact = () => {
    queryClient.invalidateQueries({ queryKey: getGetContactQueryKey(id) });
    queryClient.invalidateQueries({ queryKey: getListContactsQueryKey() });
  };

  const handleToggleFavorite = () => {
    if (!contact) return;
    updateContact.mutate(
      { id, data: { isFavorite: !contact.isFavorite } },
      { onSuccess: invalidateContact }
    );
  };

  const handleUpdate = (data: Parameters<typeof updateContact.mutate>[0]["data"]) => {
    updateContact.mutate(
      { id, data },
      {
        onSuccess: () => {
          invalidateContact();
          setEditOpen(false);
          toast({ title: "Saved" });
        },
      }
    );
  };

  const handleDelete = () => {
    deleteContact.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListContactsQueryKey() });
          setLocation("/contacts");
          toast({ title: "Person removed" });
        },
      }
    );
  };

  const handleCreateInteraction = (data: Parameters<typeof createInteraction.mutate>[0]["data"]) => {
    createInteraction.mutate(
      { data: { ...data, contactId: id } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListContactInteractionsQueryKey(id) });
          invalidateContact();
          setInteractionOpen(false);
          toast({ title: "Note logged" });
        },
      }
    );
  };

  const handleDeleteInteraction = (interactionId: number) => {
    deleteInteraction.mutate(
      { id: interactionId },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListContactInteractionsQueryKey(id) });
        },
      }
    );
  };

  const handleCreateReminder = (data: Parameters<typeof createReminder.mutate>[0]["data"]) => {
    createReminder.mutate(
      { data: { ...data, contactId: id } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListRemindersQueryKey({ contactId: id }) });
          setReminderOpen(false);
          toast({ title: "Reminder set" });
        },
      }
    );
  };

  const handleCompleteReminder = (reminderId: number, current: boolean) => {
    updateReminder.mutate(
      { id: reminderId, data: { isCompleted: !current } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListRemindersQueryKey({ contactId: id }) });
        },
      }
    );
  };

  const openLinkedInVerify = (c: NonNullable<typeof contact>) => {
    setLinkedinDraft({
      company: c.company ?? "",
      jobTitle: c.jobTitle ?? "",
      linkedinUrl: c.linkedinUrl ?? "",
      location: c.location ?? "",
    });
    setLinkedinOpen(true);
  };

  const handleLinkedInVerify = async () => {
    setLinkedinPending(true);
    try {
      await fetch(`/api/contacts/${id}/linkedin-verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company: linkedinDraft.company || null,
          jobTitle: linkedinDraft.jobTitle || null,
          linkedinUrl: linkedinDraft.linkedinUrl || null,
          location: linkedinDraft.location || null,
        }),
      });
      invalidateContact();
      setLinkedinOpen(false);
      toast({ title: "LinkedIn info verified", description: "Professional details updated and marked as verified." });
    } catch {
      toast({ title: "Error", description: "Could not save LinkedIn details.", variant: "destructive" });
    } finally {
      setLinkedinPending(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 md:p-8 max-w-4xl mx-auto space-y-4">
        <div className="h-8 w-40 bg-muted animate-pulse rounded" />
        <div className="bg-card border border-card-border rounded-xl h-48 animate-pulse" />
      </div>
    );
  }

  if (!contact) {
    return (
      <div className="p-8 text-center">
        <p className="text-muted-foreground">Person not found.</p>
        <Button variant="link" onClick={() => setLocation("/contacts")}>Back to people</Button>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto space-y-6">
      {/* Back */}
      <button
        onClick={() => setLocation("/contacts")}
        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors duration-150"
        data-testid="button-back"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to people
      </button>

      {/* Profile header */}
      <div className="bg-card border border-card-border rounded-xl p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-full bg-primary/15 flex items-center justify-center text-primary font-semibold text-lg flex-shrink-0">
              {getInitials(contact.name)}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-serif font-semibold text-foreground">{contact.name}</h1>
                <button
                  onClick={handleToggleFavorite}
                  data-testid="button-favorite"
                  className="text-muted-foreground hover:text-amber-500 transition-colors"
                >
                  <Star className={cn("h-4 w-4", contact.isFavorite && "fill-amber-500 text-amber-500")} />
                </button>
              </div>
              {(contact.jobTitle || contact.company) && (
                <p className="text-sm text-muted-foreground mt-0.5">
                  {[contact.jobTitle, contact.company].filter(Boolean).join(" at ")}
                </p>
              )}
              <div className="flex flex-wrap gap-2 mt-2">
                {contact.category && (
                  <span className={cn("px-2 py-0.5 rounded text-xs font-medium capitalize", getCategoryColor(contact.category))}>
                    {contact.category}
                  </span>
                )}
                {contact.labels?.map(l => (
                  <span
                    key={l.id}
                    className="px-2 py-0.5 rounded text-xs font-medium"
                    style={{ backgroundColor: l.color + "22", color: l.color }}
                  >
                    {l.name}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <Dialog open={editOpen} onOpenChange={setEditOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1.5" data-testid="button-edit-contact">
                  <Edit2 className="h-3.5 w-3.5" />
                  Edit
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="font-serif">Edit {contact.name}</DialogTitle>
                </DialogHeader>
                <ContactForm
                  contact={contact}
                  labels={labels}
                  onSubmit={handleUpdate}
                  isPending={updateContact.isPending}
                  onCancel={() => setEditOpen(false)}
                />
              </DialogContent>
            </Dialog>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1.5 text-destructive hover:text-destructive" data-testid="button-delete-contact">
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Remove {contact.name}?</AlertDialogTitle>
                  <AlertDialogDescription>This will permanently remove them from your network.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                    Remove
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        {/* Contact details */}
        <div className="mt-4 space-y-0 divide-y divide-border">
          {contact.email && <InfoRow icon={Mail} label="Email" value={contact.email} href={`mailto:${contact.email}`} />}
          {contact.phone && <InfoRow icon={Phone} label="Phone" value={contact.phone} href={`tel:${contact.phone}`} />}
          {contact.location && <InfoRow icon={MapPin} label="Location" value={contact.location} />}
          {contact.howWeMet && <InfoRow icon={Briefcase} label="How we met" value={contact.howWeMet} />}
        </div>

        {contact.notes && (
          <div className="mt-4 p-3 bg-accent/50 rounded-lg">
            <p className="text-xs font-medium text-muted-foreground mb-1">Notes</p>
            <p className="text-sm text-foreground whitespace-pre-wrap">{contact.notes}</p>
          </div>
        )}

        {/* LinkedIn section */}
        <div className="mt-4 pt-4 border-t border-border">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Linkedin className="h-4 w-4 text-[#0A66C2]" />
              <span className="text-sm font-medium">LinkedIn</span>
              {contact.linkedinVerifiedAt && (
                <span className="flex items-center gap-1 text-xs text-emerald-500">
                  <CheckCircle2 className="h-3 w-3" />
                  Verified {formatRelativeTime(contact.linkedinVerifiedAt)}
                </span>
              )}
              {!contact.linkedinVerifiedAt && (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  Never verified
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {contact.linkedinUrl && (
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 h-7 text-xs"
                  asChild
                  data-testid="button-open-linkedin"
                >
                  <a href={contact.linkedinUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-3 w-3" />
                    Open
                  </a>
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 h-7 text-xs"
                onClick={() => openLinkedInVerify(contact)}
                data-testid="button-linkedin-verify"
              >
                <CheckCircle2 className="h-3 w-3" />
                {contact.linkedinVerifiedAt ? "Update & re-verify" : "Review & verify"}
              </Button>
            </div>
          </div>
          {contact.linkedinVerifiedAt && (
            <p className="text-xs text-muted-foreground mt-1.5 ml-6">
              Last reviewed on {formatDate(contact.linkedinVerifiedAt)}
              {contact.jobTitle && contact.company && ` · ${contact.jobTitle} at ${contact.company}`}
            </p>
          )}
          {!contact.linkedinUrl && !contact.linkedinVerifiedAt && (
            <p className="text-xs text-muted-foreground mt-1.5 ml-6">
              Add a LinkedIn URL and verify their professional details to track accuracy over time.
            </p>
          )}
        </div>

        <p className="text-xs text-muted-foreground mt-4">Added {formatDate(contact.createdAt)}</p>
      </div>

      {/* LinkedIn Verify Dialog */}
      <Dialog open={linkedinOpen} onOpenChange={setLinkedinOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif flex items-center gap-2">
              <Linkedin className="h-4 w-4 text-[#0A66C2]" />
              Review LinkedIn details
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground -mt-2">
            Open their LinkedIn profile, manually review their current info, then update and save below. This stamps today as the "last verified" date.
          </p>
          {contact.linkedinUrl && (
            <a
              href={contact.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-sm text-primary hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open {contact.name}'s LinkedIn profile
            </a>
          )}
          <div className="space-y-3 mt-1">
            <div>
              <Label className="text-xs text-muted-foreground mb-1.5 block">LinkedIn URL</Label>
              <Input
                value={linkedinDraft.linkedinUrl}
                onChange={e => setLinkedinDraft(d => ({ ...d, linkedinUrl: e.target.value }))}
                placeholder="https://linkedin.com/in/..."
                className="h-8 text-sm"
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground mb-1.5 block">Job title</Label>
              <Input
                value={linkedinDraft.jobTitle}
                onChange={e => setLinkedinDraft(d => ({ ...d, jobTitle: e.target.value }))}
                placeholder="e.g. Product Director"
                className="h-8 text-sm"
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground mb-1.5 block">Company</Label>
              <Input
                value={linkedinDraft.company}
                onChange={e => setLinkedinDraft(d => ({ ...d, company: e.target.value }))}
                placeholder="e.g. Acme Corp"
                className="h-8 text-sm"
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground mb-1.5 block">Location</Label>
              <Input
                value={linkedinDraft.location}
                onChange={e => setLinkedinDraft(d => ({ ...d, location: e.target.value }))}
                placeholder="e.g. San Francisco, CA"
                className="h-8 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-2">
            <Button variant="outline" size="sm" onClick={() => setLinkedinOpen(false)}>Cancel</Button>
            <Button size="sm" onClick={handleLinkedInVerify} disabled={linkedinPending} className="gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {linkedinPending ? "Saving…" : "Save & mark verified"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="grid md:grid-cols-5 gap-6">
        {/* Interactions */}
        <div className="md:col-span-3 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Interaction history</h2>
            <Dialog open={interactionOpen} onOpenChange={setInteractionOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline" className="gap-1.5" data-testid="button-log-interaction">
                  <Plus className="h-3.5 w-3.5" />
                  Log note
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle className="font-serif">Log a note</DialogTitle>
                </DialogHeader>
                <InteractionForm
                  onSubmit={handleCreateInteraction}
                  isPending={createInteraction.isPending}
                  onCancel={() => setInteractionOpen(false)}
                />
              </DialogContent>
            </Dialog>
          </div>

          {!interactions?.length ? (
            <div className="bg-card border border-card-border rounded-xl p-8 text-center">
              <MessageSquare className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No notes yet. Log your first interaction.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {interactions.map(interaction => (
                <div
                  key={interaction.id}
                  data-testid={`interaction-item-${interaction.id}`}
                  className="bg-card border border-card-border rounded-lg p-4 group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-semibold flex-shrink-0 mt-0.5">
                        {interaction.type[0]?.toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-muted-foreground capitalize">{interaction.type}</span>
                          <span className="text-xs text-muted-foreground">·</span>
                          <span className="text-xs text-muted-foreground">{formatDate(interaction.occurredAt)}</span>
                          {interaction.location && (
                            <>
                              <span className="text-xs text-muted-foreground">·</span>
                              <span className="text-xs text-muted-foreground">{interaction.location}</span>
                            </>
                          )}
                        </div>
                        <p className="text-sm text-foreground mt-1 whitespace-pre-wrap">{interaction.notes}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteInteraction(interaction.id)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                      data-testid={`button-delete-interaction-${interaction.id}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Reminders */}
        <div className="md:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Reminders</h2>
            <Dialog open={reminderOpen} onOpenChange={setReminderOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline" className="gap-1.5" data-testid="button-add-reminder">
                  <Plus className="h-3.5 w-3.5" />
                  Set reminder
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle className="font-serif">Set a reminder</DialogTitle>
                </DialogHeader>
                <ReminderForm
                  onSubmit={handleCreateReminder}
                  isPending={createReminder.isPending}
                  onCancel={() => setReminderOpen(false)}
                />
              </DialogContent>
            </Dialog>
          </div>

          {!reminders?.length ? (
            <div className="bg-card border border-card-border rounded-xl p-6 text-center">
              <Bell className="h-7 w-7 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No reminders set.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {reminders.map(reminder => (
                <div
                  key={reminder.id}
                  data-testid={`reminder-item-${reminder.id}`}
                  className={cn("bg-card border border-card-border rounded-lg p-3", reminder.isCompleted && "opacity-60")}
                >
                  <div className="flex items-start gap-3">
                    <button
                      onClick={() => handleCompleteReminder(reminder.id, reminder.isCompleted)}
                      data-testid={`button-complete-reminder-${reminder.id}`}
                      className={cn(
                        "w-4 h-4 rounded-full border-2 flex-shrink-0 mt-0.5 transition-colors",
                        reminder.isCompleted
                          ? "bg-primary border-primary"
                          : "border-muted-foreground hover:border-primary"
                      )}
                    />
                    <div className="flex-1 min-w-0">
                      <p className={cn("text-sm font-medium", reminder.isCompleted && "line-through text-muted-foreground")}>
                        {reminder.title}
                      </p>
                      <p className={cn(
                        "text-xs mt-0.5",
                        new Date(reminder.dueAt) < new Date() && !reminder.isCompleted
                          ? "text-destructive"
                          : "text-muted-foreground"
                      )}>
                        {formatDate(reminder.dueAt)}
                      </p>
                    </div>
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
