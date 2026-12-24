import { Modal } from "./Modal";

type DoneConfirmModalProps = {
  title: string;
  onConfirm: () => void;
  onCancel: () => void;
};

export const DoneConfirmModal = ({ title, onConfirm, onCancel }: DoneConfirmModalProps) => (
  <Modal id="done-confirm-modal" labelledBy="done-confirm-heading" className="confirm-dialog" onClose={onCancel}>
    <h2 id="done-confirm-heading">Mark {title} as done?</h2>
    <div className="confirm-dialog__actions">
      <button id="confirm-done-no" className="confirm-button confirm-button--ghost" type="button" onClick={onCancel}>
        Not yet
      </button>
      <button id="confirm-done-yes" className="confirm-button" type="button" data-autofocus onClick={onConfirm}>
        Mark as done
      </button>
    </div>
  </Modal>
);
