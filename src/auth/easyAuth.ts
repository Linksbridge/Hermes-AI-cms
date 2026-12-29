import type { RequestHandler } from 'express';

export interface EasyAuthUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'editor' | 'viewer';
}

function parsePrincipal(header: string): EasyAuthUser | null {
  try {
    const decoded = JSON.parse(Buffer.from(header, 'base64').toString('utf8'));
    const claims: { typ: string; val: string }[] = decoded.claims ?? [];
    const get = (...types: string[]) => types.map(t => claims.find(c => c.typ === t)?.val).find(Boolean) ?? '';

    return {
      id: get(
        'http://schemas.microsoft.com/identity/claims/objectidentifier',
        'oid',
      ),
      name: get(
        'name',
        'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name',
      ),
      email: get(
        'preferred_username',
        'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress',
        'upn',
      ),
      role: 'editor',
    };
  } catch {
    return null;
  }
}

export function easyAuthMiddleware(): RequestHandler {
  return (req, _res, next) => {
    const principalHeader = req.headers['x-ms-client-principal'] as string | undefined;
    const principalId = req.headers['x-ms-client-principal-id'] as string | undefined;
    const principalName = req.headers['x-ms-client-principal-name'] as string | undefined;

    if (principalHeader) {
      const user = parsePrincipal(principalHeader);
      if (user) {
        req.user = user as any;
        return next();
      }
    }

    if (principalId && principalName) {
      req.user = { id: principalId, name: principalName, email: principalName, role: 'editor' } as any;
    }

    next();
  };
}
