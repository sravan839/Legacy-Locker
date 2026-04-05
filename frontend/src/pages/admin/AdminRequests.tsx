import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Loader2, Check, X, ClipboardList } from "lucide-react";
import { toast } from "sonner";

export default function AdminRequests() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRequests = async () => {
    const { data } = await supabase
      .from("access_requests")
      .select("*, nominees(nominee_name, nominee_email, owner_id)")
      .order("created_at", { ascending: false });
    setRequests(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchRequests(); }, []);

  const handleAction = async (requestId: string, nomineeId: string, action: "approved" | "rejected") => {
    const { error } = await supabase.from("access_requests").update({
      status: action,
      reviewed_by: user!.id,
      reviewed_at: new Date().toISOString(),
    }).eq("id", requestId);

    if (error) { toast.error(error.message); return; }

    if (action === "approved") {
      await supabase.from("nominees").update({ access_granted: true, access_granted_at: new Date().toISOString() }).eq("id", nomineeId);
    }

    toast.success(`Request ${action}`);
    fetchRequests();
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold">Access Requests</h1>
          <p className="text-muted-foreground">Review and manage nominee access requests</p>
        </div>
        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : requests.length === 0 ? (
          <Card className="glass-card">
            <CardContent className="flex flex-col items-center py-12 text-center">
              <ClipboardList className="w-12 h-12 text-muted-foreground mb-4" />
              <h3 className="font-display text-lg font-semibold">No access requests</h3>
            </CardContent>
          </Card>
        ) : (
          <Card className="glass-card overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nominee</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {requests.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">{r.nominees?.nominee_name || "—"}</TableCell>
                      <TableCell>{r.nominees?.nominee_email || "—"}</TableCell>
                      <TableCell><Badge variant="secondary">{r.status}</Badge></TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-xs truncate">{r.reason || "—"}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{new Date(r.created_at).toLocaleDateString()}</TableCell>
                      <TableCell>
                        {r.status === "pending" && (
                          <div className="flex gap-2">
                            <Button size="sm" variant="default" className="gap-1" onClick={() => handleAction(r.id, r.nominee_id, "approved")}>
                              <Check className="w-3.5 h-3.5" /> Approve
                            </Button>
                            <Button size="sm" variant="outline" className="gap-1 text-destructive" onClick={() => handleAction(r.id, r.nominee_id, "rejected")}>
                              <X className="w-3.5 h-3.5" /> Reject
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
