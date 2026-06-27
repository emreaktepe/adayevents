import React from 'react';
import { Navigate, useParams } from 'react-router-dom';

/** Eski / paylaşılan marka linklerini liste sayfasındaki popup'a yönlendirir. */
const BrandDetail: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();

  if (!slug) {
    return <Navigate to="/bilgili-markalar" replace />;
  }

  return <Navigate to={`/bilgili-markalar?brand=${encodeURIComponent(slug)}`} replace />;
};

export default BrandDetail;
