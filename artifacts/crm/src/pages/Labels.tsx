import { useState } from "react";
import { Tag, Plus, Trash2, Edit2, Check, X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListLabels,
  useCreateLabel,
  useUpdateLabel,
  useDeleteLabel,
  getListLabelsQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

const PRESET_COLORS = [
  "#ef4444", "#f97316", "#eab308", "#22c55e", "#14b8a6",
  "#3b82f6", "#8b5cf6", "#ec4899", "#6b7280", "#92400e",
];

export default function Labels() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState(PRESET_COLORS[5]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState("");

  const { data: labels, isLoading } = useListLabels();
  const createLabel = useCreateLabel();
  const updateLabel = useUpdateLabel();
  const deleteLabel = useDeleteLabel();

  const handleCreate = () => {
    if (!newName.trim()) return;
    createLabel.mutate(
      { data: { name: newName.trim(), color: newColor } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListLabelsQueryKey() });
          setNewName("");
          toast({ title: "Label created" });
        },
        onError: () => toast({ title: "Error", variant: "destructive" }),
      }
    );
  };

  const handleStartEdit = (id: number, name: string, color: string) => {
    setEditingId(id);
    setEditName(name);
    setEditColor(color);
  };

  const handleSaveEdit = (id: number) => {
    updateLabel.mutate(
      { id, data: { name: editName, color: editColor } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListLabelsQueryKey() });
          setEditingId(null);
          toast({ title: "Label updated" });
        },
      }
    );
  };

  const handleDelete = (id: number) => {
    deleteLabel.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListLabelsQueryKey() });
          toast({ title: "Label deleted" });
        },
      }
    );
  };

  return (
    <div className="p-6 md:p-8 max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-serif font-semibold text-foreground">Labels</h1>
        <p className="text-sm text-muted-foreground mt-1">Organize people with custom labels</p>
      </div>

      {/* Create label */}
      <div className="bg-card border border-card-border rounded-xl p-4 space-y-4">
        <p className="text-sm font-medium">Create a new label</p>
        <div className="flex gap-3">
          <Input
            placeholder="Label name (e.g. Investor, Mentor, Collaborator)"
            value={newName}
            onChange={e => setNewName(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleCreate()}
            className="flex-1"
            data-testid="input-new-label-name"
          />
          <Button
            onClick={handleCreate}
            disabled={!newName.trim() || createLabel.isPending}
            className="gap-2"
            data-testid="button-create-label"
          >
            <Plus className="h-4 w-4" />
            Add
          </Button>
        </div>

        {/* Color picker */}
        <div>
          <p className="text-xs text-muted-foreground mb-2">Color</p>
          <div className="flex gap-2 flex-wrap">
            {PRESET_COLORS.map(color => (
              <button
                key={color}
                onClick={() => setNewColor(color)}
                data-testid={`color-preset-${color}`}
                className="w-6 h-6 rounded-full border-2 transition-all"
                style={{
                  backgroundColor: color,
                  borderColor: newColor === color ? "#000" : "transparent",
                  transform: newColor === color ? "scale(1.2)" : "scale(1)",
                }}
              />
            ))}
            <input
              type="color"
              value={newColor}
              onChange={e => setNewColor(e.target.value)}
              className="w-6 h-6 rounded cursor-pointer border border-border"
              title="Custom color"
            />
          </div>
        </div>

        {/* Preview */}
        {newName && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Preview:</span>
            <span
              className="px-3 py-1 rounded-full text-xs font-medium text-white"
              style={{ backgroundColor: newColor }}
            >
              {newName}
            </span>
          </div>
        )}
      </div>

      {/* Labels list */}
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-card border border-card-border rounded-lg h-12 animate-pulse" />
          ))}
        </div>
      ) : !labels?.length ? (
        <div className="bg-card border border-card-border rounded-xl p-8 text-center">
          <Tag className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">No labels yet. Create one above.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {labels.map(label => (
            <div
              key={label.id}
              data-testid={`label-item-${label.id}`}
              className="bg-card border border-card-border rounded-lg p-3 flex items-center gap-3 group"
            >
              {editingId === label.id ? (
                <>
                  <div
                    className="w-4 h-4 rounded-full flex-shrink-0"
                    style={{ backgroundColor: editColor }}
                  />
                  <Input
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    className="flex-1 h-7 text-sm"
                    data-testid={`input-edit-label-${label.id}`}
                    autoFocus
                  />
                  <div className="flex gap-1">
                    {PRESET_COLORS.map(color => (
                      <button
                        key={color}
                        onClick={() => setEditColor(color)}
                        className="w-4 h-4 rounded-full border"
                        style={{
                          backgroundColor: color,
                          borderColor: editColor === color ? "#000" : "transparent",
                        }}
                      />
                    ))}
                  </div>
                  <button
                    onClick={() => handleSaveEdit(label.id)}
                    className="text-primary hover:text-primary/80"
                    data-testid={`button-save-label-${label.id}`}
                  >
                    <Check className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="text-muted-foreground hover:text-foreground"
                    data-testid={`button-cancel-edit-label-${label.id}`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </>
              ) : (
                <>
                  <div
                    className="w-4 h-4 rounded-full flex-shrink-0"
                    style={{ backgroundColor: label.color }}
                  />
                  <span
                    className="px-2.5 py-0.5 rounded-full text-xs font-medium text-white flex-1"
                    style={{ backgroundColor: label.color }}
                    data-testid={`label-badge-${label.id}`}
                  >
                    {label.name}
                  </span>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => handleStartEdit(label.id, label.name, label.color)}
                      className="text-muted-foreground hover:text-foreground p-1"
                      data-testid={`button-edit-label-${label.id}`}
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(label.id)}
                      className="text-muted-foreground hover:text-destructive p-1"
                      data-testid={`button-delete-label-${label.id}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
