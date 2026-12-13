import { theme } from "../../utils/theme";
import { Table, Badge, Button, Text } from "@mantine/core";
import type { Klijent } from "@lexsuite/shared";

export const TIP_LABEL: Record<string, string> = {
  fizicka: "Fizicka osoba",
  pravna: "Pravna osoba",
};

export interface ClientsTableProps {
  klijenti: Klijent[];
  onSelect: (id: string) => void;
  onDelete: (id: string, e: React.MouseEvent) => void;
}

export const ClientsTable = ({
  klijenti,
  onSelect,
  onDelete,
}: ClientsTableProps) => {
  return (
    <Table>
      <Table.Thead>
        <Table.Tr>
          <Table.Th>Naziv</Table.Th>
          <Table.Th>Tip</Table.Th>
          <Table.Th>OIB</Table.Th>
          <Table.Th>Email</Table.Th>
          <Table.Th>Telefon</Table.Th>
          <Table.Th></Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {klijenti.map((k) => (
          <Table.Tr
            key={k.id}
            style={{ cursor: "pointer" }}
            onClick={() => onSelect(k.id)}
          >
            <Table.Td fw={500}>{k.naziv}</Table.Td>
            <Table.Td>
              <Badge variant="light" color="gray" size="sm">
                {TIP_LABEL[k.tip] || k.tip}
              </Badge>
            </Table.Td>
            <Table.Td>
              <Text
                size="sm"
                c={k.oib ? "var(--ink)" : "dimmed"}
                ff="monospace"
              >
                {k.oib || "\u2014"}
              </Text>
            </Table.Td>
            <Table.Td>
              <Text size="sm" c="dimmed">
                {k.email || "\u2014"}
              </Text>
            </Table.Td>
            <Table.Td>
              <Text size="sm" c="dimmed">
                {k.telefon || "\u2014"}
              </Text>
            </Table.Td>
            <Table.Td>
              <Button
                size="compact-sm"
                variant="light"
                color="red"
                onClick={(e) => onDelete(k.id, e)}
              >
                Brisi
              </Button>
            </Table.Td>
          </Table.Tr>
        ))}
      </Table.Tbody>
    </Table>
  );
};
