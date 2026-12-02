// All configuration comes from the environment – no secrets in the code.
const env = process.env

export const config = {
  port: Number(env.PORT ?? 8787),
  databaseUrl: env.DATABASE_URL ?? 'postgres://storyblocks:storyblocks-local-dev@localhost:5432/storyblocks',
  production: env.NODE_ENV === 'production',
  /** Secure cookies require HTTPS. On by default in production. */
  cookieSecure: env.COOKIE_SECURE ? env.COOKIE_SECURE === 'true' : env.NODE_ENV === 'production',
  /** Let anyone create a teacher account (fine locally; use invites/SSO in production). */
  allowTeacherSignup: env.ALLOW_TEACHER_SIGNUP ? env.ALLOW_TEACHER_SIGNUP === 'true' : env.NODE_ENV !== 'production',
  teacherSessionHours: Number(env.TEACHER_SESSION_HOURS ?? 12),
  studentSessionHours: Number(env.STUDENT_SESSION_HOURS ?? 8),
  staticDir: env.STATIC_DIR ?? 'dist',
}

if (config.production && config.databaseUrl.includes('storyblocks-local-dev')) {
  throw new Error('Refusing to start in production with the local development database password. Set DATABASE_URL.')
}
