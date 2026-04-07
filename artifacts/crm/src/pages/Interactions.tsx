import { useState } from "react";
import { Link } from "wouter";
import { MessageSquare, Plus } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListInteractions,
  useListContacts,
  useCreateInteraction,
  getListInteractionsQueryKey,
  getGetContactQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import InteractionForm from "@/components/InteractionForm";
import { formatDate, formatRelativeTime } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export default function Interactions() {
  const [open, setOpen] = useState(false);
  const [selectedContactId, setSelectedContactId] = useState<string>("");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: interactions, isLoading } = useListInteractions({ limit: 100 });
  const { data: contacts } = useListContacts();
  const createInteraction = useCreateInteraction();

  const handleCreate = (data: Parameters<typeof createInteraction.mutate>[0]["data"]) => {
    if (!selectedContactId) {
      toast({ title: "Select a person first", variant: "destructive" });
      return;
    }
    createInteraction.mutate(
      { data: { ...data, contactId: parseInt(selectedContactId) } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListInteractionsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetContactQueryKey(parseInt(selectedContactId)) });
          setOpen(false);
          setSelectedContactId("");
          toast({ title: "Note logged" });
        },
        onError: () => toast({ title: "Error", description: "Could not log note.", variant: "destructive" }),
      }
    );
  };

  return (
    <div className="p-6 md:p-8 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-serif font-semibold text-foreground">Notes</h1>
          <p className="text-sm text-muted-foreground mt-1">Your interaction history</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2" data-testid="button-log-interaction">
              <Plus className="h-4 w-4" />
              Log note
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="font-serif">Log a note</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Person</label>
                <Select value={selectedContactId} onValueChange={setSelectedContactId}>
                  <SelectTrigger className="mt-1.5" data-testid="select-contact-for-interaction">
                    <SelectValue placeholder="Who did you interact with?" />
                  </SelectTrigger>
                  <SelectContent>
                    {contacts?.map(c => (
                      <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <InteractionForm
                onSubmit={handleCreate}
                isPending={createInteraction.isPending}
                onCancel={() => setOpen(false)}
              />
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="bg-card border border-card-border rounded-xl h-20 animate-pulse" />
          ))}
        </div>
      ) : !interactions?.length ? (
        <div className="bg-card border border-card-border rounded-xl p-12 text-center">
          <MessageSquare className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-base font-medium text-foreground mb-1">No notes yet</p>
          <p className="text-sm text-muted-foreground">Log meetings, calls, or catch-ups to keep track of your conversations.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {interactions.map(interaction => (
            <Link
              key={interaction.id}
              href={`/contacts/${interaction.contactId}`}
              data-testid={`interaction-item-${interaction.id}`}
              className="block bg-card border border-card-border rounded-xl p-4 hover:shadow-sm transition-shadow duration-150 group"
            >
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-semibold flex-shrink-0 mt-0.5">
                  {interaction.type[0]?.toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors capitalize">{interaction.type}</span>
                      <span className="text-sm text-muted-foreground"> with {interaction.contactName}</span>
                    </div>
                    <span className="text-xs text-muted-foreground whitespace-nowrap flex-shrink-0">
                      {formatRelativeTime(interaction.occurredAt)}
                    </span>
                  </div>
                  {interaction.location && (
                    <p className="text-xs text-muted-foreground mt-0.5">{interaction.location}</p>
                  )}
                  <p className="text-sm text-foreground mt-1.5 line-clamp-2">{interaction.notes}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
