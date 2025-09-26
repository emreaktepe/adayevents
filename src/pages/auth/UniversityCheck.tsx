import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const UniversityCheck: React.FC = () => {
  const [isGraduate, setIsGraduate] = useState<boolean | null>(null);
  const navigate = useNavigate();

  const handleSelection = (value: boolean) => {
    setIsGraduate(value);
    if (value) {
      // Mezun ise kayıt formuna yönlendir
      navigate('/register-form');
    } else {
      // Mezun değilse guest olarak devam et
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <div className="mx-auto h-20 w-20 bg-blue-100 rounded-full flex items-center justify-center mb-6">
            🎓
          </div>
          <h2 className="text-3xl font-extrabold text-gray-900">
            Üyelik Kontrolü
          </h2>
          <p className="mt-4 text-lg text-gray-600">
            İstanbul Bilgi Üniversitesi mezunu musunuz?
          </p>
        </div>

        <div className="space-y-4">
          <button
            onClick={() => handleSelection(true)}
            className="w-full flex items-center justify-center px-8 py-4 border border-transparent text-lg font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
          >
            <span className="mr-3">✅</span>
            Evet, İstanbul Bilgi Üniversitesi mezunuyum
          </button>

          <button
            onClick={() => handleSelection(false)}
            className="w-full flex items-center justify-center px-8 py-4 border border-gray-300 text-lg font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
          >
            <span className="mr-3">❌</span>
            Hayır, mezunu değilim
          </button>
        </div>

        <div className="text-center">
          <p className="text-sm text-gray-500">
            Mezunlar Derneği sadece İstanbul Bilgi Üniversitesi mezunları için açıktır.
          </p>
          <button
            onClick={() => navigate('/')}
            className="mt-4 text-blue-600 hover:text-blue-500 text-sm font-medium"
          >
            Ana sayfaya dön
          </button>
        </div>
      </div>
    </div>
  );
};

export default UniversityCheck;
