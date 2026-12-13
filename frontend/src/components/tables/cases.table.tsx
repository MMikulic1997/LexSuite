import { Table, Badge, Text, Anchor } from "@mantine/core";
import { getStrankeOrder } from "../../utils/strankeUtils";
import type { Predmet } from "@lexsuite/shared";

export interface CasesTableProps {
  predmeti: Predmet[];
  onSelectPredmet: (id: string) => void;
  onSelectKlijent: (id: string) => void;
}

export const CasesTable = ({
  predmeti,
  onSelectPredmet,
  onSelectKlijent,
}: CasesTableProps) => {
  return (
    <Table>
      <Table.Thead>
        <Table.Tr>
          <Table.Th>Oznaka</Table.Th>
          <Table.Th>Naziv predmeta</Table.Th>
          <Table.Th>Stranke</Table.Th>
          <Table.Th>Klijent</Table.Th>
          <Table.Th>Uloga</Table.Th>
          <Table.Th>Sud</Table.Th>
          <Table.Th>Status</Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {predmeti.map((p) => (
          <Table.Tr
            key={p.id}
            style={{ cursor: "pointer" }}
            onClick={() => onSelectPredmet(p.id)}
          >
            <Table.Td>
              <Text fw={500} size="sm" className="oznaka">
                {p.oznaka}
              </Text>
              {p.poslovniBroj && (
                <Text size="xs" c="dimmed" mt={2}>
                  {p.poslovniBroj}
                </Text>
              )}
            </Table.Td>
            <Table.Td>
              <Text size="sm" c={p.nazivPredmeta ? undefined : "dimmed"}>
                {p.nazivPredmeta || "\u2014"}
              </Text>
            </Table.Td>
            <Table.Td>
              {p.vrsta === "SPORNI" ? (
                (() => {
                  const { lijevo, desno } = getStrankeOrder(p);
                  return (
                    <>
                      <Text size="sm">
                        {lijevo.ime}
                        {lijevo.uloga && (
                          <Text span size="xs" c="dimmed" ml={5}>
                            {"\u00B7"} {lijevo.uloga}
                          </Text>
                        )}
                      </Text>
                      {desno.ime && (
                        <Text size="xs" c="dimmed" mt={2}>
                          c/a {desno.ime}
                        </Text>
                      )}
                    </>
                  );
                })()
              ) : (
                <Text size="sm">{p.stranka?.ime}</Text>
              )}
            </Table.Td>
            <Table.Td>
              {p.klijent ? (
                <Anchor
                  size="sm"
                  fw={500}
                  c="var(--gold)"
                  underline="always"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectKlijent(p.klijent!.id);
                  }}
                >
                  {p.klijent.naziv}
                </Anchor>
              ) : (
                <Text size="sm" c="dimmed">
                  {"\u2014"}
                </Text>
              )}
            </Table.Td>
            <Table.Td>
              <Text size="xs" c="dimmed">
                {p.klijent ? p.ulogaKlijenta || "\u2014" : "\u2014"}
              </Text>
            </Table.Td>
            <Table.Td>
              <Text size="sm" c="dimmed">
                {p.sud || "\u2014"}
              </Text>
            </Table.Td>
            <Table.Td>
              <Badge
                variant="light"
                color={
                  p.status === "aktivan"
                    ? "green"
                    : p.status === "zatvoren"
                      ? "red"
                      : "gray"
                }
                size="sm"
              >
                {p.status}
              </Badge>
            </Table.Td>
          </Table.Tr>
        ))}
      </Table.Tbody>
    </Table>
  );
};
