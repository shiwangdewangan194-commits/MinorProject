const logger = require('../utils/logger');

describe('Logger Redaction and Information Security', () => {
  test('Sanitizes passwords, tokens, session IDs, and request bodies', () => {
    const dirtyData = {
      user: 'admin',
      password: 'supersecretpassword123',
      password_hash: '$2a$10$abcdef123456',
      session_id: 'sess-xyz-987',
      authToken: 'eyJhbGciOi...',
      body: {
        username: 'officer_rajesh',
        password: 'raw_password_in_body',
        details: 'regular text',
      },
      metadata: {
        cookie: 'connect.sid=s%3A12345',
        nested: {
          clientSecret: 'shhh-secret',
          safeField: 'hello',
        },
      },
    };

    const sanitized = logger.sanitizeObject(dirtyData);

    expect(sanitized.password).toBe('[REDACTED]');
    expect(sanitized.password_hash).toBe('[REDACTED]');
    expect(sanitized.session_id).toBe('[REDACTED]');
    expect(sanitized.authToken).toBe('[REDACTED]');
    expect(sanitized.body).toBe('[BODY_REDACTED]');
    expect(sanitized.metadata.cookie).toBe('[REDACTED]');
    expect(sanitized.metadata.nested.clientSecret).toBe('[REDACTED]');
    expect(sanitized.metadata.nested.safeField).toBe('hello');
  });
});
