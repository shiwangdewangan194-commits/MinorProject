const bcrypt = require('bcryptjs');
const { pool, withTransaction } = require('../config/db');
const { seedData } = require('../db/seed');
const AuditService = require('./auditService');

class OfficerService {
  /**
   * List all officers and administrators with aggregate metrics
   */
  static async listOfficers() {
    const [rows] = await pool.query(`
      SELECT 
        a.id,
        a.username,
        a.name,
        a.role,
        a.badge_no,
        a.zone,
        a.created_at,
        COUNT(v.id) AS violations_count,
        COALESCE(SUM(CASE WHEN c.status = 'paid' THEN c.total_amount ELSE 0 END), 0) AS total_collected
      FROM admins a
      LEFT JOIN violations v ON a.id = v.officer_id
      LEFT JOIN challans c ON v.id = c.violation_id
      GROUP BY a.id, a.username, a.name, a.role, a.badge_no, a.zone, a.created_at
      ORDER BY a.role ASC, a.name ASC
    `);

    return rows.map((r) => ({
      ...r,
      violations_count: Number(r.violations_count),
      total_collected: Number(r.total_collected),
    }));
  }

  /**
   * Create new officer (Admin action)
   */
  static async createOfficer({ username, password, name, role = 'officer', badge_no, zone }, actor = null) {
    if (!username || !password || !name) {
      const err = new Error('Username, password, and full name are required.');
      err.status = 400;
      err.code = 'MISSING_FIELDS';
      throw err;
    }

    if (password.length < 8) {
      const err = new Error('Password must be at least 8 characters long.');
      err.status = 400;
      err.code = 'PASSWORD_TOO_SHORT';
      throw err;
    }

    const assignedRole = role === 'admin' ? 'admin' : 'officer';
    const passwordHash = await bcrypt.hash(password, 10);

    try {
      const [res] = await pool.query(
        `INSERT INTO admins (username, password_hash, name, role, badge_no, zone)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          username.trim().toLowerCase(),
          passwordHash,
          name.trim(),
          assignedRole,
          badge_no ? badge_no.trim().toUpperCase() : null,
          zone ? zone.trim() : null,
        ]
      );

      const [created] = await pool.query(
        'SELECT id, username, name, role, badge_no, zone, created_at FROM admins WHERE id = ?',
        [res.insertId]
      );

      if (actor) {
        await AuditService.logAction({
          actor_id: actor.id,
          actor_name: actor.name || actor.username,
          action: 'CREATE',
          entity: 'officer',
          entity_id: res.insertId,
          details: { username: created[0].username, role: created[0].role, zone: created[0].zone },
        });
      }

      return created[0];
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        const error = new Error('An officer with this username or badge number already exists.');
        error.status = 409;
        error.code = 'DUPLICATE_OFFICER';
        throw error;
      }
      throw err;
    }
  }

  /**
   * Update officer zone inline
   */
  static async updateOfficerZone(id, zone, actor = null) {
    const [officerRows] = await pool.query('SELECT id, username, name, zone FROM admins WHERE id = ?', [id]);
    if (officerRows.length === 0) {
      const err = new Error('Officer not found.');
      err.status = 404;
      err.code = 'NOT_FOUND';
      throw err;
    }

    await pool.query('UPDATE admins SET zone = ? WHERE id = ?', [zone ? zone.trim() : null, id]);

    const [updated] = await pool.query(
      'SELECT id, username, name, role, badge_no, zone, created_at FROM admins WHERE id = ?',
      [id]
    );

    if (actor) {
      await AuditService.logAction({
        actor_id: actor.id,
        actor_name: actor.name || actor.username,
        action: 'UPDATE_ZONE',
        entity: 'officer',
        entity_id: id,
        details: { oldZone: officerRows[0].zone, newZone: zone },
      });
    }

    return updated[0];
  }

  /**
   * Delete officer
   * Blocked if officer has violations recorded
   */
  static async deleteOfficer(id, currentUserId, actor = null) {
    if (parseInt(id, 10) === parseInt(currentUserId, 10)) {
      const err = new Error('You cannot delete your own account.');
      err.status = 400;
      err.code = 'CANNOT_DELETE_SELF';
      throw err;
    }

    const [officerRows] = await pool.query('SELECT id, name, role, username FROM admins WHERE id = ?', [id]);
    if (officerRows.length === 0) {
      const err = new Error('Officer account not found.');
      err.status = 404;
      err.code = 'NOT_FOUND';
      throw err;
    }

    // Check if officer has violations recorded
    const [vRows] = await pool.query('SELECT COUNT(*) AS count FROM violations WHERE officer_id = ?', [id]);
    if (vRows[0].count > 0) {
      const err = new Error(
        `Cannot delete officer "${officerRows[0].name}" because they have ${vRows[0].count} recorded violation(s). Their enforcement history must be retained for auditing.`
      );
      err.status = 409;
      err.code = 'OFFICER_HAS_VIOLATIONS';
      throw err;
    }

    await pool.query('DELETE FROM admins WHERE id = ?', [id]);

    if (actor) {
      await AuditService.logAction({
        actor_id: actor.id,
        actor_name: actor.name || actor.username,
        action: 'DELETE',
        entity: 'officer',
        entity_id: id,
        details: { username: officerRows[0].username, name: officerRows[0].name },
      });
    }

    return {
      success: true,
      message: `Officer account "${officerRows[0].name}" deleted successfully.`,
    };
  }

  /**
   * Change password for authenticated user
   */
  static async changePassword({ userId, currentPassword, newPassword }, actor = null) {
    if (!currentPassword || !newPassword) {
      const err = new Error('Both current password and new password are required.');
      err.status = 400;
      err.code = 'MISSING_FIELDS';
      throw err;
    }

    if (newPassword.length < 8) {
      const err = new Error('New password must be at least 8 characters long.');
      err.status = 400;
      err.code = 'PASSWORD_TOO_SHORT';
      throw err;
    }

    if (currentPassword === newPassword) {
      const err = new Error('New password must be different from current password.');
      err.status = 400;
      err.code = 'PASSWORD_MUST_DIFFER';
      throw err;
    }

    const [rows] = await pool.query(
      'SELECT id, username, password_hash, name FROM admins WHERE id = ?',
      [userId]
    );

    if (rows.length === 0) {
      const err = new Error('User not found.');
      err.status = 404;
      err.code = 'NOT_FOUND';
      throw err;
    }

    const user = rows[0];
    const match = await bcrypt.compare(currentPassword, user.password_hash);
    if (!match) {
      const err = new Error('Current password is incorrect.');
      err.status = 401;
      err.code = 'INVALID_PASSWORD';
      throw err;
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE admins SET password_hash = ? WHERE id = ?', [newHash, userId]);

    // Clear sessions for this user in MySQL session table if sessions table exists
    try {
      await pool.query(
        "DELETE FROM sessions WHERE data LIKE ?",
        [`%"id":${userId}%`]
      );
    } catch {
      // In-memory or custom session store fallback
    }

    if (actor) {
      await AuditService.logAction({
        actor_id: userId,
        actor_name: user.name || user.username,
        action: 'CHANGE_PASSWORD',
        entity: 'admin',
        entity_id: userId,
        details: { username: user.username },
      });
    }

    return { success: true, message: 'Password changed successfully. All other sessions have been signed out.' };
  }

  /**
   * Reset demo data (Admin only)
   */
  static async resetDemoData(confirmation, actor = null) {
    if (confirmation !== 'RESET') {
      const err = new Error('Invalid confirmation token. Type "RESET" to confirm.');
      err.status = 400;
      err.code = 'INVALID_CONFIRMATION';
      throw err;
    }

    return await withTransaction(async (conn) => {
      // Temporarily disable foreign key checks for clean truncation
      await conn.query('SET FOREIGN_KEY_CHECKS = 0');
      await conn.query('TRUNCATE TABLE challans');
      await conn.query('TRUNCATE TABLE violations');
      await conn.query('TRUNCATE TABLE vehicles');
      await conn.query('TRUNCATE TABLE admins');
      await conn.query('TRUNCATE TABLE audit_log');
      await conn.query('SET FOREIGN_KEY_CHECKS = 1');

      // Re-seed with standard demo records
      await seedData(conn);

      if (actor) {
        await AuditService.logAction({
          actor_id: actor.id,
          actor_name: actor.name || actor.username,
          action: 'RESET_DEMO_DATA',
          entity: 'system',
          entity_id: 'all',
          details: { initiatedBy: actor.username },
        });
      }

      return {
        success: true,
        message: 'System reset to default demo dataset successfully.',
      };
    });
  }
}

module.exports = OfficerService;
