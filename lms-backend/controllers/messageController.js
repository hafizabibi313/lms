// controllers/messageController.js
const db = require('../config/db');

const send = (res, status, success, message, data = {}) =>
  res.status(status).json({ success, message, ...data });

// ─── SEND MESSAGE ─────────────────────────────────────────────────
exports.sendMessage = async (req, res) => {
  try {
    const { receiver_id, message_text } = req.body;

    if (!receiver_id || !message_text) {
      return send(res, 400, false, 'receiver_id and message_text are required.');
    }
    if (receiver_id === req.user.user_id) {
      return send(res, 400, false, 'You cannot send a message to yourself.');
    }

    const [receiver] = await db.query('SELECT user_id FROM users WHERE user_id = ?', [receiver_id]);
    if (!receiver.length) return send(res, 404, false, 'Receiver not found.');

    const [result] = await db.query(
      'INSERT INTO messages (sender_id, receiver_id, message_text) VALUES (?, ?, ?)',
      [req.user.user_id, receiver_id, message_text.trim()]
    );

    return send(res, 201, true, 'Message sent.', {
      data: { message_id: result.insertId, sent_at: new Date() }
    });
  } catch (err) {
    return send(res, 500, false, 'Server error.');
  }
};

// ─── GET CONVERSATION ─────────────────────────────────────────────
exports.getConversation = async (req, res) => {
  try {
    const { userId } = req.params;
    const me = req.user.user_id;

    const [messages] = await db.query(`
      SELECT m.*, u.full_name AS sender_name
      FROM messages m
      JOIN users u ON m.sender_id = u.user_id
      WHERE (m.sender_id = ? AND m.receiver_id = ?)
         OR (m.sender_id = ? AND m.receiver_id = ?)
      ORDER BY m.sent_at ASC
    `, [me, userId, userId, me]);

    // Mark received messages as read
    await db.query(
      'UPDATE messages SET is_read = 1, read_at = NOW() WHERE sender_id = ? AND receiver_id = ? AND is_read = 0',
      [userId, me]
    );

    return send(res, 200, true, 'Conversation fetched.', { data: messages });
  } catch (err) {
    return send(res, 500, false, 'Server error.');
  }
};

// ─── GET ALL CONVERSATIONS (inbox) ───────────────────────────────
exports.getInbox = async (req, res) => {
  try {
    const me = req.user.user_id;

    const [conversations] = await db.query(`
      SELECT
        u.user_id, u.full_name, u.profile_picture, u.role,
        m.message_text AS last_message,
        m.sent_at      AS last_time,
        m.sender_id,
        SUM(CASE WHEN m2.is_read = 0 AND m2.receiver_id = ? THEN 1 ELSE 0 END) AS unread_count
      FROM (
        SELECT CASE WHEN sender_id = ? THEN receiver_id ELSE sender_id END AS other_user_id,
               MAX(message_id) AS last_msg_id
        FROM messages
        WHERE sender_id = ? OR receiver_id = ?
        GROUP BY other_user_id
      ) conv
      JOIN messages m  ON m.message_id = conv.last_msg_id
      JOIN users u     ON u.user_id = conv.other_user_id
      LEFT JOIN messages m2 ON (m2.sender_id = u.user_id AND m2.receiver_id = ?)
      GROUP BY u.user_id
      ORDER BY m.sent_at DESC
    `, [me, me, me, me, me]);

    return send(res, 200, true, 'Inbox fetched.', { data: conversations });
  } catch (err) {
    console.error(err);
    return send(res, 500, false, 'Server error.');
  }
};

// ─── GET UNREAD COUNT ─────────────────────────────────────────────
exports.getUnreadCount = async (req, res) => {
  try {
    const [[{ count }]] = await db.query(
      'SELECT COUNT(*) AS count FROM messages WHERE receiver_id = ? AND is_read = 0',
      [req.user.user_id]
    );
    return send(res, 200, true, 'Unread count.', { data: { unread: count } });
  } catch (err) {
    return send(res, 500, false, 'Server error.');
  }
};
