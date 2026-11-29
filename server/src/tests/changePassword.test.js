const OfficerService = require('../services/officerService');
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');

describe('Change Password Functionality and Session Clearing', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('Rejects if new password matches current password', async () => {
    await expect(
      OfficerService.changePassword({
        userId: 1,
        currentPassword: 'secretpassword123',
        newPassword: 'secretpassword123',
      })
    ).rejects.toMatchObject({
      status: 400,
      code: 'PASSWORD_MUST_DIFFER',
    });
  });

  test('Rejects if new password is under 8 characters', async () => {
    await expect(
      OfficerService.changePassword({
        userId: 1,
        currentPassword: 'oldsecretpassword',
        newPassword: 'short',
      })
    ).rejects.toMatchObject({
      status: 400,
      code: 'PASSWORD_TOO_SHORT',
    });
  });

  test('Succeeds and clears sessions when credentials are valid', async () => {
    const currentHash = bcrypt.hashSync('correctoldpass', 10);
    jest.spyOn(pool, 'query').mockImplementation((sql) => {
      if (sql.includes('SELECT id, username, password_hash')) {
        return [[{ id: 1, username: 'admin', password_hash: currentHash, name: 'Chief Sharma' }]];
      }
      return [{ affectedRows: 1 }];
    });

    const res = await OfficerService.changePassword(
      {
        userId: 1,
        currentPassword: 'correctoldpass',
        newPassword: 'brandnewpassword2026',
      },
      { id: 1, username: 'admin' }
    );

    expect(res.success).toBe(true);
    expect(res.message).toContain('All other sessions have been signed out');
  });
});
