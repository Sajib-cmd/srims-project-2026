export interface AuthUserPayload {
  userId: bigint;
  fullName: string;
  email: string;
  role: string;
}

export interface RegisterDTO {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  role: "ADMIN" | "LANDLORD" | "TENANT";
}

export interface LoginDTO {
  email: string;
  password: string;
}
