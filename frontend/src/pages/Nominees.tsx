import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Users, Loader2, Mail, User, Heart } from "lucide-react";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";

type Nominee = Database["public"]["Tables"]["nominees"]["Row"];

const statusColors: Record<string, string> = {
  pending: "bg-warning/10 text-warning",
  accepted: "bg-success/10 text-success",
  rejected: "bg-destructive/10 text-destructive",
  active: "bg-primary/10 text-primary",
};

export default function Nominees() {
  const { user } = useAuth();
  const [nominees, setNominees] = useState<Nominee[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [relationship, setRelationship] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchNominees = async () => {
    if (!user) return;
    const { data } = await supabase.from("nominees").select("*").eq("owner_id", user.id).order("created_at", { ascending: false });
    setNominees(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchNominees(); }, [user]);

  const handleAdd = async () => {
    if (!name.trim() || !email.trim()) { toast.error("Name and email are required"); return; }
    setSaving(true);
    const { error } = await supabase.from("nominees").insert({
      owner_id: user!.id,
      nominee_name: name.trim(),
      nominee_email: email.trim(),
      relationship: relationship.trim() || null,
    });
    setSaving(false);
    if (error) toast.error(error.message);
    else { toast.success("Nominee added"); setDialogOpen(false); setName(""); setEmail(""); setRelationship(""); fetchNominees(); }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("nominees").delete().eq("id", id);
    if (error) toast.error(error.message); else { toast.success("Nominee removed"); fetchNominees(); }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold">Nominees</h1>
            <p className="text-muted-foreground">Trusted people who can access your digital legacy</p>
          </div>
          <Button onClick={() => setDialogOpen(true)} className="gap-2"><Plus className="w-4 h-4" /> Add Nominee</Button>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : nominees.length === 0 ? (
          <Card className="glass-card">
            <CardContent className="flex flex-col items-center py-12 text-center">
              <Users className="w-12 h-12 text-muted-foreground mb-4" />
              <h3 className="font-display text-lg font-semibold">No nominees yet</h3>
              <p className="text-muted-foreground text-sm mt-1">Add trusted people to access your assets</p>
              <Button onClick={() => setDialogOpen(true)} className="mt-4 gap-2"><Plus className="w-4 h-4" /> Add Nominee</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {nominees.map((n) => (
              <Card key={n.id} className="glass-card hover:shadow-lg transition-all group">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                      {n.nominee_name[0].toUpperCase()}
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleDelete(n.id)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                  <h3 className="font-semibold">{n.nominee_name}</h3>
                  <p className="text-sm text-muted-foreground">{n.nominee_email}</p>
                  <div className="flex items-center gap-2 mt-3">
                    <Badge className={statusColors[n.status]}>{n.status}</Badge>
                    {n.relationship && <Badge variant="outline" className="text-xs">{n.relationship}</Badge>}
                    {n.access_granted && <Badge className="bg-success/10 text-success">Access Granted</Badge>}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent>
            <DialogHeader><DialogTitle className="font-display">Add Nominee</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Full Name</Label>
                <div className="relative"><User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" /><Input value={name} onChange={(e) => setName(e.target.value)} className="pl-10" placeholder="Jane Doe" /></div>
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <div className="relative"><Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" /><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-10" placeholder="jane@example.com" /></div>
              </div>
              <div className="space-y-2">
                <Label>Relationship (optional)</Label>
                <div className="relative"><Heart className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" /><Input value={relationship} onChange={(e) => setRelationship(e.target.value)} className="pl-10" placeholder="Spouse, Sibling, etc." /></div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleAdd} disabled={saving}>
                {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}Add Nominee
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
