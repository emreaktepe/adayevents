-- Backfill alumni_education from existing alumni onboarding fields.
-- Run once for legacy members who have faculty/department/graduation data
-- on alumni but no Bilgi University row in alumni_education.

UPDATE alumni_education ae
SET
  university = 'İstanbul Bilgi Üniversitesi',
  description = COALESCE(NULLIF(btrim(ae.description), ''), 'Başvuru kaydı'),
  graduation_year = COALESCE(NULLIF(ae.graduation_year, 0), a.graduation_year),
  degree = COALESCE(ae.degree, a.degree),
  faculty = COALESCE(ae.faculty, a.faculty),
  department = COALESCE(ae.department, a.department)
FROM alumni a
WHERE ae.alumni_id = a.id
  AND (ae.university IS NULL OR btrim(ae.university) = '');

INSERT INTO alumni_education (
  alumni_id,
  university,
  faculty,
  department,
  degree,
  graduation_year,
  description
)
SELECT
  a.id,
  'İstanbul Bilgi Üniversitesi',
  a.faculty,
  a.department,
  a.degree,
  a.graduation_year,
  'Başvuru kaydı'
FROM alumni a
WHERE (
  a.faculty IS NOT NULL
  OR a.department IS NOT NULL
  OR a.graduation_year IS NOT NULL
)
AND NOT EXISTS (
  SELECT 1
  FROM alumni_education ae
  WHERE ae.alumni_id = a.id
    AND lower(ae.university) LIKE '%bilgi%'
);
