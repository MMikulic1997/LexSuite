import { Table, Badge, Button, Text } from "@mantine/core";
import { getStrankeOrder } from "../../utils/strankeUtils";
import DatumBox from "../DatumBox";
import type { Rok } from "@lexsuite/shared";

interface RokPredmetLike {
  stranka: { ime: string; uloga: string };
  protustranka: { ime: string };
  stranaUmjesaca: string;
}

export const VRSTA_LABEL: Record<string, string> = {
  rociste: "Rociste",
  sastanak: "Sastanak",
  ostalo: "Ostalo",
  procesni: "Procesni rok",
};

export const rokPredmetView = (p: Rok["predmet"]): RokPredmetLike => {
  return {
    stranka: {
      ime: p?.strankaIme || "",
      uloga: p?.strankaUloga || "Ostalo",
    },
    protustranka: { ime: p?.protustrankaIme || "" },
    stranaUmjesaca: p?.stranaUmjesaca || "tuzitelj",
  };
};

export interface ScheduleBookTableProps {
  rokovi: Rok[];
  macroTip: string;
  membersMap: Record<string, string>;
  onSelectPredmet: (id: string) => void;
}

export const ScheduleBookTable = ({
  rokovi,
  macroTip,
  membersMap,
  onSelectPredmet,
}: ScheduleBookTableProps) => {
  const isRokovi = macroTip === "rokovi";
  const isRocista = macroTip === "rociste_sastanak";

  return (
    <Table>
      <Table.Thead>
        <Table.Tr>
          <Table.Th w={72}>Datum</Table.Th>
          {!isRokovi && <Table.Th w={64}>Vrijeme</Table.Th>}
          <Table.Th>Predmet</Table.Th>
          <Table.Th>Naziv</Table.Th>
          {!isRokovi && !isRocista && <Table.Th w={100}>Vrsta</Table.Th>}
          {!isRokovi && <Table.Th>Lokacija</Table.Th>}
          <Table.Th>Zaduzena osoba</Table.Th>
          <Table.Th w={90}></Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {rokovi.map((r) => {
          const isProc = r.vrstaRoka === "procesni";
          const zaduzenaIme =
            membersMap[r.zaduzenaOsoba] || r.zaduzenaOsoba || "\u2014";
          return (
            <Table.Tr key={r.id} style={{ opacity: r.dovrseno ? 0.45 : 1 }}>
              <Table.Td>
                <DatumBox iso={r.datum} />
              </Table.Td>

              {!isRokovi && (
                <Table.Td>
                  <Text
                    size="sm"
                    c={!isProc && r.vrijeme ? "var(--ink)" : "dimmed"}
                  >
                    {isProc ? "\u2014" : r.vrijeme || "\u2014"}
                  </Text>
                </Table.Td>
              )}

              <Table.Td>
                <Text size="xs" fw={500} className="oznaka">
                  {r.predmet?.oznaka}
                </Text>
                {(() => {
                  const { lijevo, desno } = getStrankeOrder(
                    rokPredmetView(r.predmet),
                  );
                  return (
                    <Text size="xs" c="dimmed" mt={2}>
                      {lijevo.ime}
                      {desno.ime ? ` c/a ${desno.ime}` : ""}
                    </Text>
                  );
                })()}
              </Table.Td>

              <Table.Td>
                <Text fw={500}>{r.naziv}</Text>
                {r.napomena && (
                  <Text size="xs" c="dimmed" mt={2}>
                    {r.napomena}
                  </Text>
                )}
              </Table.Td>

              {!isRokovi && !isRocista && (
                <Table.Td>
                  <Badge
                    variant="light"
                    color={isProc ? "blue" : "gray"}
                    size="sm"
                  >
                    {VRSTA_LABEL[r.vrstaRoka] || r.vrstaRoka}
                  </Badge>
                </Table.Td>
              )}

              {!isRokovi && (
                <Table.Td>
                  <Text
                    size="sm"
                    c={!isProc && r.lokacija ? "var(--ink)" : "dimmed"}
                  >
                    {isProc ? "\u2014" : r.lokacija || "\u2014"}
                  </Text>
                </Table.Td>
              )}

              <Table.Td>
                <Text size="sm" c={r.zaduzenaOsoba ? "var(--ink)" : "dimmed"}>
                  {zaduzenaIme}
                </Text>
              </Table.Td>

              <Table.Td>
                <Button
                  size="compact-sm"
                  variant="subtle"
                  onClick={() => onSelectPredmet(r.predmet!.id)}
                >
                  Otvori &rarr;
                </Button>
              </Table.Td>
            </Table.Tr>
          );
        })}
      </Table.Tbody>
    </Table>
  );
};
