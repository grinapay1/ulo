"use client";

import { useActionState, useState } from "react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/field";
import { PushSettings } from "@/components/profile/push-settings";
import { changePasswordAction, type AuthFormState } from "@/lib/actions/auth";
import { updateProfileAction } from "@/lib/actions/users";
import { useI18n } from "@/lib/i18n/client";
import type { PublicUser, SessionUser } from "@/lib/types";

export function ProfilePanel({ user, profile }: { user: SessionUser; profile: PublicUser }) {
  const { t } = useI18n();
  const [name, setName] = useState(profile.name);
  const [title, setTitle] = useState(profile.title);
  const [phone, setPhone] = useState(profile.phone);
  const [state, action, pending] = useActionState<AuthFormState, FormData>(changePasswordAction, undefined);

  async function saveProfile() {
    const result = await updateProfileAction({ name, title, phone });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(result.message);
  }

  return (
    <div className="space-y-5 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="font-heading text-3xl font-semibold">{t.profile.title}</h1>
        <p className="mt-1 text-sm text-ulo-ink/65">{t.profile.subtitle}</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-ulo-line bg-ulo-card p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <Avatar name={profile.name} size="lg" />
            <div>
              <p className="font-heading text-lg font-semibold">{profile.name}</p>
              <p className="text-sm text-ulo-ink/60">{profile.email}</p>
              <div className="mt-2 flex gap-2">
                <Badge>{t.common.roles[user.role]}</Badge>
                <Badge tone="slate">
                  {t.people.departments[profile.department.toLowerCase() as keyof typeof t.people.departments] ??
                    profile.department}
                </Badge>
              </div>
            </div>
          </div>
          <div className="mt-5 space-y-3">
            <div>
              <Label htmlFor="profile-name">{t.profile.fullName}</Label>
              <Input id="profile-name" value={name} onChange={(event) => setName(event.target.value)} />
            </div>
            <div>
              <Label htmlFor="profile-title">{t.profile.jobTitle}</Label>
              <Input id="profile-title" value={title} onChange={(event) => setTitle(event.target.value)} />
            </div>
            <div>
              <Label htmlFor="profile-phone">{t.profile.phone}</Label>
              <Input id="profile-phone" value={phone} onChange={(event) => setPhone(event.target.value)} />
            </div>
            <Button type="button" onClick={saveProfile}>
              {t.profile.saveProfile}
            </Button>
          </div>
        </section>
        <section className="rounded-2xl border border-ulo-line bg-ulo-card p-5 shadow-sm">
          <h2 className="font-heading text-lg font-semibold">{t.profile.changePassword}</h2>
          <form action={action} className="mt-4 space-y-3">
            <div>
              <Label htmlFor="currentPassword">{t.profile.currentPassword}</Label>
              <Input id="currentPassword" name="currentPassword" type="password" required />
            </div>
            <div>
              <Label htmlFor="newPassword">{t.profile.newPassword}</Label>
              <Input id="newPassword" name="newPassword" type="password" required />
            </div>
            <div>
              <Label htmlFor="confirmPassword">{t.profile.confirmPassword}</Label>
              <Input id="confirmPassword" name="confirmPassword" type="password" required />
            </div>
            {state?.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
            {state?.success ? <p className="text-sm text-ulo-gold">{state.success}</p> : null}
            <Button type="submit" disabled={pending}>
              {pending ? t.profile.updating : t.profile.updatePassword}
            </Button>
          </form>
        </section>
      </div>
      <PushSettings />
    </div>
  );
}
