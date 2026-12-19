export const models = {
  user: { modelName: 'auth_user' },
  account: { modelName: 'auth_account', accountLinking: { enabled: false }, encryptOAuthTokens: true },
  session: { modelName: 'auth_session', expiresIn: 604800, freshAge: 900 },
  verification: { modelName: 'auth_verification' },
}
