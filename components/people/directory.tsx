"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { createUserAction, resendInviteAction, resetUserPasswordAction, setUserStatusAction, updateUserAction } from "@/lib/actions/users";
import { canManageUsers } from "@/lib/authz";
import { useI18n } from "@/lib/i18n/client";
import { PERMISSIONS, defaultPermissions, type Permission } from "@/lib/permissions";
import { DEPARTMENTS, type PublicUser, type Role, type SessionUser, type UserStatus } from "@/lib/types";

const emptyCreate = {
  name: "",
  email: "",
  role: "staff" as Role,
  title: "",
  department: "Operations",
  phone: "",
  password: "",
  permissions: defaultPermissions("staff"),
  status: "invited" as UserStatus,
};

export function PeopleDirectory({ user, people }: { user: SessionUser; people: PublicUser[] }) {
  const { t } = useI18n();
  const router = useRouter();
  const admin = canManageUsers(user);
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<PublicUser | null>(null);
  const [form, setForm] = useState(emptyCreate);
  const [resetPassword, setResetPassword] = useState("");

  const visible = useMemo(() => {
    return people.filter((person) => {
      const matchesQuery = `${person.name} ${person.email} ${person.title}`.toLowerCase().includes(query.toLowerCase());
      const matchesDepartment = department === "all" || person.department === department;
      return matchesQuery && matchesDepartment;
    });
  }, [people, query, department]);

  async function createPerson() {
    const result = await createUserAction(form);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(result.message);
    setCreateOpen(false);
    router.refresh();
  }

  async function savePerson() {
    if (!editing) return;
    const result = await updateUserAction({
      id: editing.id,
      name: form.name,
      email: form.email,
      role: form.role,
      title: form.title,
      department: form.department,
      phone: form.phone,
      status: form.status,
      permissions: form.permissions,
    });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(result.message);
    setEditing(null);
    router.refresh();
  }

  async function resendInvite() {
    if (!editing) return;
    const result = await resendInviteAction(editing.id);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(result.message);
    router.refresh();
  }

  async function resetPersonPassword() {
    if (!editing) return;
    const result = await resetUserPasswordAction(editing.id, resetPassword);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(result.message);
    setResetPassword("");
  }

  async function toggleStatus(person: PublicUser) {
    const result = await setUserStatusAction(person.id, person.status === "disabled" ? "active" : "disabled");
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(result.message);
    router.refresh();
  }

  function openEdit(person: PublicUser) {
    setEditing(person);
    setForm({
      name: person.name,
      email: person.email,
      role: person.role,
      title: person.title,
      department: person.department,
      phone: person.phone,
      password: "",
      permissions: person.permissions ?? defaultPermissions(person.role),
      status: person.status,
    });
    setResetPassword("");
  }

  function togglePermission(permission: Permission) {
    setForm((current) => ({
      ...current,
      permissions: current.permissions.includes(permission)
        ? current.permissions.filter((item) => item !== permission)
        : [...current.permissions, permission],
    }));
  }

  const deptLabel = (department: string) =>
    t.people.departments[department.toLowerCase() as keyof typeof t.people.departments] ?? department;

  const fields = (
    <div className="space-y-3">
      <div>
        <Label htmlFor="person-name">{t.people.fields.fullName}</Label>
        <Input id="person-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
      </div>
      <div>
        <Label htmlFor="person-email">{t.people.fields.workEmail}</Label>
        <Input id="person-email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="person-role">{t.people.fields.role}</Label>
          <Select
            id="person-role"
            value={form.role}
            onChange={(event) => {
              const role = event.target.value as Role;
              setForm({ ...form, role, permissions: defaultPermissions(role) });
            }}
          >
            <option value="staff">{t.common.roles.staff}</option>
            <option value="manager">{t.common.roles.manager}</option>
            <option value="admin">{t.common.roles.admin}</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="person-department">{t.people.fields.department}</Label>
          <Select
            id="person-department"
            value={form.department}
            onChange={(event) => setForm({ ...form, department: event.target.value })}
          >
            {DEPARTMENTS.map((item) => (
              <option key={item} value={item}>
                {deptLabel(item)}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <div>
        <Label htmlFor="person-title">{t.people.fields.jobTitle}</Label>
        <Input id="person-title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
      </div>
      <div>
        <Label htmlFor="person-phone">{t.people.fields.phone}</Label>
        <Input id="person-phone" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
      </div>
      {!editing ? (
        <div>
          <Label htmlFor="person-password">{t.people.fields.temporaryPassword}</Label>
          <Input
            id="person-password"
            type="password"
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
          />
          <p className="mt-1.5 text-xs text-ulo-ink/55">{t.people.fields.temporaryPasswordHint}</p>
        </div>
      ) : (
        <div>
          <Label htmlFor="person-status">{t.people.fields.status}</Label>
          <Select
            id="person-status"
            value={form.status}
            onChange={(event) => setForm({ ...form, status: event.target.value as UserStatus })}
          >
            <option value="active">{t.people.status.active}</option>
            <option value="invited">{t.people.status.invited}</option>
            <option value="disabled">{t.people.status.disabled}</option>
          </Select>
        </div>
      )}
      <fieldset className="rounded-xl border border-ulo-line p-3">
        <legend className="px-1 text-sm font-medium text-ulo-ink">{t.people.permissions.legend}</legend>
        <div className="space-y-2">
          {PERMISSIONS.map((permission) => (
            <label key={permission.id} className="flex cursor-pointer items-start gap-2 text-sm text-ulo-ink">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 cursor-pointer accent-ulo-gold"
                aria-label={t.people.permissions[permission.id].label}
                checked={form.permissions.includes(permission.id)}
                onChange={() => togglePermission(permission.id)}
              />
              <span>
                <span className="font-medium">{t.people.permissions[permission.id].label}</span>
                <span className="block text-xs text-ulo-ink/60">{t.people.permissions[permission.id].description}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );

  return (
    <div className="space-y-5 p-4 sm:p-6 lg:p-8">
      <motion.div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div>
          <h1 className="font-heading text-3xl font-semibold">{t.people.title}</h1>
          <p className="mt-1 text-sm text-ulo-ink/65">{t.people.subtitle}</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t.people.searchPlaceholder}
            aria-label={t.people.searchLabel}
            className="sm:w-56"
          />
          <Select
            aria-label={t.people.departmentLabel}
            value={department}
            onChange={(event) => setDepartment(event.target.value)}
            className="sm:w-44"
          >
            <option value="all">{t.people.allDepartments}</option>
            {DEPARTMENTS.map((item) => (
              <option key={item} value={item}>
                {deptLabel(item)}
              </option>
            ))}
          </Select>
          {admin ? (
            <Button
              type="button"
              onClick={() => {
                setForm(emptyCreate);
                setCreateOpen(true);
              }}
            >
              <Plus size={16} />
              {t.people.addStaff}
            </Button>
          ) : null}
        </div>
      </motion.div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visible.map((person, index) => (
          <motion.article
            key={person.id}
            className="rounded-2xl border border-ulo-line bg-ulo-card p-5 shadow-sm"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.03 }}
          >
            <div className="flex items-start gap-3">
              <Avatar name={person.name} size="lg" />
              <div className="min-w-0 flex-1">
                <Link href={`/people/${person.id}`} className="cursor-pointer font-heading text-lg font-semibold hover:text-ulo-gold">
                  {person.name}
                </Link>
                <p className="text-sm text-ulo-ink/60">{person.title}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Badge>{t.common.roles[person.role]}</Badge>
                  <Badge tone="slate">{deptLabel(person.department)}</Badge>
                  <Badge tone={person.status === "disabled" ? "red" : person.status === "invited" ? "amber" : "gold"}>
                    {t.people.status[person.status]}
                  </Badge>
                </div>
                {admin ? (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {(person.permissions ?? []).length === 0 ? (
                      <span className="text-xs text-ulo-ink/50">{t.people.permissions.standardAccess}</span>
                    ) : (
                      person.permissions.map((permission) => (
                        <Badge key={permission} tone="blue">
                          {t.people.permissions[permission].label}
                        </Badge>
                      ))
                    )}
                  </div>
                ) : null}
              </div>
            </div>
            <p className="mt-4 text-sm text-ulo-ink/70">{person.email}</p>
            <p className="text-sm text-ulo-ink/55">{person.phone || t.people.noPhone}</p>
            {admin ? (
              <div className="mt-4 flex gap-2">
                <Button type="button" variant="secondary" onClick={() => openEdit(person)}>
                  {t.common.edit}
                </Button>
                <Button type="button" variant="ghost" onClick={() => toggleStatus(person)}>
                  {person.status === "disabled" ? t.people.enable : t.people.disable}
                </Button>
              </div>
            ) : null}
          </motion.article>
        ))}
      </div>

      <Modal open={createOpen} title={t.people.addStaff} onClose={() => setCreateOpen(false)}>
        {fields}
        <div className="mt-4 flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
            {t.common.cancel}
          </Button>
          <Button type="button" onClick={createPerson}>
            {t.people.createAccount}
          </Button>
        </div>
      </Modal>

      <Modal open={Boolean(editing)} title={t.people.editStaff} onClose={() => setEditing(null)}>
        {fields}
        {editing?.status === "invited" ? (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-ulo-line p-3">
            <p className="text-sm text-ulo-ink/70">{t.people.invitedNote}</p>
            <Button type="button" variant="secondary" onClick={resendInvite}>
              {t.people.resendInvite}
            </Button>
          </div>
        ) : null}
        <div className="mt-4">
          <Label htmlFor="reset-password">{t.people.resetPassword}</Label>
          <div className="flex gap-2">
            <Input
              id="reset-password"
              type="password"
              value={resetPassword}
              onChange={(event) => setResetPassword(event.target.value)}
              placeholder={t.people.newTemporaryPassword}
            />
            <Button type="button" variant="secondary" onClick={resetPersonPassword}>
              {t.people.reset}
            </Button>
          </div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => setEditing(null)}>
            {t.common.cancel}
          </Button>
          <Button type="button" onClick={savePerson}>
            {t.people.saveChanges}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
