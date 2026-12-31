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
import { canManageUsers, roleLabel } from "@/lib/authz";
import { PERMISSIONS, defaultPermissions, permissionLabel, type Permission } from "@/lib/permissions";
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

  const fields = (
    <div className="space-y-3">
      <div>
        <Label htmlFor="person-name">Full name</Label>
        <Input id="person-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
      </div>
      <div>
        <Label htmlFor="person-email">Work email</Label>
        <Input id="person-email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="person-role">Role</Label>
          <Select
            id="person-role"
            value={form.role}
            onChange={(event) => {
              const role = event.target.value as Role;
              setForm({ ...form, role, permissions: defaultPermissions(role) });
            }}
          >
            <option value="staff">Staff</option>
            <option value="manager">Manager</option>
            <option value="admin">Admin</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="person-department">Department</Label>
          <Select
            id="person-department"
            value={form.department}
            onChange={(event) => setForm({ ...form, department: event.target.value })}
          >
            {DEPARTMENTS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <div>
        <Label htmlFor="person-title">Job title</Label>
        <Input id="person-title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
      </div>
      <div>
        <Label htmlFor="person-phone">Phone</Label>
        <Input id="person-phone" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
      </div>
      {!editing ? (
        <div>
          <Label htmlFor="person-password">Temporary password (optional)</Label>
          <Input
            id="person-password"
            type="password"
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
          />
          <p className="mt-1.5 text-xs text-ulo-ink/55">
            We email the new person a link to set their own password. A temporary
            password is only a fallback if the email does not reach them.
          </p>
        </div>
      ) : (
        <div>
          <Label htmlFor="person-status">Status</Label>
          <Select
            id="person-status"
            value={form.status}
            onChange={(event) => setForm({ ...form, status: event.target.value as UserStatus })}
          >
            <option value="active">Active</option>
            <option value="invited">Invited</option>
            <option value="disabled">Disabled</option>
          </Select>
        </div>
      )}
      <fieldset className="rounded-xl border border-ulo-line p-3">
        <legend className="px-1 text-sm font-medium text-ulo-ink">Permissions</legend>
        <div className="space-y-2">
          {PERMISSIONS.map((permission) => (
            <label key={permission.id} className="flex cursor-pointer items-start gap-2 text-sm text-ulo-ink">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 cursor-pointer accent-ulo-gold"
                aria-label={permission.label}
                checked={form.permissions.includes(permission.id)}
                onChange={() => togglePermission(permission.id)}
              />
              <span>
                <span className="font-medium">{permission.label}</span>
                <span className="block text-xs text-ulo-ink/60">{permission.description}</span>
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
          <h1 className="font-heading text-3xl font-semibold">Staffs</h1>
          <p className="mt-1 text-sm text-ulo-ink/65">The staff who make this house run.</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search staffs"
            aria-label="Search staffs"
            className="sm:w-56"
          />
          <Select
            aria-label="Department"
            value={department}
            onChange={(event) => setDepartment(event.target.value)}
            className="sm:w-44"
          >
            <option value="all">All departments</option>
            {DEPARTMENTS.map((item) => (
              <option key={item} value={item}>
                {item}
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
              Add staff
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
                  <Badge>{roleLabel(person.role)}</Badge>
                  <Badge tone="slate">{person.department}</Badge>
                  <Badge tone={person.status === "disabled" ? "red" : person.status === "invited" ? "amber" : "gold"}>
                    {person.status}
                  </Badge>
                </div>
                {admin ? (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {(person.permissions ?? []).length === 0 ? (
                      <span className="text-xs text-ulo-ink/50">Standard staff access</span>
                    ) : (
                      person.permissions.map((permission) => (
                        <Badge key={permission} tone="blue">
                          {permissionLabel(permission)}
                        </Badge>
                      ))
                    )}
                  </div>
                ) : null}
              </div>
            </div>
            <p className="mt-4 text-sm text-ulo-ink/70">{person.email}</p>
            <p className="text-sm text-ulo-ink/55">{person.phone || "No phone on file"}</p>
            {admin ? (
              <div className="mt-4 flex gap-2">
                <Button type="button" variant="secondary" onClick={() => openEdit(person)}>
                  Edit
                </Button>
                <Button type="button" variant="ghost" onClick={() => toggleStatus(person)}>
                  {person.status === "disabled" ? "Enable" : "Disable"}
                </Button>
              </div>
            ) : null}
          </motion.article>
        ))}
      </div>

      <Modal open={createOpen} title="Add staff" onClose={() => setCreateOpen(false)}>
        {fields}
        <div className="mt-4 flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={createPerson}>
            Create account
          </Button>
        </div>
      </Modal>

      <Modal open={Boolean(editing)} title="Edit staff" onClose={() => setEditing(null)}>
        {fields}
        {editing?.status === "invited" ? (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-ulo-line p-3">
            <p className="text-sm text-ulo-ink/70">
              This person has not set their password yet.
            </p>
            <Button type="button" variant="secondary" onClick={resendInvite}>
              Resend invite email
            </Button>
          </div>
        ) : null}
        <div className="mt-4">
          <Label htmlFor="reset-password">Reset password</Label>
          <div className="flex gap-2">
            <Input
              id="reset-password"
              type="password"
              value={resetPassword}
              onChange={(event) => setResetPassword(event.target.value)}
              placeholder="New temporary password"
            />
            <Button type="button" variant="secondary" onClick={resetPersonPassword}>
              Reset
            </Button>
          </div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => setEditing(null)}>
            Cancel
          </Button>
          <Button type="button" onClick={savePerson}>
            Save changes
          </Button>
        </div>
      </Modal>
    </div>
  );
}
