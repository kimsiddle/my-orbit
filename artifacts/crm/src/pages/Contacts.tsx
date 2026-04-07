import { useState } from "react";
import { Link } from "wouter";
import { Search, Plus, Star, Users } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListContacts,
  useCreateContact,
  useListLabels,
  getListContactsQueryKey,
} from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ContactForm from "@/components/ContactForm";
import { cn, getInitials, getCategoryColor, formatRelativeTime, CATEGORIES } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export default function Contacts() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [label, setLabel] = useState("");
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const params: Record<string, string> = {};
  if (search) params.search = search;
  if (category && category !== "__all__") params.category = category;
  if (label && label !== "__all__") params.label = label;

  const { data: contacts, isLoading } = useListContacts(Object.keys(params).length ? params : undefined);
  const { data: labels } = useListLabels();
  const createContact = useCreateContact();

  const handleCreate = (data: Parameters<typeof createContact.mutate>[0]["data"]) => {
    createContact.mutate(
      { data },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListContactsQueryKey() });
          setOpen(false);
          toast({ title: "Person added", description: "Added to your network." });
        },
        onError: () => toast({ title: "Error", description: "Could not add person.", variant: "destructive" }),
      }
    );
  };

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-serif font-semibold text-foreground">People</h1>
          <p className="text-sm text-muted-foreground mt-1">{contacts?.length ?? 0} in your network</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-contact" className="gap-2">
              <Plus className="h-4 w-4" />
              Add person
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-serif">Add someone new</DialogTitle>
            </DialogHeader>
            <ContactForm
              labels={labels}
              onSubmit={handleCreate}
              isPending={createContact.isPending}
              onCancel={() => setOpen(false)}
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search people..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
            data-testid="input-search-contacts"
          />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-full sm:w-44" data-testid="select-filter-category">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">All categories</SelectItem>
            {CATEGORIES.map(c => (
              <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {labels && labels.length > 0 && (
          <Select value={label} onValueChange={setLabel}>
            <SelectTrigger className="w-full sm:w-44" data-testid="select-filter-label">
              <SelectValue placeholder="All labels" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">All labels</SelectItem>
              {labels.map(l => (
                <SelectItem key={l.id} value={l.name}>{l.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {/* Contact list */}
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-card border border-card-border rounded-xl h-20 animate-pulse" />
          ))}
        </div>
      ) : !contacts?.length ? (
        <div className="bg-card border border-card-border rounded-xl p-12 text-center">
          <Users className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-base font-medium text-foreground mb-1">No people yet</p>
          <p className="text-sm text-muted-foreground">Add someone you met at a conference, class, or event.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {contacts.map(contact => (
            <Link
              key={contact.id}
              href={`/contacts/${contact.id}`}
              data-testid={`card-contact-${contact.id}`}
              className="block bg-card border border-card-border rounded-xl p-4 hover:shadow-md transition-shadow duration-150 group"
            >
              <div className="flex items-start gap-3">
                {/* Avatar */}
                <div className="w-10 h-10 rounded-full bg-primary/15 flex items-center justify-center text-primary font-semibold text-sm flex-shrink-0">
                  {getInitials(contact.name)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground group-hover:text-primary transition-colors duration-150 truncate">
                      {contact.name}
                    </span>
                    {contact.isFavorite && <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500 flex-shrink-0" />}
                  </div>
                  {(contact.company || contact.jobTitle) && (
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">
                      {[contact.jobTitle, contact.company].filter(Boolean).join(" at ")}
                    </p>
                  )}
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    {contact.category && (
                      <span className={cn("px-2 py-0.5 rounded text-xs font-medium capitalize", getCategoryColor(contact.category))}>
                        {contact.category}
                      </span>
                    )}
                    {contact.labels?.slice(0, 2).map(l => (
                      <span
                        key={l.id}
                        className="px-2 py-0.5 rounded text-xs font-medium"
                        style={{ backgroundColor: l.color + "22", color: l.color }}
                      >
                        {l.name}
                      </span>
                    ))}
                    {contact.lastInteractionAt && (
                      <span className="text-xs text-muted-foreground ml-auto">
                        {formatRelativeTime(contact.lastInteractionAt)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
