import React, { useState, useEffect } from 'react';
import { DuesService } from '../../services/duesService';
import { DuesPeriod } from '../../types/dues';
import { Card } from '../ui/Card';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import { 
  Calendar, 
  Plus, 
  Edit, 
  Trash2, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  DollarSign,
  Clock,
  RefreshCw,
  Eye,
  Settings
} from 'lucide-react';

const DuesPeriodsManagement: React.FC = () => {
  const [duesPeriods, setDuesPeriods] = useState<DuesPeriod[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<DuesPeriod | null>(null);
  
  // Form state
  const [periodForm, setPeriodForm] = useState({
    year: new Date().getFullYear() + 1,
    amount: '',
    description: '',
    start_date: '',
    end_date: '',
    is_active: true
  });

  useEffect(() => {
    fetchDuesPeriods();
  }, []);

  useEffect(() => {
    // Clear messages after 5 seconds
    if (success || error) {
      const timer = setTimeout(() => {
        setSuccess(null);
        setError(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [success, error]);

  const fetchDuesPeriods = async () => {
    try {
      setLoading(true);
      const periods = await DuesService.getDuesPeriods();
      setDuesPeriods(periods);
    } catch (error: any) {
      console.error('Error fetching dues periods:', error);
      setError('Aidat dönemleri yüklenirken hata oluştu.');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setPeriodForm({
      year: new Date().getFullYear() + 1,
      amount: '',
      description: '',
      start_date: '',
      end_date: '',
      is_active: true
    });
  };

  const handleCreatePeriod = async () => {
    try {
      setActionLoading('create');
      
      if (!periodForm.amount || !periodForm.start_date || !periodForm.end_date) {
        throw new Error('Lütfen tüm gerekli alanları doldurun.');
      }

      await DuesService.createDuesPeriod({
        year: periodForm.year,
        amount: parseFloat(periodForm.amount),
        description: periodForm.description || `${periodForm.year} yılı aidat dönemi`,
        start_date: periodForm.start_date,
        end_date: periodForm.end_date,
        is_active: periodForm.is_active
      });

      setSuccess('Aidat dönemi başarıyla oluşturuldu.');
      setShowCreateModal(false);
      resetForm();
      await fetchDuesPeriods();
    } catch (error: any) {
      console.error('Error creating dues period:', error);
      setError(error.message || 'Aidat dönemi oluşturulurken hata oluştu.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleUpdatePeriod = async () => {
    if (!selectedPeriod) return;

    try {
      setActionLoading('update');
      
      if (!periodForm.amount || !periodForm.start_date || !periodForm.end_date) {
        throw new Error('Lütfen tüm gerekli alanları doldurun.');
      }

      await DuesService.updateDuesPeriod(selectedPeriod.id, {
        year: periodForm.year,
        amount: parseFloat(periodForm.amount),
        description: periodForm.description,
        start_date: periodForm.start_date,
        end_date: periodForm.end_date,
        is_active: periodForm.is_active
      });

      setSuccess('Aidat dönemi başarıyla güncellendi.');
      setShowEditModal(false);
      setSelectedPeriod(null);
      resetForm();
      await fetchDuesPeriods();
    } catch (error: any) {
      console.error('Error updating dues period:', error);
      setError(error.message || 'Aidat dönemi güncellenirken hata oluştu.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeletePeriod = async () => {
    if (!selectedPeriod) return;

    try {
      setActionLoading('delete');
      await DuesService.deleteDuesPeriod(selectedPeriod.id);
      setSuccess('Aidat dönemi başarıyla silindi.');
      setShowDeleteModal(false);
      setSelectedPeriod(null);
      await fetchDuesPeriods();
    } catch (error: any) {
      console.error('Error deleting dues period:', error);
      setError(error.message || 'Aidat dönemi silinirken hata oluştu.');
    } finally {
      setActionLoading(null);
    }
  };

  const openEditModal = (period: DuesPeriod) => {
    setSelectedPeriod(period);
    setPeriodForm({
      year: period.year,
      amount: period.amount.toString(),
      description: period.description || '',
      start_date: period.start_date,
      end_date: period.end_date,
      is_active: period.is_active
    });
    setShowEditModal(true);
  };

  const openDeleteModal = (period: DuesPeriod) => {
    setSelectedPeriod(period);
    setShowDeleteModal(true);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY'
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR');
  };

  const getStatusBadge = (period: DuesPeriod) => {
    if (period.is_active) {
      return (
        <Badge variant="success" className="flex items-center gap-1">
          <CheckCircle className="w-3 h-3" />
          Aktif
        </Badge>
      );
    } else {
      return (
        <Badge variant="secondary" className="flex items-center gap-1">
          <XCircle className="w-3 h-3" />
          Pasif
        </Badge>
      );
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-20 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Calendar className="w-6 h-6" />
            Aidat Dönemleri Yönetimi
          </h1>
          <p className="text-gray-600">Yıllık aidat dönemlerini oluşturun ve yönetin</p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            onClick={fetchDuesPeriods}
            variant="outline"
            leftIcon={<RefreshCw className="w-4 h-4" />}
          >
            Yenile
          </Button>
          <Button
            onClick={() => {
              resetForm();
              setShowCreateModal(true);
            }}
            leftIcon={<Plus className="w-4 h-4" />}
            className="bg-green-600 text-white hover:bg-green-700"
          >
            Yeni Dönem Oluştur
          </Button>
        </div>
      </div>

      {/* Error/Success Messages */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <XCircle className="w-5 h-5 text-red-500" />
            <span className="text-red-700">{error}</span>
          </div>
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-500" />
            <span className="text-green-700">{success}</span>
          </div>
        </div>
      )}

      {/* Periods List */}
      <Card className="overflow-hidden">
        <div className="p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Aidat Dönemleri</h2>
          
          {duesPeriods.length === 0 ? (
            <div className="text-center py-12">
              <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Henüz aidat dönemi yok</h3>
              <p className="text-gray-600 mb-4">İlk aidat döneminizi oluşturun</p>
              <Button
                onClick={() => {
                  resetForm();
                  setShowCreateModal(true);
                }}
                leftIcon={<Plus className="w-4 h-4" />}
                className="bg-green-600 text-white hover:bg-green-700"
              >
                Yeni Dönem Oluştur
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {duesPeriods.map((period) => (
                <div
                  key={period.id}
                  className="border border-gray-200 rounded-lg p-4 hover:border-gray-300 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <div className="p-2 bg-blue-100 rounded-lg">
                          <Calendar className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900">{period.year} Yılı</h3>
                          <p className="text-sm text-gray-600">{period.description}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-4 text-sm">
                        <div className="flex items-center gap-1 text-green-600">
                          <DollarSign className="w-4 h-4" />
                          <span className="font-semibold">{formatCurrency(period.amount)}</span>
                        </div>
                        
                        <div className="flex items-center gap-1 text-gray-600">
                          <Clock className="w-4 h-4" />
                          <span>{formatDate(period.start_date)} - {formatDate(period.end_date)}</span>
                        </div>
                        
                        {getStatusBadge(period)}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditModal(period)}
                        leftIcon={<Edit className="w-4 h-4" />}
                        className="text-blue-600 border-blue-200 hover:bg-blue-50"
                      >
                        Düzenle
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openDeleteModal(period)}
                        leftIcon={<Trash2 className="w-4 h-4" />}
                        className="text-red-600 border-red-200 hover:bg-red-50"
                      >
                        Sil
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* Create Period Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg">
            <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Plus className="w-5 h-5 text-green-600" />
              Yeni Aidat Dönemi Oluştur
            </h3>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Yıl *
                  </label>
                  <input
                    type="number"
                    value={periodForm.year}
                    onChange={(e) => setPeriodForm({...periodForm, year: parseInt(e.target.value)})}
                    min={new Date().getFullYear()}
                    max={new Date().getFullYear() + 10}
                    className="w-full border border-gray-300 rounded-md p-2"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tutar (TL) *
                  </label>
                  <input
                    type="number"
                    value={periodForm.amount}
                    onChange={(e) => setPeriodForm({...periodForm, amount: e.target.value})}
                    placeholder="500"
                    min="0"
                    step="0.01"
                    className="w-full border border-gray-300 rounded-md p-2"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Açıklama
                </label>
                <input
                  type="text"
                  value={periodForm.description}
                  onChange={(e) => setPeriodForm({...periodForm, description: e.target.value})}
                  placeholder={`${periodForm.year} yılı aidat dönemi`}
                  className="w-full border border-gray-300 rounded-md p-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Başlangıç Tarihi *
                  </label>
                  <input
                    type="date"
                    value={periodForm.start_date}
                    onChange={(e) => setPeriodForm({...periodForm, start_date: e.target.value})}
                    className="w-full border border-gray-300 rounded-md p-2"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Bitiş Tarihi *
                  </label>
                  <input
                    type="date"
                    value={periodForm.end_date}
                    onChange={(e) => setPeriodForm({...periodForm, end_date: e.target.value})}
                    className="w-full border border-gray-300 rounded-md p-2"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_active"
                  checked={periodForm.is_active}
                  onChange={(e) => setPeriodForm({...periodForm, is_active: e.target.checked})}
                  className="rounded"
                />
                <label htmlFor="is_active" className="text-sm text-gray-700">
                  Aktif dönem olarak işaretle
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <Button
                variant="outline"
                onClick={() => {
                  setShowCreateModal(false);
                  resetForm();
                }}
              >
                İptal
              </Button>
              <Button
                onClick={handleCreatePeriod}
                disabled={actionLoading === 'create'}
                leftIcon={actionLoading === 'create' ? 
                  <RefreshCw className="w-4 h-4 animate-spin" /> : 
                  <Plus className="w-4 h-4" />
                }
                className="bg-green-600 text-white hover:bg-green-700"
              >
                Oluştur
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Period Modal */}
      {showEditModal && selectedPeriod && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg">
            <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Edit className="w-5 h-5 text-blue-600" />
              Aidat Dönemi Düzenle
            </h3>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Yıl *
                  </label>
                  <input
                    type="number"
                    value={periodForm.year}
                    onChange={(e) => setPeriodForm({...periodForm, year: parseInt(e.target.value)})}
                    min={2020}
                    max={new Date().getFullYear() + 10}
                    className="w-full border border-gray-300 rounded-md p-2"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tutar (TL) *
                  </label>
                  <input
                    type="number"
                    value={periodForm.amount}
                    onChange={(e) => setPeriodForm({...periodForm, amount: e.target.value})}
                    min="0"
                    step="0.01"
                    className="w-full border border-gray-300 rounded-md p-2"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Açıklama
                </label>
                <input
                  type="text"
                  value={periodForm.description}
                  onChange={(e) => setPeriodForm({...periodForm, description: e.target.value})}
                  className="w-full border border-gray-300 rounded-md p-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Başlangıç Tarihi *
                  </label>
                  <input
                    type="date"
                    value={periodForm.start_date}
                    onChange={(e) => setPeriodForm({...periodForm, start_date: e.target.value})}
                    className="w-full border border-gray-300 rounded-md p-2"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Bitiş Tarihi *
                  </label>
                  <input
                    type="date"
                    value={periodForm.end_date}
                    onChange={(e) => setPeriodForm({...periodForm, end_date: e.target.value})}
                    className="w-full border border-gray-300 rounded-md p-2"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="edit_is_active"
                  checked={periodForm.is_active}
                  onChange={(e) => setPeriodForm({...periodForm, is_active: e.target.checked})}
                  className="rounded"
                />
                <label htmlFor="edit_is_active" className="text-sm text-gray-700">
                  Aktif dönem olarak işaretle
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <Button
                variant="outline"
                onClick={() => {
                  setShowEditModal(false);
                  setSelectedPeriod(null);
                  resetForm();
                }}
              >
                İptal
              </Button>
              <Button
                onClick={handleUpdatePeriod}
                disabled={actionLoading === 'update'}
                leftIcon={actionLoading === 'update' ? 
                  <RefreshCw className="w-4 h-4 animate-spin" /> : 
                  <Edit className="w-4 h-4" />
                }
                className="bg-blue-600 text-white hover:bg-blue-700"
              >
                Güncelle
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && selectedPeriod && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-500" />
              Aidat Dönemini Sil
            </h3>
            <p className="text-gray-600 mb-6">
              <strong>{selectedPeriod.year}</strong> yılı aidat dönemini silmek istediğinizden emin misiniz? 
              Bu işlem geri alınamaz ve bu döneme ait tüm ödeme kayıtları da silinecektir.
            </p>
            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setShowDeleteModal(false);
                  setSelectedPeriod(null);
                }}
              >
                İptal
              </Button>
              <Button
                onClick={handleDeletePeriod}
                disabled={actionLoading === 'delete'}
                leftIcon={actionLoading === 'delete' ? 
                  <RefreshCw className="w-4 h-4 animate-spin" /> : 
                  <Trash2 className="w-4 h-4" />
                }
                className="bg-red-600 text-white hover:bg-red-700"
              >
                Sil
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DuesPeriodsManagement;
