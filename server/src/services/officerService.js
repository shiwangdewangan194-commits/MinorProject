const bcrypt = require('bcryptjs');
const db = require('../config/db');
const env = require('../config/env');
const OfficerRepository = require('../repositories/officerRepo');
const { validatePasswordStrength } = require('../validators/common');
const AppError = require('../utils/appError');
const AuditService = require('./auditService');
const { invalidateAiCaches } = require('./aiService');

class OfficerService {
  /**
   * List all officers and administrators with aggregate metrics
   */
  static async listOfficers() {
    const rows = await OfficerRepository.findAllWithViolationCounts();
    return rows.map((r) => ({
      ...r,
      violations_count: Number(r.violations_count) || 0,
      total_collected: Number(r.total_collected) || 0,
    }));
  }

  /**
   * Create new officer (Admin action)
   */
  static async createOfficer(
    { username, password, name, role = 'officer', badge_no, zone },
    actor = null
  ) {
    if (!username || !password || !name) {
      throw AppError.badRequest(
        'Username, password, and full name are required.',
        'MISSING_FIELDS'
      );
    }

    validatePasswordStrength(password, 'password');

    const assignedRole = role === 'admin' ? 'admin' : 'officer';
    const passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);

    try {
      const insertId = await OfficerRepository.create({
        username: username.trim().toLowerCase(),
        password_hash: passwordHash,
        name: name.trim(),
        role: assignedRole,
        badge_no: badge_no ? badge_no.trim().toUpperCase() : null,
        zone: zone ? zone.trim() : null,
      });

      const created = await OfficerRepository.findPublicById(insertId);

      if (actor) {
        await AuditService.logAction({
          actor_id: actor.id,
          actor_name: actor.name || actor.username,
          action: 'CREATE',
          entity: 'officer',
          entity_id: insertId,
          details: { username: created.username, role: created.role, zone: created.zone },
        });
      }

      return created;
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        throw AppError.conflict(
          'An officer with this username or badge number already exists.',
          'DUPLICATE_OFFICER'
        );
      }
      throw err;
    }
  }

  /**
   * Update officer zone inline
   */
  static async updateOfficerZone(id, zone, actor = null) {
    const existing = await OfficerRepository.findPublicById(id);
    if (!existing) {
      throw AppError.notFound('Officer not found.', 'NOT_FOUND');
    }

    await OfficerRepository.updateZone(id, zone ? zone.trim() : null);
    const updated = await OfficerRepository.findPublicById(id);

    if (actor) {
      await AuditService.logAction({
        actor_id: actor.id,
        actor_name: actor.name || actor.username,
        action: 'UPDATE_ZONE',
        entity: 'officer',
        entity_id: id,
        details: { oldZone: existing.zone, newZone: zone },
      });
    }

    return updated;
  }

  /**
   * Delete officer
   * Blocked if officer has violations recorded
   */
  static async deleteOfficer(id, currentUserId, actor = null) {
    if (parseInt(id, 10) === parseInt(currentUserId, 10)) {
      throw AppError.badRequest('You cannot delete your own account.', 'CANNOT_DELETE_SELF');
    }

    const officer = await OfficerRepository.findPublicById(id);
    if (!officer) {
      throw AppError.notFound('Officer account not found.', 'NOT_FOUND');
    }

    const violationCount = await OfficerRepository.countViolations(id);
    if (violationCount > 0) {
      throw AppError.conflict(
        `Cannot delete officer "${officer.name}" because they have ${violationCount} recorded violation(s). Their enforcement history must be retained for auditing.`,
        'OFFICER_HAS_VIOLATIONS'
      );
    }

    await OfficerRepository.deleteById(id);

    if (actor) {
      await AuditService.logAction({
        actor_id: actor.id,
        actor_name: actor.name || actor.username,
        action: 'DELETE',
        entity: 'officer',
        entity_id: id,
        details: { username: officer.username, name: officer.name },
      });
    }

    return {
      success: true,
      message: `Officer account "${officer.name}" deleted successfully.`,
    };
  }

  /**
   * Change password for authenticated user
   */
  static async changePassword(
    { userId, currentPassword, newPassword, currentSessionId = null },
    actor = null
  ) {
    if (!currentPassword || !newPassword) {
      throw AppError.badRequest(
        'Both current password and new password are required.',
        'MISSING_FIELDS'
      );
    }

    validatePasswordStrength(newPassword, 'newPassword');

    if (currentPassword === newPassword) {
      throw AppError.badRequest(
        'New password must be different from current password.',
        'PASSWORD_MUST_DIFFER',
        'newPassword'
      );
    }

    const user = await OfficerRepository.findAuthById(userId);
    if (!user) {
      throw AppError.notFound('User not found.', 'NOT_FOUND');
    }

    const match = await bcrypt.compare(currentPassword, user.password_hash);
    if (!match) {
      throw AppError.unauthorized('Current password is incorrect.', 'INVALID_PASSWORD');
    }

    const newHash = await bcrypt.hash(newPassword, env.BCRYPT_ROUNDS);
    await OfficerRepository.updatePasswordHash(userId, newHash);

    try {
      await OfficerRepository.deleteUserSessions(userId, currentSessionId);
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

    return {
      success: true,
      message: 'Password changed successfully. All other sessions have been signed out.',
    };
  }

  /**
   * Reset demo data (Admin only)
   */
  static async resetDemoData(confirmation, actor = null) {
    if (confirmation !== 'RESET') {
      throw AppError.badRequest(
        'Invalid confirmation token. Type "RESET" to confirm.',
        'INVALID_CONFIRMATION',
        'confirmation'
      );
    }

    return db.withTransaction(async (conn) => {
      await OfficerRepository.resetDemoDatasetInTransaction(conn);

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

      invalidateAiCaches();

      return {
        success: true,
        message: 'System reset to default demo dataset successfully.',
      };
    });
  }
}

module.exports = OfficerService;
