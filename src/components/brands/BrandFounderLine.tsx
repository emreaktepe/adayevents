import React from 'react';
import { Link } from 'react-router-dom';
import { shouldShowFounderName } from '../../services/brandService';

interface BrandFounderLineProps {
  founderName?: string | null;
  founderMemberId?: string | null;
  showFounderName?: boolean | null;
  graduationYear?: number | null;
  faculty?: string | null;
  className?: string;
  linkClassName?: string;
  onLinkClick?: (e: React.MouseEvent) => void;
}

const BrandFounderLine: React.FC<BrandFounderLineProps> = ({
  founderName,
  founderMemberId,
  showFounderName,
  graduationYear,
  faculty,
  className = 'text-[0.8rem] text-gray-500',
  linkClassName = 'font-medium text-[#E30613] hover:underline',
  onLinkClick,
}) => {
  const showName = shouldShowFounderName({ show_founder_name: showFounderName, founder_name: founderName });
  const hasMeta = showName || graduationYear || faculty;

  if (!hasMeta) return null;

  const nameNode =
    showName && founderMemberId ? (
      <Link
        to={`/alumni/view/${founderMemberId}`}
        className={linkClassName}
        onClick={onLinkClick}
      >
        {founderName}
      </Link>
    ) : showName ? (
      <span className="font-medium text-gray-700">{founderName}</span>
    ) : null;

  const parts: React.ReactNode[] = [];
  if (nameNode) parts.push(nameNode);
  if (graduationYear) parts.push(`Bilgi Mezunu ${graduationYear}`);
  if (faculty) parts.push(faculty);

  return (
    <p className={className}>
      {parts.map((part, index) => (
        <React.Fragment key={index}>
          {index > 0 && ' · '}
          {part}
        </React.Fragment>
      ))}
    </p>
  );
};

export default BrandFounderLine;
