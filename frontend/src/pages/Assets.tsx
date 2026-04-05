import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Edit, FileText, KeyRound, DollarSign, MessageSquare, Phone, Loader2, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

type AssetType = "document" | "password" | "financial" | "message" | "emergency_contact";

interface Asset {
  id: string;
  assetType: AssetType;
  title: string;
  content: Record<string, string>;
  notes: string | null;
  sharedWithNominees: boolean;
  createdAt: string;
}

const assetMeta: Record<AssetType, { icon: React.ElementType; label: string; color: string }> = {
  document: { icon: FileText, label: "Document", color: "bg-primary/10 text-primary" },
  password: { icon: KeyRound, label: "Password", color: "bg-warning/10 text-warning" },
  financial: { icon: DollarSign, label: "Financial", color: "bg-success/10 text-success" },
  message: { icon: MessageSquare, label: "Message", color: "bg-info/10 text-info" },
  emergency_contact: { icon: Phone, label: "Emergency Contact", color: "bg-destructive/10 text-destructive" },
};

const contentFields: Record<AssetType, { key: string; label: string; type: string; sensitive?: boolean }[]> = {
  document: [{ key: "description", label: "Description", type: "textarea" }],
  password: [
    { key: "website", label: "Website / Service", type: "text" },
    { key: "username", label: "Username", type: "text" },
    { key: "password", label: "Password", type: "text", sensitive: true },
  ],
  financial: [
    { key: "institution", label: "Institution", type: "text" },
    { key: "account_type", label: "Account Type", type: "text" },
    { key: "account_number", label: "Account Number", type: "text", sensitive: true },
    { key: "details", label: "Details", type: "textarea" },
  ],
  message: [{ key: "message", label: "Message", type: "textarea" }, { key: "recipient", label: "For", type: "text" }],
  emergency_contact: [
    { key: "name", label: "Contact Name", type: "text" },
    { key: "phone", label: "Phone", type: "text" },
    { key: "email", label: "Email", type: "text" },
    { key: "relationship", label: "Relationship", type: "text" },
  ],
};

export default function Assets() {
  const { user } = useAuth();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [filterType, setFilterType] = useState<string>("all");

  const [formType, setFormType] = useState<AssetType>("document");
  const [formTitle, setFormTitle] = useState("");
  const [formContent, setFormContent] = useState<Record<string, string>>({});
  const [formNotes, setFormNotes] = useState("");
  const [formShared, setFormShared] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showSensitive, setShowSensitive] = useState<Record<string, boolean>>({});

  const fetchAssets = async () => {
    if (!user) return;
    try {
      const response = await fetch("http://localhost:8081/api/assets", {
        headers: { "X-User-Email": user.email }
      });
      if (response.ok) {
        const data = await response.json();
        setAssets(data);
      }
    } catch (error) {
      toast.error("Failed to fetch assets");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAssets(); }, [user]);

  const openNewDialog = () => {
    setEditingAsset(null);
    setFormType("document");
    setFormTitle("");
    setFormContent({});
    setFormNotes("");
    setFormShared(true);
    setDialogOpen(true);
  };

  const openEditDialog = (asset: Asset) => {
    setEditingAsset(asset);
    setFormType(asset.assetType);
    setFormTitle(asset.title);
    setFormContent(asset.content || {});
    setFormNotes(asset.notes || "");
    setFormShared(asset.sharedWithNominees);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formTitle.trim()) { toast.error("Title is required"); return; }
    setSaving(true);
    const payload = {
      assetType: formType,
      title: formTitle.trim(),
      content: formContent,
      notes: formNotes.trim() || null,
      sharedWithNominees: formShared,
    };

    try {
      const response = await fetch("http://localhost:8081/api/assets", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-User-Email": user!.email },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        toast.success(editingAsset ? "Asset updated" : "Asset created");
        setDialogOpen(false);
        fetchAssets();
      } else {
        toast.error("Failed to save asset");
      }
    } catch (error) {
      toast.error("Could not connect to backend");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const response = await fetch(`http://localhost:8081/api/assets/${id}`, { method: "DELETE" });
      if (response.ok) {
        toast.success("Asset deleted");
        fetchAssets();
      }
    } catch (error) {
      toast.error("Failed to delete asset");
    }
  };

  const filtered = filterType === "all" ? assets : assets.filter((a) => a.assetType === filterType);

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold">My Assets</h1>
            <p className="text-muted-foreground">Manage your digital assets securely</p>
          </div>
          <Button onClick={openNewDialog} className="gap-2">
            <Plus className="w-4 h-4" /> Add Asset
          </Button>
        </div>

        <div className="flex gap-2 flex-wrap">
          <Button variant={filterType === "all" ? "default" : "outline"} size="sm" onClick={() => setFilterType("all")}>All</Button>
          {(Object.entries(assetMeta) as [AssetType, any][]).map(([type, meta]) => (
            <Button key={type} variant={filterType === type ? "default" : "outline"} size="sm" onClick={() => setFilterType(type)} className="gap-1.5">
              <meta.icon className="w-3.5 h-3.5" /> {meta.label}
            </Button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : filtered.length === 0 ? (
          <Card className="glass-card">
            <CardContent className="flex flex-col items-center py-12 text-center text-card-foreground">
              <FileText className="w-12 h-12 text-muted-foreground mb-4" />
              <h3 className="font-display text-lg font-semibold">No assets yet</h3>
              <p className="text-muted-foreground text-sm mt-1">Add your first digital asset to get started</p>
              <Button onClick={openNewDialog} className="mt-4 gap-2"><Plus className="w-4 h-4" /> Add Asset</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((asset) => {
              const meta = assetMeta[asset.assetType];
              const Icon = meta.icon;
              return (
                <Card key={asset.id} className="glass-card hover:shadow-lg transition-all group">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${meta.color}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditDialog(asset)}>
                          <Edit className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(asset.id)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                    <h3 className="font-semibold truncate">{asset.title}</h3>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant="secondary" className="text-xs">{meta.label}</Badge>
                      {asset.sharedWithNominees && <Badge variant="outline" className="text-xs">Shared</Badge>}
                    </div>
                    {asset.notes && <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{asset.notes}</p>}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-display">{editingAsset ? "Edit Asset" : "Add New Asset"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {!editingAsset && (
                <div className="space-y-2">
                  <Label>Asset Type</Label>
                  <Select value={formType} onValueChange={(v) => { setFormType(v as AssetType); setFormContent({}); }}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(assetMeta).map(([type, meta]) => (
                        <SelectItem key={type} value={type}>{meta.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="space-y-2">
                <Label>Title</Label>
                <Input value={formTitle} onChange={(e) => setFormTitle(e.target.value)} placeholder="e.g. My Bank Account" />
              </div>
              {contentFields[formType].map((field) => (
                <div key={field.key} className="space-y-2">
                  <Label>{field.label}</Label>
                  {field.type === "textarea" ? (
                    <Textarea value={formContent[field.key] || ""} onChange={(e) => setFormContent({ ...formContent, [field.key]: e.target.value })} />
                  ) : (
                    <div className="relative">
                      <Input
                        type={field.sensitive && !showSensitive[field.key] ? "password" : "text"}
                        value={formContent[field.key] || ""}
                        onChange={(e) => setFormContent({ ...formContent, [field.key]: e.target.value })}
                      />
                      {field.sensitive && (
                        <button
                          type="button"
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                          onClick={() => setShowSensitive({ ...showSensitive, [field.key]: !showSensitive[field.key] })}
                        >
                          {showSensitive[field.key] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
              <div className="space-y-2">
                <Label>Notes (optional)</Label>
                <Textarea value={formNotes} onChange={(e) => setFormNotes(e.target.value)} placeholder="Additional notes..." />
              </div>
              <div className="flex items-center justify-between">
                <Label>Share with nominees</Label>
                <Switch checked={formShared} onCheckedChange={setFormShared} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                {editingAsset ? "Update" : "Save"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
