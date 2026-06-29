import React, { useState } from 'react';
import Button from '../ui/Button';

interface RejectReasonModalProps {
  open: boolean;
  title?: string;
  label?: string;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  loading?: boolean;
}

const RejectReasonModal: React.FC<RejectReasonModalProps> = ({
  open,
  title = 'Red Sebebi',
  label = 'Lütfen red sebebini yazın',
  onClose,
  onConfirm,
  loading,
}) => {
  const [reason, setReason] = useState('');

  if (!open) return null;

  const handleConfirm = () => {
    if (!reason.trim()) return;
    onConfirm(reason.trim());
    setReason('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
        <h3 className="font-display text-lg font-bold text-gray-900">{title}</h3>
        <p className="text-sm text-gray-500 mt-1">{label}</p>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={4}
          className="w-full mt-4 px-3 py-2 border border-gray-200 rounded-lg text-sm"
          placeholder="Red sebebi..."
        />
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={onClose} disabled={loading}>
            İptal
          </Button>
          <Button onClick={handleConfirm} disabled={loading || !reason.trim()}>
            Reddet
          </Button>
        </div>
      </div>
    </div>
  );
};

export default RejectReasonModal;
