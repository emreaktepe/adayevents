import React from 'react';
import { Quote } from 'lucide-react';
import Avatar from '../ui/Avatar';

const testimonials = [
  {
    id: 1,
    content: 'Bilgi Mezunlar Derneği sayesinde eski sınıf arkadaşlarımla tekrar bağlantı kurdum ve kariyerimde önemli fırsatlar yakaladım. Düzenlenen networking etkinlikleri gerçekten çok faydalı.',
    author: {
      name: 'Ayşe Yılmaz',
      role: 'Pazarlama Müdürü, XYZ Şirketi',
      avatar: 'https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2',
      graduationYear: 2015,
    },
  },
  {
    id: 2,
    content: 'Mezun olduktan sonra derneğin kariyer etkinlikleri ve mentorluk programı sayesinde sektörde hızla ilerledim. Şimdi ben de yeni mezunlara mentorluk yaparak bu değerli ağa katkıda bulunuyorum.',
    author: {
      name: 'Mehmet Kaya',
      role: 'Yazılım Mühendisi, ABC Tech',
      avatar: 'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2',
      graduationYear: 2018,
    },
  },
  {
    id: 3,
    content: 'Bilgi\'den mezun olduktan sonra yurtdışına yerleştim. Dernek sayesinde hem Türkiye\'deki gelişmelerden haberdar oluyor hem de global ağımı genişletme fırsatı buluyorum.',
    author: {
      name: 'Zeynep Demir',
      role: 'Finansal Analist, Global Bank',
      avatar: 'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2',
      graduationYear: 2012,
    },
  },
];

const TestimonialsSection: React.FC = () => {
  return (
    <section className="py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900">Mezunlarımızdan</h2>
          <p className="mt-4 text-lg text-gray-600 max-w-3xl mx-auto">
            Bilgi mezunlarının deneyimleri ve başarı hikayeleri.
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {testimonials.map((testimonial) => (
            <div
              key={testimonial.id}
              className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 relative"
            >
              <Quote className="h-8 w-8 text-primary-200 absolute top-6 right-6" />
              
              <p className="text-gray-600 mb-6 relative z-10">
                "{testimonial.content}"
              </p>
              
              <div className="flex items-center">
                <Avatar
                  src={testimonial.author.avatar}
                  name={testimonial.author.name}
                  size="md"
                />
                <div className="ml-3">
                  <h4 className="text-sm font-semibold text-gray-900">{testimonial.author.name}</h4>
                  <p className="text-xs text-gray-500">{testimonial.author.role}</p>
                  <p className="text-xs text-gray-500">Mezuniyet: {testimonial.author.graduationYear}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TestimonialsSection;
