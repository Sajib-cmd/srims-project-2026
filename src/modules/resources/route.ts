import { Router } from "express";
import { prisma } from "../../app/core/utils/db";
import { catchAsync } from "../../app/core/utils/catchAsync";
import { sendResponse } from "../../app/core/utils/sendResponse";
import { authenticate } from "../../app/core/middleware/auth";
import { AppError } from "../../app/core/error/AppError";

const router = Router();

// Helper to get Profile IDs
async function getProfileId(role: string, userId: bigint) {
  if (role === "LANDLORD") {
    const l = await prisma.landlord.findUnique({ where: { userId } });
    return l?.landlordId;
  }
  if (role === "ADMIN") {
    const a = await prisma.admin.findUnique({ where: { userId } });
    return a?.adminId;
  }
  if (role === "TENANT") {
    const t = await prisma.tenant.findUnique({ where: { userId } });
    return t?.tenantId;
  }
  return null;
}

// GET /resources?type=...
router.get(
  "/",
  authenticate,
  catchAsync(async (req, res) => {
    const user = req.user!;
    const type = req.query.type as string;

    let data: any = [];

    switch (type) {
      case "properties":
        if (user.role === "ADMIN") {
          data = await prisma.$queryRawUnsafe(`
            SELECT p.*, GROUP_CONCAT(DISTINCT u.full_name ORDER BY u.full_name SEPARATOR ', ') AS landlord_names
            FROM Properties p LEFT JOIN Property_Ownership po ON po.property_id=p.property_id AND po.ownership_end IS NULL
            LEFT JOIN Landlords l ON l.landlord_id=po.landlord_id LEFT JOIN Users u ON u.user_id=l.user_id
            GROUP BY p.property_id ORDER BY p.created_at DESC
          `);
        } else if (user.role === "LANDLORD") {
          data = await prisma.property.findMany({
            where: { ownershipRecords: { some: { landlord: { userId: user.userId }, ownershipEnd: null } } },
            orderBy: { createdAt: "desc" },
          });
        } else {
          data = await prisma.property.findMany({
            where: { verificationStatus: "VERIFIED" },
            orderBy: { createdAt: "desc" },
          });
        }
        break;

      case "units":
        if (user.role === "ADMIN") {
          data = await prisma.unit.findMany({
            include: { property: { select: { propertyName: true, area: true, city: true } } },
            orderBy: { createdAt: "desc" },
          });
        } else if (user.role === "LANDLORD") {
          data = await prisma.unit.findMany({
            where: { property: { ownershipRecords: { some: { landlord: { userId: user.userId }, ownershipEnd: null } } } },
            include: { property: { select: { propertyName: true, area: true, city: true } } },
            orderBy: { createdAt: "desc" },
          });
        } else {
          data = await prisma.unit.findMany({
            where: { property: { verificationStatus: "VERIFIED" }, unitStatus: "AVAILABLE" },
            include: { property: { select: { propertyName: true, area: true, city: true } } },
            orderBy: { property: { area: "asc" } },
          });
        }
        break;

      case "tenancies":
        const tenancyInclude = {
          tenant: { include: { user: { select: { fullName: true, email: true } } } },
          unit: { include: { property: { select: { propertyName: true, area: true } } } },
        };
        if (user.role === "ADMIN") {
          data = await prisma.tenancy.findMany({ include: tenancyInclude, orderBy: { createdAt: "desc" } });
        } else if (user.role === "LANDLORD") {
          data = await prisma.tenancy.findMany({
            where: { unit: { property: { ownershipRecords: { some: { landlord: { userId: user.userId }, ownershipEnd: null } } } } },
            include: tenancyInclude,
            orderBy: { createdAt: "desc" },
          });
        } else {
          data = await prisma.tenancy.findMany({
            where: { tenant: { userId: user.userId } },
            include: tenancyInclude,
            orderBy: { createdAt: "desc" },
          });
        }
        break;

      case "payments":
        const paymentInclude = {
          tenancy: {
            include: {
              tenant: { include: { user: { select: { fullName: true } } } },
              unit: { include: { property: { select: { propertyName: true } } } },
            },
          },
        };
        if (user.role === "ADMIN") {
          data = await prisma.rentPayment.findMany({ include: paymentInclude, orderBy: { paymentMonth: "desc" } });
        } else if (user.role === "LANDLORD") {
          data = await prisma.rentPayment.findMany({
            where: { tenancy: { unit: { property: { ownershipRecords: { some: { landlord: { userId: user.userId }, ownershipEnd: null } } } } } },
            include: paymentInclude,
            orderBy: { paymentMonth: "desc" },
          });
        } else {
          data = await prisma.rentPayment.findMany({
            where: { tenancy: { tenant: { userId: user.userId } } },
            include: paymentInclude,
            orderBy: { paymentMonth: "desc" },
          });
        }
        break;

      case "utility-bills":
        const billInclude = {
          tenancy: {
            include: {
              tenant: { include: { user: { select: { fullName: true } } } },
              unit: { include: { property: { select: { propertyName: true } } } },
            },
          },
        };
        if (user.role === "ADMIN") {
          data = await prisma.utilityBill.findMany({ include: billInclude, orderBy: { dueDate: "desc" } });
        } else if (user.role === "LANDLORD") {
          data = await prisma.utilityBill.findMany({
            where: { tenancy: { unit: { property: { ownershipRecords: { some: { landlord: { userId: user.userId }, ownershipEnd: null } } } } } },
            include: billInclude,
            orderBy: { dueDate: "desc" },
          });
        } else {
          data = await prisma.utilityBill.findMany({
            where: { tenancy: { tenant: { userId: user.userId } } },
            include: billInclude,
            orderBy: { dueDate: "desc" },
          });
        }
        break;

      case "complaints":
        const complaintInclude = {
          tenant: { include: { user: { select: { fullName: true } } } },
          tenancy: { include: { unit: { include: { property: { select: { propertyName: true } } } } } },
        };
        if (user.role === "ADMIN") {
          data = await prisma.complaint.findMany({ include: complaintInclude, orderBy: { createdAt: "desc" } });
        } else if (user.role === "TENANT") {
          data = await prisma.complaint.findMany({
            where: { tenant: { userId: user.userId } },
            include: complaintInclude,
            orderBy: { createdAt: "desc" },
          });
        } else if (user.role === "LANDLORD") {
          data = await prisma.complaint.findMany({
            where: { tenancy: { unit: { property: { ownershipRecords: { some: { landlord: { userId: user.userId }, ownershipEnd: null } } } } } },
            include: complaintInclude,
            orderBy: { createdAt: "desc" },
          });
        }
        break;

      default:
        throw new AppError("Unknown resource type.", 404);
    }

    sendResponse(res, { statusCode: 200, success: true, data });
  })
);

/**
 * POST /resources?type=...
 */
router.post(
  "/",
  authenticate,
  catchAsync(async (req, res) => {
    const user = req.user!;
    const type = req.query.type as string;
    const body = req.body;

    if (type === "properties") {
      if (user.role !== "LANDLORD") throw new AppError("Only landlords can register properties.", 403);
      const landlordId = await getProfileId("LANDLORD", user.userId);
      if (!landlordId) throw new AppError("Landlord profile not found.", 404);

      const propertyId = await prisma.$transaction(async (tx) => {
        const p = await tx.property.create({
          data: {
            propertyName: body.property_name,
            propertyAddress: body.property_address,
            area: body.area,
            city: body.city || "Chattogram",
            propertyType: body.property_type || "APARTMENT",
            description: body.description,
          },
        });
        await tx.propertyOwnership.create({
          data: { landlordId, propertyId: p.propertyId, ownershipStart: new Date() },
        });
        return p.propertyId;
      });

      await prisma.auditLog.create({ data: { userId: user.userId, action: "PROPERTY_REGISTERED", entityType: "Properties", entityId: propertyId } });
      return sendResponse(res, { statusCode: 201, success: true, data: { message: "Property submitted.", id: Number(propertyId) } });
    }

    if (type === "units") {
      if (user.role !== "LANDLORD") throw new AppError("Only landlords can add units.", 403);
      const propertyId = BigInt(body.property_id);
      const owned = await prisma.propertyOwnership.findFirst({
        where: { propertyId, landlord: { userId: user.userId }, ownershipEnd: null },
      });
      if (!owned) throw new AppError("You do not own this property.", 403);

      const u = await prisma.unit.create({
        data: {
          propertyId,
          unitNumber: body.unit_number,
          floor: body.floor,
          monthlyRent: body.monthly_rent,
          bedrooms: body.bedrooms || 1,
          bathrooms: body.bathrooms || 1,
        },
      });
      await prisma.auditLog.create({ data: { userId: user.userId, action: "UNIT_CREATED", entityType: "Units", entityId: u.unitId } });
      return sendResponse(res, { statusCode: 201, success: true, data: { message: "Unit added.", id: Number(u.unitId) } });
    }

    if (type === "tenancies") {
      if (user.role !== "LANDLORD") throw new AppError("Only landlords can create tenancies.", 403);
      const unitId = BigInt(body.unit_id);
      const tenantEmail = body.tenant_email.toLowerCase();

      const outcome = await prisma.$transaction(async (tx) => {
        const unit = await tx.unit.findFirst({
          where: { unitId, property: { ownershipRecords: { some: { landlord: { userId: user.userId }, ownershipEnd: null } } } },
        });
        if (!unit) throw new AppError("Unit not managed by your account.", 403);
        if (unit.unitStatus === "MAINTENANCE") throw new AppError("Unit under maintenance.", 400);

        const tenant = await tx.tenant.findFirst({
          where: { user: { email: tenantEmail, role: "TENANT", isActive: true } },
        });
        if (!tenant) throw new AppError("Active tenant account not found.", 404);

        const tenancy = await tx.tenancy.create({
          data: {
            tenantId: tenant.tenantId,
            unitId,
            startDate: new Date(body.start_date),
            endDate: body.end_date ? new Date(body.end_date) : null,
            tenancyStatus: "ACTIVE",
          },
        });

        const agreementNumber = `SRIMS-${Date.now()}-${tenancy.tenancyId}`;
        await tx.rentalAgreement.create({
          data: {
            tenancyId: tenancy.tenancyId,
            agreementNumber,
            startDate: new Date(body.start_date),
            endDate: body.end_date ? new Date(body.end_date) : null,
            monthlyRent: unit.monthlyRent,
            agreementStatus: "ACTIVE",
          },
        });

        await tx.unit.update({ where: { unitId }, data: { unitStatus: "OCCUPIED" } });
        return tenancy.tenancyId;
      });

      await prisma.auditLog.create({ data: { userId: user.userId, action: "TENANCY_CREATED", entityType: "Tenancies", entityId: outcome } });
      return sendResponse(res, { statusCode: 201, success: true, data: { message: "Tenancy created.", id: Number(outcome) } });
    }

    if (type === "payments") {
      if (user.role !== "LANDLORD") throw new AppError("Only landlords can record payments.", 403);
      const tenancyId = BigInt(body.tenancy_id);
      const p = await prisma.rentPayment.create({
        data: {
          tenancyId,
          paymentMonth: new Date(body.payment_month),
          amount: body.amount,
          paymentDate: body.payment_date ? new Date(body.payment_date) : null,
          paymentMethod: body.payment_method || "CASH",
          transactionReference: body.transaction_reference,
          paymentStatus: body.payment_date ? "PAID" : "PENDING",
        },
      });
      await prisma.auditLog.create({ data: { userId: user.userId, action: "RENT_PAYMENT_RECORDED", entityType: "Rent_Payments", entityId: p.paymentId } });
      return sendResponse(res, { statusCode: 201, success: true, data: { message: "Payment recorded.", id: Number(p.paymentId) } });
    }

    if (type === "utility-bills") {
      if (user.role !== "LANDLORD") throw new AppError("Only landlords can add utility bills.", 403);
      const tenancyId = BigInt(body.tenancy_id);
      const b = await prisma.utilityBill.create({
        data: {
          tenancyId,
          billType: body.bill_type,
          billingMonth: new Date(body.billing_month),
          amount: body.amount,
          dueDate: new Date(body.due_date),
        },
      });
      await prisma.auditLog.create({ data: { userId: user.userId, action: "UTILITY_BILL_CREATED", entityType: "Utility_Bills", entityId: b.billId } });
      return sendResponse(res, { statusCode: 201, success: true, data: { message: "Utility bill saved.", id: Number(b.billId) } });
    }

    if (type === "complaints") {
      if (user.role !== "TENANT") throw new AppError("Only tenants can submit complaints.", 403);
      const tenantId = await getProfileId("TENANT", user.userId);
      const c = await prisma.complaint.create({
        data: {
          tenantId: tenantId!,
          tenancyId: BigInt(body.tenancy_id),
          description: body.description,
        },
      });
      await prisma.auditLog.create({ data: { userId: user.userId, action: "COMPLAINT_SUBMITTED", entityType: "Complaints", entityId: c.complaintId } });
      return sendResponse(res, { statusCode: 201, success: true, data: { message: "Complaint submitted.", id: Number(c.complaintId) } });
    }

    throw new AppError("Unsupported resource creation.", 400);
  })
);

/**
 * PATCH /resources?type=...
 */
router.patch(
  "/",
  authenticate,
  catchAsync(async (req, res) => {
    const user = req.user!;
    const type = req.query.type as string;
    const body = req.body;
    const id = BigInt(body.id);

    if (type === "complaints") {
      if (user.role !== "ADMIN") throw new AppError("Only admins can update complaints.", 403);
      await prisma.complaint.update({
        where: { complaintId: id },
        data: {
          complaintStatus: body.complaint_status,
          adminNote: body.admin_note,
          resolvedAt: body.complaint_status === "RESOLVED" ? new Date() : null,
        },
      });
      await prisma.auditLog.create({ data: { userId: user.userId, action: "COMPLAINT_STATUS_UPDATED", entityType: "Complaints", entityId: id } });
      return sendResponse(res, { statusCode: 200, success: true, data: { message: "Complaint updated." } });
    }

    if (type === "payments") {
      if (user.role !== "LANDLORD") throw new AppError("Only landlords can update payments.", 403);
      const status = body.payment_status;
      await prisma.rentPayment.update({
        where: { paymentId: id },
        data: {
          paymentStatus: status,
          paymentDate: status === "PAID" ? new Date() : undefined,
        },
      });
      await prisma.auditLog.create({ data: { userId: user.userId, action: "RENT_PAYMENT_STATUS_UPDATED", entityType: "Rent_Payments", entityId: id } });
      return sendResponse(res, { statusCode: 200, success: true, data: { message: "Payment status updated." } });
    }

    throw new AppError("Unsupported resource update.", 400);
  })
);

export default router;
