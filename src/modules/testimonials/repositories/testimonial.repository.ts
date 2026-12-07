import { prisma } from "@/infrastructure/prisma/client";
import { TESTIMONIAL_STATUSES } from "../services/testimonial-moderation.service";

export interface TestimonialRecord {
  id: string;
  authorName: string;
  university: string;
  comment: string;
  rating: number;
  status: string;
  approvedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreatePendingTestimonialData {
  authorName: string;
  university: string;
  comment: string;
}

export interface CreateAdminTestimonialData extends CreatePendingTestimonialData {
  publishImmediately: boolean;
}

export interface ITestimonialRepository {
  createPending(data: CreatePendingTestimonialData): Promise<TestimonialRecord>;
  createByAdmin(data: CreateAdminTestimonialData): Promise<TestimonialRecord>;
  findApproved(): Promise<TestimonialRecord[]>;
  findAll(): Promise<TestimonialRecord[]>;
  findByIds(ids: string[]): Promise<TestimonialRecord[]>;
  approveByIds(ids: string[]): Promise<number>;
  deleteByIds(ids: string[]): Promise<number>;
}

/**
 * Prisma persistence repository for client testimonials and admin moderation queues.
 */
export class TestimonialRepository implements ITestimonialRepository {
  async createPending(data: CreatePendingTestimonialData): Promise<TestimonialRecord> {
    return prisma.testimonial.create({
      data: {
        authorName: data.authorName,
        university: data.university,
        comment: data.comment,
        status: TESTIMONIAL_STATUSES.PENDING,
      },
    });
  }

  async createByAdmin(data: CreateAdminTestimonialData): Promise<TestimonialRecord> {
    return prisma.testimonial.create({
      data: {
        authorName: data.authorName,
        university: data.university,
        comment: data.comment,
        status: data.publishImmediately
          ? TESTIMONIAL_STATUSES.APPROVED
          : TESTIMONIAL_STATUSES.PENDING,
        approvedAt: data.publishImmediately ? new Date() : null,
      },
    });
  }

  async findApproved(): Promise<TestimonialRecord[]> {
    try {
      return await prisma.testimonial.findMany({
        where: { status: TESTIMONIAL_STATUSES.APPROVED },
        orderBy: [{ approvedAt: "desc" }, { createdAt: "desc" }],
      });
    } catch {
      return [];
    }
  }

  async findAll(): Promise<TestimonialRecord[]> {
    try {
      return await prisma.testimonial.findMany({
        orderBy: { createdAt: "desc" },
      });
    } catch {
      return [];
    }
  }

  async findByIds(ids: string[]): Promise<TestimonialRecord[]> {
    return prisma.testimonial.findMany({
      where: { id: { in: ids } },
    });
  }

  async approveByIds(ids: string[]): Promise<number> {
    const result = await prisma.testimonial.updateMany({
      where: { id: { in: ids } },
      data: {
        status: TESTIMONIAL_STATUSES.APPROVED,
        approvedAt: new Date(),
      },
    });
    return result.count;
  }

  async deleteByIds(ids: string[]): Promise<number> {
    const result = await prisma.testimonial.deleteMany({
      where: { id: { in: ids } },
    });
    return result.count;
  }
}
