import { Modal } from "@mantine/core";
import { CaseForm } from "../forms/case.form";
import type { CaseInitialData } from "../forms/case.form";
import type { CreatePredmetRequest } from "@lexsuite/shared";

export interface CaseModalProps {
  onSave: (data: CreatePredmetRequest) => Promise<void>;
  onClose: () => void;
  initialData?: CaseInitialData;
}

export const CaseModal = ({ onSave, onClose, initialData }: CaseModalProps) => {
  return (
    <Modal opened onClose={onClose} title="Novi predmet" size={700}>
      <CaseForm onSave={onSave} onCancel={onClose} initialData={initialData} />
    </Modal>
  );
};
