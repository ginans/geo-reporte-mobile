export interface AuthUser {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
}

export interface AuthSession {
  readonly accessToken: string;
  readonly refreshToken?: string;
  readonly expiresAt?: number;
  readonly user: AuthUser;
}

export interface AuthCredentials {
  readonly email: string;
  readonly password: string;
}

export interface AuthRegisterInput extends AuthCredentials {
  readonly fullName: string;
}
