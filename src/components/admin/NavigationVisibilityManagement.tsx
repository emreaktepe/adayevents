import React, { useState } from 'react';
import { Info, RefreshCw, Eye, EyeOff } from 'lucide-react';
import { useNavigationVisibility } from '../../hooks/useNavigationVisibility';
import {
  NAVIGATION_ADMIN_COLUMNS,
  type NavigationAudience,
} from '../../types/navigationVisibility';
import Button from '../ui/Button';

const VisibilityToggle: React.FC<{
  isVisible: boolean;
  disabled?: boolean;
  isSaving?: boolean;
  title?: string;
  onToggle: () => void;
}> = ({ isVisible, disabled, isSaving, title, onToggle }) => (
  <button
    type="button"
    disabled={disabled || isSaving}
    onClick={onToggle}
    className={`inline-flex items-center justify-center w-10 h-10 rounded-lg transition-colors ${
      disabled
        ? 'bg-green-50 text-green-600 cursor-not-allowed opacity-60'
        : isVisible
          ? 'bg-green-100 text-green-700 hover:bg-green-200'
          : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
    } ${isSaving ? 'opacity-50 cursor-wait' : ''}`}
    title={title}
  >
    {isSaving ? (
      <RefreshCw className="h-4 w-4 animate-spin" />
    ) : isVisible ? (
      <Eye className="h-4 w-4" />
    ) : (
      <EyeOff className="h-4 w-4" />
    )}
  </button>
);

const NavigationVisibilityManagement: React.FC = () => {
  const {
    pages,
    matrix,
    loading,
    updateVisibility,
    updateMemberVisibility,
    isMemberVisible,
    resetToDefaults,
  } = useNavigationVisibility();
  const [saving, setSaving] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleToggleAudience = async (
    pageKey: string,
    audience: NavigationAudience,
    current: boolean
  ) => {
    const cellKey = `${pageKey}:${audience}`;
    setSaving(cellKey);
    setError(null);
    try {
      await updateVisibility(pageKey, audience, !current);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Güncelleme başarısız';
      setError(message);
    } finally {
      setSaving(null);
    }
  };

  const handleToggleMember = async (pageKey: string, current: boolean) => {
    const cellKey = `${pageKey}:member`;
    setSaving(cellKey);
    setError(null);
    try {
      await updateMemberVisibility(pageKey, !current);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Güncelleme başarısız';
      setError(message);
    } finally {
      setSaving(null);
    }
  };

  const handleReset = async () => {
    if (!window.confirm('Tüm görünürlük ayarları varsayılana dönecek. Devam edilsin mi?')) return;
    setResetting(true);
    setError(null);
    try {
      await resetToDefaults();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Sıfırlama başarısız';
      setError(message);
    } finally {
      setResetting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <RefreshCw className="h-6 w-6 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Navigasyon Görünürlüğü</h2>
          <p className="text-sm text-gray-500 mt-1">
            Misafir menü ve sayfa erişimi ayrı yönetilir. Giriş yapmış kullanıcılar (mezun, moderatör,
            öğrenci) tek sütundan kontrol edilir — gizliyse hem navbar hem sayfa kapanır.
            Misafir sayfa kapalıysa doğrudan URL ile gelindiğinde giriş sayfasına yönlendirilir.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleReset}
          disabled={resetting}
          className="shrink-0"
        >
          {resetting ? (
            <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4 mr-2" />
          )}
          Varsayılana Sıfırla
        </Button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider min-w-[180px]">
                  Sayfa
                </th>
                {NAVIGATION_ADMIN_COLUMNS.map((column) => (
                  <th
                    key={column.type === 'member' ? 'member' : column.audience}
                    className="px-3 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider min-w-[100px]"
                  >
                    <span className="inline-flex flex-col items-center gap-0.5">
                      <span className="inline-flex items-center gap-1">
                        {column.label}
                        {column.type === 'single' && column.audience === 'admin' && (
                          <span className="relative group" title="Admin her zaman erişebilir">
                            <Info className="h-3.5 w-3.5 text-gray-400 cursor-help" />
                            <span className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-full mt-1 z-10 w-44 px-2 py-1.5 rounded bg-gray-900 text-white text-[10px] font-normal normal-case opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-opacity">
                              Admin matristen bağımsız her zaman erişebilir
                            </span>
                          </span>
                        )}
                      </span>
                      {column.hint && (
                        <span className="text-[10px] font-normal normal-case text-gray-400">
                          {column.hint}
                        </span>
                      )}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {pages.map((page) => (
                <tr key={page.key} className="hover:bg-gray-50/50">
                  <td className="px-4 py-3">
                    <div className="font-medium text-sm text-gray-900">{page.label}</div>
                    <div className="text-xs text-gray-500 font-mono">{page.path}</div>
                  </td>
                  {NAVIGATION_ADMIN_COLUMNS.map((column) => {
                    if (column.type === 'member') {
                      const isVisible = isMemberVisible(page.key);
                      const cellKey = `${page.key}:member`;
                      const isSaving = saving === cellKey;

                      return (
                        <td key="member" className="px-3 py-3 text-center">
                          <VisibilityToggle
                            isVisible={isVisible}
                            isSaving={isSaving}
                            title={
                              isVisible
                                ? 'Görünür (menü + sayfa) — gizlemek için tıklayın'
                                : 'Gizli (menü + sayfa) — göstermek için tıklayın'
                            }
                            onToggle={() => handleToggleMember(page.key, isVisible)}
                          />
                        </td>
                      );
                    }

                    const audience = column.audience;
                    const isVisible = matrix[page.key]?.[audience] ?? true;
                    const cellKey = `${page.key}:${audience}`;
                    const isSaving = saving === cellKey;
                    const isDisabled = column.disabled === true;

                    const toggleTitle = isDisabled
                      ? 'Admin her zaman erişebilir'
                      : audience === 'guest_menu'
                        ? isVisible
                          ? 'Navbar\'da görünür — gizlemek için tıklayın'
                          : 'Navbar\'da gizli — göstermek için tıklayın'
                        : audience === 'guest'
                          ? isVisible
                            ? 'Sayfa erişilebilir — kapatınca login\'e yönlendirilir'
                            : 'Sayfa kapalı — URL ile gelince login\'e yönlendirilir'
                          : isVisible
                            ? 'Görünür — gizlemek için tıklayın'
                            : 'Gizli — göstermek için tıklayın';

                    return (
                      <td key={audience} className="px-3 py-3 text-center">
                        <VisibilityToggle
                          isVisible={isVisible}
                          disabled={isDisabled}
                          isSaving={isSaving}
                          title={toggleTitle}
                          onToggle={() => handleToggleAudience(page.key, audience, isVisible)}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-gray-500">
        <strong>Misafir Menü:</strong> Navbar sekmelerini kontrol eder.{' '}
        <strong>Misafir Sayfa:</strong> Kapalı sayfaya doğrudan URL ile gelindiğinde{' '}
        <code className="text-[11px] bg-gray-100 px-1 rounded">/login</code> yönlendirmesi yapılır
        (menüde görünse bile).{' '}
        <strong>Giriş Yapmış:</strong> Mezun, moderatör ve öğrenci rolleri senkron güncellenir;
        gizliyse hem menüden hem sayfadan kaldırılır (403). Admin her zaman tüm sayfalara erişebilir.
      </p>
    </div>
  );
};

export default NavigationVisibilityManagement;
