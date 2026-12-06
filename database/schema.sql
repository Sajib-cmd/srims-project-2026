CREATE DATABASE IF NOT EXISTS srims CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE srims;

CREATE TABLE IF NOT EXISTS Users (
  user_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(25) NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('ADMIN','LANDLORD','TENANT') NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_phone (phone),
  KEY idx_users_role (role)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Admins (
  admin_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  department VARCHAR(100) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (admin_id),
  UNIQUE KEY uq_admin_user (user_id),
  CONSTRAINT fk_admin_user FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Landlords (
  landlord_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  verification_status ENUM('PENDING','VERIFIED','REJECTED') NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (landlord_id),
  UNIQUE KEY uq_landlord_user (user_id),
  CONSTRAINT fk_landlord_user FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Tenants (
  tenant_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  date_of_birth DATE NULL,
  present_address VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (tenant_id),
  UNIQUE KEY uq_tenant_user (user_id),
  CONSTRAINT fk_tenant_user FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Identity_Verifications (
  verification_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  document_type ENUM('NID','PASSPORT','OTHER') NOT NULL DEFAULT 'NID',
  document_reference VARCHAR(255) NOT NULL COMMENT 'Store a protected reference or masked identifier; do not store raw NID images publicly',
  verification_status ENUM('PENDING','VERIFIED','REJECTED') NOT NULL DEFAULT 'PENDING',
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  verified_at DATETIME NULL,
  reviewed_by_admin_id BIGINT UNSIGNED NULL,
  review_note VARCHAR(500) NULL,
  PRIMARY KEY (verification_id),
  KEY idx_identity_user_status (user_id, verification_status),
  CONSTRAINT fk_identity_user FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_identity_admin FOREIGN KEY (reviewed_by_admin_id) REFERENCES Admins(admin_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS OTP_Challenges (
  otp_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  phone VARCHAR(25) NOT NULL,
  otp_hash VARCHAR(255) NOT NULL,
  status ENUM('PENDING','VERIFIED','EXPIRED','FAILED') NOT NULL DEFAULT 'PENDING',
  expires_at DATETIME NOT NULL,
  verified_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (otp_id),
  KEY idx_otp_user_status (user_id, status),
  CONSTRAINT fk_otp_user FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Properties (
  property_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  property_name VARCHAR(160) NOT NULL,
  property_address VARCHAR(500) NOT NULL,
  area VARCHAR(120) NOT NULL,
  city VARCHAR(120) NOT NULL DEFAULT 'Chattogram',
  property_type ENUM('APARTMENT','HOUSE','BUILDING','ROOM','OTHER') NOT NULL DEFAULT 'APARTMENT',
  description TEXT NULL,
  verification_status ENUM('PENDING','VERIFIED','REJECTED') NOT NULL DEFAULT 'PENDING',
  verified_by_admin_id BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (property_id),
  KEY idx_properties_area_city (area, city),
  KEY idx_properties_verification (verification_status),
  CONSTRAINT fk_property_verified_admin FOREIGN KEY (verified_by_admin_id) REFERENCES Admins(admin_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Property_Ownership (
  ownership_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  landlord_id BIGINT UNSIGNED NOT NULL,
  property_id BIGINT UNSIGNED NOT NULL,
  ownership_start DATE NOT NULL,
  ownership_end DATE NULL,
  document_reference VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (ownership_id),
  UNIQUE KEY uq_property_owner_start (landlord_id, property_id, ownership_start),
  KEY idx_ownership_property (property_id),
  CONSTRAINT fk_ownership_landlord FOREIGN KEY (landlord_id) REFERENCES Landlords(landlord_id) ON DELETE RESTRICT,
  CONSTRAINT fk_ownership_property FOREIGN KEY (property_id) REFERENCES Properties(property_id) ON DELETE RESTRICT,
  CONSTRAINT chk_ownership_dates CHECK (ownership_end IS NULL OR ownership_end >= ownership_start)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Units (
  unit_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  property_id BIGINT UNSIGNED NOT NULL,
  unit_number VARCHAR(40) NOT NULL,
  floor VARCHAR(30) NULL,
  monthly_rent DECIMAL(12,2) NOT NULL,
  bedrooms TINYINT UNSIGNED NOT NULL DEFAULT 1,
  bathrooms TINYINT UNSIGNED NOT NULL DEFAULT 1,
  unit_status ENUM('AVAILABLE','OCCUPIED','MAINTENANCE') NOT NULL DEFAULT 'AVAILABLE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (unit_id),
  UNIQUE KEY uq_unit_property_number (property_id, unit_number),
  KEY idx_units_status (unit_status),
  CONSTRAINT fk_unit_property FOREIGN KEY (property_id) REFERENCES Properties(property_id) ON DELETE CASCADE,
  CONSTRAINT chk_unit_rent CHECK (monthly_rent >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Tenancies (
  tenancy_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  tenant_id BIGINT UNSIGNED NOT NULL,
  unit_id BIGINT UNSIGNED NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NULL,
  tenancy_status ENUM('PENDING','ACTIVE','COMPLETED','CANCELLED') NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (tenancy_id),
  KEY idx_tenancy_tenant (tenant_id),
  KEY idx_tenancy_unit_status (unit_id, tenancy_status),
  CONSTRAINT fk_tenancy_tenant FOREIGN KEY (tenant_id) REFERENCES Tenants(tenant_id) ON DELETE RESTRICT,
  CONSTRAINT fk_tenancy_unit FOREIGN KEY (unit_id) REFERENCES Units(unit_id) ON DELETE RESTRICT,
  CONSTRAINT chk_tenancy_dates CHECK (end_date IS NULL OR end_date >= start_date)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Rental_Agreements (
  agreement_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  tenancy_id BIGINT UNSIGNED NOT NULL,
  agreement_number VARCHAR(80) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NULL,
  monthly_rent DECIMAL(12,2) NOT NULL,
  terms_text TEXT NULL,
  document_path VARCHAR(500) NULL,
  agreement_status ENUM('DRAFT','ACTIVE','EXPIRED','TERMINATED') NOT NULL DEFAULT 'DRAFT',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (agreement_id),
  UNIQUE KEY uq_agreement_number (agreement_number),
  KEY idx_agreement_tenancy (tenancy_id),
  CONSTRAINT fk_agreement_tenancy FOREIGN KEY (tenancy_id) REFERENCES Tenancies(tenancy_id) ON DELETE CASCADE,
  CONSTRAINT chk_agreement_rent CHECK (monthly_rent >= 0),
  CONSTRAINT chk_agreement_dates CHECK (end_date IS NULL OR end_date >= start_date)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Rent_Payments (
  payment_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  tenancy_id BIGINT UNSIGNED NOT NULL,
  payment_month DATE NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  payment_date DATE NULL,
  payment_method ENUM('CASH','BANK','MOBILE_FINANCIAL_SERVICE','OTHER') NOT NULL DEFAULT 'CASH',
  transaction_reference VARCHAR(120) NULL,
  payment_status ENUM('PENDING','PAID','OVERDUE','CANCELLED') NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (payment_id),
  UNIQUE KEY uq_rent_month (tenancy_id, payment_month),
  KEY idx_rent_status_date (payment_status, payment_month),
  CONSTRAINT fk_payment_tenancy FOREIGN KEY (tenancy_id) REFERENCES Tenancies(tenancy_id) ON DELETE RESTRICT,
  CONSTRAINT chk_payment_amount CHECK (amount >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Utility_Bills (
  bill_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  tenancy_id BIGINT UNSIGNED NOT NULL,
  bill_type ENUM('ELECTRICITY','GAS','WATER','INTERNET','OTHER') NOT NULL,
  billing_month DATE NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  due_date DATE NOT NULL,
  paid_at DATE NULL,
  bill_status ENUM('UNPAID','PAID','OVERDUE') NOT NULL DEFAULT 'UNPAID',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (bill_id),
  KEY idx_utility_tenancy_month (tenancy_id, billing_month),
  KEY idx_utility_status_due (bill_status, due_date),
  CONSTRAINT fk_utility_tenancy FOREIGN KEY (tenancy_id) REFERENCES Tenancies(tenancy_id) ON DELETE RESTRICT,
  CONSTRAINT chk_utility_amount CHECK (amount >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Complaints (
  complaint_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  tenant_id BIGINT UNSIGNED NOT NULL,
  tenancy_id BIGINT UNSIGNED NOT NULL,
  description TEXT NOT NULL,
  complaint_status ENUM('SUBMITTED','IN_REVIEW','RESOLVED','REJECTED') NOT NULL DEFAULT 'SUBMITTED',
  admin_note VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at DATETIME NULL,
  PRIMARY KEY (complaint_id),
  KEY idx_complaint_status_date (complaint_status, created_at),
  CONSTRAINT fk_complaint_tenant FOREIGN KEY (tenant_id) REFERENCES Tenants(tenant_id) ON DELETE RESTRICT,
  CONSTRAINT fk_complaint_tenancy FOREIGN KEY (tenancy_id) REFERENCES Tenancies(tenancy_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Notices (
  notice_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  admin_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  audience ENUM('ALL','LANDLORD','TENANT') NOT NULL DEFAULT 'ALL',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notice_admin FOREIGN KEY (admin_id) REFERENCES Admins(admin_id) ON DELETE RESTRICT,
  PRIMARY KEY (notice_id),
  KEY idx_notice_audience_date (audience, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Audit_Logs (
  log_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NULL,
  action VARCHAR(120) NOT NULL,
  entity_type VARCHAR(80) NULL,
  entity_id BIGINT UNSIGNED NULL,
  details_json JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (log_id),
  KEY idx_audit_user_date (user_id, created_at),
  KEY idx_audit_entity (entity_type, entity_id),
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE SET NULL
) ENGINE=InnoDB;
