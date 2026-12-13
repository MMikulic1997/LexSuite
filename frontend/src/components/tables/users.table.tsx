import { useState } from "react";
import { Table, Badge, Button, Text, Group, NativeSelect, Switch } from "@mantine/core";
import { apiFetch } from "../../api";
import type { User, UserRole } from "@lexsuite/shared";

const ALL_ROLE_OPTIONS = [
  { value: "admin", label: "Admin" },
  { value: "odvjetnik", label: "Odvjetnik" },
  { value: "vjezbenik", label: "Vjezbenik" },
  { value: "administracija", label: "Administracija" },
];

const RoleSelect = ({
  userId,
  role,
  onUpdate,
}: {
  userId: string;
  role: UserRole;
  onUpdate: (user: User) => void;
}) => {
  const [saving, setSaving] = useState(false);

  const change = async (value: string) => {
    setSaving(true);
    try {
      const res = await apiFetch(`/api/users/${userId}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: value }),
      });
      if (res.ok) onUpdate(await res.json());
    } finally {
      setSaving(false);
    }
  };

  return (
    <NativeSelect
      value={role}
      onChange={(e) => change(e.currentTarget.value)}
      disabled={saving}
      data={ALL_ROLE_OPTIONS}
      size="xs"
      style={{ opacity: saving ? 0.6 : 1, maxWidth: 160 }}
    />
  );
};

const StatusToggle = ({
  userId,
  isActive,
  onToggle,
}: {
  userId: string;
  isActive: boolean;
  onToggle: (user: User) => void;
}) => {
  const [saving, setSaving] = useState(false);

  const toggle = async () => {
    setSaving(true);
    try {
      const res = await apiFetch(`/api/users/${userId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !isActive }),
      });
      if (res.ok) onToggle(await res.json());
    } finally {
      setSaving(false);
    }
  };

  return (
    <Switch
      checked={isActive}
      onChange={toggle}
      disabled={saving}
      label={isActive ? "Aktivan" : "Neaktivan"}
      size="sm"
      color="green"
      style={{ opacity: saving ? 0.6 : 1 }}
    />
  );
};

export interface UsersTableProps {
  users: User[];
  onUpdate: (user: User) => void;
  onDelete: (user: User) => void;
}

export const UsersTable = ({
  users,
  onUpdate,
  onDelete,
}: UsersTableProps) => {
  return (
    <Table highlightOnHover>
      <Table.Thead>
        <Table.Tr>
          <Table.Th>Ime i prezime</Table.Th>
          <Table.Th>Email</Table.Th>
          <Table.Th>Uloga</Table.Th>
          <Table.Th>Status</Table.Th>
          <Table.Th></Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {users.map((u) => (
          <Table.Tr key={u.id}>
            <Table.Td>
              <Group gap="xs">
                <Text fw={500} size="sm">
                  {u.name || "\u2014"}
                </Text>
                {u.isOwner && (
                  <Badge variant="outline" color="blue" size="xs">
                    Vlasnik
                  </Badge>
                )}
              </Group>
            </Table.Td>
            <Table.Td>
              <Text size="sm" c="dimmed">
                {u.email}
              </Text>
            </Table.Td>
            <Table.Td>
              {u.isOwner ? (
                <Text size="sm" c="dimmed">
                  Admin
                </Text>
              ) : (
                <RoleSelect userId={u.id} role={u.role} onUpdate={onUpdate} />
              )}
            </Table.Td>
            <Table.Td>
              <StatusToggle
                userId={u.id}
                isActive={u.isActive}
                onToggle={onUpdate}
              />
            </Table.Td>
            <Table.Td>
              {!u.isOwner && (
                <Button
                  size="compact-sm"
                  variant="light"
                  color="red"
                  onClick={() => onDelete(u)}
                >
                  Obrisi
                </Button>
              )}
            </Table.Td>
          </Table.Tr>
        ))}
      </Table.Tbody>
    </Table>
  );
};
