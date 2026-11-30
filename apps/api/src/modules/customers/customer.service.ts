import crypto from 'crypto';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { CustomerModel, CustomerDocument } from './customer.model.js';
import { counterService } from '../counters/counter.service.js';
import { notificationService } from '../notifications/notification.service.js';
import { emitAdminCustomerUpdate } from '../notifications/socket.server.js';
import { logAuditEvent } from '../audit/audit.model.js';
import { sheetsService } from '../sheets/sheets.service.js';
import { localStorageService, LogoMimeType } from '../storage/localStorage.service.js';
import { ENV } from '../../config/env.js';
import {
  buildCustomerCode,
  buildCustomerLoginId,
  escapeRegex,
  normalizeCustomerFirstName,
} from '../../shared/utils/identity.util.js';

export const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET || `${ENV.JWT_SECRET}:customer`;
export const CUSTOMER_REFRESH_SECRET = process.env.CUSTOMER_REFRESH_SECRET || `${CUSTOMER_JWT_SECRET}:refresh`;

export class DatabaseUnavailableError extends Error {
  public readonly statusCode = 503;

  constructor(
    message = 'Customer service is temporarily unavailable because the database is offline. Please try again shortly.'
  ) {
    super(message);
    this.name = 'DatabaseUnavailableError';
  }
}

function ensureDatabaseConnected(): void {
  if (mongoose.connection.readyState !== 1) {
    throw new DatabaseUnavailableError();
  }
}

function buildCustomerSheetPayload(customer: CustomerDocument, actionBy?: string): Record<string, any> {
  return {
    recordId: customer._id.toString(),
    customerId: customer.customerId || 'PENDING',
    customerCode: customer.customerCode || '',
    loginId: customer.loginId || '',
    registrationDate: customer.createdAt ? new Date(customer.createdAt).toISOString() : new Date().toISOString(),
    fullName: customer.fullName,
    mobile: customer.mobile,
    email: customer.email || '',
    dob: customer.dob ? new Date(customer.dob).toISOString().split('T')[0] : '',
    addressLine1: customer.registeredAddress?.addressLine1 || '',
    addressLine2: customer.registeredAddress?.addressLine2 || '',
    landmark: customer.registeredAddress?.landmark || '',
    city: customer.registeredAddress?.city || '',
    state: customer.registeredAddress?.state || '',
    pincode: customer.registeredAddress?.pincode || '',
    status: customer.status,
    statusUpdatedAt: customer.updatedAt ? new Date(customer.updatedAt).toISOString() : new Date().toISOString(),
    actionBy: actionBy || customer.approvedBy || '',
  };
}

async function runWithOptionalTransaction<T>(
  work: (session?: mongoose.ClientSession) => Promise<T>
): Promise<T> {
  const session = await mongoose.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (err: any) {
    const msg = String(err?.message || '');
    const isStandaloneUnsupported =
      err?.code === 20 ||
      msg.includes('Transaction numbers are only allowed on a replica set member') ||
      msg.includes('does not support transactions');
    if (isStandaloneUnsupported) {
      return await work(undefined);
    }
    throw err;
  } finally {
    await session.endSession();
  }
}

export class CustomerService {
  /**
   * Customer Self-Registration
   * MongoDB Atlas is the primary authoritative store.
   * Saves customer in PENDING_APPROVAL status, creates durable Sheets outbox events, and triggers async sync.
   */
  async register(data: {
    fullName: string;
    mobile: string;
    email?: string;
    dob?: string;
    businessName?: string;
    businessLogoData?: { fileName: string; mimeType: LogoMimeType; dataBase64: string };
    addressLine1: string;
    addressLine2?: string;
    landmark?: string;
    city: string;
    state: string;
    pincode: string;
  }): Promise<{
    id: string;
    customerId?: string;
    customerCode?: string;
    loginId?: string;
    status: string;
    message: string;
    sheetsSyncStatus: string;
  }> {
    ensureDatabaseConnected();

    const normalizedMobile = data.mobile.trim();
    const normalizedEmail = data.email?.trim().toLowerCase() || undefined;

    const existing = await CustomerModel.findOne({ mobile: normalizedMobile });
    if (existing) {
      throw new Error('A customer with this mobile number is already registered.');
    }

    if (normalizedEmail) {
      const existingEmail = await CustomerModel.findOne({ email: normalizedEmail });
      if (existingEmail) {
        throw new Error('A customer with this email address is already registered.');
      }
    }

    const normalizedFirstName = normalizeCustomerFirstName(data.fullName);
    if (!normalizedFirstName) {
      throw new Error('Full name must contain at least one alphabetic character.');
    }

    const allocatedCustomerId = await counterService.allocateCustomerId();

    let businessLogoUrl: string | undefined;
    if (data.businessLogoData?.dataBase64) {
      const savedLogo = await localStorageService.saveBusinessLogo(
        normalizedMobile,
        data.businessLogoData.mimeType,
        data.businessLogoData.dataBase64
      );
      businessLogoUrl = savedLogo.url;
    }

    const saveWithUniqueIdentity = async (): Promise<{
      saved: CustomerDocument;
      customerJobId: string;
      historyJobId: string;
    }> => {
      const maxAttempts = 5;
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        const nameSeq = await counterService.allocateNameSequence(normalizedFirstName);
        const customerCode = buildCustomerCode(normalizedFirstName, nameSeq);
        const loginId = buildCustomerLoginId(customerCode, allocatedCustomerId);

        try {
          return await runWithOptionalTransaction(async (session) => {
            const customer = new CustomerModel({
              customerId: allocatedCustomerId,
              customerCode,
              normalizedFirstName,
              loginId,
              identityVersion: 1,
              fullName: data.fullName.trim(),
              mobile: normalizedMobile,
              email: normalizedEmail,
              dob: data.dob ? new Date(data.dob) : undefined,
              businessName: data.businessName?.trim() || undefined,
              businessLogoUrl,
              registeredAddress: {
                addressLine1: data.addressLine1.trim(),
                addressLine2: data.addressLine2?.trim() || undefined,
                landmark: data.landmark?.trim() || undefined,
                city: data.city.trim(),
                state: data.state.trim(),
                pincode: data.pincode.trim(),
              },
              status: 'PENDING_APPROVAL',
              sheetsSyncStatus: 'PENDING',
              tokenVersion: 0,
            });

            const savedDoc = await customer.save({ session });

            const customerJob = await sheetsService.createSyncJobDocument(
              {
                entityType: 'CUSTOMER',
                entityId: savedDoc._id.toString(),
                targetTab: ENV.GOOGLE_SHEETS_CUSTOMERS_TAB,
                operation: 'UPSERT_CUSTOMER',
                payload: buildCustomerSheetPayload(savedDoc, 'SELF_REGISTRATION'),
              },
              session
            );

            const historyJob = await sheetsService.createSyncJobDocument(
              {
                entityType: 'CUSTOMER',
                entityId: savedDoc._id.toString(),
                targetTab: ENV.GOOGLE_SHEETS_STATUS_HISTORY_TAB,
                operation: 'APPEND_STATUS_HISTORY',
                payload: {
                  recordId: savedDoc._id.toString(),
                  customerId: savedDoc.customerId || 'PENDING',
                  customerCode: savedDoc.customerCode || '',
                  loginId: savedDoc.loginId || '',
                  previousStatus: 'NONE',
                  newStatus: 'PENDING_APPROVAL',
                  changedAt: savedDoc.createdAt ? new Date(savedDoc.createdAt).toISOString() : new Date().toISOString(),
                  changedBy: 'SELF_REGISTRATION',
                  reason: '',
                },
              },
              session
            );

            return {
              saved: savedDoc,
              customerJobId: customerJob._id.toString(),
              historyJobId: historyJob._id.toString(),
            };
          });
        } catch (err: any) {
          const isDuplicateKey = err?.code === 11000;
          const dupKeys = err?.keyPattern ? Object.keys(err.keyPattern) : [];
          const isIdentityCollision =
            isDuplicateKey && (dupKeys.includes('customerCode') || dupKeys.includes('loginId'));
          if (isIdentityCollision && attempt < maxAttempts) {
            continue;
          }
          if (isDuplicateKey && dupKeys.includes('mobile')) {
            throw new Error('A customer with this mobile number is already registered.');
          }
          if (isDuplicateKey && dupKeys.includes('email')) {
            throw new Error('A customer with this email address is already registered.');
          }
          throw err;
        }
      }
      throw new Error('Could not allocate a unique customer identity. Please try again.');
    };

    const { saved, customerJobId, historyJobId } = await saveWithUniqueIdentity();

    // Dispatch admin in-app + real-time notification (non-blocking if notification fails)
    notificationService
      .createNotification({
        recipientRole: 'ADMIN',
        type: 'NEW_REGISTRATION',
        title: 'New Customer Registration',
        message: `${saved.fullName} (${saved.loginId || saved.mobile}) registered from ${saved.registeredAddress.city}. Approval required.`,
        relatedEntity: 'Customer',
        relatedId: saved._id.toString(),
        eventKey: `NEW_REGISTRATION:${saved._id.toString()}`,
        metadata: {
          fullName: saved.fullName,
          customerId: saved.customerId,
          customerCode: saved.customerCode,
          loginId: saved.loginId,
          city: saved.registeredAddress.city,
          status: saved.status,
        },
      })
      .catch((err) => console.warn('[Bookify Notification] Failed to create admin alert:', err?.message || err));

    emitAdminCustomerUpdate({
      action: 'REGISTERED',
      recordId: saved._id.toString(),
      status: saved.status,
    });

    // Trigger asynchronous Google Sheets sync without blocking registration response
    void Promise.all([
      sheetsService.processJob(customerJobId),
      sheetsService.processJob(historyJobId),
    ]);

    return {
      id: saved._id.toString(),
      customerId: saved.customerId,
      customerCode: saved.customerCode,
      loginId: saved.loginId,
      status: saved.status,
      sheetsSyncStatus: saved.sheetsSyncStatus || 'PENDING',
      message: 'Registration submitted successfully. Your account is pending administrative verification.',
    };
  }

  /**
   * Admin: List customer registrations with filters and pagination
   */
  async getCustomers(query: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: any[]; total: number; page: number; totalPages: number }> {
    ensureDatabaseConnected();

    const page = Math.max(1, query.page || 1);
    const limit = Math.min(50, query.limit || 20);
    const skip = (page - 1) * limit;

    const filter: Record<string, any> = {};
    if (query.status) {
      filter.status = query.status;
    }
    if (query.search) {
      const safeSearch = escapeRegex(query.search.trim());
      filter.$or = [
        { fullName: { $regex: safeSearch, $options: 'i' } },
        { mobile: { $regex: safeSearch, $options: 'i' } },
        { customerId: { $regex: safeSearch, $options: 'i' } },
        { customerCode: { $regex: safeSearch, $options: 'i' } },
        { loginId: { $regex: safeSearch, $options: 'i' } },
        { email: { $regex: safeSearch, $options: 'i' } },
      ];
    }

    const [items, total] = await Promise.all([
      CustomerModel.find(filter)
        .select('-passwordHash -passwordSetupToken')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      CustomerModel.countDocuments(filter),
    ]);

    return {
      items,
      total,
      page,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  /**
   * Admin: View specific customer detail
   */
  async getCustomerById(id: string): Promise<any | null> {
    ensureDatabaseConnected();

    if (mongoose.Types.ObjectId.isValid(id)) {
      return CustomerModel.findById(id).select('-passwordHash -passwordSetupToken');
    }
    const safeId = escapeRegex(id.trim());
    return CustomerModel.findOne({
      $or: [
        { customerId: { $regex: `^${safeId}$`, $options: 'i' } },
        { loginId: { $regex: `^${safeId}$`, $options: 'i' } },
        { customerCode: { $regex: `^${safeId}$`, $options: 'i' } },
      ],
    }).select('-passwordHash -passwordSetupToken');
  }

  /**
   * Admin: Approve Customer Registration
   * Assigns Customer ID (BK-CUS-000001), single-use password setup token, and queues Sheets sync
   */
  async approveCustomer(
    id: string,
    adminUser: { id: string; email?: string }
  ): Promise<{ customerId: string; customerCode?: string; loginId?: string; setupToken: string; customer: any }> {
    ensureDatabaseConnected();

    const rawToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    const customer = await CustomerModel.findById(id);
    if (!customer) throw new Error('Customer not found');

    if (customer.status === 'APPROVED') {
      throw new Error('Customer registration is already approved.');
    }

    const previousStatus = customer.status;
    // Reuse permanent identity allocated at registration; backfill only for legacy records
    const allocatedId = customer.customerId || (await counterService.allocateCustomerId());
    let allocatedCode = customer.customerCode;
    let allocatedNormalizedFirst = customer.normalizedFirstName;
    if (!allocatedCode) {
      allocatedNormalizedFirst =
        allocatedNormalizedFirst || normalizeCustomerFirstName(customer.fullName) || 'CUS';
      const seq = await counterService.allocateNameSequence(allocatedNormalizedFirst);
      allocatedCode = buildCustomerCode(allocatedNormalizedFirst, seq);
    }
    const allocatedLoginId = customer.loginId || buildCustomerLoginId(allocatedCode, allocatedId);
    const changedBy = adminUser.email || adminUser.id;

    const { updated, customerJobId, historyJobId } = await runWithOptionalTransaction(async (session) => {
      customer.customerId = allocatedId;
      customer.customerCode = allocatedCode;
      customer.normalizedFirstName = allocatedNormalizedFirst;
      customer.loginId = allocatedLoginId;
      customer.identityVersion = customer.identityVersion || 1;
      customer.status = 'APPROVED';
      customer.passwordSetupToken = hashedToken;
      customer.passwordSetupExpiresAt = expiresAt;
      customer.approvedBy = changedBy;
      customer.approvedAt = new Date();
      customer.sheetsSyncStatus = 'PENDING';

      const updatedDoc = await customer.save({ session });

      const customerJob = await sheetsService.createSyncJobDocument(
        {
          entityType: 'CUSTOMER',
          entityId: updatedDoc._id.toString(),
          targetTab: ENV.GOOGLE_SHEETS_CUSTOMERS_TAB,
          operation: 'UPSERT_CUSTOMER',
          payload: buildCustomerSheetPayload(updatedDoc, changedBy),
        },
        session
      );

      const historyJob = await sheetsService.createSyncJobDocument(
        {
          entityType: 'CUSTOMER',
          entityId: updatedDoc._id.toString(),
          targetTab: ENV.GOOGLE_SHEETS_STATUS_HISTORY_TAB,
          operation: 'APPEND_STATUS_HISTORY',
          payload: {
            recordId: updatedDoc._id.toString(),
            customerId: allocatedId,
            previousStatus,
            newStatus: 'APPROVED',
            changedAt: new Date().toISOString(),
            changedBy,
            reason: '',
          },
        },
        session
      );

      return {
        updated: updatedDoc,
        customerJobId: customerJob._id.toString(),
        historyJobId: historyJob._id.toString(),
      };
    });

    await logAuditEvent({
      action: 'CUSTOMER_APPROVED',
      performedBy: adminUser.id,
      userEmail: adminUser.email,
      targetEntity: 'Customer',
      targetId: allocatedId,
      changes: { status: 'APPROVED', customerId: allocatedId },
    });

    notificationService
      .createNotification({
        recipientRole: 'ADMIN',
        type: 'ACCOUNT_APPROVED',
        title: 'Customer Approved',
        message: `${updated.fullName} approved with Customer ID ${allocatedId}.`,
        relatedEntity: 'Customer',
        relatedId: updated._id.toString(),
        eventKey: `ACCOUNT_APPROVED:${updated._id.toString()}:${allocatedId}`,
        metadata: { customerId: allocatedId, status: 'APPROVED' },
      })
      .catch((err) => console.warn('[Bookify Notification] Failed to record approval alert:', err?.message || err));

    emitAdminCustomerUpdate({
      action: 'APPROVED',
      customerId: allocatedId,
      recordId: updated._id.toString(),
      status: 'APPROVED',
    });

    void Promise.all([
      sheetsService.processJob(customerJobId),
      sheetsService.processJob(historyJobId),
    ]);

    return {
      customerId: allocatedId,
      customerCode: updated.customerCode,
      loginId: updated.loginId,
      setupToken: rawToken,
      customer: {
        id: updated._id.toString(),
        customerId: updated.customerId,
        customerCode: updated.customerCode,
        loginId: updated.loginId,
        fullName: updated.fullName,
        mobile: updated.mobile,
        email: updated.email,
        status: updated.status,
      },
    };
  }

  /**
   * Admin: Reject Customer Registration with mandatory reason
   */
  async rejectCustomer(
    id: string,
    reason: string,
    adminUser: { id: string; email?: string }
  ): Promise<any> {
    ensureDatabaseConnected();

    const customer = await CustomerModel.findById(id);
    if (!customer) throw new Error('Customer not found');

    const previousStatus = customer.status;
    const changedBy = adminUser.email || adminUser.id;

    const { updated, customerJobId, historyJobId } = await runWithOptionalTransaction(async (session) => {
      customer.status = 'REJECTED';
      customer.rejectionReason = reason;
      customer.sheetsSyncStatus = 'PENDING';
      const updatedDoc = await customer.save({ session });

      const customerJob = await sheetsService.createSyncJobDocument(
        {
          entityType: 'CUSTOMER',
          entityId: updatedDoc._id.toString(),
          targetTab: ENV.GOOGLE_SHEETS_CUSTOMERS_TAB,
          operation: 'UPSERT_CUSTOMER',
          payload: buildCustomerSheetPayload(updatedDoc, changedBy),
        },
        session
      );

      const historyJob = await sheetsService.createSyncJobDocument(
        {
          entityType: 'CUSTOMER',
          entityId: updatedDoc._id.toString(),
          targetTab: ENV.GOOGLE_SHEETS_STATUS_HISTORY_TAB,
          operation: 'APPEND_STATUS_HISTORY',
          payload: {
            recordId: updatedDoc._id.toString(),
            customerId: updatedDoc.customerId || 'PENDING',
            previousStatus,
            newStatus: 'REJECTED',
            changedAt: new Date().toISOString(),
            changedBy,
            reason,
          },
        },
        session
      );

      return {
        updated: updatedDoc,
        customerJobId: customerJob._id.toString(),
        historyJobId: historyJob._id.toString(),
      };
    });

    await logAuditEvent({
      action: 'CUSTOMER_REJECTED',
      performedBy: adminUser.id,
      userEmail: adminUser.email,
      targetEntity: 'Customer',
      targetId: id,
      changes: { status: 'REJECTED', reason },
    });

    notificationService
      .createNotification({
        recipientRole: 'ADMIN',
        type: 'ACCOUNT_REJECTED',
        title: 'Customer Rejected',
        message: `${updated.fullName} registration rejected.`,
        relatedEntity: 'Customer',
        relatedId: updated._id.toString(),
        eventKey: `ACCOUNT_REJECTED:${updated._id.toString()}:${updated.updatedAt ? new Date(updated.updatedAt).getTime() : Date.now()}`,
        metadata: { status: 'REJECTED' },
      })
      .catch((err) => console.warn('[Bookify Notification] Failed to record rejection alert:', err?.message || err));

    emitAdminCustomerUpdate({
      action: 'REJECTED',
      customerId: updated.customerId,
      recordId: updated._id.toString(),
      status: 'REJECTED',
    });

    void Promise.all([
      sheetsService.processJob(customerJobId),
      sheetsService.processJob(historyJobId),
    ]);

    return updated;
  }

  /**
   * Admin: Suspend Customer Account with reason
   */
  async suspendCustomer(
    id: string,
    reason: string,
    adminUser: { id: string; email?: string }
  ): Promise<any> {
    ensureDatabaseConnected();

    const customer = await CustomerModel.findById(id);
    if (!customer) throw new Error('Customer not found');

    const previousStatus = customer.status;
    const changedBy = adminUser.email || adminUser.id;

    const { updated, customerJobId, historyJobId } = await runWithOptionalTransaction(async (session) => {
      customer.status = 'SUSPENDED';
      customer.suspensionReason = reason;
      customer.suspendedAt = new Date();
      customer.tokenVersion = (customer.tokenVersion || 0) + 1; // Invalidate active JWTs
      customer.sheetsSyncStatus = 'PENDING';

      const updatedDoc = await customer.save({ session });

      const customerJob = await sheetsService.createSyncJobDocument(
        {
          entityType: 'CUSTOMER',
          entityId: updatedDoc._id.toString(),
          targetTab: ENV.GOOGLE_SHEETS_CUSTOMERS_TAB,
          operation: 'UPSERT_CUSTOMER',
          payload: buildCustomerSheetPayload(updatedDoc, changedBy),
        },
        session
      );

      const historyJob = await sheetsService.createSyncJobDocument(
        {
          entityType: 'CUSTOMER',
          entityId: updatedDoc._id.toString(),
          targetTab: ENV.GOOGLE_SHEETS_STATUS_HISTORY_TAB,
          operation: 'APPEND_STATUS_HISTORY',
          payload: {
            recordId: updatedDoc._id.toString(),
            customerId: updatedDoc.customerId || 'PENDING',
            previousStatus,
            newStatus: 'SUSPENDED',
            changedAt: new Date().toISOString(),
            changedBy,
            reason,
          },
        },
        session
      );

      return {
        updated: updatedDoc,
        customerJobId: customerJob._id.toString(),
        historyJobId: historyJob._id.toString(),
      };
    });

    await logAuditEvent({
      action: 'CUSTOMER_SUSPENDED',
      performedBy: adminUser.id,
      userEmail: adminUser.email,
      targetEntity: 'Customer',
      targetId: id,
      changes: { status: 'SUSPENDED', reason },
    });

    void Promise.all([
      sheetsService.processJob(customerJobId),
      sheetsService.processJob(historyJobId),
    ]);

    return updated;
  }

  /**
   * Verify Password Setup Token without consuming it
   */
  async verifySetupToken(rawToken: string): Promise<{ valid: boolean; fullName: string; customerId?: string }> {
    ensureDatabaseConnected();

    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    const customer = await CustomerModel.findOne({
      passwordSetupToken: hashedToken,
      passwordSetupExpiresAt: { $gt: new Date() },
    });

    if (!customer) {
      throw new Error('Password setup link is invalid or has expired.');
    }

    return { valid: true, fullName: customer.fullName, customerId: customer.customerId };
  }

  /**
   * Consume Setup Token & Save Hashed Password
   */
  async setupPassword(rawToken: string, newPass: string): Promise<{ success: boolean; customerId?: string }> {
    ensureDatabaseConnected();

    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    const hashedPassword = await bcrypt.hash(newPass, 10);

    const customer = await CustomerModel.findOne({
      passwordSetupToken: hashedToken,
      passwordSetupExpiresAt: { $gt: new Date() },
    }).select('+passwordSetupToken +passwordSetupExpiresAt');

    if (!customer) {
      throw new Error('Password setup link is invalid or has expired.');
    }

    customer.passwordHash = hashedPassword;
    customer.passwordSetupToken = undefined;
    customer.passwordSetupExpiresAt = undefined;
    customer.tokenVersion = (customer.tokenVersion || 0) + 1;

    await customer.save();

    await logAuditEvent({
      action: 'CUSTOMER_PASSWORD_SETUP',
      performedBy: customer.customerId || customer._id.toString(),
      targetEntity: 'Customer',
      targetId: customer.customerId || customer._id.toString(),
    });

    return { success: true, customerId: customer.customerId };
  }

  /**
   * Customer Login
   * Authenticates by Customer ID (BK-CUS-000001) or Mobile Number
   */
  async login(identifier: string, pass: string): Promise<{ token: string; refreshToken: string; customer: any }> {
    ensureDatabaseConnected();

    const cleanId = identifier.trim();
    const safeCleanId = escapeRegex(cleanId);

    const customer = await CustomerModel.findOne({
      $or: [
        { mobile: cleanId },
        { customerId: { $regex: `^${safeCleanId}$`, $options: 'i' } },
        { loginId: { $regex: `^${safeCleanId}$`, $options: 'i' } },
      ],
    });

    if (!customer) {
      throw new Error('Invalid Customer ID/Mobile or Password.');
    }

    if (customer.status === 'PENDING_APPROVAL') {
      throw new Error('Your registration is pending approval by the Bookify administration team.');
    }

    if (customer.status === 'REJECTED') {
      throw new Error(`Your account registration was rejected. Reason: ${customer.rejectionReason || 'Not specified'}`);
    }

    if (customer.status === 'SUSPENDED') {
      throw new Error(`Your account is currently suspended. Reason: ${customer.suspensionReason || 'Contact support'}`);
    }

    if (!customer.passwordHash) {
      throw new Error('Password has not been set up yet. Please click the setup link sent to you.');
    }

    const isMatch = await bcrypt.compare(pass, customer.passwordHash);
    if (!isMatch) {
      throw new Error('Invalid Customer ID/Mobile or Password.');
    }

    const { token, refreshToken, refreshJti } = this.generateTokens(customer);
    customer.activeRefreshJtiHash = crypto.createHash('sha256').update(refreshJti).digest('hex');
    await customer.save();

    await logAuditEvent({
      action: 'CUSTOMER_LOGIN',
      performedBy: customer.customerId || customer._id.toString(),
      targetEntity: 'Customer',
      targetId: customer.customerId || customer._id.toString(),
    });

    return {
      token,
      refreshToken,
      customer: {
        id: customer._id.toString(),
        customerId: customer.customerId,
        customerCode: customer.customerCode,
        loginId: customer.loginId,
        fullName: customer.fullName,
        mobile: customer.mobile,
        email: customer.email,
        dob: customer.dob,
        status: customer.status,
        registeredAddress: customer.registeredAddress,
      },
    };
  }

  /**
   * Refresh Customer Session Token
   * Validates refresh token, prevents replay via activeRefreshJtiHash, rotates tokens, and confirms active account status
   */
  async refreshToken(rawRefreshToken: string): Promise<{ token: string; refreshToken: string; customer: any }> {
    ensureDatabaseConnected();

    if (!rawRefreshToken) {
      throw new Error('Refresh token is required');
    }

    let decoded: any;
    try {
      decoded = jwt.verify(rawRefreshToken, CUSTOMER_REFRESH_SECRET, {
        issuer: 'bookify-api',
        audience: 'bookify-customer',
      });
    } catch {
      throw new Error('Invalid or expired refresh token');
    }

    if (decoded.type !== 'CUSTOMER_REFRESH' || !decoded.id) {
      throw new Error('Invalid refresh token type');
    }

    const customer = await CustomerModel.findById(decoded.id).select('+activeRefreshJtiHash');
    if (!customer) {
      throw new Error('Customer account no longer exists');
    }

    if (customer.status !== 'APPROVED') {
      throw new Error(`Customer account is ${customer.status}`);
    }

    if ((customer.tokenVersion || 0) !== (decoded.tokenVersion || 0)) {
      throw new Error('Session has been revoked or expired. Please sign in again.');
    }

    // Replay detection: if a rotated/old refresh token is reused, revoke the entire session
    if (customer.activeRefreshJtiHash) {
      const presentedJtiHash = decoded.jti
        ? crypto.createHash('sha256').update(String(decoded.jti)).digest('hex')
        : '';
      if (presentedJtiHash !== customer.activeRefreshJtiHash) {
        customer.tokenVersion = (customer.tokenVersion || 0) + 1;
        customer.activeRefreshJtiHash = undefined;
        await customer.save();
        throw new Error('Refresh token reuse detected. Session revoked.');
      }
    }

    const { token: newAccessToken, refreshToken: newRefreshToken, refreshJti: newJti } =
      this.generateTokens(customer);
    customer.activeRefreshJtiHash = crypto.createHash('sha256').update(newJti).digest('hex');
    await customer.save();

    return {
      token: newAccessToken,
      refreshToken: newRefreshToken,
      customer: {
        id: customer._id.toString(),
        customerId: customer.customerId,
        customerCode: customer.customerCode,
        loginId: customer.loginId,
        fullName: customer.fullName,
        mobile: customer.mobile,
        email: customer.email,
        dob: customer.dob,
        status: customer.status,
        registeredAddress: customer.registeredAddress,
      },
    };
  }

  /**
   * Helper to generate Access and Refresh JWTs for a customer
   */
  generateTokens(customer: any): { token: string; refreshToken: string; refreshJti: string } {
    const tokenPayload = {
      type: 'CUSTOMER_AUTH',
      id: (customer._id || customer.id).toString(),
      customerId: customer.customerId,
      customerCode: customer.customerCode,
      loginId: customer.loginId,
      mobile: customer.mobile,
      status: customer.status,
      tokenVersion: customer.tokenVersion || 0,
    };

    const token = jwt.sign(tokenPayload, CUSTOMER_JWT_SECRET, {
      expiresIn: '1h',
      issuer: 'bookify-api',
      audience: 'bookify-customer',
    });

    const refreshJti = crypto.randomUUID();
    const refreshPayload = {
      type: 'CUSTOMER_REFRESH',
      id: (customer._id || customer.id).toString(),
      customerId: customer.customerId,
      tokenVersion: customer.tokenVersion || 0,
      jti: refreshJti,
    };

    const refreshToken = jwt.sign(refreshPayload, CUSTOMER_REFRESH_SECRET, {
      expiresIn: '7d',
      issuer: 'bookify-api',
      audience: 'bookify-customer',
    });

    return { token, refreshToken, refreshJti };
  }

  /**
   * Revoke Customer Session (Logout)
   * Increments tokenVersion and clears active refresh JTI hash
   */
  async logout(id: string): Promise<void> {
    ensureDatabaseConnected();

    if (!id) return;
    const customer = await CustomerModel.findById(id).select('+activeRefreshJtiHash');
    if (customer) {
      customer.tokenVersion = (customer.tokenVersion || 0) + 1;
      customer.activeRefreshJtiHash = undefined;
      await customer.save();

      await logAuditEvent({
        action: 'CUSTOMER_LOGOUT',
        performedBy: customer.customerId || customer._id.toString(),
        targetEntity: 'Customer',
        targetId: customer.customerId || customer._id.toString(),
      });
    }
  }

  /**
   * Get Current Customer Profile
   */
  async getProfile(id: string): Promise<any> {
    ensureDatabaseConnected();

    const customer = await CustomerModel.findById(id).select('-passwordHash -passwordSetupToken');
    if (!customer) throw new Error('Customer not found');
    return customer;
  }

  /**
   * Update Customer Registered Address (Permanent Profile Update)
   */
  async updateAddress(
    id: string,
    addressData: {
      addressLine1: string;
      addressLine2?: string;
      landmark?: string;
      city: string;
      state: string;
      pincode: string;
    }
  ): Promise<any> {
    ensureDatabaseConnected();

    const customer = await CustomerModel.findById(id);
    if (!customer) {
      throw new Error('Customer not found');
    }

    if (customer.status !== 'APPROVED') {
      throw new Error(`Cannot update address. Account status is ${customer.status}`);
    }

    customer.registeredAddress = {
      addressLine1: addressData.addressLine1.trim(),
      addressLine2: addressData.addressLine2?.trim() || undefined,
      landmark: addressData.landmark?.trim() || undefined,
      city: addressData.city.trim(),
      state: addressData.state.trim(),
      pincode: addressData.pincode.trim(),
    };

    await customer.save();

    await logAuditEvent({
      action: 'CUSTOMER_PROFILE_ADDRESS_UPDATE',
      performedBy: customer.customerId || customer._id.toString(),
      targetEntity: 'Customer',
      targetId: customer.customerId || customer._id.toString(),
      changes: { registeredAddress: customer.registeredAddress },
    });

    try {
      const customerJob = await sheetsService.createSyncJobDocument({
        entityType: 'CUSTOMER',
        entityId: customer._id.toString(),
        targetTab: ENV.GOOGLE_SHEETS_CUSTOMERS_TAB,
        operation: 'UPSERT_CUSTOMER',
        payload: buildCustomerSheetPayload(customer, customer.customerId),
      });
      void sheetsService.processJob(customerJob._id.toString());
    } catch {
      // Sheets sync failure will be handled by outbox retry worker
    }

    return customer;
  }

  /**
   * Update Customer Business Branding Profile (Permanent Profile Update)
   */
  async updateBusinessProfile(
    id: string,
    data: { businessName?: string; businessLogoUrl?: string; clearLogo?: boolean }
  ): Promise<any> {
    ensureDatabaseConnected();

    const customer = await CustomerModel.findById(id);
    if (!customer) {
      throw new Error('Customer not found');
    }
    if (customer.status !== 'APPROVED') {
      throw new Error(`Cannot update business profile. Account status is ${customer.status}`);
    }

    if (typeof data.businessName === 'string') {
      customer.businessName = data.businessName.trim() || undefined;
    }
    if (data.clearLogo) {
      customer.businessLogoUrl = undefined;
    } else if (typeof data.businessLogoUrl === 'string' && data.businessLogoUrl.trim()) {
      customer.businessLogoUrl = data.businessLogoUrl.trim();
    }

    await customer.save();

    await logAuditEvent({
      action: 'CUSTOMER_BUSINESS_PROFILE_UPDATE',
      performedBy: customer.customerId || customer._id.toString(),
      targetEntity: 'Customer',
      targetId: customer.customerId || customer._id.toString(),
      changes: { businessName: customer.businessName, businessLogoUrl: customer.businessLogoUrl },
    });

    return customer;
  }
}

export const customerService = new CustomerService();
