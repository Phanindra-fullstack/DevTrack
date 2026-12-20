const request = require('supertest');
const app = require('../app');
const {
  buildProjectAccessFilter,
  isProjectMember,
  canViewProject,
  canManageProject,
} = require('../utils/accessControl');
const authorizeRoles = require('../middleware/role.middleware');
const errorMiddleware = require('../middleware/error.middleware');
const { parsePagination, buildPaginationMeta, escapeRegex } = require('../utils/pagination');
const { ROLES } = require('../utils/constants');

function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe('Security headers & sanitization', () => {
  test('Helmet sets X-Content-Type-Options and hides X-Powered-By', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  test('NoSQL operator injection payload is sanitized/rejected on login', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: { $ne: '' },
      password: { $gt: '' },
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });
});

describe('Access control helpers (RBAC & ownership)', () => {
  const admin = { _id: 'u-admin', role: ROLES.ADMIN };
  const pmOwner = { _id: 'u-pm-1', role: ROLES.PROJECT_MANAGER };
  const pmOther = { _id: 'u-pm-2', role: ROLES.PROJECT_MANAGER };
  const devMember = { _id: 'u-dev-1', role: ROLES.DEVELOPER };
  const devOutsider = { _id: 'u-dev-2', role: ROLES.DEVELOPER };

  const project = {
    projectManager: 'u-pm-1',
    createdBy: 'u-admin',
    members: ['u-pm-1', 'u-dev-1'],
  };

  test('buildProjectAccessFilter scopes queries properly per role', () => {
    expect(buildProjectAccessFilter(admin)).toEqual({});
    expect(buildProjectAccessFilter(pmOwner).$or).toBeDefined();
    expect(buildProjectAccessFilter(devMember)).toEqual({ members: 'u-dev-1' });
  });

  test('canViewProject allows admin, PM owner, and member; blocks outsiders', () => {
    expect(canViewProject(project, admin)).toBe(true);
    expect(canViewProject(project, pmOwner)).toBe(true);
    expect(canViewProject(project, devMember)).toBe(true);
    expect(canViewProject(project, pmOther)).toBe(false);
    expect(canViewProject(project, devOutsider)).toBe(false);
  });

  test('canManageProject allows admin and PM owner only', () => {
    expect(canManageProject(project, admin)).toBe(true);
    expect(canManageProject(project, pmOwner)).toBe(true);
    expect(canManageProject(project, pmOther)).toBe(false);
    expect(canManageProject(project, devMember)).toBe(false);
  });

  test('isProjectMember recognizes manager, creator, and members', () => {
    expect(isProjectMember(project, pmOwner)).toBe(true);
    expect(isProjectMember(project, devMember)).toBe(true);
    expect(isProjectMember(project, devOutsider)).toBe(false);
  });
});

describe('authorizeRoles middleware', () => {
  test('returns 401 if req.user is missing', () => {
    const next = jest.fn();
    authorizeRoles(ROLES.ADMIN)({}, {}, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));
  });

  test('returns 403 if role is not allowed', () => {
    const next = jest.fn();
    authorizeRoles(ROLES.ADMIN)({ user: { role: ROLES.DEVELOPER } }, {}, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 403 }));
  });

  test('calls next() with no error if role is allowed', () => {
    const next = jest.fn();
    authorizeRoles(ROLES.ADMIN, ROLES.PROJECT_MANAGER)(
      { user: { role: ROLES.PROJECT_MANAGER } },
      {},
      next
    );
    expect(next).toHaveBeenCalledWith();
  });
});

describe('errorMiddleware normalization', () => {
  test('maps Mongoose CastError to 400', () => {
    const res = mockRes();
    errorMiddleware({ name: 'CastError', path: 'id', value: 'bad-id' }, {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, message: 'Invalid id: bad-id' })
    );
  });

  test('maps MongoDB duplicate key error (11000) to 409', () => {
    const res = mockRes();
    errorMiddleware({ code: 11000, keyPattern: { email: 1 } }, {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: 'A record with that email already exists',
      })
    );
  });

  test('maps TokenExpiredError to 401', () => {
    const res = mockRes();
    errorMiddleware({ name: 'TokenExpiredError' }, {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(401);
  });
});

describe('Pagination & regex utilities', () => {
  test('parsePagination enforces bounds', () => {
    expect(parsePagination({ page: -5, limit: 999 })).toEqual({
      page: 1,
      limit: 100,
      skip: 0,
    });
    expect(parsePagination({ page: 3, limit: 10 })).toEqual({
      page: 3,
      limit: 10,
      skip: 20,
    });
  });

  test('buildPaginationMeta calculates totalPages accurately', () => {
    expect(buildPaginationMeta(1, 10, 0)).toEqual({
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 1,
    });
    expect(buildPaginationMeta(2, 10, 25)).toEqual({
      page: 2,
      limit: 10,
      total: 25,
      totalPages: 3,
    });
  });

  test('escapeRegex neutralizes regex metacharacters', () => {
    expect(escapeRegex('bug.*(1)+?')).toBe('bug\\.\\*\\(1\\)\\+\\?');
  });
});
