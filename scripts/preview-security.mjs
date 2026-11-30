import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const cookieName = 'portfolio_preview';

export function createPreviewSecurity({ secret, origin }) {
  const sign = (value) => createHmac('sha256', secret).update(value).digest('base64url');

  return {
    issueSession(perspective = 'drafts') {
      if (!secret) throw new Error('Preview session secret is not configured.');
      if (!['drafts', 'published'].includes(perspective))
        throw new Error('Unsupported preview perspective.');
      const payload = Buffer.from(
        JSON.stringify({
          expires: Date.now() + 3_600_000,
          nonce: randomBytes(12).toString('hex'),
          perspective,
        }),
      ).toString('base64url');
      return `${payload}.${sign(payload)}`;
    },
    readSession(req) {
      if (!secret) return null;
      const entry = req.headers.cookie
        ?.split(';')
        .map((item) => item.trim())
        .find((item) => item.startsWith(`${cookieName}=`));
      if (!entry) return null;
      const [payload, signature] = entry.slice(cookieName.length + 1).split('.');
      if (!payload || !signature) return null;
      const expected = Buffer.from(sign(payload));
      const received = Buffer.from(signature);
      if (expected.length !== received.length || !timingSafeEqual(expected, received))
        return null;
      try {
        const session = JSON.parse(Buffer.from(payload, 'base64url').toString());
        return session.expires > Date.now() &&
          ['drafts', 'published'].includes(session.perspective)
          ? session
          : null;
      } catch {
        return null;
      }
    },
    hasSession(req) {
      return Boolean(this.readSession(req));
    },
    cookie(value, clear = false) {
      const secure = origin.startsWith('https:');
      return `${cookieName}=${value}; Path=/; HttpOnly; ${secure ? 'Secure; SameSite=None; Partitioned' : 'SameSite=Lax'}; Max-Age=${clear ? 0 : 3600}`;
    },
    sameOrigin(req) {
      if (req.headers.origin && req.headers.origin !== origin) return false;
      if (
        req.headers['sec-fetch-site'] &&
        !['same-origin', 'none'].includes(req.headers['sec-fetch-site'])
      )
        return false;
      return true;
    },
  };
}
