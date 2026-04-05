import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Lock, Shield, Users, FileText, ArrowRight, Check } from "lucide-react";

const features = [
  { icon: Shield, title: "Military-Grade Security", desc: "Your data is encrypted and protected with industry-leading security standards." },
  { icon: FileText, title: "Store Any Asset", desc: "Documents, passwords, financial info, messages, and emergency contacts — all in one vault." },
  { icon: Users, title: "Trusted Nominees", desc: "Assign trusted people who gain access only when you need them to." },
];

export default function Index() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 lg:px-12 py-4 border-b border-border/50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
            <Lock className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="font-display font-bold text-xl">Legacy Locker</span>
        </div>
        <div className="flex items-center gap-3">
          {user ? (
            <Button asChild><Link to="/dashboard">Go to Dashboard <ArrowRight className="w-4 h-4 ml-1" /></Link></Button>
          ) : (
            <>
              <Button variant="ghost" asChild><Link to="/login">Sign In</Link></Button>
              <Button asChild><Link to="/register">Get Started</Link></Button>
            </>
          )}
        </div>
      </nav>

      {/* Hero */}
      <section className="px-6 lg:px-12 py-20 lg:py-32 text-center max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
          <Shield className="w-4 h-4" /> Secure Digital Vault
        </div>
        <h1 className="font-display text-4xl lg:text-6xl font-bold leading-tight mb-6">
          Protect Your <span className="gradient-text">Digital Legacy</span>
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
          Store your most important digital assets securely and ensure trusted people can access them when it matters most.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button size="lg" asChild className="text-base px-8">
            <Link to="/register">Start Securing Your Legacy <ArrowRight className="w-4 h-4 ml-2" /></Link>
          </Button>
          <Button size="lg" variant="outline" asChild className="text-base px-8">
            <Link to="/login">Sign In</Link>
          </Button>
        </div>
      </section>

      {/* Features */}
      <section className="px-6 lg:px-12 py-16 max-w-6xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {features.map((f) => (
            <div key={f.title} className="glass-card rounded-2xl p-8 text-center hover:shadow-lg transition-shadow">
              <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-5">
                <f.icon className="w-7 h-7 text-primary" />
              </div>
              <h3 className="font-display text-xl font-semibold mb-3">{f.title}</h3>
              <p className="text-muted-foreground text-sm">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="px-6 lg:px-12 py-16 max-w-4xl mx-auto text-center">
        <h2 className="font-display text-3xl font-bold mb-12">How It Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { step: "1", title: "Create Your Vault", desc: "Sign up and add your digital assets securely." },
            { step: "2", title: "Assign Nominees", desc: "Choose trusted people and set inactivity rules." },
            { step: "3", title: "Rest Easy", desc: "Your legacy is protected and accessible when needed." },
          ].map((s) => (
            <div key={s.step} className="flex flex-col items-center">
              <div className="w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-display font-bold text-lg mb-4">
                {s.step}
              </div>
              <h3 className="font-display font-semibold text-lg mb-2">{s.title}</h3>
              <p className="text-muted-foreground text-sm">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 lg:px-12 py-8 border-t border-border/50 text-center text-sm text-muted-foreground">
        <p>© {new Date().getFullYear()} Legacy Locker. Secure your digital legacy.</p>
      </footer>
    </div>
  );
}
