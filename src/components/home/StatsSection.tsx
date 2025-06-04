import React from 'react';
import { Users, Briefcase, Calendar, Award } from 'lucide-react';

const stats = [
  {
    id: 1,
    name: 'Mezun',
    value: '25,000+',
    icon: Users,
    description: 'Dünya genelinde',
  },
  {
    id: 2,
    name: 'Kariyer Fırsatı',
    value: '500+',
    icon: Briefcase,
    description: 'Her yıl paylaşılan',
  },
  {
    id: 3,
    name: 'Etkinlik',
    value: '120+',
    icon: Calendar,
    description: 'Yıllık düzenlenen',
  },
  {
    id: 4,
    name: 'Ödül',
    value: '75+',
    icon: Award,
    description: 'Mezunlarımızın kazandığı',
  },
];

const StatsSection: React.FC = () => {
  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900">Rakamlarla Bilgi Mezunları</h2>
          <p className="mt-4 text-lg text-gray-600 max-w-3xl mx-auto">
            Güçlü mezun ağımız ve etkinliklerimizle her geçen gün büyüyoruz.
          </p>
        </div>
        
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.id}
              className="relative bg-white p-6 rounded-lg shadow-sm border border-gray-200 overflow-hidden"
            >
              <div className="absolute top-0 right-0 -mt-6 -mr-6 h-24 w-24 rounded-full bg-primary-50 flex items-center justify-center opacity-20">
                <stat.icon className="h-12 w-12 text-primary" />
              </div>
              
              <div className="relative">
                <p className="text-sm font-medium text-gray-500">{stat.name}</p>
                <p className="mt-1 text-4xl font-extrabold text-primary">{stat.value}</p>
                <p className="mt-1 text-sm text-gray-500">{stat.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default StatsSection;