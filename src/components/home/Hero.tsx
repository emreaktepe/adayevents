import React from 'react';
import { Link } from 'react-router-dom';
import Button from '../ui/Button';

const Hero: React.FC = () => {
  return (
    <div className="relative bg-secondary overflow-hidden">
      <div className="absolute inset-0">
        <img
          src="https://images.pexels.com/photos/267885/pexels-photo-267885.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2"
          alt="Istanbul Bilgi University Campus"
          className="w-full h-full object-cover opacity-20"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-secondary-900 to-secondary-700 mix-blend-multiply" />
      </div>
      
      <div className="relative max-w-7xl mx-auto py-24 px-4 sm:py-32 sm:px-6 lg:px-8">
        <div className="md:ml-auto md:w-1/2 md:pl-10">
          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Bilgi Mezunlar Ağı
          </h1>
          <p className="mt-6 max-w-3xl text-xl text-gray-300">
            İstanbul Bilgi Üniversitesi mezunları olarak, bilgi ve deneyimlerimizi paylaşarak birbirimize destek olmak, 
            profesyonel ağımızı genişletmek ve üniversitemizin geleceğine katkıda bulunmak için bir araya geliyoruz.
          </p>
          <div className="mt-8 flex space-x-4">
            <Link to="/register">
              <Button size="lg">
                Hemen Katıl
              </Button>
            </Link>
            <Link to="/about">
              <Button variant="outline" size="lg" className="bg-white bg-opacity-20 hover:bg-opacity-30 text-white border-white">
                Daha Fazla Bilgi
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Hero;