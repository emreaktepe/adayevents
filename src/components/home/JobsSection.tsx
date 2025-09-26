import React from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, MapPin, Clock, Building } from 'lucide-react';
import { Card, CardContent } from '../ui/Card';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import { formatDate } from '../../lib/utils';
import { JobPosting, WorkType } from '../../types';

interface JobsSectionProps {
  jobs: JobPosting[];
}

const workTypeColors: Record<WorkType, string> = {
  'full-time': 'bg-blue-100 text-blue-800',
  'part-time': 'bg-purple-100 text-purple-800',
  'internship': 'bg-green-100 text-green-800',
  'freelance': 'bg-orange-100 text-orange-800',
};

const JobsSection: React.FC<JobsSectionProps> = ({ jobs }) => {
  return (
    <section className="py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900">Kariyer Fırsatları</h2>
          <p className="mt-4 text-lg text-gray-600 max-w-3xl mx-auto">
            Mezunlarımıza özel iş ve staj fırsatları. Kariyerinizde bir sonraki adımı atmak için göz atın.
          </p>
        </div>
        
        <div className="space-y-6">
          {jobs.slice(0, 4).map((job) => (
            <Card key={job.id} hoverable className="overflow-hidden">
              <CardContent className="p-0">
                <div className="flex flex-col md:flex-row">
                  <div className="md:w-3/4 p-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-xl font-semibold text-gray-900">
                          {job.title}
                        </h3>
                        <div className="mt-1 flex items-center">
                          <Building className="h-4 w-4 text-gray-500 mr-1" />
                          <span className="text-gray-700">{job.company}</span>
                        </div>
                      </div>
                      <Badge className={workTypeColors[job.workType]}>
                        {job.workType === 'full-time' ? 'Tam Zamanlı' : 
                         job.workType === 'part-time' ? 'Yarı Zamanlı' : 
                         job.workType === 'internship' ? 'Staj' : 'Serbest Çalışma'}
                      </Badge>
                    </div>
                    
                    <div className="mt-4 flex flex-wrap gap-y-2 gap-x-4 text-sm text-gray-500">
                      <div className="flex items-center">
                        <MapPin className="h-4 w-4 mr-1 flex-shrink-0" />
                        <span>{job.location}</span>
                      </div>
                      
                      {job.workModel && (
                        <div className="flex items-center">
                          <Briefcase className="h-4 w-4 mr-1 flex-shrink-0" />
                          <span>
                            {job.workModel === 'office' ? 'Ofis' : 
                             job.workModel === 'remote' ? 'Uzaktan' : 'Hibrit'}
                          </span>
                        </div>
                      )}
                      
                      {job.applicationDeadline && (
                        <div className="flex items-center">
                          <Clock className="h-4 w-4 mr-1 flex-shrink-0" />
                          <span>Son Başvuru: {formatDate(job.applicationDeadline)}</span>
                        </div>
                      )}
                    </div>
                    
                    <p className="mt-4 text-gray-600 line-clamp-2">
                      {job.description}
                    </p>
                  </div>
                  
                  <div className="md:w-1/4 bg-gray-50 p-6 flex flex-col justify-center items-center border-t md:border-t-0 md:border-l border-gray-200">
                    {job.salary?.min && job.salary?.max ? (
                      <div className="text-center mb-4">
                        <p className="text-sm text-gray-500">Maaş Aralığı</p>
                        <p className="font-semibold text-gray-900">
                          {job.salary.min.toLocaleString('tr-TR')} - {job.salary.max.toLocaleString('tr-TR')} {job.salary.currency || 'TL'}
                          {job.salary.period && (
                            <span className="text-sm font-normal text-gray-500">
                              {job.salary.period === 'monthly' ? '/ay' : 
                               job.salary.period === 'yearly' ? '/yıl' : '/saat'}
                            </span>
                          )}
                        </p>
                      </div>
                    ) : (
                      <div className="text-center mb-4">
                        <p className="text-sm text-gray-500">Maaş</p>
                        <p className="font-semibold text-gray-900">Belirtilmemiş</p>
                      </div>
                    )}
                    
                    <Link to={`/jobs/${job.id}`}>
                      <Button>Detayları Gör</Button>
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        
        <div className="mt-12 text-center">
          <Link to="/jobs">
            <Button variant="outline" size="lg">
              Tüm İş İlanlarını Gör
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default JobsSection;
