
-- Create enum for app roles
CREATE TYPE public.app_role AS ENUM ('admin', 'user', 'nominee');

-- Create enum for asset types
CREATE TYPE public.asset_type AS ENUM ('document', 'password', 'financial', 'message', 'emergency_contact');

-- Create enum for nominee status
CREATE TYPE public.nominee_status AS ENUM ('pending', 'accepted', 'rejected', 'active');

-- Create enum for access request status  
CREATE TYPE public.access_request_status AS ENUM ('pending', 'approved', 'rejected', 'auto_approved');

-- Timestamp update function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT,
  avatar_url TEXT,
  last_login_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- User roles table (separate from profiles per security guidelines)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL DEFAULT 'user',
  UNIQUE (user_id, role)
);

-- Inactivity settings
CREATE TABLE public.inactivity_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  inactivity_days INTEGER NOT NULL DEFAULT 90,
  notify_user BOOLEAN NOT NULL DEFAULT true,
  notify_nominees BOOLEAN NOT NULL DEFAULT true,
  auto_grant_access BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Nominees table
CREATE TABLE public.nominees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nominee_email TEXT NOT NULL,
  nominee_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  nominee_name TEXT NOT NULL,
  relationship TEXT,
  status nominee_status NOT NULL DEFAULT 'pending',
  access_granted BOOLEAN NOT NULL DEFAULT false,
  access_granted_at TIMESTAMP WITH TIME ZONE,
  invitation_token UUID DEFAULT gen_random_uuid(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Assets table
CREATE TABLE public.assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  asset_type asset_type NOT NULL,
  title TEXT NOT NULL,
  content JSONB NOT NULL DEFAULT '{}',
  notes TEXT,
  file_url TEXT,
  file_name TEXT,
  is_shared_with_nominees BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Access logs
CREATE TABLE public.access_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  target_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  details JSONB,
  ip_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Admin actions
CREATE TABLE public.admin_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  target_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  details JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Access requests (nominee requesting access)
CREATE TABLE public.access_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nominee_id UUID NOT NULL REFERENCES public.nominees(id) ON DELETE CASCADE,
  status access_request_status NOT NULL DEFAULT 'pending',
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMP WITH TIME ZONE,
  reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inactivity_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nominees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.access_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.access_requests ENABLE ROW LEVEL SECURITY;

-- Security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Auto-create profile + default role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''), NEW.email);
  
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');
  
  INSERT INTO public.inactivity_settings (user_id)
  VALUES (NEW.id);
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- RLS Policies

-- Profiles
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- User roles
CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage roles" ON public.user_roles FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Inactivity settings
CREATE POLICY "Users can manage own settings" ON public.inactivity_settings FOR ALL USING (auth.uid() = user_id);

-- Nominees
CREATE POLICY "Users can manage own nominees" ON public.nominees FOR ALL USING (auth.uid() = owner_id);
CREATE POLICY "Nominees can view their nominations" ON public.nominees FOR SELECT USING (auth.uid() = nominee_user_id);
CREATE POLICY "Admins can view all nominees" ON public.nominees FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update nominees" ON public.nominees FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));

-- Assets
CREATE POLICY "Users can manage own assets" ON public.assets FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Nominees can view shared assets" ON public.assets FOR SELECT USING (
  is_shared_with_nominees = true AND
  EXISTS (
    SELECT 1 FROM public.nominees
    WHERE nominees.owner_id = assets.user_id
    AND nominees.nominee_user_id = auth.uid()
    AND nominees.access_granted = true
  )
);

-- Access logs
CREATE POLICY "Users can view own logs" ON public.access_logs FOR SELECT USING (auth.uid() = user_id OR auth.uid() = target_user_id);
CREATE POLICY "Admins can view all logs" ON public.access_logs FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "System can insert logs" ON public.access_logs FOR INSERT WITH CHECK (true);

-- Admin actions
CREATE POLICY "Admins can manage actions" ON public.admin_actions FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Access requests
CREATE POLICY "Nominees can create requests" ON public.access_requests FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.nominees WHERE id = nominee_id AND nominee_user_id = auth.uid())
);
CREATE POLICY "Nominees can view own requests" ON public.access_requests FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.nominees WHERE id = nominee_id AND nominee_user_id = auth.uid())
);
CREATE POLICY "Admins can manage requests" ON public.access_requests FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Owners can view requests for their nominees" ON public.access_requests FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.nominees WHERE id = nominee_id AND owner_id = auth.uid())
);

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_inactivity_settings_updated_at BEFORE UPDATE ON public.inactivity_settings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_nominees_updated_at BEFORE UPDATE ON public.nominees FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_assets_updated_at BEFORE UPDATE ON public.assets FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Indexes
CREATE INDEX idx_profiles_user_id ON public.profiles(user_id);
CREATE INDEX idx_nominees_owner_id ON public.nominees(owner_id);
CREATE INDEX idx_nominees_nominee_user_id ON public.nominees(nominee_user_id);
CREATE INDEX idx_assets_user_id ON public.assets(user_id);
CREATE INDEX idx_assets_type ON public.assets(asset_type);
CREATE INDEX idx_access_logs_user_id ON public.access_logs(user_id);
CREATE INDEX idx_access_logs_created ON public.access_logs(created_at);

-- Storage bucket for document uploads
INSERT INTO storage.buckets (id, name, public) VALUES ('assets', 'assets', false);

CREATE POLICY "Users can upload own assets" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'assets' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can view own assets" ON storage.objects FOR SELECT USING (bucket_id = 'assets' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can delete own assets" ON storage.objects FOR DELETE USING (bucket_id = 'assets' AND auth.uid()::text = (storage.foldername(name))[1]);
