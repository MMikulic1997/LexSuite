import { Modal } from "@mantine/core";
import { ClientForm } from "../forms/client.form";
import type { ClientFormData } from "../forms/client.form";

export interface ClientModalProps {
  initialData?: ClientFormData | null;
  onSave: (data: ClientFormData) => Promise<void>;
  onClose: () => void;
}

export const ClientModal = ({
  initialData,
  onSave,
  onClose,
}: ClientModalProps) => {
  return (
    <Modal
      opened
      onClose={onClose}
      title={initialData ? "Uredi klijenta" : "Novi klijent"}
    >
      <ClientForm
        initialData={initialData}
        onSave={onSave}
        onCancel={onClose}
      />
    </Modal>
  );
};
