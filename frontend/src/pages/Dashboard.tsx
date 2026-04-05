import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Users, KeyRound, DollarSign, MessageSquare, Phone, Shield } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

const assetIcons: Record<string, React.ElementType> = {
  document: FileText,
  password: KeyRound,
  financial: DollarSign,
  message: MessageSquare,
  emergency_contact: Phone,
};

const assetLabels: Record<string, string> = {
  document: "Documents",
  password: "Passwords",
  financial: "Financial",
  message: "Messages",
  emergency_contact: "Contacts",
};

export default function Dashboard() {
  const { user, profile } = useAuth();
  const [assetCounts, setAssetCounts] = useState<Record<string, number>>({});
  const [nomineeCount, setNomineeCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      try {
        const response = await fetch("http://localhost:8081/api/assets", {
          headers: { "X-User-Email": user.email }
        });
        
        if (response.ok) {
          const assets = await response.json();
          const counts: Record<string, number> = {};
          (assets || []).forEach((a: any) => {
            const type = a.assetType;
            counts[type] = (counts[type] || 0) + 1;
          });
          setAssetCounts(counts);
          setNomineeCount(0); // Nominees not migrated yet
          setLoading(false);
        }
      } catch (error) {
        toast.error("Failed to load dashboard data");
      }
    };
    fetchData();
  }, [user]);

  const totalAssets = Object.values(assetCounts).reduce((a, b) => a + b, 0);

  return (
    <AppLayout>
      <div className="space-y-8">
        <div>
          <h1 className="font-display text-3xl font-bold">
            Welcome back, {profile?.full_name || "User"}
          </h1>
          <p className="text-muted-foreground mt-1">
            Your digital vault is secure. Here's an overview of your legacy.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link to="/assets">
            <Card className="glass-card hover:shadow-lg transition-shadow cursor-pointer group">
              <CardContent className="flex items-center gap-4 p-5">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                  <Shield className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold font-display">{loading ? "—" : totalAssets}</p>
                  <p className="text-sm text-muted-foreground">Total Assets</p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to="/nominees">
            <Card className="glass-card hover:shadow-lg transition-shadow cursor-pointer group">
              <CardContent className="flex items-center gap-4 p-5">
                <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center group-hover:bg-accent/20 transition-colors">
                  <Users className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <p className="text-2xl font-bold font-display">{loading ? "—" : nomineeCount}</p>
                  <p className="text-sm text-muted-foreground">Nominees</p>
                </div>
              </CardContent>
            </Card>
          </Link>

          {Object.keys(assetIcons).slice(0, 2).map((type) => {
            const Icon = assetIcons[type];
            return (
              <Link to="/assets" key={type}>
                <Card className="glass-card hover:shadow-lg transition-shadow cursor-pointer group">
                  <CardContent className="flex items-center gap-4 p-5">
                    <div className="w-12 h-12 rounded-xl bg-secondary flex items-center justify-center group-hover:bg-secondary/80 transition-colors">
                      <Icon className="w-6 h-6 text-secondary-foreground" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold font-display">{loading ? "—" : assetCounts[type] || 0}</p>
                      <p className="text-sm text-muted-foreground">{assetLabels[type]}</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="font-display text-lg">Asset Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {Object.entries(assetLabels).map(([type, label]) => {
                const Icon = assetIcons[type];
                const count = assetCounts[type] || 0;
                return (
                  <div key={type} className="flex flex-col items-center gap-2 p-4 rounded-xl bg-muted/50 hover:bg-muted transition-colors">
                    <Icon className="w-8 h-8 text-primary" />
                    <span className="text-2xl font-bold font-display">{count}</span>
                    <span className="text-xs text-muted-foreground text-center">{label}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
