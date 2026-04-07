import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { INTERACTION_TYPES } from "@/lib/utils";

const schema = z.object({
  type: z.string().min(1, "Type is required"),
  notes: z.string().min(1, "Notes are required"),
  occurredAt: z.string().min(1, "Date is required"),
  location: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  onSubmit: (data: { type: string; notes: string; occurredAt: string; location?: string | null }) => void;
  isPending?: boolean;
  onCancel?: () => void;
}

export default function InteractionForm({ onSubmit, isPending, onCancel }: Props) {
  const now = new Date();
  const localNow = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: "meeting",
      notes: "",
      occurredAt: localNow,
      location: "",
    },
  });

  const handleSubmit = (values: FormValues) => {
    onSubmit({
      ...values,
      occurredAt: new Date(values.occurredAt).toISOString(),
      location: values.location || null,
    });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4" data-testid="form-interaction">
        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Type</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger data-testid="select-interaction-type">
                    <SelectValue placeholder="What kind of interaction?" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {INTERACTION_TYPES.map(t => (
                    <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="occurredAt"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Date & time</FormLabel>
              <FormControl>
                <Input type="datetime-local" data-testid="input-occurred-at" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="location"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Location (optional)</FormLabel>
              <FormControl>
                <Input placeholder="Coffee shop, Zoom, conference..." data-testid="input-interaction-location" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="What did you talk about? What stood out? Any follow-ups?"
                  rows={4}
                  data-testid="textarea-interaction-notes"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end gap-3">
          {onCancel && (
            <Button type="button" variant="outline" onClick={onCancel} data-testid="button-cancel-interaction">
              Cancel
            </Button>
          )}
          <Button type="submit" disabled={isPending} data-testid="button-submit-interaction">
            {isPending ? "Saving..." : "Log note"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
