import { Modal } from "@mantine/core";
import type { CreateStavkaRequest } from "@lexsuite/shared";
import { ReceiptForm } from "../forms/receipt.form";

export interface ReceiptModalProps {
  onSave: (data: CreateStavkaRequest) => Promise<void>;
  onClose: () => void;
}

export const ReceiptModal = ({ onSave, onClose }: ReceiptModalProps) => {
  return (
    <Modal opened onClose={onClose} title="Nova stavka troskovnika">
      <ReceiptForm onSave={onSave} onCancel={onClose} />
    </Modal>
  );
};
