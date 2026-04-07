import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

const schema = z.object({
  title: z.string().min(1, "Title is required"),
  notes: z.string().optional(),
  dueAt: z.string().min(1, "Due date is required"),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  onSubmit: (data: { title: string; notes?: string | null; dueAt: string }) => void;
  isPending?: boolean;
  onCancel?: () => void;
}

export default function ReminderForm({ onSubmit, isPending, onCancel }: Props) {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 7);
  const tomorrowLocal = new Date(tomorrow.getTime() - tomorrow.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      notes: "",
      dueAt: tomorrowLocal,
    },
  });

  const handleSubmit = (values: FormValues) => {
    onSubmit({
      ...values,
      dueAt: new Date(values.dueAt).toISOString(),
      notes: values.notes || null,
    });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4" data-testid="form-reminder">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Reminder</FormLabel>
              <FormControl>
                <Input placeholder="Follow up about job opportunity..." data-testid="input-reminder-title" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="dueAt"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Due date</FormLabel>
              <FormControl>
                <Input type="datetime-local" data-testid="input-reminder-due" {...field} />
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
              <FormLabel>Notes (optional)</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Context for when this reminder comes up..."
                  rows={2}
                  data-testid="textarea-reminder-notes"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end gap-3">
          {onCancel && (
            <Button type="button" variant="outline" onClick={onCancel} data-testid="button-cancel-reminder">
              Cancel
            </Button>
          )}
          <Button type="submit" disabled={isPending} data-testid="button-submit-reminder">
            {isPending ? "Saving..." : "Set reminder"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
