import {
    Injectable,
    ConflictException,
    NotFoundException,
    ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateOrganizationDto } from './dto/create-organization.dto.js';
import { MembershipRole } from '@prisma/client';

// Interface for the request type with membership attached by the guard.
interface MembershipRequest {
    user: { id: string };
    membership?: {
        id: string;
        userId: string;
        orgId: string;
        role: MembershipRole;
    };
    organization?: {
        id: string;
        orgName: string;
        slug: string;
        description: string | null;
    };
}

@Injectable()
export class OrganizationService {
    constructor(private readonly prisma: PrismaService) {}

    // Create an organization plus an OWNER membership for the creator, all in
    // one Prisma transaction so both succeed or neither is committed.
    async createOrganization(
        dto: CreateOrganizationDto,
        userId: string,
    ) {
        // Normalize the slug to lowercase so "ABC Solutions" and "abc-solutions"
        // are treated as the same slug.
        const slug = dto.slug.toLowerCase().replace(/[^a-z0-9-]/g, '-');

        // Check that the slug is not already taken by another organization.
        const existing = await this.prisma.organization.findUnique({
            where: { slug },
        });

        if (existing) {
            throw new ConflictException('Slug already taken');
        }

        // Create the organization and the creator's OWNER membership in a
        // transaction. If either fails, both are rolled back.
        const result = await this.prisma.$transaction(async (tx) => {
            // 1. Create the organization record.
            const organization = await tx.organization.create({
                data: {
                    orgName: dto.name,
                    slug,
                    description: dto.description ?? null,
                },
            });

            // 2. Create the membership connecting the creator to the org with
            // the OWNER role. The client cannot choose the user ID or role.
            await tx.membership.create({
                data: {
                    userId,
                    orgId: organization.id,
                    role: MembershipRole.OWNER,
                },
            });

            // 3. Return the organization.
            return organization;
        });

        return result;
    }

    // List all organizations the authenticated user belongs to, including
    // their membership role for each.
    async listOrganizations(userId: string) {
        // Find all memberships for this user, including the related
        // organization. This never returns organizations belonging to other
        // users because we filter by userId.
        const memberships = await this.prisma.membership.findMany({
            where: { userId },
            include: {
                organization: {
                    select: {
                        id: true,
                        orgName: true,
                        slug: true,
                        description: true,
                    },
                },
            },
        });

        // Map to the response shape: organization fields plus the role.
        return memberships.map((membership) => ({
            id: membership.organization.id,
            name: membership.organization.orgName,
            slug: membership.organization.slug,
            description: membership.organization.description,
            role: membership.role,
        }));
    }

    // Get one organization by ID, but only if the authenticated user is a
    // member. This is the tenant-isolation check.
    async getOrganization(
        organizationId: string,
        userId: string,
    ) {
        // Find the membership for this user in this organization. If none
        // exists, the user does not belong to this organization.
        const membership = await this.prisma.membership.findFirst({
            where: { userId, orgId: organizationId },
            include: {
                organization: {
                    select: {
                        id: true,
                        orgName: true,
                        slug: true,
                        description: true,
                    },
                },
            },
        });

        if (!membership) {
            throw new NotFoundException('Organization not found');
        }

        return {
            id: membership.organization.id,
            name: membership.organization.orgName,
            slug: membership.organization.slug,
            description: membership.organization.description,
            role: membership.role,
        };
    }

    // Helper used by membership operations: verify the requester's membership
    // and return it, throwing if they are not a member.
    async getRequesterMembership(
        organizationId: string,
        userId: string,
    ) {
        const membership = await this.prisma.membership.findFirst({
            where: { userId, orgId: organizationId },
        });

        if (!membership) {
            throw new ForbiddenException(
                'You are not a member of this organization',
            );
        }

        return membership;
    }
}
