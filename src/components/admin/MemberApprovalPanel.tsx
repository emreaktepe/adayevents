import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../store/authStore';
import { memberService } from '../../services/memberService';
import { adminService } from '../../services/adminService';
import type { Member } from '../../types/member';
import Button from '../ui/Button';
import Loading from '../ui/Loading';
import RejectReasonModal from './RejectReasonModal';

interface MemberApprovalPanelProps {
  onStatsChange?: () => void;
}

const MemberApprovalPanel: React.FC<MemberApprovalPanelProps> = ({ onStatsChange }) => {
  const { user } = useAuthStore();
  const adminId = user?.id || '';
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [rejectTarget, setRejectTarget] = useState<string | null>(null);
  const [rejectBatch, setRejectBatch] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [detailMember, setDetailMember] = useState<Member | null>(null);
  const [adminNotes, setAdminNotes] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const data = await memberService.getPendingMembers();
      setMembers(data);
      setSelected(new Set());
    } catch (err) {
      console.error(err);
      toast.error('Üyeler yüklenemedi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const approveOne = async (id: string) => {
    setActionLoading(true);
    try {
      await memberService.approveMember(id, adminId);
      toast.success('Üye onaylandı.');
      await load();
      onStatsChange?.();
    } catch {
      toast.error('Onay başarısız.');
    } finally {
      setActionLoading(false);
    }
  };

  const approveSelected = async () => {
    if (selected.size === 0) return;
    setActionLoading(true);
    try {
      await adminService.batchApproveMembers([...selected], adminId);
      toast.success(`${selected.size} üye onaylandı.`);
      await load();
      onStatsChange?.();
    } catch {
      toast.error('Toplu onay başarısız.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (reason: string) => {
    setActionLoading(true);
    try {
      if (rejectBatch) {
        await adminService.batchRejectMembers([...selected], reason);
        toast.success(`${selected.size} üye reddedildi.`);
      } else if (rejectTarget) {
        await memberService.rejectMember(rejectTarget, reason);
        toast.success('Üye reddedildi.');
      }
      setRejectTarget(null);
      setRejectBatch(false);
      await load();
      onStatsChange?.();
    } catch {
      toast.error('Red işlemi başarısız.');
    } finally {
      setActionLoading(false);
    }
  };

  const saveNotes = async () => {
    if (!detailMember) return;
    try {
      await adminService.updateMemberAdminNotes(detailMember.id, adminNotes);
      toast.success('Not kaydedildi.');
      setDetailMember(null);
      await load();
    } catch {
      toast.error('Not kaydedilemedi.');
    }
  };

  if (loading) return <Loading />;

  return (
    <div className="space-y-4">
      {members.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={approveSelected} disabled={selected.size === 0 || actionLoading}>
            Seçilenleri Onayla ({selected.size})
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setRejectBatch(true)}
            disabled={selected.size === 0}
          >
            Seçilenleri Reddet
          </Button>
        </div>
      )}

      {members.length === 0 ? (
        <p className="text-gray-500 text-sm">Bekleyen üyelik başvurusu yok.</p>
      ) : (
        <div className="space-y-3">
          {members.map((m) => (
            <div key={m.id} className="bg-white rounded-xl border border-gray-200 p-4">
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={selected.has(m.id)}
                  onChange={() => toggleSelect(m.id)}
                  className="mt-1 rounded border-gray-300"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900">{m.full_name}</p>
                  <p className="text-sm text-gray-500">
                    {m.phone || '—'} · {m.city || '—'}
                  </p>
                  {m.bio && <p className="text-sm text-gray-600 mt-1">{m.bio}</p>}
                  {m.admin_notes && (
                    <p className="text-xs text-amber-700 mt-1 bg-amber-50 rounded px-2 py-1 inline-block">
                      Not: {m.admin_notes}
                    </p>
                  )}
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <Button size="sm" variant="outline" onClick={() => { setDetailMember(m); setAdminNotes(m.admin_notes || ''); }}>
                    Detay
                  </Button>
                  <Button size="sm" onClick={() => approveOne(m.id)} disabled={actionLoading}>
                    Onayla
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setRejectTarget(m.id)}>
                    Reddet
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <RejectReasonModal
        open={!!rejectTarget || rejectBatch}
        title={rejectBatch ? 'Seçilen Üyeleri Reddet' : 'Üyelik Reddi'}
        onClose={() => { setRejectTarget(null); setRejectBatch(false); }}
        onConfirm={handleReject}
        loading={actionLoading}
      />

      {detailMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6">
            <h3 className="font-bold text-lg">{detailMember.full_name}</h3>
            <p className="text-sm text-gray-500 mt-1">{detailMember.phone} · {detailMember.city}</p>
            {detailMember.bio && <p className="text-sm mt-3">{detailMember.bio}</p>}
            <label className="block text-sm font-medium mt-4 mb-1">Admin Notu</label>
            <textarea
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border rounded-lg text-sm"
            />
            <div className="flex justify-end gap-2 mt-4">
              <Button variant="outline" onClick={() => setDetailMember(null)}>Kapat</Button>
              <Button onClick={saveNotes}>Notu Kaydet</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MemberApprovalPanel;
