import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Shield, FileText, ClipboardList, Loader2 } from "lucide-react";

export default function AdminDashboard() {
  const [stats, setStats] = useState({ users: 0, nominees: 0, assets: 0, requests: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      const [u, n, a, r] = await Promise.all([
        supabase.from("profiles").select("*", { count: "exact", head: true }),
        supabase.from("nominees").select("*", { count: "exact", head: true }),
        supabase.from("assets").select("*", { count: "exact", head: true }),
        supabase.from("access_requests").select("*", { count: "exact", head: true }).eq("status", "pending"),
      ]);
      setStats({ users: u.count || 0, nominees: n.count || 0, assets: a.count || 0, requests: r.count || 0 });
      setLoading(false);
    };
    fetchStats();
  }, []);

  const cards = [
    { label: "Total Users", value: stats.users, icon: Users, color: "text-primary" },
    { label: "Total Nominees", value: stats.nominees, icon: Shield, color: "text-accent" },
    { label: "Total Assets", value: stats.assets, icon: FileText, color: "text-info" },
    { label: "Pending Requests", value: stats.requests, icon: ClipboardList, color: "text-warning" },
  ];

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold">Admin Dashboard</h1>
          <p className="text-muted-foreground">System overview and management</p>
        </div>
        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {cards.map((c) => (
              <Card key={c.label} className="glass-card">
                <CardContent className="flex items-center gap-4 p-5">
                  <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center">
                    <c.icon className={`w-6 h-6 ${c.color}`} />
                  </div>
                  <div>
                    <p className="text-2xl font-bold font-display">{c.value}</p>
                    <p className="text-sm text-muted-foreground">{c.label}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
