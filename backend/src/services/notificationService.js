const { Notification, Alumni, User } = require('../models');

/**
 * Create a notification for a user (by alumni_id or user_id)
 * @param {Object} options
 * @param {string} options.alumni_id - Alumni ID (optional, will resolve user_id)
 * @param {string} options.user_id - User ID (optional, direct)
 * @param {string} options.type - Notification type (event, job, message, forum, system, etc)
 * @param {string} options.title - Notification title
 * @param {string} options.content - Notification content/message
 * @param {string} [options.link] - Optional link
 * @returns {Promise<Notification>}
 */
async function createNotification({ alumni_id, user_id, type, title, content, link }) {
  let resolvedUserId = user_id;
  if (!resolvedUserId && alumni_id) {
    const alumni = await Alumni.findByPk(alumni_id);
    if (!alumni) throw new Error('Alumni not found');
    resolvedUserId = alumni.user_id;
  }
  if (!resolvedUserId) throw new Error('User ID is required');

  return Notification.create({
    user_id: resolvedUserId,
    type,
    title,
    content,
    link,
    alumni_id: alumni_id || null
  });
}

module.exports = {
  createNotification,
}; 