import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, User, Clock, Save } from "lucide-react";
import { toast } from "sonner";

export default function UserSettings() {
  const { user, profile, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [inactivityDays, setInactivityDays] = useState("90");
  const [notifyUser, setNotifyUser] = useState(true);
  const [notifyNominees, setNotifyNominees] = useState(true);
  const [autoGrant, setAutoGrant] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [loadingSettings, setLoadingSettings] = useState(true);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name);
      setPhone(profile.phone || "");
    }
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    supabase.from("inactivity_settings").select("*").eq("user_id", user.id).single().then(({ data }) => {
      if (data) {
        setInactivityDays(String(data.inactivity_days));
        setNotifyUser(data.notify_user);
        setNotifyNominees(data.notify_nominees);
        setAutoGrant(data.auto_grant_access);
      }
      setLoadingSettings(false);
    });
  }, [user]);

  const saveProfile = async () => {
    setSavingProfile(true);
    const { error } = await supabase.from("profiles").update({ full_name: fullName.trim(), phone: phone.trim() || null }).eq("user_id", user!.id);
    setSavingProfile(false);
    if (error) toast.error(error.message); else { toast.success("Profile updated"); refreshProfile(); }
  };

  const saveSettings = async () => {
    setSavingSettings(true);
    const { error } = await supabase.from("inactivity_settings").update({
      inactivity_days: parseInt(inactivityDays),
      notify_user: notifyUser,
      notify_nominees: notifyNominees,
      auto_grant_access: autoGrant,
    }).eq("user_id", user!.id);
    setSavingSettings(false);
    if (error) toast.error(error.message); else toast.success("Settings saved");
  };

  return (
    <AppLayout>
      <div className="space-y-6 max-w-2xl">
        <div>
          <h1 className="font-display text-3xl font-bold">Settings</h1>
          <p className="text-muted-foreground">Manage your profile and inactivity preferences</p>
        </div>

        {/* Profile */}
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="font-display flex items-center gap-2"><User className="w-5 h-5" /> Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Full Name</Label>
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input value={user?.email || ""} disabled className="opacity-60" />
            </div>
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 234 567 890" />
            </div>
            <Button onClick={saveProfile} disabled={savingProfile} className="gap-2">
              {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Profile
            </Button>
          </CardContent>
        </Card>

        {/* Inactivity */}
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="font-display flex items-center gap-2"><Clock className="w-5 h-5" /> Inactivity Settings</CardTitle>
            <CardDescription>Configure what happens if you become inactive</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {loadingSettings ? (
              <div className="flex justify-center py-4"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
            ) : (
              <>
                <div className="space-y-2">
                  <Label>Inactivity Duration</Label>
                  <Select value={inactivityDays} onValueChange={setInactivityDays}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="30">30 days</SelectItem>
                      <SelectItem value="60">60 days</SelectItem>
                      <SelectItem value="90">90 days</SelectItem>
                      <SelectItem value="180">180 days</SelectItem>
                      <SelectItem value="365">365 days</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center justify-between">
                  <Label>Notify me before granting access</Label>
                  <Switch checked={notifyUser} onCheckedChange={setNotifyUser} />
                </div>
                <div className="flex items-center justify-between">
                  <Label>Notify nominees when access is available</Label>
                  <Switch checked={notifyNominees} onCheckedChange={setNotifyNominees} />
                </div>
                <div className="flex items-center justify-between">
                  <Label>Auto-grant nominee access after inactivity</Label>
                  <Switch checked={autoGrant} onCheckedChange={setAutoGrant} />
                </div>
                <Button onClick={saveSettings} disabled={savingSettings} className="gap-2">
                  {savingSettings ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Settings
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
