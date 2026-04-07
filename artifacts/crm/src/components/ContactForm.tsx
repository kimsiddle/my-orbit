import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CATEGORIES } from "@/lib/utils";
import type { Contact, Label } from "@workspace/api-client-react";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional(),
  company: z.string().optional(),
  jobTitle: z.string().optional(),
  category: z.string().optional(),
  howWeMet: z.string().optional(),
  notes: z.string().optional(),
  linkedinUrl: z.string().optional(),
  location: z.string().optional(),
  labelIds: z.array(z.number()).optional(),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  contact?: Contact;
  labels?: Label[];
  onSubmit: (data: FormValues) => void;
  isPending?: boolean;
  onCancel?: () => void;
}

export default function ContactForm({ contact, labels = [], onSubmit, isPending, onCancel }: Props) {
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: contact?.name ?? "",
      email: contact?.email ?? "",
      phone: contact?.phone ?? "",
      company: contact?.company ?? "",
      jobTitle: contact?.jobTitle ?? "",
      category: contact?.category ?? "",
      howWeMet: contact?.howWeMet ?? "",
      notes: contact?.notes ?? "",
      linkedinUrl: contact?.linkedinUrl ?? "",
      location: contact?.location ?? "",
      labelIds: contact?.labels?.map(l => l.id) ?? [],
    },
  });

  const selectedLabelIds = form.watch("labelIds") ?? [];

  const toggleLabel = (id: number) => {
    const current = form.getValues("labelIds") ?? [];
    if (current.includes(id)) {
      form.setValue("labelIds", current.filter(l => l !== id));
    } else {
      form.setValue("labelIds", [...current, id]);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" data-testid="form-contact">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>Name *</FormLabel>
                <FormControl>
                  <Input placeholder="Full name" data-testid="input-name" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input type="email" placeholder="email@example.com" data-testid="input-email" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Phone</FormLabel>
                <FormControl>
                  <Input placeholder="+1 555 000 0000" data-testid="input-phone" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="company"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Company</FormLabel>
                <FormControl>
                  <Input placeholder="Where they work" data-testid="input-company" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="jobTitle"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Job title</FormLabel>
                <FormControl>
                  <Input placeholder="What they do" data-testid="input-job-title" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Category</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="select-category">
                      <SelectValue placeholder="How do you know them?" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {CATEGORIES.map(c => (
                      <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="location"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Location</FormLabel>
                <FormControl>
                  <Input placeholder="City, country" data-testid="input-location" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="howWeMet"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>How we met</FormLabel>
                <FormControl>
                  <Input placeholder="Where or how did you first connect?" data-testid="input-how-we-met" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="linkedinUrl"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>LinkedIn</FormLabel>
                <FormControl>
                  <Input placeholder="https://linkedin.com/in/..." data-testid="input-linkedin" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="notes"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>Notes</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Anything you want to remember about this person..."
                    rows={3}
                    data-testid="textarea-notes"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Labels */}
        {labels.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium">Labels</p>
            <div className="flex flex-wrap gap-2">
              {labels.map(label => (
                <button
                  key={label.id}
                  type="button"
                  onClick={() => toggleLabel(label.id)}
                  data-testid={`label-toggle-${label.id}`}
                  className="px-3 py-1 rounded-full text-xs font-medium border transition-all duration-150"
                  style={
                    selectedLabelIds.includes(label.id)
                      ? { backgroundColor: label.color, borderColor: label.color, color: "#fff" }
                      : { borderColor: label.color, color: label.color, backgroundColor: "transparent" }
                  }
                >
                  {label.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          {onCancel && (
            <Button type="button" variant="outline" onClick={onCancel} data-testid="button-cancel">
              Cancel
            </Button>
          )}
          <Button type="submit" disabled={isPending} data-testid="button-submit-contact">
            {isPending ? "Saving..." : contact ? "Save changes" : "Add person"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
