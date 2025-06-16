import React from 'react';
import { Link } from 'react-router-dom';
import { UserPlus, ShieldCheck, Zap, X } from 'lucide-react';

interface JoinCommunityModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const JoinCommunityModal: React.FC<JoinCommunityModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex justify-center items-center z-50 transition-opacity duration-300"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg m-4 p-8 transform transition-all duration-300 scale-95 hover:scale-100"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-between items-start">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">
            Aramıza Katılın ve Ayrıcalıkları Keşfedin!
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={24} />
          </button>
        </div>
        
        <p className="text-gray-600 mb-6">
          Mezunlar topluluğumuzun bir parçası olarak etkinliklere kaydolabilir, kariyer fırsatlarını yakalayabilir ve network'ünüzü genişletebilirsiniz.
        </p>

        {/* Membership Process Steps */}
        <div className="space-y-4 my-8">
          <div className="flex items-center">
            <div className="flex-shrink-0 w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center">
              <UserPlus size={24} />
            </div>
            <div className="ml-4">
              <h3 className="font-semibold text-gray-800">1. Kayıt Olun</h3>
              <p className="text-gray-500 text-sm">Temel bilgilerinizi ve mezuniyet detaylarınızı girerek saniyeler içinde kaydınızı oluşturun.</p>
            </div>
          </div>
          
          <div className="h-8 w-px bg-gray-200 ml-6"></div>

          <div className="flex items-center">
            <div className="flex-shrink-0 w-12 h-12 bg-yellow-100 text-yellow-600 rounded-full flex items-center justify-center">
              <ShieldCheck size={24} />
            </div>
            <div className="ml-4">
              <h3 className="font-semibold text-gray-800">2. Yönetici Onayı</h3>
              <p className="text-gray-500 text-sm">Mezuniyet bilgileriniz dernek yöneticileri tarafından hızla doğrulanır ve üyeliğiniz onaylanır.</p>
            </div>
          </div>

          <div className="h-8 w-px bg-gray-200 ml-6"></div>
          
          <div className="flex items-center">
            <div className="flex-shrink-0 w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
              <Zap size={24} />
            </div>
            <div className="ml-4">
              <h3 className="font-semibold text-gray-800">3. Tüm Ayrıcalıklara Erişin</h3>
              <p className="text-gray-500 text-sm">Onaylandıktan sonra tüm etkinliklere katılabilir, iş ilanlarını görebilir ve diğer tüm özelliklerden faydalanabilirsiniz!</p>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row gap-4">
          <Link
            to="/register"
            className="w-full bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold text-center hover:bg-blue-700 transition-colors"
          >
            Hemen Kayıt Ol
          </Link>
          <button
            onClick={onClose}
            className="w-full bg-gray-200 text-gray-800 px-6 py-3 rounded-lg font-semibold hover:bg-gray-300 transition-colors"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
};

export default JoinCommunityModal; 