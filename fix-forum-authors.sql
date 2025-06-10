-- Update existing forum records with author names from user profiles
UPDATE forums 
SET author_name = COALESCE(
  -- First try to get name from alumni table
  (SELECT CONCAT(a.first_name, ' ', a.last_name) 
   FROM alumni a 
   WHERE a.user_id = forums.author_id 
   LIMIT 1),
  -- If not alumni, get from user_profiles
  (SELECT CONCAT(up.first_name, ' ', up.last_name) 
   FROM user_profiles up 
   WHERE up.id = forums.author_id 
   LIMIT 1),
  -- Fallback to user ID
  CONCAT('User ', RIGHT(forums.author_id::text, 8))
)
WHERE author_name IS NULL OR author_name = '';

-- Update existing forum records with author avatars
UPDATE forums 
SET author_avatar = COALESCE(
  -- First try to get avatar from alumni table
  (SELECT a.profile_photo 
   FROM alumni a 
   WHERE a.user_id = forums.author_id 
   LIMIT 1),
  -- If not alumni, get from user_profiles
  (SELECT up.avatar_url 
   FROM user_profiles up 
   WHERE up.id = forums.author_id 
   LIMIT 1)
)
WHERE author_avatar IS NULL OR author_avatar = '';

-- Update existing forum_replies with author names
UPDATE forum_replies 
SET author_name = COALESCE(
  -- First try to get name from alumni table
  (SELECT CONCAT(a.first_name, ' ', a.last_name) 
   FROM alumni a 
   WHERE a.user_id = forum_replies.author_id 
   LIMIT 1),
  -- If not alumni, get from user_profiles
  (SELECT CONCAT(up.first_name, ' ', up.last_name) 
   FROM user_profiles up 
   WHERE up.id = forum_replies.author_id 
   LIMIT 1),
  -- Fallback to user ID
  CONCAT('User ', RIGHT(forum_replies.author_id::text, 8))
)
WHERE author_name IS NULL OR author_name = '';

-- Update existing forum_replies with author avatars
UPDATE forum_replies 
SET author_avatar = COALESCE(
  -- First try to get avatar from alumni table
  (SELECT a.profile_photo 
   FROM alumni a 
   WHERE a.user_id = forum_replies.author_id 
   LIMIT 1),
  -- If not alumni, get from user_profiles
  (SELECT up.avatar_url 
   FROM user_profiles up 
   WHERE up.id = forum_replies.author_id 
   LIMIT 1)
)
WHERE author_avatar IS NULL OR author_avatar = ''; 